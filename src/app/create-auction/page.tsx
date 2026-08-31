'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Plus, Image as ImageIcon } from 'lucide-react';
import Link from 'next/link';

export default function CreateAuctionPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    itemName: '',
    description: '',
    category: 'General',
    imageUrls: [''],
    quantity: 1,
    startingPrice: 100,
    minIncrement: 10,
    reservePrice: 0,
    durationSeconds: 120,
    maxParticipants: 0,
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const value = e.target.type === 'number' ? Number(e.target.value) : e.target.value;
    setForm({ ...form, [e.target.name]: value });
  };

  const handleImageUrlChange = (index: number, value: string) => {
    const newImageUrls = [...form.imageUrls];
    newImageUrls[index] = value;
    setForm({ ...form, imageUrls: newImageUrls });
  };

  const addImageUrl = () => {
    setForm({ ...form, imageUrls: [...form.imageUrls, ''] });
  };

  const handleCreate = async () => {
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          ...form,
          imageUrl: form.imageUrls[0] || null,
          imageUrls: form.imageUrls.filter(url => url.trim() !== ''),
          reservePrice: form.reservePrice || null,
          maxParticipants: form.maxParticipants || null,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || 'Failed to create room.');
        setLoading(false);
        return;
      }

      router.push(`/auction/${data.roomCode}/host`);
    } catch {
      setError('Network error. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 font-sans relative overflow-hidden flex items-center justify-center py-12">
      {/* Decorative Background Elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-indigo-900/20 blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-fuchsia-900/20 blur-[120px]"></div>
      </div>

      <div className="max-w-2xl w-full mx-auto px-6 relative z-10">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-neutral-400 hover:text-white mb-8 transition-colors">
          <ArrowLeft size={16} /> Back to Dashboard
        </Link>

        <div className="backdrop-blur-xl bg-neutral-900/60 border border-neutral-800/80 rounded-2xl p-8 shadow-2xl">
          <div className="mb-8 text-center">
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-fuchsia-400 mb-2">Create Auction Room</h1>
            <p className="text-neutral-400">Configure your parameters and launch your live session.</p>
          </div>

          {error && (
            <div className="mb-6 px-4 py-3 rounded-lg bg-red-950/50 border border-red-800/50 text-red-300 text-sm animate-pulse">{error}</div>
          )}

          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-1.5">Item Name *</label>
              <input type="text" name="itemName" value={form.itemName} onChange={handleChange} required
                className="w-full bg-neutral-950/50 border border-neutral-700/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                placeholder="e.g., Vintage Camera" />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-1.5">Description *</label>
              <textarea name="description" value={form.description} onChange={handleChange} required rows={3}
                className="w-full bg-neutral-950/50 border border-neutral-700/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all resize-none"
                placeholder="Describe the item being auctioned..." />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-1.5">Images (Optional)</label>
              <div className="space-y-3">
                {form.imageUrls.map((url, index) => (
                  <div key={index} className="relative flex items-center gap-2">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <ImageIcon size={18} className="text-neutral-500" />
                    </div>
                    <input type="url" value={url} onChange={(e) => handleImageUrlChange(index, e.target.value)}
                      className="w-full bg-neutral-950/50 border border-neutral-700/50 rounded-xl pl-11 pr-4 py-3 text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                      placeholder="https://example.com/image.jpg" />
                  </div>
                ))}
                <button type="button" onClick={addImageUrl} className="text-sm text-indigo-400 hover:text-indigo-300 flex items-center gap-1 font-medium transition-colors">
                  <Plus size={16} /> Add another image
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">Category</label>
                <select name="category" value={form.category} onChange={handleChange}
                  className="w-full bg-neutral-950/50 border border-neutral-700/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all">
                  <option>General</option>
                  <option>Electronics</option>
                  <option>Art</option>
                  <option>Collectibles</option>
                  <option>Fashion</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">Quantity</label>
                <input type="number" name="quantity" value={form.quantity} onChange={handleChange} min={1}
                  className="w-full bg-neutral-950/50 border border-neutral-700/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">Starting Price (₹)</label>
                <input type="number" name="startingPrice" value={form.startingPrice} onChange={handleChange} min={1}
                  className="w-full bg-neutral-950/50 border border-neutral-700/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">Min Increment (₹)</label>
                <input type="number" name="minIncrement" value={form.minIncrement} onChange={handleChange} min={1}
                  className="w-full bg-neutral-950/50 border border-neutral-700/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">Reserve Price (₹, 0=None)</label>
                <input type="number" name="reservePrice" value={form.reservePrice} onChange={handleChange}
                  className="w-full bg-neutral-950/50 border border-neutral-700/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">Duration (sec)</label>
                <input type="number" name="durationSeconds" value={form.durationSeconds} onChange={handleChange} min={30}
                  className="w-full bg-neutral-950/50 border border-neutral-700/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all" />
              </div>
            </div>

            <button onClick={handleCreate} disabled={loading || !form.itemName || !form.description}
              className="w-full mt-6 px-6 py-4 bg-gradient-to-r from-indigo-600 to-fuchsia-600 hover:from-indigo-500 hover:to-fuchsia-500 disabled:opacity-50 transition-all rounded-xl font-bold flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(79,70,229,0.3)] hover:shadow-[0_0_30px_rgba(79,70,229,0.5)] transform hover:-translate-y-0.5 active:translate-y-0">
              <Plus size={20} /> {loading ? 'Initializing Engine...' : 'Launch Auction Room'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
