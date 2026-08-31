'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Plus, LogIn as JoinIcon, Gavel, LogOut, Clock, Users, Hash } from 'lucide-react';

interface UserInfo {
  id: string;
  realName: string;
  email: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [history, setHistory] = useState<{ hosted: any[]; participated: any[] } | null>(null);

  useEffect(() => {
    fetchUser();
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const res = await fetch('/api/auth/me/history');
      const data = await res.json();
      if (data.success) {
        setHistory(data);
      }
    } catch (e) {
      console.error('Failed to fetch history', e);
    }
  };

  const fetchUser = async () => {
    try {
      const res = await fetch('/api/auth/me');
      const data = await res.json();
      if (data.user) {
        setUser(data.user);
      } else {
        router.push('/login');
      }
    } catch {
      router.push('/login');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = async () => {
    if (!joinCode.trim()) return;
    setJoinError('');

    try {
      const res = await fetch(`/api/rooms/${joinCode.trim().toUpperCase()}/join`, {
        method: 'POST',
        credentials: 'include',
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setJoinError(data.error || 'Failed to join room.');
        return;
      }

      if (data.isHost) {
        router.push(`/auction/${joinCode.trim().toUpperCase()}/host`);
      } else {
        router.push(`/auction/${joinCode.trim().toUpperCase()}`);
      }
    } catch {
      setJoinError('Network error.');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    router.push('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center">
        <div className="animate-pulse text-neutral-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 font-sans relative overflow-hidden">
      {/* Decorative Background Elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[20%] w-[50%] h-[50%] rounded-full bg-emerald-900/10 blur-[150px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-indigo-900/20 blur-[120px]"></div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-12 relative z-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-12 backdrop-blur-sm bg-neutral-900/40 p-6 rounded-2xl border border-neutral-800/50 shadow-lg">
          <div>
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-teal-400">Welcome, {user?.realName}</h1>
            <p className="text-neutral-400 text-sm mt-1 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              {user?.email}
            </p>
          </div>
          <button onClick={handleLogout}
            className="text-neutral-400 hover:text-white transition-colors flex items-center gap-2 text-sm px-4 py-2 rounded-lg hover:bg-neutral-800/50 border border-transparent hover:border-neutral-700/50">
            <LogOut size={16} /> Sign Out
          </button>
        </div>

        {/* Action Cards */}
        <div className="grid md:grid-cols-2 gap-8 mb-12">
          {/* Create Auction */}
          <Link href="/create-auction"
            className="group relative overflow-hidden bg-gradient-to-br from-indigo-950/40 to-fuchsia-950/20 border border-indigo-900/50 rounded-2xl p-8 hover:border-indigo-500/50 transition-all duration-500 hover:shadow-[0_0_40px_rgba(79,70,229,0.2)] transform hover:-translate-y-1">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl group-hover:bg-indigo-500/20 transition-all duration-500"></div>
            <div className="flex flex-col h-full relative z-10">
              <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-indigo-500/20 to-fuchsia-500/20 flex items-center justify-center mb-6 border border-indigo-500/20 group-hover:scale-110 transition-transform duration-500">
                <Plus size={28} className="text-indigo-400" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Host an Auction</h2>
              <p className="text-neutral-400 text-sm leading-relaxed">Create a secure, real-time room to auction your items. Configure custom durations, increments, and reserve prices.</p>
            </div>
          </Link>

          {/* Join Room */}
          <div className="relative overflow-hidden backdrop-blur-xl bg-neutral-900/40 border border-neutral-800/80 rounded-2xl p-8 hover:border-emerald-900/50 transition-all duration-500 hover:shadow-[0_0_40px_rgba(16,185,129,0.1)]">
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-3xl transition-all duration-500"></div>
            <div className="flex flex-col h-full relative z-10">
              <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 flex items-center justify-center mb-6 border border-emerald-500/20">
                <JoinIcon size={24} className="text-emerald-400" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Join an Auction</h2>
              <p className="text-neutral-400 text-sm mb-6">Enter a 6-character room code to join an active session.</p>
              
              {joinError && (
                <div className="mb-4 px-4 py-3 rounded-lg bg-red-950/50 border border-red-800/50 text-red-300 text-sm animate-pulse">{joinError}</div>
              )}
              <div className="flex gap-3 mt-auto">
                <input
                  type="text"
                  placeholder="ABCDEF"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  maxLength={6}
                  className="flex-1 bg-neutral-950/50 border border-neutral-700/50 rounded-xl px-4 py-3 text-white text-center tracking-[0.3em] font-mono uppercase focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                />
                <button onClick={handleJoinRoom} disabled={!joinCode.trim()}
                  className="px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 transition-all rounded-xl font-bold shadow-[0_0_20px_rgba(16,185,129,0.2)] transform hover:-translate-y-0.5 active:translate-y-0">
                  Join Room
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* History Section */}
        {history && (history.hosted.length > 0 || history.participated.length > 0) && (
          <div className="mb-12 backdrop-blur-md bg-neutral-900/30 border border-neutral-800/50 rounded-2xl p-8">
            <h3 className="text-xl font-bold mb-6 flex items-center gap-3">
              <Clock size={24} className="text-indigo-400" /> Activity History
            </h3>
            
            <div className="space-y-8">
              {history.hosted.length > 0 && (
                <div>
                  <h4 className="font-semibold text-emerald-400 mb-4 border-b border-neutral-800 pb-2">Hosted Auctions</h4>
                  <div className="grid gap-3">
                    {history.hosted.map((room) => (
                      <div key={room.id} className="bg-neutral-950/50 p-4 rounded-xl border border-neutral-800/50 flex justify-between items-center">
                        <div>
                          <div className="font-medium text-white">{room.itemName}</div>
                          <div className="text-xs text-neutral-500 mt-1">Code: {room.roomCode} • Status: {room.status}</div>
                        </div>
                        <Link href={`/auction/${room.roomCode}/results`} className="text-xs font-medium bg-neutral-800 hover:bg-neutral-700 px-3 py-1.5 rounded-lg transition-colors">
                          View Results
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {history.participated.length > 0 && (
                <div>
                  <h4 className="font-semibold text-teal-400 mb-4 border-b border-neutral-800 pb-2">Participated Auctions</h4>
                  <div className="grid gap-3">
                    {history.participated.map((p) => (
                      <div key={p.id} className="bg-neutral-950/50 p-4 rounded-xl border border-neutral-800/50 flex justify-between items-center">
                        <div>
                          <div className="font-medium text-white">{p.room.itemName}</div>
                          <div className="text-xs text-neutral-500 mt-1">Alias: {p.dummyName} • Status: {p.room.status}</div>
                        </div>
                        <Link href={`/auction/${p.room.roomCode}/results`} className="text-xs font-medium bg-neutral-800 hover:bg-neutral-700 px-3 py-1.5 rounded-lg transition-colors">
                          View Results
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Platform Info */}
        <div className="backdrop-blur-md bg-neutral-900/30 border border-neutral-800/50 rounded-2xl p-8">
          <h3 className="text-xl font-bold mb-6 flex items-center gap-3">
            <Gavel size={24} className="text-amber-400" /> Platform Architecture
          </h3>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="flex flex-col gap-3">
              <div className="w-10 h-10 rounded-lg bg-neutral-800/50 flex items-center justify-center border border-neutral-700/50">
                <Hash size={20} className="text-indigo-400" />
              </div>
              <div>
                <div className="font-semibold text-neutral-200 text-lg">Anonymous Engine</div>
                <div className="text-neutral-500 text-sm mt-2 leading-relaxed">Your real identity is hidden behind an auto-generated cryptographic alias until settlement.</div>
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <div className="w-10 h-10 rounded-lg bg-neutral-800/50 flex items-center justify-center border border-neutral-700/50">
                <Clock size={20} className="text-fuchsia-400" />
              </div>
              <div>
                <div className="font-semibold text-neutral-200 text-lg">O(1) Data Structures</div>
                <div className="text-neutral-500 text-sm mt-2 leading-relaxed">Powered by a custom MaxHeap and AVL Tree index for millisecond state resolution, bypassing database overhead.</div>
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <div className="w-10 h-10 rounded-lg bg-neutral-800/50 flex items-center justify-center border border-neutral-700/50">
                <Users size={20} className="text-emerald-400" />
              </div>
              <div>
                <div className="font-semibold text-neutral-200 text-lg">WebSockets</div>
                <div className="text-neutral-500 text-sm mt-2 leading-relaxed">Full-duplex real-time synchronization with deterministic tiebreaking for multiple simultaneous bids.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
