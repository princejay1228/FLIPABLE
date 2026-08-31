'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { io, Socket } from 'socket.io-client';
import { ArrowLeft, Play, Pause, Square, Users, Activity, Clock } from 'lucide-react';
import Link from 'next/link';
import ImageCarousel from '@/components/ImageCarousel';

export default function HostDashboardPage() {
  const { roomCode } = useParams();
  const router = useRouter();
  
  const [socket, setSocket] = useState<Socket | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [state, setState] = useState<any>(null);
  const [bids, setBids] = useState<any[]>([]);
  
  const remainingSecondsRef = useRef<number | null>(null);
  const [displaySeconds, setDisplaySeconds] = useState<number | null>(null);

  useEffect(() => {
    let activeSocket: Socket | null = null;
    let isMounted = true;

    const init = async () => {
      try {
        const res = await fetch(`/api/rooms/${roomCode}/join`, { method: 'POST', credentials: 'include' });
        const data = await res.json();
        
        if (!isMounted) return;

        if (!res.ok || !data.success) {
          setError(data.error || 'Failed to join room.');
          setLoading(false);
          return;
        }

        if (!data.isHost) {
          setError('You are not the host of this room.');
          setLoading(false);
          return;
        }
        
        const token = sessionStorage.getItem('authToken');
        const newSocket = io(window.location.origin, {
          auth: { token },
        });

        if (!isMounted) {
          newSocket.disconnect();
          return;
        }

        activeSocket = newSocket;
        setupSocketListeners(newSocket);
        setSocket(newSocket);
      } catch {
        if (isMounted) {
          setError('Network error.');
          setLoading(false);
        }
      }
    };

    init();
    
    return () => {
      isMounted = false;
      if (activeSocket) activeSocket.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomCode]);

  useEffect(() => {
    if (state?.status !== 'LIVE' || remainingSecondsRef.current === null) {
      return;
    }
    
    const interval = setInterval(() => {
      if (remainingSecondsRef.current !== null && remainingSecondsRef.current > 0) {
        remainingSecondsRef.current -= 1;
        setDisplaySeconds(remainingSecondsRef.current);
      }
    }, 1000);
    
    return () => clearInterval(interval);
  }, [state?.status]);

  const setupSocketListeners = (s: Socket) => {
    s.on('connect', () => {
      s.emit('join_room', { roomCode });
    });

    s.on('room_joined', () => {
      setLoading(false);
    });

    s.on('auction:state', (newState) => {
      setState(newState);
      if (newState.remainingSeconds !== undefined) {
        remainingSecondsRef.current = newState.remainingSeconds;
        setDisplaySeconds(newState.remainingSeconds);
      }
    });

    s.on('auction:settled', () => {
      router.push(`/auction/${roomCode}/results`);
    });

    s.on('bid:new', (bid) => {
      setBids((prev) => [bid, ...prev]);
    });

    s.on('error_message', (data) => {
      alert(data.error);
    });
  };

  const handleStart = () => socket?.emit('start_auction', { roomCode });
  const handlePause = () => socket?.emit('pause_auction', { roomCode });
  const handleResume = () => socket?.emit('resume_auction', { roomCode });
  const handleEnd = () => socket?.emit('end_auction', { roomCode });

  const formatTime = (seconds: number | null) => {
    if (seconds === null) return '--:--';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (loading) return <div className="min-h-screen bg-neutral-950 flex items-center justify-center text-neutral-500">Connecting as host...</div>;
  if (error) return <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center text-red-400 px-4 text-center">{error}<br/><br/><Link href="/dashboard" className="text-indigo-400">Return to Dashboard</Link></div>;

  const allImages = Array.from(new Set([state?.imageUrl, ...(state?.imageUrls || [])].filter(Boolean)));

  return (
    <div className="min-h-screen bg-neutral-950 text-white font-sans flex flex-col relative overflow-hidden">
      {/* Decorative Background */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
        <div className="absolute top-[-20%] right-[10%] w-[50%] h-[50%] rounded-full bg-fuchsia-900/10 blur-[150px]"></div>
        <div className="absolute bottom-[-10%] left-[10%] w-[40%] h-[40%] rounded-full bg-indigo-900/10 blur-[120px]"></div>
      </div>

      <header className="bg-neutral-900/80 backdrop-blur-md border-b border-neutral-800 px-6 py-4 flex items-center justify-between relative z-10">
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="text-neutral-400 hover:text-white transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="font-semibold text-lg text-emerald-400">Host Dashboard</h1>
            <div className="text-xs text-neutral-500 uppercase tracking-wider">{state?.itemName} • Room: {roomCode}</div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full p-6 grid grid-cols-1 lg:grid-cols-3 gap-6 relative z-10">
        
        {/* Left Column: Controls & Stats */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Controls */}
          <div className="backdrop-blur-xl bg-neutral-900/60 border border-neutral-800/80 rounded-2xl p-8 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
              <div className="flex items-center gap-4">
                <div className={`px-4 py-1.5 rounded-full text-sm font-semibold uppercase tracking-wider ${
                  state?.status === 'WAITING' ? 'bg-amber-950/50 text-amber-500 border border-amber-900/50' :
                  state?.status === 'LIVE' ? 'bg-emerald-950/50 text-emerald-500 border border-emerald-900/50 animate-pulse' :
                  state?.status === 'PAUSED' ? 'bg-amber-950/50 text-amber-500 border border-amber-900/50' :
                  'bg-neutral-800 text-neutral-400 border border-neutral-700'
                }`}>
                  {state?.status}
                </div>
                <div className="flex items-center gap-2 font-mono text-3xl font-bold text-white">
                  <Clock size={28} className="text-neutral-500" /> {formatTime(displaySeconds)}
                </div>
              </div>

              <div className="flex gap-3">
                {state?.status === 'WAITING' && (
                  <button onClick={handleStart} className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all rounded-xl font-bold">
                    <Play size={18} /> Start Auction
                  </button>
                )}
                {state?.status === 'LIVE' && (
                  <button onClick={handlePause} className="flex items-center gap-2 px-6 py-3 bg-amber-600 hover:bg-amber-500 transition-colors rounded-xl font-bold">
                    <Pause size={18} /> Pause
                  </button>
                )}
                {state?.status === 'PAUSED' && (
                  <button onClick={handleResume} className="flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-500 transition-colors rounded-xl font-bold">
                    <Play size={18} /> Resume
                  </button>
                )}
                {(state?.status === 'LIVE' || state?.status === 'PAUSED') && (
                  <button onClick={handleEnd} className="flex items-center gap-2 px-6 py-3 bg-red-600 hover:bg-red-500 transition-colors rounded-xl font-bold">
                    <Square size={18} /> End Early
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-neutral-950/50 border border-neutral-700/50 rounded-xl p-6">
                <div className="text-neutral-500 text-sm uppercase tracking-wider mb-2">Highest Bid</div>
                <div className="text-4xl font-mono font-bold text-white mb-2">
                  ₹{(state?.currentHighestBid || state?.startingPrice || 0).toLocaleString()}
                </div>
                <div className="text-indigo-400 text-sm">Leader: {state?.highestBidderDummyName || 'None'}</div>
              </div>
              
              <div className="bg-neutral-950/50 border border-neutral-700/50 rounded-xl p-6 flex flex-col justify-center">
                <div className="flex justify-between items-center mb-4">
                  <div className="text-neutral-500 text-sm uppercase tracking-wider flex items-center gap-2">
                    <Users size={16} /> Participants
                  </div>
                  <div className="text-2xl font-bold">{state?.participantCount || 0}</div>
                </div>
                <div className="flex justify-between items-center">
                  <div className="text-neutral-500 text-sm uppercase tracking-wider flex items-center gap-2">
                    <Activity size={16} /> Total Bids
                  </div>
                  <div className="text-2xl font-bold">{state?.totalBids || 0}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Item Details */}
          <div className="backdrop-blur-xl bg-neutral-900/60 border border-neutral-800/80 rounded-2xl overflow-hidden shadow-xl flex flex-col md:flex-row relative">
            {allImages.length > 0 && (
              <div className="md:w-1/3 bg-neutral-800 relative min-h-[200px]">
                <ImageCarousel imageUrls={allImages} altText={state?.itemName || 'Item'} />
              </div>
            )}
            <div className={`p-8 ${allImages.length > 0 ? 'md:w-2/3' : 'w-full'} relative z-10`}>
              <div className="flex justify-between items-start mb-6">
                <div>
                  <div className="text-sm text-fuchsia-400 font-medium mb-2 uppercase tracking-widest">{state?.category}</div>
                  <h2 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-neutral-400">{state?.itemName}</h2>
                </div>
              </div>
              <p className="text-neutral-300 leading-relaxed max-w-2xl text-lg">
                {state?.description}
              </p>
            </div>
          </div>
          
        </div>

        {/* Right Column: Feed */}
        <div className="backdrop-blur-xl bg-neutral-900/60 border border-neutral-800/80 rounded-2xl flex flex-col overflow-hidden h-[600px] lg:h-auto shadow-xl">
          <div className="px-6 py-4 border-b border-neutral-800/80 bg-neutral-900/40">
            <h3 className="font-semibold flex items-center gap-2">
              <Activity size={18} className="text-fuchsia-400" /> Auction Feed
            </h3>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {bids.length === 0 ? (
              <div className="h-full flex items-center justify-center text-neutral-500 text-sm italic">
                Waiting for bids...
              </div>
            ) : (
              bids.map((bid, i) => (
                <div key={bid.bidId} className="bg-neutral-950/50 border border-neutral-700/50 rounded-lg p-3 text-sm">
                  <div className="flex justify-between text-neutral-400 mb-1">
                    <span>{bid.dummyName}</span>
                    <span className="font-mono text-xs">#{bid.sequenceNumber}</span>
                  </div>
                  <div className="font-mono font-bold text-lg text-white">₹{bid.amount.toLocaleString()}</div>
                </div>
              ))
            )}
          </div>
        </div>

      </main>
    </div>
  );
}
