import { BidNode, SettlementRecord, PublicAuctionState } from '../engine/types';

/**
 * Sanitization module — the single choke point that strips private fields
 * before any payload is sent to a non-host client.
 *
 * RULE: Never expose passwordHash, email, phone, realName, internal userId,
 * or raw participantId to non-host clients.
 */

export interface PublicParticipant {
  dummyName: string;
  joinedAt: Date | number;
}

export interface PublicBid {
  bidId: string;
  dummyName: string;
  amount: number;
  sequenceNumber: number;
  timestamp: number;
  isValid: boolean;
  rejectionReason?: string;
}

export interface PublicSettlement {
  roomId: string;
  winnerDummyName: string | null;
  winningAmount: number | null;
  status: 'SOLD' | 'NO_SALE';
  totalBids: number;
  totalParticipants: number;
  durationSeconds: number;
  settledAt: number;
}

export interface PublicRoom {
  roomCode: string;
  itemName: string;
  description: string;
  category: string;
  quantity: number;
  startingPrice: number;
  minIncrement: number;
  durationSeconds: number;
  maxParticipants: number | null;
  status: string;
  startedAt: string | null;
  endedAt: string | null;
  participantCount?: number;
}

/**
 * Strip private fields from a participant record.
 */
export function toPublicParticipant(p: { dummyName: string; joinedAt: Date | number }): PublicParticipant {
  return {
    dummyName: p.dummyName,
    joinedAt: p.joinedAt,
  };
}

/**
 * Strip private fields from a bid node.
 * Only exposes the anonymous display name, never the participantId or userId.
 */
export function toPublicBid(bid: BidNode): PublicBid {
  return {
    bidId: bid.bidId,
    dummyName: bid.dummyName,
    amount: bid.amount,
    sequenceNumber: bid.sequenceNumber,
    timestamp: bid.timestamp,
    isValid: bid.isValid,
    rejectionReason: bid.rejectionReason,
  };
}

/**
 * Strip private fields from a settlement record.
 * Replaces winnerParticipantId with the winner's dummy name.
 */
export function toPublicSettlement(
  settlement: SettlementRecord,
  winnerDummyName: string | null
): PublicSettlement {
  return {
    roomId: settlement.roomId,
    winnerDummyName,
    winningAmount: settlement.winningAmount,
    status: settlement.status,
    totalBids: settlement.totalBids,
    totalParticipants: settlement.totalParticipants,
    durationSeconds: settlement.durationSeconds,
    settledAt: settlement.settledAt,
  };
}

/**
 * Sanitize an auction room for public consumption.
 * Never expose hostId or reserve price to participants.
 */
export function toPublicRoom(room: {
  roomCode: string;
  itemName: string;
  description: string;
  category: string;
  quantity: number;
  startingPrice: number;
  minIncrement: number;
  durationSeconds: number;
  maxParticipants: number | null;
  status: string;
  startedAt: Date | null;
  endedAt: Date | null;
}, participantCount?: number): PublicRoom {
  return {
    roomCode: room.roomCode,
    itemName: room.itemName,
    description: room.description,
    category: room.category,
    quantity: room.quantity,
    startingPrice: room.startingPrice,
    minIncrement: room.minIncrement,
    durationSeconds: room.durationSeconds,
    maxParticipants: room.maxParticipants,
    status: room.status,
    startedAt: room.startedAt?.toISOString() ?? null,
    endedAt: room.endedAt?.toISOString() ?? null,
    participantCount,
  };
}

/**
 * Sanitize the public auction state (from BidManager) — already safe,
 * but this ensures consistency.
 */
export function toSafeAuctionState(state: PublicAuctionState): PublicAuctionState {
  return {
    status: state.status,
    currentHighestBid: state.currentHighestBid,
    highestBidderDummyName: state.highestBidderDummyName,
    totalBids: state.totalBids,
  };
}
