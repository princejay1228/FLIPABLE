'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Trophy, Users, Clock, Hash, Shield, Database } from 'lucide-react';
import Link from 'next/link';

export default function ResultsPage() {
  const { roomCode } = useParams();
  const router = useRouter();
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [results, setResults] = useState<any>(null);
  const [hostReveal, setHostReveal] = useState<any>(null);
  const [revealError, setRevealError] = useState('');
  
  const [showTechnical, setShowTechnical] = useState(false);
  const [snapshots, setSnapshots] = useState<any>({});

  useEffect(() => {
    fetchResults();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomCode]);

  const fetchResults = async () => {
    try {
      const res = await fetch(`/api/rooms/${roomCode}/results`);
      const data = await res.json();
      
      if (!res.ok) {
        setError(data.error || 'Failed to load results.');
        setLoading(false);
        return;
      }
      
      setResults(data);
      setLoading(false);
    } catch {
      setError('Network error.');
      setLoading(false);
    }
  };

  const handleReveal = async () => {
    try {
      const res = await fetch(`/api/rooms/${roomCode}/reveal`);
      const data = await res.json();
      
      if (!res.ok) {
        setRevealError(data.error || 'Failed to reveal winner.');
        return;
      }
      
      setHostReveal(data);
    } catch {
      setRevealError('Network error during reveal.');
    }
  };

  const loadSnapshots = async () => {
    if (showTechnical) {
      setShowTechnical(false);
      return;
    }
    
    setShowTechnical(true);
    
    // Attempt to load snapshots from memory (only works if engine still has room)
    try {
      const structs = ['heap', 'hashtable', 'queue', 'linkedlist', 'avltree'];
      const results: Record<string, any> = {};
      
      for (const s of structs) {
        const res = await fetch(`/api/rooms/${roomCode}/technical/${s}`);
        if (res.ok) {
          results[s] = await res.json();
        }
      }
      
      setSnapshots(results);
    } catch {
      // It's okay if snapshots fail (e.g., server restarted and memory cleared)
    }
  };

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m ${s}s`;
  };

  if (loading) return <div className="min-h-screen bg-neutral-950 flex items-center justify-center text-neutral-500">Loading results...</div>;
  if (error) return <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center text-red-400 px-4 text-center">{error}<br/><br/><Link href="/dashboard" className="text-indigo-400">Return to Dashboard</Link></div>;

  return (
    <div className="min-h-screen bg-neutral-950 text-white font-sans flex flex-col">
      <header className="bg-neutral-900 border-b border-neutral-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="text-neutral-400 hover:text-white transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="font-semibold text-lg">Auction Results</h1>
            <div className="text-xs text-neutral-500 uppercase tracking-wider">{results.itemName} • Room: {roomCode}</div>
          </div>
        </div>
        
        <button 
          onClick={loadSnapshots}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            showTechnical 
              ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-900/50' 
              : 'bg-neutral-800 text-neutral-400 hover:text-white border border-neutral-700'
          }`}
        >
          <Database size={16} /> Technical View
        </button>
      </header>

      <main className="flex-1 max-w-4xl mx-auto w-full p-6 space-y-8">
        
        {/* Settlement Banner */}
        <div className={`rounded-2xl p-10 text-center border ${
          results.status === 'SOLD' 
            ? 'bg-gradient-to-b from-emerald-950/40 to-neutral-900 border-emerald-900/50'
            : 'bg-gradient-to-b from-neutral-900/80 to-neutral-900 border-neutral-800'
        }`}>
          {results.status === 'SOLD' ? (
            <>
              <div className="mx-auto w-16 h-16 bg-emerald-900/50 rounded-full flex items-center justify-center mb-6 border border-emerald-500/30">
                <Trophy size={32} className="text-emerald-400" />
              </div>
              <h2 className="text-4xl font-bold mb-2">Item Sold!</h2>
              <p className="text-neutral-400 mb-8">The auction concluded successfully.</p>
              
              <div className="inline-block bg-neutral-950 border border-neutral-800 rounded-xl p-6 px-12 shadow-[0_0_50px_rgba(16,185,129,0.05)]">
                <div className="text-neutral-500 text-sm uppercase tracking-wider mb-2">Winning Bid</div>
                <div className="text-5xl font-mono font-bold text-white mb-4">
                  ₹{results.winningAmount.toLocaleString()}
                </div>
                <div className="flex items-center justify-center gap-2 text-indigo-400 font-medium">
                  <UserIcon /> {results.winnerDummyName}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="mx-auto w-16 h-16 bg-neutral-800 rounded-full flex items-center justify-center mb-6">
                <Shield size={32} className="text-neutral-500" />
              </div>
              <h2 className="text-4xl font-bold mb-2">No Sale</h2>
              <p className="text-neutral-400">The auction ended without meeting the reserve price or received no bids.</p>
            </>
          )}
        </div>

        {/* Analytics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 flex flex-col items-center justify-center text-center">
            <Users size={24} className="text-neutral-500 mb-3" />
            <div className="text-3xl font-bold mb-1">{results.totalParticipants}</div>
            <div className="text-neutral-500 text-sm uppercase tracking-wider">Participants</div>
          </div>
          
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 flex flex-col items-center justify-center text-center">
            <Hash size={24} className="text-neutral-500 mb-3" />
            <div className="text-3xl font-bold mb-1">{results.totalBids}</div>
            <div className="text-neutral-500 text-sm uppercase tracking-wider">Total Bids</div>
          </div>
          
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 flex flex-col items-center justify-center text-center">
            <Clock size={24} className="text-neutral-500 mb-3" />
            <div className="text-3xl font-bold mb-1">{formatDuration(results.durationSeconds)}</div>
            <div className="text-neutral-500 text-sm uppercase tracking-wider">Duration</div>
          </div>
        </div>

        {/* Host Reveal Section */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-8">
          <div className="flex items-center gap-3 mb-6">
            <Shield size={20} className="text-amber-500" />
            <h3 className="text-xl font-bold">Host Controls</h3>
          </div>
          
          <p className="text-neutral-400 mb-6 text-sm">
            Only the auction host can reveal the true identity of the winning bidder. This information is cryptographically protected and never sent to other participants.
          </p>
          
          {hostReveal ? (
            <div className="bg-amber-950/20 border border-amber-900/50 rounded-lg p-6 animate-in fade-in zoom-in-95 duration-300">
              <h4 className="text-amber-500 font-semibold mb-4 uppercase tracking-wider text-sm">Verified Winner Identity</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <div className="text-neutral-500 text-xs uppercase tracking-wider mb-1">Real Name</div>
                  <div className="font-medium text-lg">{hostReveal.realName}</div>
                </div>
                <div>
                  <div className="text-neutral-500 text-xs uppercase tracking-wider mb-1">Dummy Alias</div>
                  <div className="font-medium text-lg text-indigo-400">{hostReveal.dummyName}</div>
                </div>
                <div>
                  <div className="text-neutral-500 text-xs uppercase tracking-wider mb-1">Email</div>
                  <div className="font-medium">{hostReveal.email}</div>
                </div>
                <div>
                  <div className="text-neutral-500 text-xs uppercase tracking-wider mb-1">Phone</div>
                  <div className="font-medium">{hostReveal.phone || 'Not provided'}</div>
                </div>
              </div>
            </div>
          ) : (
            <div>
              {revealError && (
                <div className="mb-4 text-sm text-red-400 bg-red-950/30 px-4 py-2 rounded-lg border border-red-900/50">
                  {revealError}
                </div>
              )}
              <button 
                onClick={handleReveal}
                disabled={results.status !== 'SOLD'}
                className="px-6 py-3 bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors rounded-lg font-medium"
              >
                Reveal Winner Identity
              </button>
            </div>
          )}
        </div>

        {/* Technical Snapshot View */}
        {showTechnical && (
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-8 animate-in fade-in slide-in-from-top-4 duration-300">
            <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
              <Database size={20} className="text-indigo-400" /> End-of-Auction DSA Snapshots
            </h3>
            
            {!snapshots.heap && (
              <p className="text-neutral-500 italic text-sm">
                Snapshots unavailable. The auction engine memory may have been cleared.
              </p>
            )}
            
            {snapshots.heap && (
              <div className="space-y-8">
                {/* MaxHeap */}
                <div>
                  <h4 className="font-semibold text-neutral-300 mb-3 border-b border-neutral-800 pb-2">MaxHeap (Final State)</h4>
                  <div className="bg-neutral-950 rounded-lg p-4 font-mono text-xs overflow-x-auto">
                    {snapshots.heap.array.length === 0 ? 'Empty' : 
                      snapshots.heap.array.map((b: any, i: number) => (
                        <div key={i} className="mb-1">
                          <span className="text-neutral-500">[{i}]</span>{' '}
                          <span className="text-emerald-400">₹{b.amount}</span>{' '}
                          <span className="text-indigo-400">{b.dummyName}</span>{' '}
                          <span className="text-neutral-600">#{b.sequenceNumber}</span>
                        </div>
                      ))
                    }
                  </div>
                </div>
                
                {/* HashTable */}
                <div>
                  <h4 className="font-semibold text-neutral-300 mb-3 border-b border-neutral-800 pb-2">HashTable (Participants)</h4>
                  <div className="bg-neutral-950 rounded-lg p-4 font-mono text-xs overflow-x-auto">
                    {snapshots.hashtable.entries.length === 0 ? 'Empty' : 
                      snapshots.hashtable.entries.map((e: any, i: number) => (
                        <div key={i} className="mb-1">
                          <span className="text-neutral-500">key:</span> {e.key.substring(0, 8)}...{' '}
                          <span className="text-neutral-500">→</span>{' '}
                          <span className="text-indigo-400">{e.dummyName}</span>
                        </div>
                      ))
                    }
                  </div>
                </div>
                
                {/* LinkedList */}
                <div>
                  <h4 className="font-semibold text-neutral-300 mb-3 border-b border-neutral-800 pb-2">LinkedList (Bid History)</h4>
                  <div className="bg-neutral-950 rounded-lg p-4 font-mono text-xs overflow-x-auto">
                    {snapshots.linkedlist.nodes.length === 0 ? 'Empty' : 
                      snapshots.linkedlist.nodes.map((n: any, i: number) => (
                        <span key={i}>
                          <span className="bg-neutral-900 px-2 py-1 rounded">
                            ₹{n.amount} <span className="text-neutral-500">#{n.sequenceNumber}</span>
                          </span>
                          {i < snapshots.linkedlist.nodes.length - 1 && <span className="text-neutral-600 mx-2">→</span>}
                        </span>
                      ))
                    }
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

      </main>
    </div>
  );
}

// Simple user icon component
function UserIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}
