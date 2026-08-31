import { describe, it, expect } from 'vitest';
import { SettlementEngine } from '../../src/engine/SettlementEngine';
import { BidManager } from '../../src/engine/BidManager';
import { AuctionConfig } from '../../src/engine/types';

function makeConfig(overrides?: Partial<AuctionConfig>): AuctionConfig {
  return { roomId: 'r1', hostId: 'h1', startingPrice: 100, minIncrement: 10, reservePrice: null, durationSeconds: 120, status: 'LIVE', startedAt: Date.now(), endedAt: Date.now() + 120000, ...overrides };
}

describe('SettlementEngine', () => {
  it('returns SOLD when highest bid >= reserve', () => {
    const cfg = makeConfig({ reservePrice: 200 });
    const mgr = new BidManager(cfg);
    mgr.addParticipant({ participantId: 'p1', userId: 'u1', dummyName: 'A', roomId: 'r1', joinedAt: 123 });
    mgr.addParticipant({ participantId: 'p2', userId: 'u2', dummyName: 'B', roomId: 'r1', joinedAt: 123 });
    mgr.processBid({ participantId: 'p1', amount: 150 });
    mgr.processBid({ participantId: 'p2', amount: 250 });
    const result = SettlementEngine.settleAuction(cfg, mgr);
    expect(result.status).toBe('SOLD');
    expect(result.winnerParticipantId).toBe('p2');
    expect(result.winningAmount).toBe(250);
  });

  it('returns NO_SALE when highest bid < reserve', () => {
    const cfg = makeConfig({ reservePrice: 500 });
    const mgr = new BidManager(cfg);
    mgr.addParticipant({ participantId: 'p1', userId: 'u1', dummyName: 'A', roomId: 'r1', joinedAt: 123 });
    mgr.processBid({ participantId: 'p1', amount: 200 });
    const result = SettlementEngine.settleAuction(cfg, mgr);
    expect(result.status).toBe('NO_SALE');
  });

  it('returns NO_SALE when no bids', () => {
    const cfg = makeConfig();
    const mgr = new BidManager(cfg);
    const result = SettlementEngine.settleAuction(cfg, mgr);
    expect(result.status).toBe('NO_SALE');
  });

  it('getHostReveal returns null for non-host', async () => {
    const cfg = makeConfig();
    const settlement = { roomId: 'r1', winnerParticipantId: 'p1', winningAmount: 200, status: 'SOLD' as const, totalBids: 1, totalParticipants: 1, durationSeconds: 120, settledAt: Date.now() };
    const result = await SettlementEngine.getHostReveal(cfg, settlement, 'not-host', async () => null, async () => null);
    expect(result).toBeNull();
  });

  it('computeAnalytics returns correct stats', () => {
    const cfg = makeConfig();
    const mgr = new BidManager(cfg);
    mgr.addParticipant({ participantId: 'p1', userId: 'u1', dummyName: 'A', roomId: 'r1', joinedAt: 123 });
    mgr.addParticipant({ participantId: 'p2', userId: 'u2', dummyName: 'B', roomId: 'r1', joinedAt: 123 });
    mgr.processBid({ participantId: 'p1', amount: 150 });
    mgr.processBid({ participantId: 'p2', amount: 200 });
    const analytics = SettlementEngine.computeAnalytics(cfg, mgr);
    expect(analytics.totalBids).toBe(2);
    expect(analytics.totalParticipants).toBe(2);
    expect(analytics.finalPriceIncreasePercentage).toBe(100); // (200-100)/100 * 100
  });
});
