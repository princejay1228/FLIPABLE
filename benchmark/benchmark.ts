import { MaxHeap } from '../src/data-structures/MaxHeap';
import { BidNode } from '../src/engine/types';

function generateBids(count: number): BidNode[] {
  const bids: BidNode[] = [];
  for (let i = 0; i < count; i++) {
    bids.push({
      bidId: `bid-${i}`,
      roomId: 'room-1',
      participantId: `user-${Math.floor(Math.random() * 1000)}`,
      dummyName: `Dummy-${i}`,
      amount: Math.floor(Math.random() * 100000) + 10,
      sequenceNumber: i,
      timestamp: Date.now() + i,
      isValid: true,
    });
  }
  return bids;
}

interface BenchmarkResult {
  size: number;
  approach: string;
  insertionTimeMs: number;
  retrievalTimeMs: number;
  totalTimeMs: number;
}

function naiveArrayApproach(bids: BidNode[]): BenchmarkResult {
  const startInsert = performance.now();
  const arr: BidNode[] = [];
  for (const bid of bids) {
    arr.push(bid);
  }
  const endInsert = performance.now();

  const startRetrieve = performance.now();
  // Naive approach: sort to get the max
  arr.sort((a, b) => {
    if (b.amount !== a.amount) {
      return b.amount - a.amount;
    }
    return a.sequenceNumber - b.sequenceNumber;
  });
  const max = arr[0];
  const endRetrieve = performance.now();

  return {
    size: bids.length,
    approach: 'Naive Array',
    insertionTimeMs: endInsert - startInsert,
    retrievalTimeMs: endRetrieve - startRetrieve,
    totalTimeMs: endRetrieve - startInsert,
  };
}

function heapApproach(bids: BidNode[]): BenchmarkResult {
  const startInsert = performance.now();
  const heap = new MaxHeap();
  for (const bid of bids) {
    heap.insertBid(bid);
  }
  const endInsert = performance.now();

  const startRetrieve = performance.now();
  const max = heap.getHighestBid();
  const endRetrieve = performance.now();

  return {
    size: bids.length,
    approach: 'MaxHeap',
    insertionTimeMs: endInsert - startInsert,
    retrievalTimeMs: endRetrieve - startRetrieve,
    totalTimeMs: endRetrieve - startInsert,
  };
}

export function runBenchmark(sizes: number[]) {
  const results: BenchmarkResult[] = [];

  for (const size of sizes) {
    console.log(`Generating ${size} bids...`);
    const bids = generateBids(size);
    
    // Run naive
    results.push(naiveArrayApproach(bids));
    
    // Run heap
    results.push(heapApproach(bids));
  }

  console.log('\n--- Benchmark Results ---');
  console.table(results, ['size', 'approach', 'insertionTimeMs', 'retrievalTimeMs', 'totalTimeMs']);
}

if (require.main === module) {
  const sizes = [100, 1000, 10000, 100000, 500000];
  runBenchmark(sizes);
}
