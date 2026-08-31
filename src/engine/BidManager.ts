import { MaxHeap } from '../data-structures/MaxHeap';
import { HashTable } from '../data-structures/HashTable';
import { Queue } from '../data-structures/Queue';
import { LinkedList } from '../data-structures/LinkedList';
import { AVLTree } from '../data-structures/AVLTree';
import { ValidationEngine } from './ValidationEngine';
import { AuctionConfig, IncomingBid, BidNode, BidResult, PublicAuctionState, Participant } from './types';
import { v4 as uuidv4 } from 'uuid';

export class BidManager {
  private heap = new MaxHeap();
  private history = new LinkedList();
  private participants = new HashTable<Participant>(256);
  private sequenceCounter = 0;
  // Queue to buffer incoming bids before they are placed if they are simultaneous
  private pendingBids = new Queue<IncomingBid>();
  private priceLevels = new AVLTree();
  private roomConfig: AuctionConfig;
  private participantCount = 0;

  constructor(roomConfig: AuctionConfig) {
    this.roomConfig = roomConfig;
  }

  addParticipant(participant: Participant) {
    if (!this.participants.has(participant.participantId)) {
      this.participantCount++;
    }
    this.participants.set(participant.participantId, participant);
  }

  getParticipantCount(): number {
    return this.participantCount;
  }

  getValidBidCount(): number {
    return this.heap.size();
  }

  // To simulate receiving concurrently
  enqueueBid(bid: IncomingBid) {
    this.pendingBids.enqueue(bid);
  }

  processPendingBids(): BidResult[] {
    const results: BidResult[] = [];
    while (!this.pendingBids.isEmpty()) {
      const bid = this.pendingBids.dequeue();
      if (bid) {
        results.push(this.processBid(bid));
      }
    }
    return results;
  }

  processBid(incoming: IncomingBid): BidResult {
    const currentHighest = this.heap.getHighestBid();
    const validation = ValidationEngine.validateBid(incoming, this.roomConfig, currentHighest);

    const participant = this.participants.get(incoming.participantId);
    if (!participant) {
      return { success: false, rejectionReason: 'Participant not found' };
    }

    const bidNode: BidNode = {
      bidId: uuidv4(),
      roomId: this.roomConfig.roomId,
      participantId: incoming.participantId,
      dummyName: participant.dummyName,
      amount: incoming.amount,
      sequenceNumber: ++this.sequenceCounter,
      timestamp: Date.now(),
      isValid: validation.isValid,
      rejectionReason: validation.rejectionReason
    };

    this.history.append(bidNode);

    if (validation.isValid) {
      this.heap.insertBid(bidNode);
      this.priceLevels.insert(bidNode.amount, bidNode.bidId);
      return { success: true, bidNode };
    } else {
      return { success: false, bidNode, rejectionReason: validation.rejectionReason };
    }
  }

  getCurrentWinningBid(): BidNode | null {
    return this.heap.getHighestBid();
  }

  getBidHistory(): BidNode[] {
    return this.history.traverse();
  }

  getPublicState(): PublicAuctionState {
    const highest = this.heap.getHighestBid();
    return {
      status: this.roomConfig.status,
      currentHighestBid: highest ? highest.amount : null,
      highestBidderDummyName: highest ? highest.dummyName : null,
      totalBids: this.heap.size() // Valid bids in heap
    };
  }

  getInternalState() {
    return {
      heapSize: this.heap.size(),
      historySize: this.history.size(),
      priceLevelsSize: this.priceLevels.size(),
      queueSize: this.pendingBids.size(),
    };
  }

  // ─── DSA Snapshots for Visualizers ───

  getHeapSnapshot(): { array: { bidId: string; amount: number; dummyName: string; sequenceNumber: number }[] } {
    // Sort descending by amount to make the Technical View intuitive for users
    const sorted = this.heap.toArray().sort((a, b) => b.amount - a.amount || a.sequenceNumber - b.sequenceNumber);
    return {
      array: sorted.map(b => ({
        bidId: b.bidId,
        amount: b.amount,
        dummyName: b.dummyName,
        sequenceNumber: b.sequenceNumber,
      })),
    };
  }

  getHashTableSnapshot(): { entries: { key: string; dummyName: string; participantId: string }[] } {
    return {
      entries: this.participants.entries().map(([key, p]) => ({
        key,
        dummyName: p.dummyName,
        participantId: p.participantId,
      })),
    };
  }

  getQueueSnapshot(): { items: { participantId: string; amount: number }[]; size: number } {
    return {
      items: [], // Queue is transient — shows empty between processing cycles
      size: this.pendingBids.size(),
    };
  }

  getLinkedListSnapshot(): { nodes: { bidId: string; dummyName: string; amount: number; sequenceNumber: number }[] } {
    return {
      nodes: this.history.traverse().map(b => ({
        bidId: b.bidId,
        dummyName: b.dummyName,
        amount: b.amount,
        sequenceNumber: b.sequenceNumber,
      })),
    };
  }

  getAVLTreeSnapshot(): { nodes: { amount: number; bidIds: string[]; height: number }[] } {
    return {
      nodes: this.priceLevels.inorderTraversal().map(n => ({
        amount: n.amount,
        bidIds: n.bidIds,
        height: n.height,
      })),
    };
  }
}
