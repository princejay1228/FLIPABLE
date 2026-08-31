'use client';

export default function HashTableVisualizer({ snapshot }: { snapshot?: any }) {
  if (!snapshot || !snapshot.entries) {
    return <div className="p-4 text-neutral-500 italic">No hash table data available.</div>;
  }

  const entries = snapshot.entries;

  return (
    <div className="p-4 bg-neutral-900 rounded-lg">
      <h3 className="font-bold text-lg mb-4 text-emerald-400">HashTable (Participants)</h3>
      <div className="flex flex-col gap-4">
        <div>
          <h4 className="text-sm font-semibold text-neutral-400 mb-2">Entries ({entries.length})</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[300px] overflow-y-auto">
            {entries.map((entry: any, i: number) => (
              <div key={i} className="flex items-center gap-2 p-2 bg-neutral-800 border border-neutral-700 rounded text-sm">
                <div className="font-mono text-neutral-500 text-xs w-20 truncate" title={entry.key}>
                  {entry.key.substring(0, 8)}...
                </div>
                <div className="text-neutral-600">→</div >
                <div className="font-medium text-emerald-400">{entry.dummyName}</div>
              </div>
            ))}
            {entries.length === 0 && <span className="text-neutral-500 italic text-sm">Hash table is empty</span>}
          </div>
        </div>
        
        <div className="text-xs text-neutral-500 mt-2 p-3 bg-neutral-950 rounded">
          <div className="font-semibold text-neutral-400 mb-1">Time Complexity</div>
          <div>Insert: O(1) average</div>
          <div>Lookup: O(1) average</div>
          <div>Delete: O(1) average</div>
        </div>
      </div>
    </div>
  );
}
