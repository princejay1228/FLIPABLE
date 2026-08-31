import { BidNode } from '../engine/types';

export class MaxHeap {
  private heap: BidNode[] = [];
  // For O(log n) updateBid we need to find the node index in O(1)
  private indexMap: Map<string, number> = new Map();

  private isHigherPriority(a: BidNode, b: BidNode): boolean {
    if (a.amount > b.amount) return true;
    if (a.amount < b.amount) return false;
    return a.sequenceNumber < b.sequenceNumber; // Tie: earlier sequence wins
  }

  private swap(i: number, j: number) {
    const temp = this.heap[i];
    this.heap[i] = this.heap[j];
    this.heap[j] = temp;

    this.indexMap.set(this.heap[i].bidId, i);
    this.indexMap.set(this.heap[j].bidId, j);
  }

  private siftUp(index: number) {
    let current = index;
    while (current > 0) {
      const parent = Math.floor((current - 1) / 2);
      if (this.isHigherPriority(this.heap[current], this.heap[parent])) {
        this.swap(current, parent);
        current = parent;
      } else {
        break;
      }
    }
  }

  private siftDown(index: number) {
    const size = this.heap.length;
    let current = index;

    while (true) {
      let largest = current;
      const left = 2 * current + 1;
      const right = 2 * current + 2;

      if (left < size && this.isHigherPriority(this.heap[left], this.heap[largest])) {
        largest = left;
      }
      if (right < size && this.isHigherPriority(this.heap[right], this.heap[largest])) {
        largest = right;
      }

      if (largest !== current) {
        this.swap(current, largest);
        current = largest;
      } else {
        break;
      }
    }
  }

  insertBid(bid: BidNode): void {
    if (this.indexMap.has(bid.bidId)) return; // Avoid duplicates
    this.heap.push(bid);
    const index = this.heap.length - 1;
    this.indexMap.set(bid.bidId, index);
    this.siftUp(index);
  }

  getHighestBid(): BidNode | null {
    return this.heap.length > 0 ? this.heap[0] : null;
  }

  removeHighestBid(): BidNode | null {
    if (this.heap.length === 0) return null;
    
    const max = this.heap[0];
    this.indexMap.delete(max.bidId);

    const last = this.heap.pop();
    if (this.heap.length > 0 && last) {
      this.heap[0] = last;
      this.indexMap.set(last.bidId, 0);
      this.siftDown(0);
    }
    return max;
  }

  updateBid(bidId: string, newAmount: number): void {
    const index = this.indexMap.get(bidId);
    if (index === undefined) return;

    const currentAmount = this.heap[index].amount;
    this.heap[index].amount = newAmount;

    if (newAmount > currentAmount) {
      this.siftUp(index);
    } else if (newAmount < currentAmount) {
      this.siftDown(index);
    }
  }
  
  removeBid(bidId: string): void {
    const index = this.indexMap.get(bidId);
    if (index === undefined) return;
    
    this.indexMap.delete(bidId);
    const last = this.heap.pop();
    
    if (index < this.heap.length && last) {
      this.heap[index] = last;
      this.indexMap.set(last.bidId, index);
      
      const parent = Math.floor((index - 1) / 2);
      if (index > 0 && this.isHigherPriority(this.heap[index], this.heap[parent])) {
        this.siftUp(index);
      } else {
        this.siftDown(index);
      }
    }
  }

  size(): number {
    return this.heap.length;
  }

  toArray(): BidNode[] {
    return [...this.heap];
  }
}
