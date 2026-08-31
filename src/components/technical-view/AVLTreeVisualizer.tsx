'use client';

export default function AVLTreeVisualizer({ snapshot }: { snapshot?: any }) {
  if (!snapshot || !snapshot.nodes) {
    return <div className="p-4 text-neutral-500 italic">No AVL Tree data available.</div>;
  }

  const nodes = snapshot.nodes; // Nodes are returned in in-order traversal (sorted by amount)

  return (
    <div className="p-4 bg-neutral-900 rounded-lg">
      <h3 className="font-bold text-lg mb-4 text-cyan-400">AVL Tree (Price Levels)</h3>
      <div className="flex flex-col gap-4">
        <div>
          <h4 className="text-sm font-semibold text-neutral-400 mb-2">In-Order Traversal (Sorted)</h4>
          <div className="p-4 bg-neutral-950 rounded-lg border border-neutral-800 max-h-[300px] overflow-y-auto">
            {nodes.length === 0 ? (
              <span className="text-neutral-500 italic text-sm">Tree is empty</span>
            ) : (
              <div className="space-y-2">
                {nodes.map((node: any, i: number) => (
                  <div key={i} className="flex justify-between items-center p-2 bg-neutral-800 border border-neutral-700 rounded text-sm">
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-cyan-400">₹{node.amount}</span>
                      <span className="text-xs text-neutral-500 bg-neutral-900 px-2 py-0.5 rounded-full">
                        {node.bidIds.length} bid(s)
                      </span>
                    </div>
                    <div className="text-xs text-neutral-500">
                      Height: {node.height}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        
        <div className="text-xs text-neutral-500 mt-2 p-3 bg-neutral-950 rounded">
          <div className="font-semibold text-neutral-400 mb-1">Time Complexity</div>
          <div>Insert: O(log n)</div>
          <div>Search: O(log n)</div>
          <div>Delete: O(log n)</div>
          <div className="mt-1 italic opacity-70">Strictly balanced: |Height(L) - Height(R)| ≤ 1</div>
        </div>
      </div>
    </div>
  );
}
