import { BidNode } from '../engine/types';

interface ListNode {
  bid: BidNode;
  prev: ListNode | null;
  next: ListNode | null;
}

export class LinkedList {
  private head: ListNode | null = null;
  private tail: ListNode | null = null;
  private _size: number = 0;

  append(bid: BidNode): void {
    const newNode: ListNode = { bid, prev: this.tail, next: null };
    if (this.tail) {
      this.tail.next = newNode;
    } else {
      this.head = newNode;
    }
    this.tail = newNode;
    this._size++;
  }

  remove(bidId: string): boolean {
    let current = this.head;
    while (current) {
      if (current.bid.bidId === bidId) {
        if (current.prev) {
          current.prev.next = current.next;
        } else {
          this.head = current.next;
        }

        if (current.next) {
          current.next.prev = current.prev;
        } else {
          this.tail = current.prev;
        }

        this._size--;
        return true;
      }
      current = current.next;
    }
    return false;
  }

  traverse(): BidNode[] {
    const result: BidNode[] = [];
    let current = this.head;
    while (current) {
      result.push(current.bid);
      current = current.next;
    }
    return result;
  }

  find(bidId: string): BidNode | null {
    let current = this.head;
    while (current) {
      if (current.bid.bidId === bidId) {
        return current.bid;
      }
      current = current.next;
    }
    return null;
  }

  size(): number {
    return this._size;
  }
}
