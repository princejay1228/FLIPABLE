import { AuctionConfig, AuctionStatus, IncomingBid, BidResult, SettlementRecord, Participant } from './types';
import { BidManager } from './BidManager';
import { SettlementEngine } from './SettlementEngine';

export class AuctionEngine {
  private rooms = new Map<string, {
    config: AuctionConfig;
    manager: BidManager;
    pausedAt: number | null;
    elapsedActiveMs: number; // Total active time (excluding paused periods)
    expirationTimer: ReturnType<typeof setTimeout> | null;
    onExpire?: () => void;
  }>();

  // Valid state transitions
  static getStateMachineTransitions(): Record<AuctionStatus, AuctionStatus[]> {
    return {
      WAITING: ['LIVE'],
      LIVE: ['PAUSED', 'ENDED'],
      PAUSED: ['LIVE', 'ENDED'],
      ENDED: ['SETTLED'],
      SETTLED: []
    };
  }

  createRoom(config: AuctionConfig): AuctionConfig {
    if (this.rooms.has(config.roomId)) {
      throw new Error(`Room ${config.roomId} already exists`);
    }
    
    // Force initial state
    const roomConfig: AuctionConfig = {
      ...config,
      status: 'WAITING',
      startedAt: undefined,
      endedAt: undefined
    };

    const manager = new BidManager(roomConfig);
    this.rooms.set(roomConfig.roomId, {
      config: roomConfig,
      manager,
      pausedAt: null,
      elapsedActiveMs: 0,
      expirationTimer: null,
    });
    
    return roomConfig;
  }

  hasRoom(roomId: string): boolean {
    return this.rooms.has(roomId);
  }

  addParticipantToRoom(roomId: string, participant: Participant) {
    const room = this._getRoom(roomId);
    room.manager.addParticipant(participant);
  }

  private _transitionState(roomId: string, newState: AuctionStatus) {
    const room = this._getRoom(roomId);
    const validNextStates = AuctionEngine.getStateMachineTransitions()[room.config.status];
    
    if (!validNextStates.includes(newState)) {
      throw new Error(`Invalid transition from ${room.config.status} to ${newState}`);
    }
    
    room.config.status = newState;
  }

  startAuction(roomId: string, onExpire?: () => void): void {
    this._transitionState(roomId, 'LIVE');
    const room = this._getRoom(roomId);
    const now = Date.now();
    room.config.startedAt = now;
    room.config.endedAt = now + (room.config.durationSeconds * 1000);
    room.elapsedActiveMs = 0;
    room.pausedAt = null;
    room.onExpire = onExpire;
    
    // Set expiration timer
    this._setExpirationTimer(roomId);
  }

  pauseAuction(roomId: string): void {
    const room = this._getRoom(roomId);
    this._transitionState(roomId, 'PAUSED');
    
    // Record when we paused and how much active time has elapsed so far
    const now = Date.now();
    if (room.config.startedAt) {
      // Add time active since last resume (or since start)
      const lastResumeOrStart = room.pausedAt === null
        ? room.config.startedAt + room.elapsedActiveMs
        : room.config.startedAt + room.elapsedActiveMs;
      // Calculate active time in this segment
      const segmentStart = room.config.endedAt!
        - (room.config.durationSeconds * 1000 - room.elapsedActiveMs);
      room.elapsedActiveMs += (now - segmentStart);
    }
    room.pausedAt = now;
    
    // Clear expiration timer
    if (room.expirationTimer) {
      clearTimeout(room.expirationTimer);
      room.expirationTimer = null;
    }
  }

  resumeAuction(roomId: string): void {
    const room = this._getRoom(roomId);
    this._transitionState(roomId, 'LIVE');
    
    // Adjust endedAt to account for time spent paused
    const now = Date.now();
    if (room.pausedAt && room.config.startedAt) {
      const pausedDuration = now - room.pausedAt;
      // Extend the end time by the amount of time spent paused
      room.config.endedAt = (room.config.endedAt ?? now) + pausedDuration;
    }
    room.pausedAt = null;
    
    // Re-set expiration timer with remaining time
    this._setExpirationTimer(roomId);
  }

  endAuction(roomId: string): void {
    this._transitionState(roomId, 'ENDED');
    const room = this._getRoom(roomId);
    room.config.endedAt = Date.now();
    room.pausedAt = null;
    
    // Clear expiration timer
    if (room.expirationTimer) {
      clearTimeout(room.expirationTimer);
      room.expirationTimer = null;
    }
  }

  settle(roomId: string): SettlementRecord {
    this._transitionState(roomId, 'SETTLED');
    const room = this._getRoom(roomId);
    return SettlementEngine.settleAuction(room.config, room.manager);
  }

  submitBid(roomId: string, bid: IncomingBid): BidResult {
    const room = this._getRoom(roomId);
    return room.manager.processBid(bid);
  }

  getRoomConfig(roomId: string): AuctionConfig {
    return this._getRoom(roomId).config;
  }
  
  getBidManager(roomId: string): BidManager {
    return this._getRoom(roomId).manager;
  }

  /**
   * Get remaining active seconds for the auction.
   * Returns null if auction hasn't started or has ended.
   */
  getRemainingSeconds(roomId: string): number | null {
    const room = this._getRoom(roomId);
    if (!room.config.startedAt || !room.config.endedAt) return null;
    if (room.config.status === 'ENDED' || room.config.status === 'SETTLED') return 0;
    
    if (room.config.status === 'PAUSED') {
      // When paused, remaining = endedAt - pausedAt (the timer froze at pause)
      if (room.pausedAt) {
        return Math.max(0, Math.ceil((room.config.endedAt - room.pausedAt) / 1000));
      }
    }
    
    const remaining = room.config.endedAt - Date.now();
    return Math.max(0, Math.ceil(remaining / 1000));
  }

  getParticipantCount(roomId: string): number {
    return this._getRoom(roomId).manager.getParticipantCount();
  }

  private _setExpirationTimer(roomId: string) {
    const room = this._getRoom(roomId);
    if (!room.config.endedAt) return;
    
    const remaining = room.config.endedAt - Date.now();
    if (remaining <= 0) {
      // Already expired
      if (room.onExpire) room.onExpire();
      return;
    }
    
    room.expirationTimer = setTimeout(() => {
      // Auto-end the auction if still LIVE
      try {
        if (room.config.status === 'LIVE') {
          if (room.onExpire) room.onExpire();
        }
      } catch { /* ignore if already ended */ }
    }, remaining);
  }

  private _getRoom(roomId: string) {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new Error(`Room ${roomId} not found`);
    }
    return room;
  }
}
