import { describe, it, expect, beforeEach } from 'vitest';
import { AuctionEngine } from '../../src/engine/AuctionEngine';
import { AuctionConfig, Participant, IncomingBid } from '../../src/engine/types';

describe('Core Auction Flow', () => {
  let engine: AuctionEngine;

  beforeEach(() => {
    engine = new AuctionEngine();
  });

  it('HOST -> CREATE ROOM -> CONFIGURE -> START -> BIDS -> SETTLES', () => {
    // 1. HOST -> CREATE ROOM
    const config: AuctionConfig = {
      roomId: 'room-1',
      hostId: 'host-1',
      startingPrice: 100,
      minIncrement: 10,
      reservePrice: 200,
      durationSeconds: 60,
      status: 'WAITING',
      startedAt: undefined,
      endedAt: undefined
    };

    engine.createRoom(config);
    const roomConfig = engine.getRoomConfig('room-1');
    expect(roomConfig.status).toBe('WAITING');

    // 2. START
    engine.startAuction('room-1');
    expect(engine.getRoomConfig('room-1').status).toBe('LIVE');

    // 3. PARTICIPANT JOINS
    engine.addParticipantToRoom('r1', { participantId: 'p1', userId: 'u1', dummyName: 'Hawk', roomId: 'r1', joinedAt: 123 });
    engine.addParticipantToRoom('r1', { participantId: 'p2', userId: 'u2', dummyName: 'Wolf', roomId: 'r1', joinedAt: 123 });
    const p1: Participant = { participantId: 'p-1', userId: 'u-1', dummyName: 'Alpha', roomId: 'room-1', joinedAt: Date.now() };
    const p2: Participant = { participantId: 'p-2', userId: 'u-2', dummyName: 'Beta', roomId: 'room-1', joinedAt: Date.now() };
    engine.addParticipantToRoom('room-1', p1);
    engine.addParticipantToRoom('room-1', p2);

    // 4. PARTICIPANT BIDS
    const b1: IncomingBid = { participantId: 'p-1', amount: 150 };
    let res1 = engine.submitBid('room-1', b1);
    expect(res1.success).toBe(true);

    const b2: IncomingBid = { participantId: 'p-2', amount: 120 }; // Below min increment
    let res2 = engine.submitBid('room-1', b2);
    expect(res2.success).toBe(false);

    const b3: IncomingBid = { participantId: 'p-2', amount: 250 };
    let res3 = engine.submitBid('room-1', b3);
    expect(res3.success).toBe(true);
    
    const b4: IncomingBid = { participantId: 'p-2', amount: 260 }; // Self bid against self
    let res4 = engine.submitBid('room-1', b4);
    expect(res4.success).toBe(false);

    // 5. AUCTION ENDS
    engine.endAuction('room-1');
    expect(engine.getRoomConfig('room-1').status).toBe('ENDED');

    // 6. WINNER CALCULATED -> SETTLED
    const settlement = engine.settle('room-1');
    expect(settlement.status).toBe('SOLD');
    expect(settlement.winnerParticipantId).toBe('p-2');
    expect(settlement.winningAmount).toBe(250);
  });
});
