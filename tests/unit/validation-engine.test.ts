import { describe, it, expect } from 'vitest';
import { ValidationEngine } from '../../src/engine/ValidationEngine';
import { AuctionConfig, BidNode } from '../../src/engine/types';

function makeConfig(overrides?: Partial<AuctionConfig>): AuctionConfig {
  return { roomId: 'r1', hostId: 'h1', startingPrice: 100, minIncrement: 10, reservePrice: null, durationSeconds: 60, status: 'LIVE', startedAt: Date.now(), endedAt: Date.now() + 60000, ...overrides };
}

function makeBid(amount: number, pid: string): BidNode {
  return { bidId: 'b1', roomId: 'r1', participantId: pid, dummyName: 'D', amount, sequenceNumber: 1, timestamp: Date.now(), isValid: true };
}

describe('ValidationEngine', () => {
  it('rejects bid when auction is not LIVE', () => {
    const cfg = makeConfig({ status: 'WAITING' });
    const r = ValidationEngine.validateBid({ participantId: 'p1', amount: 200 }, cfg, null);
    expect(r.isValid).toBe(false);
    expect(r.rejectionReason).toContain('not LIVE');
  });

  it('accepts first valid bid at starting price', () => {
    const cfg = makeConfig();
    const r = ValidationEngine.validateBid({ participantId: 'p1', amount: 100 }, cfg, null);
    expect(r.isValid).toBe(true);
  });

  it('rejects bid below minimum increment', () => {
    const cfg = makeConfig();
    const highest = makeBid(150, 'p1');
    const r = ValidationEngine.validateBid({ participantId: 'p2', amount: 155 }, cfg, highest);
    expect(r.isValid).toBe(false);
    expect(r.rejectionReason).toContain('160');
  });

  it('rejects self-bid against self', () => {
    const cfg = makeConfig();
    const highest = makeBid(150, 'p1');
    const r = ValidationEngine.validateBid({ participantId: 'p1', amount: 200 }, cfg, highest);
    expect(r.isValid).toBe(false);
    expect(r.rejectionReason).toContain('already hold');
  });

  it('isAuctionOpen returns correct value', () => {
    expect(ValidationEngine.isAuctionOpen(makeConfig())).toBe(true);
    expect(ValidationEngine.isAuctionOpen(makeConfig({ status: 'ENDED' }))).toBe(false);
    expect(ValidationEngine.isAuctionOpen(makeConfig({ endedAt: Date.now() - 1000 }))).toBe(false);
  });
});
