import { useRef, useState } from 'react';
import type { Item, SearchResult } from '../api';
import { parseReceipt, searchBatch } from '../api';

interface EnrichedItem extends Item {
  search?: SearchResult;
}

interface Props {
  people: string[];
  onDone: (items: Item[], tax: number) => void;
  onSkip: () => void;
  onBack: () => void;
}

const COLORS = ['#ef4444','#3b82f6','#8b5cf6','#10b981','#f59e0b','#ec4899'];

export default function ReceiptPage({ people, onDone, onSkip, onBack }: Props) {
  const [items, setItems] = useState<EnrichedItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');
  const [parsedTax, setParsedTax] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setLoading(true);
    setStatus('Parsing receipt...');
    const { items: parsed, tax } = await parseReceipt(file);
    setParsedTax(tax);
    setStatus(`Found ${parsed.length} items. Searching product images...`);
    const results = await searchBatch(parsed.map(i => i.name));
    setItems(parsed.map((item, i) => ({ ...item, owners: [], search: results[i] })));
    setStatus('');
    setLoading(false);
  };

  const toggleOwner = (itemIdx: number, person: string) => {
    setItems(prev => prev.map((item, i) => {
      if (i !== itemIdx) return item;
      const owners = item.owners.includes(person) ? item.owners.filter(o => o !== person) : [...item.owners, person];
      return { ...item, owners };
    }));
  };

  const handleDone = () => {
    const assigned = items.filter(i => i.owners.length > 0);
    if (assigned.length === 0) return alert('Assign at least one item.');
    onDone(assigned.map(({ search: _, ...item }) => item), parsedTax);
  };

  return (
    <div className="max-w-2xl mx-auto pt-4">
      <button onClick={onBack} className="flex items-center gap-2 mb-6 text-sm font-medium transition-all hover:opacity-100"
        style={{ color: 'rgba(255,255,255,0.3)', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', padding: '6px 14px', borderRadius: '999px' }}>
        ← Back
      </button>
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold mb-5" style={{ background: 'rgba(59,130,246,0.1)', color: '#60a5fa', border: '1px solid rgba(59,130,246,0.2)' }}>
          <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
          Step 2
        </div>
        <h1 className="font-black text-white leading-none mb-2" style={{ fontSize: '2.8rem', letterSpacing: '-0.03em' }}>
          Upload<br />
          <span style={{ background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Receipt</span>
        </h1>
        <p className="text-sm" style={{ color: 'rgba(255,255,255,0.35)' }}>Get the PDF from the Costco app under your order history.</p>
      </div>

      {/* Upload area */}
      <div
        className="rounded-3xl p-10 text-center cursor-pointer transition-all mb-3"
        style={{ background: loading ? 'rgba(239,68,68,0.05)' : 'rgba(255,255,255,0.02)', border: `2px dashed ${loading ? 'rgba(239,68,68,0.3)' : items.length > 0 ? 'rgba(34,197,94,0.3)' : 'rgba(255,255,255,0.1)'}` }}
        onClick={() => !loading && inputRef.current?.click()}
        onDragOver={e => { e.preventDefault(); e.stopPropagation(); }}
        onDrop={e => { e.preventDefault(); e.stopPropagation(); const file = e.dataTransfer.files?.[0]; if (file && !loading) handleFile(file); }}
      >
        <input ref={inputRef} type="file" accept="application/pdf" className="hidden" onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />
        {loading ? (
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: '#ef4444', borderTopColor: 'transparent' }} />
            <p className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>{status}</p>
          </div>
        ) : items.length > 0 ? (
          <div className="flex flex-col items-center gap-2">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl" style={{ background: 'rgba(34,197,94,0.15)' }}>✓</div>
            <p className="text-white font-bold">{items.length} items found</p>
            {parsedTax > 0 && <p className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>Tax: ${parsedTax.toFixed(2)} auto-detected</p>}
            <p className="text-xs" style={{ color: 'rgba(255,255,255,0.2)' }}>Click to upload a different receipt</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl" style={{ background: 'rgba(255,255,255,0.04)' }}>📄</div>
            <div>
              <p className="text-white font-semibold">Drop PDF here or click to browse</p>
              <p className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.25)' }}>Costco receipt PDF only</p>
            </div>
          </div>
        )}
      </div>

      <button onClick={onSkip} className="text-xs w-full text-center mb-8 transition-colors" style={{ color: 'rgba(255,255,255,0.2)' }}>
        Skip — enter items manually →
      </button>

      {items.length > 0 && (
        <>
          <div className="rounded-3xl overflow-hidden mb-4" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <div className="px-6 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
              <p className="text-white font-bold">Who bought what?</p>
              <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.25)' }}>Tap names to assign each item</p>
            </div>
            <div>
              {items.map((item, i) => (
                <div key={i} className="flex gap-4 p-4 items-start" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                  {item.search?.imageUrl ? (
                    <img src={item.search.imageUrl} alt={item.search.title} className="w-32 h-32 object-cover rounded-2xl flex-shrink-0" style={{ background: 'rgba(255,255,255,0.04)' }} onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                  ) : (
                    <div className="w-32 h-32 rounded-2xl flex-shrink-0 flex items-center justify-center text-xs" style={{ background: 'rgba(255,255,255,0.03)', color: 'rgba(255,255,255,0.15)' }}>No img</div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-semibold truncate">{item.search?.title || item.name}</p>
                    <p className="text-xs truncate mb-1" style={{ color: 'rgba(255,255,255,0.25)' }}>{item.name}</p>
                    <div className="flex items-center gap-2 mb-3">
                      <span className="font-black text-lg" style={{ color: '#f87171' }}>${item.price.toFixed(2)}</span>
                      {item.taxable && <span className="text-xs px-2 py-0.5 rounded-md font-semibold" style={{ background: 'rgba(251,191,36,0.12)', color: '#fbbf24' }}>Taxable</span>}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {people.map((person, pi) => (
                        <button key={person} onClick={() => toggleOwner(i, person)} className="px-3 py-1 rounded-full text-xs font-semibold transition-all"
                          style={item.owners.includes(person) ? { background: COLORS[pi % COLORS.length], color: 'white', boxShadow: `0 2px 10px ${COLORS[pi % COLORS.length]}50` } : { background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.35)', border: '1px solid rgba(255,255,255,0.08)' }}>
                          {person}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button onClick={handleDone} className="w-full rounded-2xl py-4 text-sm font-bold text-white transition-all"
            style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)', boxShadow: '0 8px 32px rgba(239,68,68,0.3)' }}>
            Continue →
          </button>
        </>
      )}
    </div>
  );
}
