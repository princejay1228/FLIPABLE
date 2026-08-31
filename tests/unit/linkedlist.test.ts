import { describe, it, expect } from 'vitest';
import { LinkedList } from '../../src/data-structures/LinkedList';
import { BidNode } from '../../src/engine/types';

function makeBid(amount: number, seq: number): BidNode {
  return { bidId: `bid-${seq}`, roomId: 'r1', participantId: `p-${seq}`, dummyName: `D${seq}`, amount, sequenceNumber: seq, timestamp: Date.now(), isValid: true };
}

describe('LinkedList', () => {
  it('appends and traverses in order', () => {
    const ll = new LinkedList();
    ll.append(makeBid(100, 1));
    ll.append(makeBid(200, 2));
    ll.append(makeBid(300, 3));
    const all = ll.traverse();
    expect(all.length).toBe(3);
    expect(all[0].amount).toBe(100);
    expect(all[2].amount).toBe(300);
  });

  it('tracks size', () => {
    const ll = new LinkedList();
    expect(ll.size()).toBe(0);
    ll.append(makeBid(10, 1));
    expect(ll.size()).toBe(1);
  });

  it('returns empty array for empty list', () => {
    const ll = new LinkedList();
    expect(ll.traverse()).toEqual([]);
  });
});
