# API Documentation

All routes below are specifications to implement — no handlers exist yet. Every route
must re-derive the caller's identity/role from the authenticated session, never from
request body fields.

## REST Routes

### Auth
- `POST /api/auth/register` — body: `{ realName, email, phone, password }` → creates user.
- `POST /api/auth/login` — body: `{ email, password }` → session/JWT.
- `POST /api/auth/logout`

### Rooms
- `POST /api/rooms` — (host only) body: `AuctionConfig` → creates room, returns `roomCode`.
- `GET /api/rooms/:roomCode` — public-safe room info (no private participant data).
- `POST /api/rooms/:roomCode/join` — creates participant + dummy identity for the caller.
- `POST /api/rooms/:roomCode/start` — host only. `WAITING → LIVE`.
- `POST /api/rooms/:roomCode/pause` — host only. `LIVE → PAUSED`.
- `POST /api/rooms/:roomCode/resume` — host only. `PAUSED → LIVE`.
- `POST /api/rooms/:roomCode/end` — host only. `LIVE/PAUSED → ENDED`.
- `POST /api/rooms/:roomCode/settle` — host only (or auto-triggered on end). `ENDED → SETTLED`.

### Bids
- `POST /api/rooms/:roomCode/bids` — body: `{ amount }` → runs through
  `AuctionEngine.submitBid`. (Primary path is expected to be the socket event below;
  this REST route exists for non-socket clients/tests.)
- `GET /api/rooms/:roomCode/bids/mine` — caller's own bid history.
- `GET /api/rooms/:roomCode/bids/public` — sanitized public bid feed.

### Settlement / Results
- `GET /api/rooms/:roomCode/results` — public analytics (winner dummy name, amount,
  totals, timing) — no contact info.
- `GET /api/rooms/:roomCode/reveal` — host only, post-settlement only → winner's
  `realName/email/phone`.
- `GET /api/rooms/:roomCode/export` — optional CSV/PDF export of the public settlement
  report.

### Technical Demonstration Mode
- `GET /api/rooms/:roomCode/technical/heap` — current heap array/tree snapshot.
- `GET /api/rooms/:roomCode/technical/hashtable` — bucket snapshot for a demo lookup key.
- `GET /api/rooms/:roomCode/technical/queue` — current queue snapshot.
- `GET /api/rooms/:roomCode/technical/linkedlist` — current bid-history chain snapshot.
- `GET /api/rooms/:roomCode/technical/avltree` — current tree snapshot (if enabled).
- `POST /api/benchmark/run` — body: `{ sizes: number[] }` → runs `benchmark/benchmark.ts`
  and returns the comparison report.

## Socket.IO Events

Canonical names live in `src/realtime/events.ts`.

**Client → Server**
- `room:join { roomCode }`
- `bid:submit { roomCode, amount }`
- `host:pause { roomCode }` / `host:resume { roomCode }` / `host:end { roomCode }`

**Server → Client**
- `auction:state { highestAmount, leaderDummyName, bidCount, remainingSeconds, status }`
  (sanitized — broadcast to room)
- `bid:accepted { bidId, amount, sequenceNumber }` (private, to submitter)
- `bid:rejected { reason }` (private, to submitter)
- `auction:ended { roomCode }` (broadcast)
- `auction:settled { winnerDummyName, winningAmount, status }` (broadcast; contact info
  never included here even for the host — host reveal is a separate authenticated fetch)

## Error Model

All rejected actions return a structured reason, e.g.
`{ error: "BID_TOO_LOW" | "AUCTION_NOT_LIVE" | "DUPLICATE_BID" | "UNAUTHORIZED" | "RESERVE_NOT_MET" | ... }`
— never a raw exception message, to avoid leaking internal state.
