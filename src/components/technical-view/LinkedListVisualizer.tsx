'use client';

export default function LinkedListVisualizer({ snapshot }: { snapshot?: any }) {
  if (!snapshot || !snapshot.nodes) {
    return <div className="p-4 text-neutral-500 italic">No linked list data available.</div>;
  }

  const nodes = snapshot.nodes;

  return (
    <div className="p-4 bg-neutral-900 rounded-lg">
      <h3 className="font-bold text-lg mb-4 text-rose-400">LinkedList (Bid History)</h3>
      <div className="flex flex-col gap-4">
        <div>
          <h4 className="text-sm font-semibold text-neutral-400 mb-2">Sequential History</h4>
          <div className="p-4 bg-neutral-950 rounded-lg border border-neutral-800 overflow-x-auto">
            <div className="flex items-center gap-2 min-w-max">
              {nodes.length === 0 ? (
                <span className="text-neutral-500 italic text-sm">List is empty</span>
              ) : (
                nodes.map((node: any, i: number) => (
                  <div key={i} className="flex items-center">
                    <div className="flex flex-col items-center p-2 bg-neutral-800 border border-neutral-700 rounded shadow-sm min-w-[100px]">
                      <span className="text-xs text-neutral-500 mb-1">#{node.sequenceNumber}</span>
                      <span className="font-bold text-rose-400">₹{node.amount}</span>
                      <span className="text-xs text-neutral-400 truncate w-full text-center mt-1" title={node.dummyName}>
                        {node.dummyName}
                      </span>
                    </div>
                    {i < nodes.length - 1 && (
                      <div className="mx-2 text-neutral-600">→</div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
        
        <div className="text-xs text-neutral-500 mt-2 p-3 bg-neutral-950 rounded">
          <div className="font-semibold text-neutral-400 mb-1">Time Complexity</div>
          <div>Append: O(1)</div>
          <div>Prepend: O(1)</div>
          <div>Traversal: O(n)</div>
        </div>
      </div>
    </div>
  );
}
