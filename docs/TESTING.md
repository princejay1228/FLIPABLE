# Testing Strategy

## Unit tests (`tests/unit/`)

One spec file per data structure and per engine component already exists as a comment-only
`.test.ts` file listing the required cases. Implement real Vitest/Jest tests against those
lists. Each data structure must be tested **in isolation**, with no DB/network/React
involved.

Minimum required coverage areas (see individual files for the full list):
- `maxheap.test.ts`, `hashtable.test.ts`, `queue.test.ts`, `linkedlist.test.ts`,
  `avltree.test.ts`
- `validation-engine.test.ts`, `bid-manager.test.ts`, `settlement-engine.test.ts`,
  `auction-engine-state-machine.test.ts`

## Integration tests (`tests/integration/`)

`auction-flow.test.ts` must exercise the full stack (engine + DB + API, sockets mocked or
real depending on harness) end to end, covering:

- Room creation → join → dummy identity issuance.
- Concurrent/simultaneous bids from multiple participants resolving deterministically.
- Bid-after-close rejection.
- Equal-bid tie-break correctness.
- Reserve-price-not-met → `NO_SALE`.
- Reconnecting client receives correct current state (not stale).
- Room isolation — no cross-room data leakage.
- Privacy isolation — no participant ever receives another participant's real identity;
  host receives it only post-settlement for the winner only.
- Host-only permission checks on start/pause/resume/end/settle/reveal.

## Manual / Viva Test Checklist

- [ ] Two browser sessions join the same room and bid concurrently; winner is correct.
- [ ] Submit two bids of the identical amount from different participants; earlier one
      wins.
- [ ] Attempt a bid after the host ends the auction; confirm rejection.
- [ ] Set a reserve price above all bids; confirm `NO_SALE` and no reveal.
- [ ] Confirm participant view never shows another participant's real name/email/phone
      (inspect network tab / socket payloads, not just the UI).
- [ ] Confirm host view shows only dummy names until settlement, then shows the winner's
      real contact info only.
- [ ] Kill and restart the server mid-auction; confirm state is correctly rehydrated from
      the DB into the runtime data structures.
- [ ] Open Technical Demonstration Mode and place a bid; confirm the Max Heap, Hash
      Table, Queue, Linked List (and AVL Tree, if enabled) visualizations update with
      correct state and correct Big-O annotation.
- [ ] Run the benchmark at 100/1,000/10,000/100,000 bids and confirm the custom heap
      outperforms the naive array approach at scale.

## Tooling

- Unit + integration: Vitest or Jest.
- Type safety: `tsc --noEmit` as part of CI/pre-build.
- Lint: ESLint config matching the chosen framework.
- All of: install → typecheck → lint → unit → integration → build must pass before the
  project is considered complete (see `ANTIGRAVITY_BRIEF.md` §6 Definition of Done).
