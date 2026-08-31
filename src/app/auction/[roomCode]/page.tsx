'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { io, Socket } from 'socket.io-client';
import { ArrowLeft, Clock, Shield, User, Trophy, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import ImageCarousel from '@/components/ImageCarousel';

export default function AuctionParticipantPage() {
  const { roomCode } = useParams();
  const router = useRouter();
  
  const [socket, setSocket] = useState<Socket | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Participant State
  const [dummyName, setDummyName] = useState('');
  const [participantId, setParticipantId] = useState('');
  
  // Auction State
  const [state, setState] = useState<any>(null);
  const [bids, setBids] = useState<any[]>([]);
  const [bidAmount, setBidAmount] = useState('');
  const [bidError, setBidError] = useState('');
  
  // Ref for timer
  const remainingSecondsRef = useRef<number | null>(null);
  const [displaySeconds, setDisplaySeconds] = useState<number | null>(null);

  useEffect(() => {
    let activeSocket: Socket | null = null;
    let isMounted = true;

    // 1. Check authentication and join room via REST API first
    const init = async () => {
      try {
        const res = await fetch(`/api/rooms/${roomCode}/join`, { method: 'POST' });
        const data = await res.json();
        
        if (!isMounted) return;

        if (!res.ok || !data.success) {
          setError(data.error || 'Failed to join room.');
          setLoading(false);
          return;
        }

        setDummyName(data.dummyName);
        setParticipantId(data.participantId);
        
        // 2. Initialize Socket.IO with token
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
          setError('Network error connecting to room.');
          setLoading(false);
        }
      }
    };

    init();
    
    return () => {
      isMounted = false;
      if (activeSocket) {
        activeSocket.disconnect();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomCode]);

  // Handle local countdown timer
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

    s.on('room_joined', (data) => {
      setLoading(false);
    });

    s.on('auction:state', (newState) => {
      setState(newState);
      if (newState.remainingSeconds !== undefined) {
        remainingSecondsRef.current = newState.remainingSeconds;
        setDisplaySeconds(newState.remainingSeconds);
      }
      
      // Auto redirect if settled
      if (newState.status === 'SETTLED') {
        router.push(`/auction/${roomCode}/results`);
      }
    });
    
    s.on('auction:settled', () => {
      router.push(`/auction/${roomCode}/results`);
    });

    s.on('bid:new', (bid) => {
      setBids((prev) => [bid, ...prev]);
    });

    s.on('bid:accepted', (bid) => {
      setBidAmount('');
      setBidError('');
    });

    s.on('bid:rejected', (data) => {
      setBidError(data.reason);
    });

    s.on('error_message', (data) => {
      setError(data.error);
    });
  };

  const handleBidSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!socket || !bidAmount) return;
    
    const amount = Number(bidAmount);
    if (isNaN(amount) || amount <= 0) {
      setBidError('Invalid bid amount.');
      return;
    }

    setBidError('');
    socket.emit('submit_bid', { roomCode, amount });
  };

  const formatTime = (seconds: number | null) => {
    if (seconds === null) return '--:--';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center">
        <div className="animate-pulse text-neutral-500">Connecting to secure room...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center px-4">
        <div className="text-red-400 mb-4 text-center">{error}</div>
        <Link href="/dashboard" className="text-indigo-400 hover:text-indigo-300">Return to Dashboard</Link>
      </div>
    );
  }

  const isLive = state?.status === 'LIVE';
  const currentHighest = state?.currentHighestBid || state?.startingPrice || 0;
  const minNextBid = state?.currentHighestBid 
    ? state.currentHighestBid + (state.minIncrement || 0)
    : currentHighest;

  const allImages = Array.from(new Set([state?.imageUrl, ...(state?.imageUrls || [])].filter(Boolean)));

  return (
    <div className="min-h-screen bg-neutral-950 text-white font-sans flex flex-col relative overflow-hidden">
      {/* Decorative Background */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[10%] w-[50%] h-[50%] rounded-full bg-indigo-900/10 blur-[150px]"></div>
        <div className="absolute bottom-[-10%] right-[10%] w-[40%] h-[40%] rounded-full bg-emerald-900/10 blur-[120px]"></div>
      </div>
      
      {/* Header */}
      <header className="bg-neutral-900/80 backdrop-blur-md border-b border-neutral-800 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="text-neutral-400 hover:text-white transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="font-semibold text-lg">{state?.itemName || 'Auction Room'}</h1>
            <div className="flex items-center gap-2 text-xs text-neutral-500">
              <span className="uppercase tracking-wider">Room: {roomCode}</span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Shield size={12} className="text-emerald-500" /> Secure Connection
              </span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-6">
          <div className="text-right">
            <div className="text-xs text-neutral-500 uppercase tracking-wider mb-1">Your Identity</div>
            <div className="flex items-center justify-end gap-2 text-indigo-400 font-medium bg-indigo-950/30 px-3 py-1 rounded-full border border-indigo-900/50">
              <User size={14} /> {dummyName}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Status & Item */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Status Banner */}
          <div className={`rounded-xl p-6 flex items-center justify-between border ${
            state?.status === 'WAITING' ? 'bg-amber-950/20 border-amber-900/50 text-amber-500' :
            state?.status === 'LIVE' ? 'bg-emerald-950/20 border-emerald-900/50 text-emerald-500 shadow-[0_0_30px_rgba(16,185,129,0.1)]' :
            state?.status === 'PAUSED' ? 'bg-amber-950/20 border-amber-900/50 text-amber-500' :
            'bg-neutral-900 border-neutral-800 text-neutral-400'
          }`}>
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${
                state?.status === 'WAITING' ? 'bg-amber-500' :
                state?.status === 'LIVE' ? 'bg-emerald-500 animate-pulse' :
                state?.status === 'PAUSED' ? 'bg-amber-500' :
                'bg-neutral-600'
              }`} />
              <span className="font-semibold tracking-wide">{state?.status}</span>
            </div>
            
            <div className="flex items-center gap-2 font-mono text-2xl font-bold">
              <Clock size={24} /> {formatTime(displaySeconds)}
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
                  <div className="text-sm text-indigo-400 font-medium mb-2 uppercase tracking-widest">{state?.category}</div>
                  <h2 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-neutral-400">{state?.itemName}</h2>
                </div>
              </div>
              <p className="text-neutral-300 leading-relaxed max-w-2xl text-lg">
                {state?.description}
              </p>
            </div>
          </div>

          {/* Bid Controls */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div>
                <div className="text-neutral-500 text-sm mb-2 uppercase tracking-wider">Current Highest Bid</div>
                <div className="text-5xl font-bold font-mono tracking-tight text-white mb-2">
                  ₹{currentHighest.toLocaleString()}
                </div>
                {state?.highestBidderDummyName ? (
                  <div className="flex items-center gap-2 text-emerald-400 text-sm bg-emerald-950/30 w-fit px-3 py-1 rounded-full border border-emerald-900/50">
                    <Trophy size={14} /> Winning: {state.highestBidderDummyName}
                  </div>
                ) : (
                  <div className="text-neutral-500 text-sm">No bids yet</div>
                )}
              </div>

              <div>
                <form onSubmit={handleBidSubmit} className="space-y-4">
                  <div>
                    <label className="flex justify-between text-sm text-neutral-400 mb-2">
                      <span>Your Bid Amount</span>
                      <span className="text-indigo-400">Min: ₹{minNextBid.toLocaleString()}</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500 font-mono text-xl">₹</span>
                      <input
                        type="number"
                        value={bidAmount}
                        onChange={(e) => setBidAmount(e.target.value)}
                        disabled={!isLive}
                        min={minNextBid}
                        step={state?.minIncrement || 1}
                        className="w-full bg-neutral-950 border border-neutral-800 rounded-xl py-4 pl-10 pr-4 text-2xl font-mono text-white focus:outline-none focus:border-indigo-500 transition-colors disabled:opacity-50"
                        placeholder={minNextBid.toString()}
                      />
                    </div>
                  </div>
                  
                  {bidError && (
                    <div className="text-red-400 text-sm bg-red-950/30 px-4 py-2 rounded-lg border border-red-900/50">
                      {bidError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={!isLive || !bidAmount || Number(bidAmount) < minNextBid}
                    className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-neutral-800 disabled:text-neutral-500 transition-colors rounded-xl font-bold text-lg shadow-[0_0_30px_rgba(79,70,229,0.2)] disabled:shadow-none"
                  >
                    Place Bid
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Feed */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl flex flex-col overflow-hidden h-[600px] lg:h-auto">
          <div className="px-6 py-4 border-b border-neutral-800 bg-neutral-900/50 flex items-center justify-between">
            <h3 className="font-semibold flex items-center gap-2">
              <TrendingUp size={18} className="text-indigo-400" /> Live Feed
            </h3>
            <span className="text-xs bg-neutral-800 text-neutral-400 px-2 py-1 rounded-full">
              {bids.length} / {state?.totalBids || 0} bids
            </span>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {bids.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-neutral-500 text-sm italic">
                No activity yet.
              </div>
            ) : (
              bids.map((bid, i) => (
                <div key={bid.bidId} className="bg-neutral-950 border border-neutral-800 rounded-lg p-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                      <span className={`font-medium ${bid.dummyName === dummyName ? 'text-indigo-400' : 'text-neutral-300'}`}>
                        {bid.dummyName} {bid.dummyName === dummyName && '(You)'}
                      </span>
                    </div>
                    <span className="text-xs text-neutral-600 font-mono">
                      #{bid.sequenceNumber}
                    </span>
                  </div>
                  <div className="text-2xl font-bold font-mono text-white">
                    ₹{bid.amount.toLocaleString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </main>
    </div>
  );
}
