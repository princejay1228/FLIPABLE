'use client';

import { useState } from 'react';

export default function MaxHeapVisualizer({ snapshot }: { snapshot?: any }) {
  if (!snapshot || !snapshot.array) {
    return <div className="p-4 text-neutral-500 italic">No heap data available.</div>;
  }

  const array = snapshot.array;

  return (
    <div className="p-4 bg-neutral-900 rounded-lg">
      <h3 className="font-bold text-lg mb-4 text-indigo-400">MaxHeap</h3>
      <div className="flex flex-col gap-4">
        <div>
          <h4 className="text-sm font-semibold text-neutral-400 mb-2">Array Representation</h4>
          <div className="flex flex-wrap gap-2">
            {array.map((bid: any, index: number) => (
              <div key={bid.bidId} className="flex flex-col items-center">
                <div className="text-xs text-neutral-500 mb-1">{index}</div>
                <div className={`px-3 py-2 rounded font-mono text-sm border ${
                  index === 0 ? 'bg-indigo-900/50 border-indigo-500 text-indigo-200' : 'bg-neutral-800 border-neutral-700'
                }`}>
                  <div className="font-bold">₹{bid.amount}</div>
                  <div className="text-xs opacity-70">#{bid.sequenceNumber}</div>
                </div>
              </div>
            ))}
            {array.length === 0 && <span className="text-neutral-500 italic text-sm">Heap is empty</span>}
          </div>
        </div>
        
        <div className="text-xs text-neutral-500 mt-2 p-3 bg-neutral-950 rounded">
          <div className="font-semibold text-neutral-400 mb-1">Time Complexity</div>
          <div>Insert: O(log n)</div>
          <div>Get Highest: O(1)</div>
          <div>Extract Max: O(log n)</div>
        </div>
      </div>
    </div>
  );
}
