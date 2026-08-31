'use client';

import BenchmarkPanel from '@/components/technical-view/BenchmarkPanel';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function BenchmarkPage() {
  return (
    <div className="min-h-screen bg-neutral-950 text-white font-sans p-6">
      <div className="max-w-4xl mx-auto">
        <header className="mb-8 flex items-center gap-4">
          <Link href="/dashboard" className="text-neutral-400 hover:text-white transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <h1 className="text-2xl font-bold">Technical Benchmarks</h1>
        </header>

        <BenchmarkPanel />
      </div>
    </div>
  );
}
