'use client';

import { useState } from 'react';
import { Play, BarChart2 } from 'lucide-react';

export default function BenchmarkPanel() {
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runBenchmark = async () => {
    setLoading(true);
    setError('');
    setResults([]);

    try {
      const res = await fetch('/api/benchmark/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sizes: [100, 1000, 10000, 100000] }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Benchmark failed');
        setLoading(false);
        return;
      }

      setResults(data.results);
    } catch {
      setError('Network error running benchmark');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-8 mb-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h3 className="text-xl font-bold flex items-center gap-2">
            <BarChart2 size={20} className="text-indigo-400" /> Performance Benchmarks
          </h3>
          <p className="text-neutral-400 text-sm mt-1">
            Compare O(log n) MaxHeap vs O(n log n) Naive Array sorting for real-time bid processing
          </p>
        </div>
        <button
          onClick={runBenchmark}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 transition-colors rounded-lg font-medium text-sm"
        >
          <Play size={16} /> {loading ? 'Running...' : 'Run Benchmark'}
        </button>
      </div>

      {error && (
        <div className="mb-4 text-sm text-red-400 bg-red-950/30 px-4 py-3 rounded-lg border border-red-900/50">
          {error}
        </div>
      )}

      {results.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-neutral-400 uppercase bg-neutral-950/50 border-b border-neutral-800">
              <tr>
                <th className="px-6 py-3 font-semibold">Dataset Size</th>
                <th className="px-6 py-3 font-semibold">Approach</th>
                <th className="px-6 py-3 font-semibold text-right">Insert (ms)</th>
                <th className="px-6 py-3 font-semibold text-right">Retrieve (ms)</th>
                <th className="px-6 py-3 font-semibold text-right">Total (ms)</th>
              </tr>
            </thead>
            <tbody>
              {results.map((row, i) => (
                <tr key={i} className="border-b border-neutral-800/50 hover:bg-neutral-800/30 transition-colors">
                  <td className="px-6 py-4 font-mono">{row.size.toLocaleString()}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${
                      row.approach === 'MaxHeap' ? 'bg-emerald-950/50 text-emerald-400 border border-emerald-900/50' : 'bg-rose-950/50 text-rose-400 border border-rose-900/50'
                    }`}>
                      {row.approach}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right font-mono">{row.insertionTimeMs.toFixed(3)}</td>
                  <td className="px-6 py-4 text-right font-mono">{row.retrievalTimeMs.toFixed(3)}</td>
                  <td className={`px-6 py-4 text-right font-mono font-bold ${
                     row.approach === 'MaxHeap' ? 'text-emerald-400' : 'text-rose-400'
                  }`}>
                    {row.totalTimeMs.toFixed(3)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
