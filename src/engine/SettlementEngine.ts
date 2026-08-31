import { AuctionConfig, SettlementRecord, WinnerContactInfo, AuctionAnalytics } from './types';
import { BidManager } from './BidManager';

/**
 * UserFetcher resolves a userId to user contact info.
 * The caller must resolve participantId → userId BEFORE calling this.
 */
export type UserFetcher = (userId: string) => Promise<{ realName: string; email: string; phone: string | null } | null>;

/**
 * ParticipantResolver resolves a participantId to a participant record
 * that includes the userId for further lookup.
 */
export type ParticipantResolver = (participantId: string) => Promise<{ userId: string; dummyName: string } | null>;

export class SettlementEngine {
  
  static settleAuction(roomConfig: AuctionConfig, bidManager: BidManager): SettlementRecord {
    const highestBid = bidManager.getCurrentWinningBid();
    let status: 'SOLD' | 'NO_SALE' = 'NO_SALE';
    let winnerId: string | null = null;
    let winningAmount: number | null = null;

    if (highestBid) {
      if (roomConfig.reservePrice === null || highestBid.amount >= roomConfig.reservePrice) {
        status = 'SOLD';
        winnerId = highestBid.participantId;
        winningAmount = highestBid.amount;
      }
    }

    return {
      roomId: roomConfig.roomId,
      winnerParticipantId: winnerId,
      winningAmount,
      status,
      totalBids: bidManager.getValidBidCount(),
      totalParticipants: bidManager.getParticipantCount(),
      durationSeconds: roomConfig.durationSeconds,
      settledAt: Date.now()
    };
  }

  /**
   * Get the winner's real contact info for host-only reveal.
   * 
   * CRITICAL FIX: The old implementation passed winnerParticipantId directly to fetchUser,
   * which is WRONG because participantId ≠ userId. We now properly resolve:
   * 
   *   winnerParticipantId → Participant → userId → User
   */
  static async getHostReveal(
    roomConfig: AuctionConfig, 
    settlement: SettlementRecord, 
    requestingUserId: string,
    resolveParticipant: ParticipantResolver,
    fetchUser: UserFetcher
  ): Promise<WinnerContactInfo | null> {
    
    // Only the host can see
    if (roomConfig.hostId !== requestingUserId) {
      return null;
    }
    
    // Only if sold
    if (settlement.status !== 'SOLD' || !settlement.winnerParticipantId) {
      return null;
    }

    // Step 1: Resolve participantId → participant → userId
    const participant = await resolveParticipant(settlement.winnerParticipantId);
    if (!participant) return null;

    // Step 2: Resolve userId → User (real identity)
    const user = await fetchUser(participant.userId);
    if (!user) return null;

    return {
      realName: user.realName,
      email: user.email,
      phone: user.phone
    };
  }

  static computeAnalytics(roomConfig: AuctionConfig, bidManager: BidManager): AuctionAnalytics {
    const history = bidManager.getBidHistory();
    const highestBid = bidManager.getCurrentWinningBid();
    
    const totalBids = history.length;
    const durationMins = roomConfig.durationSeconds / 60;
    const bidsPerMinute = durationMins > 0 ? totalBids / durationMins : 0;
    
    let increase = 0;
    if (highestBid && roomConfig.startingPrice > 0) {
      increase = ((highestBid.amount - roomConfig.startingPrice) / roomConfig.startingPrice) * 100;
    }

    return {
      totalBids,
      totalParticipants: new Set(history.map(b => b.participantId)).size,
      durationSeconds: roomConfig.durationSeconds,
      bidsPerMinute,
      finalPriceIncreasePercentage: increase
    };
  }
}
