# Data Structures & Matching Rules

## 1. Bid Validation Rules (enforced in `ValidationEngine`)

1. `amount >= currentHighestBid + minimumIncrement` (or `amount >= startingPrice` if no
   bids yet).
2. Bid rejected if `room.status !== 'LIVE'` or `now > room.endTime`.
3. Every valid bid gets: unique `bidId`, `participantId`, `dummyName`, `amount`,
   server-assigned `timestamp`, server-assigned monotonic `sequenceNumber`.
4. Highest valid bid = current winning bid (`MaxHeap.getHighestBid()`).
5. **Equal amount → earlier `sequenceNumber` wins.** This must be enforced structurally:
   the heap's comparator breaks ties on `sequenceNumber` ascending, not on insertion
   order into an array.
6. At close: highest valid bid (per rule 5) wins, subject to rule 7.
7. If `reservePrice` is set and highest bid `< reservePrice` → auction ends `NO_SALE`, no
   winner, no reveal.
8. No bids accepted once `status` leaves `LIVE` (including mid-transition to `PAUSED`).
9. If `disallowSelfBidAgainstSelf` is configured, reject a bid where the same
   `participantId` already holds the current highest bid (prevents artificial
   self-escalation).
10. All of the above are re-checked server-side regardless of any client-side validation.

## 2. Max Heap (`src/data-structures/MaxHeap.ts`)

- **Role:** O(log n) insert/remove, O(1) peek of the current highest bid.
- **Comparator:** primary key = `amount` descending; tiebreak = `sequenceNumber`
  ascending (earlier wins).
- **Do not** use `Array.prototype.sort()` per insert, and do not use any built-in
  priority-queue/heap library — the sift-up/sift-down logic must be hand-written.
- **Update-in-place:** `updateBid` is needed because a participant's earlier bid may
  logically need to be invalidated/replaced under some configurations — implement via
  index tracking + sift.

## 3. Hash Table (`src/data-structures/HashTable.ts`)

- **Role:** O(1) average lookup for users, rooms, bids, participants by ID.
- **Must implement its own hash function** (e.g., a polynomial rolling hash or FNV-1a
  variant) and its own collision strategy (chaining recommended — simplest to visualize
  for the viva). Do not just wrap `Map`/`Object` and call it "custom."
- Persistence of the underlying records still lives in the DB; this hash table is the
  **runtime index** used while a room is live, rehydrated from DB on server start if
  needed.

## 4. Queue (`src/data-structures/Queue.ts`)

- **Role:** strict FIFO. Used by `BidManager` to record arrival order among bids that tie
  on `amount`, and generally for sequential event processing (e.g., a backlog of bids
  arriving faster than they can be validated under load).
- Implement with a proper O(1) enqueue/dequeue (e.g., linked-list-backed or a circular
  buffer) — not `Array.shift()` in a hot path if that would be O(n); document whichever
  choice is made and why.

## 5. Linked List (`src/data-structures/LinkedList.ts`)

- **Role:** full chronological bid history per room, independent of the heap's
  amount-ordering. This is what "Bid History" views traverse.
- Singly or doubly linked — doubly linked list is preferable if reverse-chronological
  display is needed without a second traversal structure.

## 6. AVL Tree (optional — `src/data-structures/AVLTree.ts`)

- **Role:** sorted price levels for analytics (e.g., "how many bids landed within 5% of
  the winning bid," order-book-style depth view). Not required for core correctness of
  determining the winner, but strengthens the DS component of the evaluation.
- Must implement real rotations (LL/RR/LR/RL) with visible before/after state, since this
  is the most commonly demonstrated part of an AVL tree in a viva.

## 7. Database Schema (persistence only)

**users**
`id, realName, email (unique), phone, passwordHash, createdAt`

**auction_rooms**
`id, roomCode (unique), hostId, itemName, description, category, quantity, startingPrice, minIncrement, reservePrice (nullable), durationSeconds, maxParticipants (nullable), status, startedAt, endedAt, createdAt`

**participants**
`id, roomId, userId, dummyName, joinedAt`
*(Never joined with `users.realName/email/phone` in any query that feeds a
participant-facing or pre-settlement host-facing response.)*

**bids**
`id, roomId, participantId, amount, sequenceNumber, timestamp, isValid, rejectionReason (nullable)`

**auction_events**
`id, roomId, eventType (START/PAUSE/RESUME/END/SETTLE), payload (JSON), timestamp`

**settlements**
`id, roomId, winnerParticipantId (nullable), winningAmount (nullable), status (SOLD/NO_SALE), totalBids, totalParticipants, durationSeconds, settledAt`

## 8. Benchmarking Methodology (`benchmark/benchmark.ts`)

For n ∈ {100, 1,000, 10,000, 100,000} synthetic bids:

- **Naive approach:** push all bids into an array; to get the current winner, re-sort
  (or re-scan for max) on every insert.
- **Custom approach:** insert into `MaxHeap`; winner is `getHighestBid()`.

Measure and tabulate: total insertion time, single winner-retrieval time, and (where the
runtime allows measuring it cheaply) approximate memory usage. Present results as a table
and, if using `BenchmarkPanel.tsx`, as a simple bar/line chart. The expected finding is
that the naive approach degrades relative to the heap as n grows, especially on
winner-retrieval-after-many-inserts patterns.
