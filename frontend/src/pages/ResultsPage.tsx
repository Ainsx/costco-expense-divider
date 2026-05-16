import { useEffect, useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { QRCodeSVG } from 'qrcode.react';

interface Props {
  results: Record<string, number>;
  sessionId: string;
  onReset: () => void;
  onBack: () => void;
}

const COLORS = ['#ef4444','#3b82f6','#8b5cf6','#10b981','#f59e0b','#ec4899'];

function useCountUp(target: number, duration = 900, delay = 0) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => {
      const start = performance.now();
      const tick = (now: number) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setValue(target * eased);
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, delay);
    return () => clearTimeout(timer);
  }, [target, duration, delay]);
  return value;
}

function useTilt(strength = 10) {
  const ref = useRef<HTMLDivElement>(null);
  const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left - rect.width / 2) / rect.width;
    const y = (e.clientY - rect.top - rect.height / 2) / rect.height;
    el.style.transform = `perspective(900px) rotateX(${-y * strength}deg) rotateY(${x * strength}deg) scale(1.02)`;
    el.style.boxShadow = `${-x * 12}px ${-y * 12}px 40px rgba(0,0,0,0.4)`;
  };
  const onMouseLeave = () => {
    if (ref.current) {
      ref.current.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) scale(1)';
      ref.current.style.boxShadow = '';
    }
  };
  return { ref, onMouseMove, onMouseLeave };
}

function TiltCard({ children, style, className, delay = 0 }: {
  children: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
  delay?: number;
}) {
  const { ref, onMouseMove, onMouseLeave } = useTilt(8);
  return (
    <div ref={ref} className={`tilt-card animate-fade-in-up shimmer-card ${className ?? ''}`}
      style={{ ...style, animationDelay: `${delay}ms` }}
      onMouseMove={onMouseMove} onMouseLeave={onMouseLeave}>
      {children}
    </div>
  );
}

function AnimatedAmount({ value, delay = 0 }: { value: number; delay?: number }) {
  const animated = useCountUp(value, 900, delay);
  return <>${animated.toFixed(2)}</>;
}

