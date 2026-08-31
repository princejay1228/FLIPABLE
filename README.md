# Real-Time Anonymous Auction & Order Matching Platform

> **Status:** Scaffold only. No business logic has been implemented yet — see
> [`ANTIGRAVITY_BRIEF.md`](./ANTIGRAVITY_BRIEF.md) for the implementation handoff and
> `docs/` for full specifications. This README is written as the *target* documentation
> the finished project should satisfy; sections marked `[TO FILL AFTER BUILD]` need real
> output once implementation is done.

## 1. Problem Statement

Traditional simple auction demos reduce "matching" to a database `ORDER BY price DESC`
query. This project instead treats bid matching as a **real-time order-matching problem**,
solved with hand-built data structures (max-heap, hash table, queue, linked list, optional
AVL tree), wrapped in a privacy-preserving, anonymous-bidding auction application.

## 2. Objectives

- Implement a correct, efficient, from-scratch matching engine (no built-in priority
  queues, no relying on DB sort for the algorithm).
- Support real-time multi-user bidding with WebSockets.
- Enforce strict participant anonymity (dummy identities) until settlement.
- Make every data structure demonstrable and inspectable for a viva/evaluation.
- Benchmark the custom approach against a naive approach to justify the design.

## 3. Features

- Host-created auction rooms with configurable item, pricing, reserve, duration, and
  participant cap.
- Room-code based joining with auto-generated anonymous dummy identities.
- Real-time bidding with server-side validation (min increment, reserve price, closing
  time, duplicate/self-bid prevention).
- Deterministic tie-break rule: equal bids → earliest valid bid wins.
- Auction state machine: `WAITING → LIVE → PAUSED → LIVE → ENDED → SETTLED`.
- Post-settlement, host-only reveal of the winner's real contact details.
- "Technical Demonstration Mode": live visualizer of heap/hash table/queue/linked
  list/AVL tree state and Big-O of the last operation.
- Benchmark mode: naive array approach vs. custom heap approach at 100 / 1,000 / 10,000 /
  100,000 synthetic bids.

## 4. Architecture

See [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) for the full breakdown. Summary:

```
UI (Next.js app/)
   │
Realtime layer (Socket.IO) ── API routes
   │
AuctionEngine (framework-agnostic)
 ├── ValidationEngine
 ├── BidManager ── MaxHeap, HashTable, Queue, LinkedList, (AVLTree)
 └── SettlementEngine
   │
DB layer (repositories) ── SQLite/Postgres (persistence only)
```

## 5. Modules

1. **Auction Room Management** — register/login, create/join rooms, dashboards, room
   status.
2. **Real-Time Order Matching Engine** — validation + custom data structures + settlement.
3. **Analytics & Settlement** — post-auction stats, host-only contact reveal, optional
   CSV/PDF export.

## 6. Data Structures & Algorithms

Full detail in [`docs/DATA_STRUCTURES.md`](./docs/DATA_STRUCTURES.md). Summary table:

| Structure | Role | Insert | Search | Remove |
|---|---|---|---|---|
| Max Heap | current highest bid | O(log n) | O(1) peek | O(log n) |
| Hash Table | user/room/bid/participant lookup | O(1) avg | O(1) avg | O(1) avg |
| Queue | FIFO for equal-price bids/events | O(1) | O(1) peek | O(1) |
| Linked List | chronological bid history | O(1) append | O(n) find | O(n) |
| AVL Tree (optional) | sorted price levels / analytics | O(log n) | O(log n) | O(log n) |

## 7. Database Schema

See [`docs/DATA_STRUCTURES.md`](./docs/DATA_STRUCTURES.md) §Database Schema for full field
lists (`users`, `auction_rooms`, `participants`, `bids`, `auction_events`, `settlements`).
The database is for **persistence and audit only** — the runtime matching decision is
always made by the in-memory data structures.

## 8. API Documentation

