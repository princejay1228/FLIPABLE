# Architecture

## Layering

```
┌─────────────────────────────────────────────────────────┐
│ src/app/*                — Next.js pages (UI only)       │
│ src/components/*          — presentational + technical-view│
├─────────────────────────────────────────────────────────┤
│ API routes / src/realtime/socket-server.ts               │
│   - auth check, request shape validation                 │
│   - delegates to AuctionEngine, never contains matching   │
│     logic itself                                          │
├─────────────────────────────────────────────────────────┤
│ src/engine/AuctionEngine.ts        (framework-agnostic)   │
│   ├── ValidationEngine.ts                                  │
│   ├── BidManager.ts ── owns per-room data structures       │
│   │     ├── data-structures/MaxHeap.ts                     │
│   │     ├── data-structures/HashTable.ts                   │
│   │     ├── data-structures/Queue.ts                        │
│   │     ├── data-structures/LinkedList.ts                   │
│   │     └── data-structures/AVLTree.ts (optional)            │
│   └── SettlementEngine.ts                                    │
├─────────────────────────────────────────────────────────┤
│ src/db/repositories/*     — persistence only, no algorithm │
│ src/auth/*                — sessions, authorization        │
└─────────────────────────────────────────────────────────┘
```

**Rule:** `src/engine/*` and `src/data-structures/*` must never import from `src/app/*`,
`src/components/*`, or any React/Next module. This is what makes the engine independently
unit-testable and what proves, during a viva, that the algorithm is not accidentally the
database.

## Real-Time Flow (per bid)

1. Client emits `bid:submit { roomCode, amount }` over the socket (participant identity is
   derived server-side from the authenticated session — never trusted from the payload).
2. `socket-server.ts` resolves the participant from session + room, and calls
   `AuctionEngine.submitBid(...)`.
3. `ValidationEngine.validateBid(...)` checks: room is `LIVE`, amount ≥ current highest +
   min increment, no duplicate bid ID, self-bid rule, auction not past end time.
4. On success, `BidManager.processBid(...)`:
   - inserts into `MaxHeap` (O(log n))
   - appends to `LinkedList` (O(1))
   - enqueues into `Queue` if amount ties the current highest (tiebreak bookkeeping)
   - inserts into `AVLTree` if enabled (O(log n))
   - persists the bid via `BidRepository` (durability/audit only)
5. `BidManager` returns the new **public** state (`sanitize.ts` applied) — highest amount,
   leader dummy name, bid count, remaining time, status.
6. `socket-server.ts` broadcasts `auction:state` to the room. Rejected bids get a private
   `bid:rejected { reason }` sent only to the submitting client.

## State Machine

```
WAITING → LIVE → PAUSED → LIVE → ENDED → SETTLED
```

Enforced centrally in `AuctionEngine`; every other layer calls
`AuctionEngine.startAuction/pauseAuction/resumeAuction/endAuction/settle` rather than
mutating a status field directly anywhere else in the codebase.

## Privacy Model

Two identity records, deliberately never joined in any client-facing query:

```
UserIdentity {           AuctionIdentity {
  userId                   participantId
  realName                 roomId
  email                     dummyName
  phone                   }
  passwordHash
}
```

- Participants receive **only** `AuctionIdentity` fields for every other participant and
  for themselves, plus their *own* bid history.
- The host receives `AuctionIdentity` for all participants during the live auction — never
  `UserIdentity`.
- Only after `SettlementEngine.settleAuction()` runs does the host gain access to the
  **winning participant's** `UserIdentity`, via `getHostReveal(roomId, hostId)`, which
  itself re-checks `assertIsHost` server-side.
- All outbound payloads (REST responses and socket broadcasts) pass through
  `src/lib/sanitize.ts` rather than hand-picking fields per call site.

## Why the DB is not the engine

The database persists rooms, bids, participants, and settlements so the app survives
restarts and supports audit/history queries. But **the winner is never computed by a SQL
`ORDER BY`** — it is computed by popping the `MaxHeap` at settlement time, with `Queue`
used to resolve ties by arrival order and `LinkedList`/`AVLTree` feeding analytics. This
split must be visible in code (different modules, `src/db/*` vs `src/engine/*` +
`src/data-structures/*`) and explained explicitly in the viva.
