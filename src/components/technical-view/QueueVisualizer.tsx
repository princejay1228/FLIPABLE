'use client';

export default function QueueVisualizer({ snapshot }: { snapshot?: any }) {
  if (!snapshot) {
    return <div className="p-4 text-neutral-500 italic">No queue data available.</div>;
  }

  return (
    <div className="p-4 bg-neutral-900 rounded-lg">
      <h3 className="font-bold text-lg mb-4 text-amber-400">Queue (Pending Bids)</h3>
      <div className="flex flex-col gap-4">
        <div>
          <h4 className="text-sm font-semibold text-neutral-400 mb-2">FIFO Buffer</h4>
          <div className="flex items-center gap-2 p-4 bg-neutral-950 rounded-lg border border-neutral-800">
            <div className="text-neutral-500 text-sm font-medium mr-2">OUT ←</div>
            
            <div className="flex-1 flex gap-2 overflow-x-auto py-2">
              {/* Queue is usually empty because it processes instantly in this architecture. */}
              {snapshot.size === 0 ? (
                <div className="w-full text-center text-neutral-500 italic text-sm">Queue is empty (All bids processed)</div>
              ) : (
                <div className="w-full text-center text-amber-400 text-sm">
                  {snapshot.size} bid(s) pending processing...
                </div>
              )}
            </div>
            
            <div className="text-neutral-500 text-sm font-medium ml-2">← IN</div>
          </div>
        </div>
        
        <div className="text-xs text-neutral-500 mt-2 p-3 bg-neutral-950 rounded">
          <div className="font-semibold text-neutral-400 mb-1">Time Complexity</div>
          <div>Enqueue: O(1)</div>
          <div>Dequeue: O(1)</div>
          <div>Peek: O(1)</div>
        </div>
      </div>
    </div>
  );
}
