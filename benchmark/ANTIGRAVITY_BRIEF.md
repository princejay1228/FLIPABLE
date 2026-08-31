# ANTIGRAVITY BUILD BRIEF
### Real-Time Anonymous Auction & Order Matching Platform

**Read this file first.** Everything else in this repository is scaffolding — folder
structure, and stub files whose comment blocks specify *what to build and where*, with
**zero implementation code**. Your job is to fill in the logic.

---

## 1. What this project actually is

This is a **data structures & algorithms project wearing a web-app costume**. The grading
priority is:

1. A custom **matching/auction engine** built from hand-rolled data structures (Max Heap,
   Hash Table, Queue, Linked List, optional AVL Tree).
2. A real-time multi-user auction app around that engine.
3. A privacy layer that hides real participant identities behind dummy names until
   settlement.

**Do not** collapse this into "CRUD + `Array.sort()` + pretty UI." If a feature can be done
with a database `ORDER BY`, that is *not* the intended solution — route it through the
in-memory engine instead, and use the DB only for persistence/audit.

## 2. Order of implementation (do not skip ahead)

1. `src/data-structures/*` — MaxHeap, HashTable, Queue, LinkedList, AVLTree (implement
   each from the interface + complexity notes in its file header).
2. `tests/unit/*` — write real Vitest/Jest tests per the bullet list in each `.test.ts`
   file, and get them green against step 1.
3. `src/engine/*` — ValidationEngine → BidManager → SettlementEngine → AuctionEngine
   (façade). This layer must have **no import from React/Next**.
4. `tests/unit/validation-engine.test.ts`, `bid-manager.test.ts`,
   `settlement-engine.test.ts`, `auction-engine-state-machine.test.ts`, and
   `tests/integration/auction-flow.test.ts`.
5. `src/db/*` — schema (see `docs/DATA_STRUCTURES.md` §DB and `docs/API.md`) + repositories.
6. `src/auth/*` — register/login/session + authorization guards.
7. `src/realtime/*` — Socket.IO wiring around the AuctionEngine façade.
8. `src/app/*` pages + `src/components/*` — UI, wired to the API/socket layer.
9. `src/components/technical-view/*` + `benchmark/benchmark.ts` — Technical
   Demonstration Mode, required for the viva.
10. `scripts/seed-demo-data.ts` — synthetic data, no external datasets.
11. Run typecheck, lint, unit tests, integration tests, production build. Fix everything.
12. Fill in the "Screenshots" and "Benchmark Results" sections of `README.md` from a real
    run.

## 3. Hard constraints (non-negotiable)

- **No built-in priority queue** for the heap. No `Array.sort()` standing in for the
  matching algorithm anywhere in the hot path.
- **Server is authoritative.** Never trust client-supplied bid validity, amount, timestamp,
  auction status, or participant identity. Every rule in `docs/DATA_STRUCTURES.md` §Bid
  Rules is enforced in `ValidationEngine`, server-side, even if the UI also validates.
- **Tie-break rule:** equal bid amount → earlier valid bid wins (sequence number is the
  authoritative tiebreaker, assigned server-side).
- **Privacy:** participants only ever receive `dummyName` + `participantId` (public form).
  `realName`/`email`/`phone` must never appear in any participant-facing API response or
  socket payload. Winner's real contact info is revealed **only to the host**, **only
  after** settlement. Route every outbound payload through `src/lib/sanitize.ts` — don't
  hand-strip fields ad hoc in individual routes, that's how leaks happen.
- **State machine:** `WAITING → LIVE → PAUSED → LIVE → ENDED → SETTLED`. No other
  transitions are legal — enforce this centrally in `AuctionEngine`, not scattered checks.
- **Reserve price:** if the highest valid bid is below the reserve, the auction ends with
  `NO_SALE` — there is no winner, and no contact info is revealed.
- Do not leave `TODO` placeholders for core functionality (heap, hash table, queue, linked
  list, validation, settlement) — these must be fully working, since they're the entire
  point of the project.

## 4. Where to look for detail

| Question | See |
|---|---|
| Exact method signatures per data structure | header comment of each file in `src/data-structures/` |
| Full bid validation rule set | `docs/DATA_STRUCTURES.md` |
| DB tables/fields | `docs/DATA_STRUCTURES.md` §Database Schema |
| API routes & socket events | `docs/API.md` |
| Privacy/identity model | `docs/ARCHITECTURE.md` §Privacy Model |
| What must be testable and how | `docs/TESTING.md` |
| Page-by-page UI content | header comment of each file in `src/app/` |
| Benchmark methodology | `benchmark/benchmark.ts` header + `docs/DATA_STRUCTURES.md` §Benchmarking |

## 5. Stack

Adapt to whatever already exists in the target workspace; if starting fresh, default to:
**Next.js + TypeScript + Tailwind**, **Socket.IO**, **SQLite (dev) → Postgres-ready**,
**Vitest/Jest**. If the workspace already has a different stack, keep it and map this
structure onto it rather than replacing it.

## 6. Definition of done

- `npm install`, typecheck, lint, unit tests, integration tests, and `npm run build` all
  pass clean.
- All 5 data structures are implemented from scratch and independently unit-tested.
- The Technical Demonstration Mode can visibly show each structure's state and the
  complexity of the last operation, live, during a viva.
- Two browser sessions can join the same room, bid concurrently, and the winner is
  deterministic and correct including tie-break and reserve-price cases.
- A host only ever sees a winner's real contact info after settlement, never before.
- `benchmark/benchmark.ts` produces real numbers for 100/1,000/10,000/100,000 synthetic
  bids comparing naive-array vs. custom-heap approaches.
