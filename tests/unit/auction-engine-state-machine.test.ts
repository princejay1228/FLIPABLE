import { describe, it, expect } from 'vitest';
import { AuctionEngine } from '../../src/engine/AuctionEngine';
import { AuctionConfig } from '../../src/engine/types';

function makeConfig(): AuctionConfig {
  return { roomId: 'r1', hostId: 'h1', startingPrice: 100, minIncrement: 10, reservePrice: null, durationSeconds: 60, status: 'WAITING', startedAt: undefined, endedAt: undefined };
}

describe('AuctionEngine State Machine', () => {
  it('creates room in WAITING state', () => {
    const engine = new AuctionEngine();
    const cfg = engine.createRoom(makeConfig());
    expect(cfg.status).toBe('WAITING');
  });

  it('transitions WAITING -> LIVE', () => {
    const engine = new AuctionEngine();
    engine.createRoom(makeConfig());
    engine.startAuction('r1');
    expect(engine.getRoomConfig('r1').status).toBe('LIVE');
    expect(engine.getRoomConfig('r1').startedAt).not.toBeNull();
  });

  it('transitions LIVE -> PAUSED -> LIVE', () => {
    const engine = new AuctionEngine();
    engine.createRoom(makeConfig());
    engine.startAuction('r1');
    engine.pauseAuction('r1');
    expect(engine.getRoomConfig('r1').status).toBe('PAUSED');
    engine.resumeAuction('r1');
    expect(engine.getRoomConfig('r1').status).toBe('LIVE');
  });

  it('transitions LIVE -> ENDED -> SETTLED', () => {
    const engine = new AuctionEngine();
    engine.createRoom(makeConfig());
    engine.startAuction('r1');
    engine.endAuction('r1');
    expect(engine.getRoomConfig('r1').status).toBe('ENDED');
    const settlement = engine.settle('r1');
    expect(engine.getRoomConfig('r1').status).toBe('SETTLED');
    expect(settlement.status).toBe('NO_SALE'); // no bids
  });

  it('rejects invalid transitions', () => {
    const engine = new AuctionEngine();
    engine.createRoom(makeConfig());
    expect(() => engine.endAuction('r1')).toThrow('Invalid transition');
    expect(() => engine.pauseAuction('r1')).toThrow('Invalid transition');
  });

  it('rejects duplicate room creation', () => {
    const engine = new AuctionEngine();
    engine.createRoom(makeConfig());
    expect(() => engine.createRoom(makeConfig())).toThrow('already exists');
  });

  it('returns valid transition map', () => {
    const transitions = AuctionEngine.getStateMachineTransitions();
    expect(transitions.WAITING).toContain('LIVE');
    expect(transitions.LIVE).toContain('ENDED');
    expect(transitions.SETTLED).toEqual([]);
  });
});
