import { describe, it, expect } from 'vitest';
import { MaxHeap } from '../../src/data-structures/MaxHeap';
import { BidNode } from '../../src/engine/types';

function makeBid(amount: number, seq: number): BidNode {
  return { bidId: `bid-${seq}`, roomId: 'r1', participantId: `p-${seq}`, dummyName: `Dummy${seq}`, amount, sequenceNumber: seq, timestamp: Date.now(), isValid: true };
}

describe('MaxHeap', () => {
  it('inserts and retrieves highest bid', () => {
    const heap = new MaxHeap();
    heap.insertBid(makeBid(100, 1));
    heap.insertBid(makeBid(250, 2));
    heap.insertBid(makeBid(150, 3));
    expect(heap.getHighestBid()?.amount).toBe(250);
  });

  it('maintains heap property after multiple inserts', () => {
    const heap = new MaxHeap();
    [50, 200, 75, 300, 10, 500, 60].forEach((a, i) => heap.insertBid(makeBid(a, i)));
    expect(heap.getHighestBid()?.amount).toBe(500);
    expect(heap.size()).toBe(7);
  });

  it('returns null for empty heap', () => {
    const heap = new MaxHeap();
    expect(heap.getHighestBid()).toBeNull();
    expect(heap.size()).toBe(0);
  });

  it('tiebreaks by sequenceNumber (lower wins)', () => {
    const heap = new MaxHeap();
    heap.insertBid(makeBid(100, 5));
    heap.insertBid(makeBid(100, 2));
    const top = heap.getHighestBid();
    expect(top?.sequenceNumber).toBe(2);
  });
});
