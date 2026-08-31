import { describe, it, expect } from 'vitest';
import { BidManager } from '../../src/engine/BidManager';
import { AuctionConfig, Participant } from '../../src/engine/types';

function makeConfig(overrides?: Partial<AuctionConfig>): AuctionConfig {
  return { roomId: 'r1', hostId: 'h1', startingPrice: 100, minIncrement: 10, reservePrice: null, durationSeconds: 60, status: 'LIVE', startedAt: Date.now(), endedAt: Date.now() + 60000, ...overrides };
}

describe('BidManager', () => {
  it('processes valid bid and tracks it', () => {
    const mgr = new BidManager(makeConfig());
    mgr.addParticipant({ participantId: 'p1', userId: 'u1', dummyName: 'Alpha', roomId: 'r1', joinedAt: 123 });
    const res = mgr.processBid({ participantId: 'p1', amount: 150 });
    expect(res.success).toBe(true);
    expect(mgr.getCurrentWinningBid()?.amount).toBe(150);
  });

  it('rejects bid from unknown participant', () => {
    const mgr = new BidManager(makeConfig());
    const res = mgr.processBid({ participantId: 'unknown', amount: 200 });
    expect(res.success).toBe(false);
    expect(res.rejectionReason).toContain('not found');
  });

  it('records all bids in history (including rejected)', () => {
    const mgr = new BidManager(makeConfig());
    mgr.addParticipant({ participantId: 'p1', userId: 'u1', dummyName: 'A', roomId: 'r1', joinedAt: 123 });
    mgr.addParticipant({ participantId: 'p2', userId: 'u2', dummyName: 'B', roomId: 'r1', joinedAt: 123 });
    mgr.processBid({ participantId: 'p1', amount: 150 });
    mgr.processBid({ participantId: 'p2', amount: 120 }); // rejected (below increment)
    mgr.processBid({ participantId: 'p2', amount: 200 });
    expect(mgr.getBidHistory().length).toBe(3); // all 3 recorded
    expect(mgr.getCurrentWinningBid()?.amount).toBe(200);
  });

  it('getPublicState returns sanitized info', () => {
    const mgr = new BidManager(makeConfig());
    mgr.addParticipant({ participantId: 'p1', userId: 'u1', dummyName: 'X', roomId: 'r1', joinedAt: 123 });
    mgr.processBid({ participantId: 'p1', amount: 100 });
    const pub = mgr.getPublicState();
    expect(pub.currentHighestBid).toBe(100);
    expect(pub.highestBidderDummyName).toBe('X');
    expect(pub.status).toBe('LIVE');
  });

  it('processes pending bids from queue', () => {
    const mgr = new BidManager(makeConfig());
    mgr.addParticipant({ participantId: 'p1', userId: 'u1', dummyName: 'A', roomId: 'r1', joinedAt: 123 });
    mgr.addParticipant({ participantId: 'p2', userId: 'u2', dummyName: 'B', roomId: 'r1', joinedAt: 123 });
    mgr.enqueueBid({ participantId: 'p1', amount: 150 });
    mgr.enqueueBid({ participantId: 'p2', amount: 200 });
    const results = mgr.processPendingBids();
    expect(results.length).toBe(2);
    expect(results[0].success).toBe(true);
    expect(results[1].success).toBe(true);
    expect(mgr.getCurrentWinningBid()?.amount).toBe(200);
  });
});
