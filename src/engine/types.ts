export type AuctionStatus = 'WAITING' | 'LIVE' | 'PAUSED' | 'ENDED' | 'SETTLED';

export interface BidNode {
  bidId: string;
  roomId: string;
  participantId: string;
  dummyName: string;
  amount: number;
  sequenceNumber: number;
  timestamp: number;
  isValid: boolean;
  rejectionReason?: string;
}

export interface Participant {
  participantId: string;
  userId: string;
  roomId: string;
  dummyName: string;
  joinedAt: number;
}

export interface AuctionConfig {
  roomId: string;
  roomCode?: string;
  hostId: string;
  itemName?: string;
  description?: string;
  category?: string;
  imageUrl?: string | null;
  imageUrls?: string[] | null;
  quantity?: number;
  startingPrice: number;
  minIncrement: number;
  reservePrice: number | null;
  durationSeconds: number;
  maxParticipants?: number | null;
  status: AuctionStatus;
  startedAt?: number | null;
  endedAt?: number | null;
}

export interface SettlementRecord {
  roomId: string;
  winnerParticipantId: string | null;
  winningAmount: number | null;
  status: 'SOLD' | 'NO_SALE';
  totalBids: number;
  totalParticipants: number;
  durationSeconds: number;
  settledAt: number;
}

export interface AuctionEvent {
  id: string;
  roomId: string;
  eventType: 'START' | 'PAUSE' | 'RESUME' | 'END' | 'SETTLE';
  payload: any;
  timestamp: number;
}

export interface IncomingBid {
  participantId: string;
  amount: number;
}

export interface ValidationResult {
  isValid: boolean;
  rejectionReason?: string;
}

export interface BidResult {
  success: boolean;
  bidNode?: BidNode;
  rejectionReason?: string;
}

export interface PublicAuctionState {
  status: AuctionStatus;
  currentHighestBid: number | null;
  highestBidderDummyName: string | null;
  totalBids: number;
}

export interface WinnerContactInfo {
  realName: string;
  email: string;
  phone: string | null;
}

export interface AuctionAnalytics {
  totalBids: number;
  totalParticipants: number;
  durationSeconds: number;
  bidsPerMinute: number;
  finalPriceIncreasePercentage: number;
}