export default function ResultsPage({ results, sessionId, onReset, onBack }: Props) {
  const entries = Object.entries(results).sort((a, b) => b[1] - a[1]);
  const total = Object.values(results).reduce((sum, v) => sum + v, 0);
  const highest = entries[0]?.[1] ?? 0;
  const captureRef = useRef<HTMLDivElement>(null);
  const [paid, setPaid] = useState<Set<string>>(new Set());
  const [showQR, setShowQR] = useState(false);
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const totalTilt = useTilt(6);

  const shareUrl = `${window.location.origin}/?s=${sessionId}`;

  const handleDownload = async () => {
    if (!captureRef.current) return;
    const canvas = await html2canvas(captureRef.current, { backgroundColor: '#0a0505', scale: 2 });
    const link = document.createElement('a');
    link.download = 'costco-split.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleCopyText = async () => {
    const lines = [
      '🛒 Costco Split Results',
      `Total: $${total.toFixed(2)}`,
      '',
      ...entries.map(([p, a]) => `${p}: $${a.toFixed(2)}`),
    ];
    await navigator.clipboard.writeText(lines.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const togglePaid = (person: string) => {
    setPaid(prev => {
      const next = new Set(prev);
      next.has(person) ? next.delete(person) : next.add(person);
      return next;
    });
  };

  return (
    <div className="max-w-xl mx-auto pt-4">
      {/* QR modal */}
      {showQR && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-scale-in"
          style={{ background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(12px)' }}
          onClick={() => setShowQR(false)}>
          <div className="rounded-3xl p-8 flex flex-col items-center gap-4"
            style={{ background: '#141014', border: '1px solid rgba(255,255,255,0.12)', boxShadow: '0 30px 80px rgba(0,0,0,0.6)' }}
            onClick={e => e.stopPropagation()}>
            <p className="text-white font-bold text-lg">Share Results</p>
            <div className="p-4 rounded-2xl" style={{ background: 'white', boxShadow: '0 0 40px rgba(239,68,68,0.2)' }}>
              <QRCodeSVG value={shareUrl} size={200} />
            </div>
            <p className="text-xs text-center" style={{ color: 'rgba(255,255,255,0.3)' }}>Scan to view results</p>
            <button onClick={handleCopyLink} className="btn-press w-full rounded-2xl py-2.5 text-sm font-semibold transition-all"
              style={{ border: '1px solid rgba(255,255,255,0.1)', color: linkCopied ? '#4ade80' : 'rgba(255,255,255,0.5)', background: linkCopied ? 'rgba(34,197,94,0.1)' : 'transparent' }}>
              {linkCopied ? '✓ Copied!' : 'Copy Link'}
            </button>
            <button onClick={() => setShowQR(false)} className="text-xs" style={{ color: 'rgba(255,255,255,0.25)' }}>Close</button>
          </div>
        </div>
      )}

      <div ref={captureRef} style={{ padding: '24px', background: '#0a0505', borderRadius: '24px' }}>
        {/* Header */}
        <div className="mb-8 animate-fade-in-up">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold mb-5"
            style={{ background: 'rgba(34,197,94,0.1)', color: '#4ade80', border: '1px solid rgba(34,197,94,0.2)' }}>
            <span className="w-1.5 h-1.5 rounded-full bg-green-400" style={{ animation: 'pulse-ring 1.5s ease-out infinite' }} />
            Complete
          </div>
          <h1 className="font-black text-white leading-none mb-2" style={{ fontSize: '3rem', letterSpacing: '-0.03em' }}>
            Split<br />
            <span style={{ background: 'linear-gradient(135deg, #ef4444, #f97316)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Results</span>
          </h1>
          <p className="text-sm" style={{ color: 'rgba(255,255,255,0.35)' }}>Here's what everyone owes.</p>
        </div>

        {/* Total banner with 3D tilt */}
        <div ref={totalTilt.ref} className="tilt-card rounded-3xl p-6 mb-5 relative overflow-hidden animate-fade-in-up"
          style={{ background: 'linear-gradient(135deg, rgba(239,68,68,0.2), rgba(185,28,28,0.2))', border: '1px solid rgba(239,68,68,0.25)', backdropFilter: 'blur(20px)', animationDelay: '100ms' }}
          onMouseMove={totalTilt.onMouseMove} onMouseLeave={totalTilt.onMouseLeave}>
          <div className="absolute inset-0 opacity-30" style={{ background: 'radial-gradient(circle at top right, rgba(239,68,68,0.5), transparent 60%)' }} />
          <div className="absolute inset-0 opacity-0 hover:opacity-100 transition-opacity duration-300"
            style={{ background: 'radial-gradient(circle at 50% 50%, rgba(239,68,68,0.1), transparent 70%)' }} />
          <div className="relative">
            <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: 'rgba(252,165,165,0.6)' }}>Total Receipt</p>
            <p className="text-white font-black" style={{ fontSize: '3.5rem', letterSpacing: '-0.03em', lineHeight: 1 }}>
              <AnimatedAmount value={total} delay={200} />
            </p>
            <p className="text-xs mt-2" style={{ color: 'rgba(252,165,165,0.4)' }}>{entries.length} people · tax included</p>
          </div>
        </div>

        {/* Per-person cards */}
        <div className="flex flex-col gap-3 mb-5">
          {entries.map(([person, amount], i) => {
            const pct = total > 0 ? (amount / total) * 100 : 0;
            const isTop = i === 0;
            const isPaid = paid.has(person);
            const color = COLORS[i % COLORS.length];
            return (
              <TiltCard key={person} delay={200 + i * 80}
                className="rounded-3xl p-5 relative"
                style={{ background: isTop ? `linear-gradient(135deg, ${color}18, ${color}06)` : 'rgba(255,255,255,0.03)', border: `1px solid ${isPaid ? 'rgba(34,197,94,0.35)' : isTop ? color + '40' : 'rgba(255,255,255,0.07)'}`, backdropFilter: 'blur(10px)', opacity: isPaid ? 0.6 : 1 }}>
                {isPaid && (
                  <div className="absolute top-3 right-3 px-2 py-0.5 rounded-full text-xs font-bold animate-scale-in"
                    style={{ background: 'rgba(34,197,94,0.2)', color: '#4ade80' }}>Paid ✓</div>
                )}
                <div className="flex items-center gap-4 mb-3">
                  <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-white font-black text-lg flex-shrink-0"
                    style={{ background: color, boxShadow: `0 4px 24px ${color}60` }}>
                    {person[0].toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="text-white font-bold">{person}</p>
                    <p className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>{pct.toFixed(1)}% of total</p>
                  </div>
                  <p className="text-white font-black text-2xl">
                    <AnimatedAmount value={amount} delay={300 + i * 80} />
                  </p>
                </div>
                {/* Animated progress bar */}
                <div className="h-1.5 rounded-full overflow-hidden mb-3" style={{ background: 'rgba(255,255,255,0.06)' }}>
                  <div className="h-full rounded-full" style={{
                    width: `${(amount / highest) * 100}%`,
                    background: `linear-gradient(90deg, ${color}, ${color}aa)`,
                    boxShadow: `0 0 10px ${color}80`,
                    transition: 'width 1.2s cubic-bezier(0.22, 1, 0.36, 1)',
                    transitionDelay: `${300 + i * 80}ms`,
                    backgroundSize: '200% 100%',
                    animation: 'bar-sweep 3s linear infinite',
                  }} />
                </div>
                <button onClick={() => togglePaid(person)} className="btn-press text-xs font-semibold transition-all"
                  style={{ color: isPaid ? '#4ade80' : 'rgba(255,255,255,0.2)' }}>
                  {isPaid ? '✓ Mark as unpaid' : 'Mark as paid'}
                </button>
              </TiltCard>
            );
          })}
        </div>

        {/* Summary */}
        <div className="rounded-3xl overflow-hidden mb-5 animate-fade-in-up shimmer-card"
          style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', animationDelay: `${300 + entries.length * 80}ms` }}>
          <div className="px-5 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
            <p className="text-white font-bold text-sm">Summary</p>
          </div>
          <ul>
            {entries.map(([person, amount], i) => (
              <li key={person} className="flex items-center justify-between px-5 py-3.5" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white"
                    style={{ background: COLORS[i % COLORS.length], boxShadow: `0 2px 8px ${COLORS[i % COLORS.length]}50` }}>
                    {person[0].toUpperCase()}
                  </div>
                  <span className="text-sm" style={{ color: paid.has(person) ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.6)' }}>{person}</span>
                  {paid.has(person) && <span className="text-xs animate-scale-in" style={{ color: '#4ade80' }}>Paid</span>}
                </div>
                <span className="font-bold" style={{ textDecoration: paid.has(person) ? 'line-through' : 'none', color: paid.has(person) ? 'rgba(255,255,255,0.25)' : 'white' }}>
                  ${amount.toFixed(2)}
                </span>
              </li>
            ))}
            <li className="flex items-center justify-between px-5 py-3.5" style={{ background: 'rgba(255,255,255,0.02)' }}>
              <span className="text-sm font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>Total</span>
              <span className="text-white font-black">${total.toFixed(2)}</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex gap-2 mt-4 mb-3 animate-fade-in-up" style={{ animationDelay: '500ms' }}>
        <button onClick={handleDownload} className="btn-press flex-1 rounded-2xl py-3.5 text-sm font-bold text-white glow-cta"
          style={{ background: 'linear-gradient(135deg, #3b82f6, #2563eb)' }}>
          ↓ Download
        </button>
        <button onClick={handleCopyText} className="btn-press flex-1 rounded-2xl py-3.5 text-sm font-bold transition-all"
          style={{ background: copied ? 'rgba(34,197,94,0.15)' : 'rgba(255,255,255,0.05)', border: `1px solid ${copied ? 'rgba(34,197,94,0.3)' : 'rgba(255,255,255,0.08)'}`, color: copied ? '#4ade80' : 'rgba(255,255,255,0.6)' }}>
          {copied ? '✓ Copied!' : '⎘ Copy Text'}
        </button>
        <button onClick={() => setShowQR(true)} className="btn-press flex-1 rounded-2xl py-3.5 text-sm font-bold transition-all"
          style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.6)' }}>
          QR Share
        </button>
      </div>

      <div className="flex gap-3 animate-fade-in-up" style={{ animationDelay: '550ms' }}>
        <button onClick={onBack} className="btn-press flex-1 rounded-2xl py-3.5 text-sm font-semibold transition-all"
          style={{ border: '1px solid rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.4)' }}>
          ← Edit Items
        </button>
        <button onClick={onReset} className="btn-press flex-1 rounded-2xl py-3.5 text-sm font-semibold transition-all"
          style={{ border: '1px solid rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.25)' }}>
          + New Session
        </button>
      </div>
    </div>
  );
}
