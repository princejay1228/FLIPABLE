import Link from 'next/link';
import { ArrowRight, Shield, Zap, Lock, Activity } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-neutral-950 text-white font-sans selection:bg-indigo-500/30">
      <div className="max-w-6xl mx-auto px-6 py-12 md:py-24">
        {/* Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-24 gap-6">
          <div>
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-2">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">
                Real-Time
              </span>{' '}
              Anonymous Auction
            </h1>
            <p className="text-neutral-400 text-lg max-w-2xl mt-4">
              A high-performance, low-latency matching engine powered by custom data structures (MaxHeap, AVL Tree, Chained Hash Tables). Built for privacy and scale.
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
            <Link 
              href="/create-auction" 
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 transition-colors rounded-lg font-medium flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(79,70,229,0.3)]"
            >
              Create Room <ArrowRight size={18} />
            </Link>
            <Link 
              href="/auction" 
              className="px-6 py-3 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 transition-colors rounded-lg font-medium flex items-center justify-center gap-2"
            >
              Join Room
            </Link>
          </div>
        </header>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-8 mb-24">
          <div className="bg-neutral-900/50 border border-neutral-800 p-8 rounded-2xl hover:border-indigo-500/30 transition-colors">
            <div className="bg-indigo-500/10 w-12 h-12 rounded-lg flex items-center justify-center mb-6 text-indigo-400">
              <Shield size={24} />
            </div>
            <h3 className="text-xl font-semibold mb-3">Absolute Privacy</h3>
            <p className="text-neutral-400 leading-relaxed">
              Participants receive ephemeral dummy names (e.g., "Brave Falcon"). Real identities are cryptographically hidden and only revealed to the host if they win.
            </p>
          </div>

          <div className="bg-neutral-900/50 border border-neutral-800 p-8 rounded-2xl hover:border-cyan-500/30 transition-colors">
            <div className="bg-cyan-500/10 w-12 h-12 rounded-lg flex items-center justify-center mb-6 text-cyan-400">
              <Zap size={24} />
            </div>
            <h3 className="text-xl font-semibold mb-3">O(1) & O(log n) Engine</h3>
            <p className="text-neutral-400 leading-relaxed">
              No slow SQL queries on the hot path. Bids are processed instantly through in-memory MaxHeaps and AVL Trees for sub-millisecond settlement.
            </p>
          </div>

          <div className="bg-neutral-900/50 border border-neutral-800 p-8 rounded-2xl hover:border-purple-500/30 transition-colors">
            <div className="bg-purple-500/10 w-12 h-12 rounded-lg flex items-center justify-center mb-6 text-purple-400">
              <Activity size={24} />
            </div>
            <h3 className="text-xl font-semibold mb-3">Real-Time Sync</h3>
            <p className="text-neutral-400 leading-relaxed">
              WebSockets broadcast sanitized state changes globally within milliseconds. No polling, no desync.
            </p>
          </div>
        </div>

        {/* How it works */}
        <div className="border-t border-neutral-800 pt-16">
          <h2 className="text-3xl font-bold mb-12 text-center">How it works</h2>
          
          <div className="flex flex-col md:flex-row gap-8 relative">
            <div className="hidden md:block absolute top-1/2 left-0 w-full h-0.5 bg-neutral-800 -z-10 -translate-y-1/2"></div>
            
            {[
              { step: '01', title: 'Host Creates', desc: 'Host configures starting price, increment, and reserve.' },
              { step: '02', title: 'Bidders Join', desc: 'Users join via code. Assigned anonymous dummy names.' },
              { step: '03', title: 'Live Action', desc: 'Bids flow through the custom matching engine in real-time.' },
              { step: '04', title: 'Settlement', desc: 'Engine resolves the winner. Identity revealed to host only.' },
            ].map((s, i) => (
              <div key={i} className="flex-1 bg-neutral-950 border border-neutral-800 p-6 rounded-xl relative">
                <div className="text-xs font-bold text-indigo-400 mb-2 tracking-wider">STEP {s.step}</div>
                <h4 className="text-lg font-semibold mb-2">{s.title}</h4>
                <p className="text-neutral-500 text-sm">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
