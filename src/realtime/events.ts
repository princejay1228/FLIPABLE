/**
 * Canonical list of Socket.IO event names and payload shapes.
 * Single source of truth for the event contract — avoids magic strings.
 */

// ─── Client → Server Events ───
export const SOCKET_EVENTS = {
  // Client → Server
  JOIN_ROOM: 'join_room',
  SUBMIT_BID: 'submit_bid',
  CREATE_ROOM: 'create_room',
  START_AUCTION: 'start_auction',
  PAUSE_AUCTION: 'pause_auction',
  RESUME_AUCTION: 'resume_auction',
  END_AUCTION: 'end_auction',

  // Server → Client
  AUCTION_STATE: 'auction:state',
  AUCTION_STARTED: 'auction:started',
  AUCTION_PAUSED: 'auction:paused',
  AUCTION_RESUMED: 'auction:resumed',
  AUCTION_ENDED: 'auction:ended',
  AUCTION_SETTLED: 'auction:settled',
  BID_ACCEPTED: 'bid:accepted',
  BID_REJECTED: 'bid:rejected',
  BID_NEW: 'bid:new',
  ROOM_CREATED: 'room_created',
  ROOM_JOINED: 'room_joined',
  ROOM_ERROR: 'room_error',
  PARTICIPANT_JOINED: 'participant:joined',
  ERROR: 'error_message',
} as const;

// ─── Payload Types ───

export interface JoinRoomPayload {
  roomCode: string;
}

export interface SubmitBidPayload {
  roomCode: string;
  amount: number;
}

export interface CreateRoomPayload {
  itemName: string;
  description: string;
  category: string;
  quantity: number;
  startingPrice: number;
  minIncrement: number;
  reservePrice?: number | null;
  durationSeconds: number;
  maxParticipants?: number | null;
}

export interface HostActionPayload {
  roomCode: string;
}

export interface BidAcceptedPayload {
  bidId: string;
  amount: number;
  sequenceNumber: number;
  dummyName: string;
  timestamp: number;
}

export interface BidRejectedPayload {
  reason: string;
}

export interface BidNewPayload {
  bidId: string;
  dummyName: string;
  amount: number;
  sequenceNumber: number;
  timestamp: number;
}

export interface AuctionStatePayload {
  status: string;
  currentHighestBid: number | null;
  highestBidderDummyName: string | null;
  totalBids: number;
  remainingSeconds: number | null;
  participantCount: number;
  itemName?: string;
  description?: string;
  category?: string;
  imageUrl?: string | null;
  imageUrls?: string[] | null;
  startingPrice?: number;
  minIncrement?: number;
}

export interface AuctionSettledPayload {
  winnerDummyName: string | null;
  winningAmount: number | null;
  status: 'SOLD' | 'NO_SALE';
  totalBids: number;
  totalParticipants: number;
  durationSeconds: number;
}
