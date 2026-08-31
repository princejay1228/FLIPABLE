import { AuctionConfig, IncomingBid, ValidationResult, BidNode } from './types';

export class ValidationEngine {
  
  static validateBid(
    bid: IncomingBid,
    roomConfig: AuctionConfig,
    currentHighestBid: BidNode | null,
    disallowSelfBidAgainstSelf: boolean = true
  ): ValidationResult {
    
    if (roomConfig.status !== 'LIVE') {
      return { isValid: false, rejectionReason: 'Auction is not LIVE' };
    }
    
    if (roomConfig.endedAt && Date.now() > roomConfig.endedAt) {
      return { isValid: false, rejectionReason: 'Auction has ended' };
    }

    const minRequired = currentHighestBid 
      ? currentHighestBid.amount + roomConfig.minIncrement 
      : roomConfig.startingPrice;

    if (bid.amount < minRequired) {
      return { 
        isValid: false, 
        rejectionReason: `Bid amount must be at least ${minRequired}` 
      };
    }

    if (disallowSelfBidAgainstSelf && currentHighestBid?.participantId === bid.participantId) {
      return { isValid: false, rejectionReason: 'You already hold the highest bid' };
    }

    return { isValid: true };
  }

  static isAuctionOpen(roomConfig: AuctionConfig): boolean {
    return roomConfig.status === 'LIVE' && (!roomConfig.endedAt || Date.now() <= roomConfig.endedAt);
  }
}