See [`docs/API.md`](./docs/API.md) for REST routes and Socket.IO event contracts.

## 9. Real-Time Architecture

Socket.IO rooms keyed by `roomCode`. Bid submission flow:
`client → socket → ValidationEngine → BidManager (data structures) → SettlementEngine (if closing) → sanitize → broadcast`.
Full detail in `docs/ARCHITECTURE.md` §Real-Time Flow.

## 10. Privacy Model

`UserIdentity { realName, email, phone }` is fully separated from
`AuctionIdentity { participantId, dummyName }`. Participants and the host both only ever
see `AuctionIdentity` during a live auction. Real contact info is exposed to the host only
after settlement, only for the winning participant. Full detail in
`docs/ARCHITECTURE.md` §Privacy Model.

## 11. Testing

See [`docs/TESTING.md`](./docs/TESTING.md). Unit tests per data structure and per engine
component; integration tests for full auction lifecycle, concurrency, and privacy
isolation.

## 12. Benchmark Results

Below are the benchmark results comparing a naive array sort against the custom `MaxHeap` implementation for determining the current highest bid at various scales (100 to 500,000 synthetic bids).

| Size | Approach | Insertion Time (ms) | Retrieval Time (ms) | Total Time (ms) |
| --- | --- | --- | --- | --- |
| 100 | Naive Array | ~0.01 | ~0.03 | ~0.04 |
| 100 | MaxHeap | ~0.12 | ~0.004 | ~0.13 |
| 1,000 | Naive Array | ~0.02 | ~0.19 | ~0.21 |
| 1,000 | MaxHeap | ~0.29 | ~0.0003 | ~0.29 |
| 10,000 | Naive Array | ~0.17 | ~1.18 | ~1.35 |
| 10,000 | MaxHeap | ~2.25 | ~0.0009 | ~2.25 |
| 100,000 | Naive Array | ~2.27 | ~17.44 | ~19.71 |
| 100,000 | MaxHeap | ~18.08 | ~0.002 | ~18.08 |
| 500,000 | Naive Array | ~9.73 | ~119.24 | ~128.98 |
| 500,000 | MaxHeap | ~115.76 | ~0.001 | ~115.76 |

**Conclusion**: The MaxHeap provides constant-time (`O(1)`) peak bid retrieval irrespective of auction size, making it extremely scalable for real-time bid validation where finding the highest bid is the most frequent operation, compared to the naive `O(N log N)` sorting approach.

## 13. Installation

```bash
git clone <repo>
cd realtime-auction-platform
npm install
cp .env.example .env      # fill in DB/session secrets
npm run db:migrate
npm run db:seed           # synthetic demo data, no external datasets
```

## 14. Running

```bash
npm run dev        # Next.js + Socket.IO dev server
npm test           # unit tests
npm run test:integration
npm run benchmark  # data-structure benchmark
npm run build      # production build
```

## 15. Screenshots `[TO FILL AFTER BUILD]`

Add screenshots of: landing page, create-auction form, participant bidding view, host
control view, results/settlement view, Technical Demonstration Mode.

## 16. Future Enhancements

- Generalize the engine beyond a single "camera auction" demo to other SDG-aligned
  markets: agricultural commodities, renewable energy credits, carbon credits, recyclable
  materials, digital assets, B2B procurement (see §22 of the original brief).
- Multi-region real-time scaling (Redis pub/sub backplane for Socket.IO).
- Persisted AVL-tree-backed order-book style depth chart.

## 17. SDG Positioning & Disclaimer

This platform is positioned as a **generalized, transparent digital marketplace
prototype**, broadly aligned with SDG 8 (decent work/economic growth), SDG 9 (industry &
infrastructure), SDG 12 (responsible consumption), and SDG 13 (climate action), depending
on the demonstration domain chosen. **It is an educational/software prototype only** — it
is not, and does not claim to be, a licensed financial exchange or trading venue.
