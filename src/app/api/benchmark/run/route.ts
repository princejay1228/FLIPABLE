import { NextResponse } from 'next/server';
import { runBenchmark } from '../../../../../benchmark/benchmark';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const sizes = body.sizes || [100, 1000, 10000, 100000];

    // Capture console output
    const results: any[] = [];
    const originalLog = console.log;
    const originalTable = console.table;

    // Run benchmark synchronously and capture results
    const benchmarkResults = runBenchmarkForAPI(sizes);

    return NextResponse.json({ results: benchmarkResults });
  } catch (error: any) {
    console.error('Benchmark error:', error);
    return NextResponse.json({ error: 'Benchmark failed.' }, { status: 500 });
  }
}

function runBenchmarkForAPI(sizes: number[]) {
  // Inline benchmark logic to return results instead of console.log
  const { MaxHeap } = require('../../../../../src/data-structures/MaxHeap');
  const results: any[] = [];

  for (const size of sizes) {
    const bids = [];
    for (let i = 0; i < size; i++) {
      bids.push({
        bidId: `bid-${i}`,
        roomId: 'bench',
        participantId: `p-${Math.floor(Math.random() * 1000)}`,
        dummyName: `D-${i}`,
        amount: Math.floor(Math.random() * 100000) + 10,
        sequenceNumber: i,
        timestamp: Date.now() + i,
        isValid: true,
      });
    }

    // Naive
    const naiveStart = performance.now();
    const arr = [...bids];
    const naiveInsertEnd = performance.now();
    arr.sort((a: any, b: any) => b.amount !== a.amount ? b.amount - a.amount : a.sequenceNumber - b.sequenceNumber);
    const naiveEnd = performance.now();

    results.push({
      size,
      approach: 'Naive Array',
      insertionTimeMs: +(naiveInsertEnd - naiveStart).toFixed(3),
      retrievalTimeMs: +(naiveEnd - naiveInsertEnd).toFixed(3),
      totalTimeMs: +(naiveEnd - naiveStart).toFixed(3),
    });

    // Heap
    const heapStart = performance.now();
    const heap = new MaxHeap();
    for (const bid of bids) heap.insertBid(bid);
    const heapInsertEnd = performance.now();
    heap.getHighestBid();
    const heapEnd = performance.now();

    results.push({
      size,
      approach: 'MaxHeap',
      insertionTimeMs: +(heapInsertEnd - heapStart).toFixed(3),
      retrievalTimeMs: +(heapEnd - heapInsertEnd).toFixed(3),
      totalTimeMs: +(heapEnd - heapStart).toFixed(3),
    });
  }

  return results;
}
