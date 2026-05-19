import { useEffect, useState } from 'react';
import SetupPage from './pages/SetupPage';
import ReceiptPage from './pages/ReceiptPage';
import ItemsPage from './pages/ItemsPage';
import ResultsPage from './pages/ResultsPage';
import { calculate, getSession } from './api';
import type { Item } from './api';

type View = 'setup' | 'receipt' | 'items' | 'results';

const STEPS = [
  { key: 'setup',   label: 'People' },
  { key: 'receipt', label: 'Receipt' },
  { key: 'items',   label: 'Items' },
  { key: 'results', label: 'Results' },
];

export interface HistoryEntry {
  sessionId: string;
  date: string;
  people: string[];
  results: Record<string, number>;
  total: number;
}

const HISTORY_KEY = 'costco_history';

function loadHistory(): HistoryEntry[] {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); } catch { return []; }
}

function saveHistory(entry: HistoryEntry) {
  const history = loadHistory().filter(h => h.sessionId !== entry.sessionId);
  localStorage.setItem(HISTORY_KEY, JSON.stringify([entry, ...history].slice(0, 10)));
}

const COLORS_FX = ['#ef4444','#f97316','#8b5cf6','#3b82f6','#ec4899','#10b981','#f59e0b','#06b6d4'];

// Rising particles — more of them, bigger size range, more colors
const PARTICLE_DATA = Array.from({ length: 55 }, (_, i) => ({
  id: i,
  x: Math.random() * 100,
  size: Math.random() * 4 + 0.6,
  duration: Math.random() * 18 + 8,
  delay: Math.random() * 20,
  opacity: Math.random() * 0.5 + 0.1,
  dx: (Math.random() - 0.5) * 90,
  color: COLORS_FX[i % COLORS_FX.length],
}));

// Shooting stars
const SHOOTING_STARS = Array.from({ length: 6 }, (_, i) => ({
  id: i,
  top: Math.random() * 65 + 5,
  duration: Math.random() * 4 + 3,
  delay: Math.random() * 18,
  color: COLORS_FX[i % COLORS_FX.length],
  steep: i % 2 === 0,
}));

// Ring pulse emitters
const RING_EMITTERS = Array.from({ length: 5 }, (_, i) => ({
  id: i,
  x: [15, 75, 40, 85, 25][i],
  y: [25, 60, 80, 20, 50][i],
  size: Math.random() * 200 + 80,
  duration: Math.random() * 4 + 4,
  delay: Math.random() * 8,
  color: COLORS_FX[i * 2 % COLORS_FX.length],
}));

// Twinkle static stars
const TWINKLE_STARS = Array.from({ length: 40 }, (_, i) => ({
  id: i,
  x: Math.random() * 100,
  y: Math.random() * 100,
  size: Math.random() * 2 + 0.5,
  duration: Math.random() * 3 + 2,
  delay: Math.random() * 6,
  opacity: Math.random() * 0.6 + 0.2,
  color: COLORS_FX[i % COLORS_FX.length],
}));

// Large slow drifting orbs
const SLOW_ORBS = Array.from({ length: 4 }, (_, i) => ({
  id: i,
  x: [10, 70, 30, 85][i],
  y: [20, 70, 50, 30][i],
  size: [280, 200, 240, 180][i],
  color: ['rgba(239,68,68,0.07)', 'rgba(139,92,246,0.07)', 'rgba(59,130,246,0.06)', 'rgba(249,115,22,0.06)'][i],
  duration: [28, 22, 34, 26][i],
  ox: [(Math.random() - 0.5) * 80, (Math.random() - 0.5) * 80, (Math.random() - 0.5) * 80, (Math.random() - 0.5) * 80][i],
  oy: [(Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60][i],
}));

function BackgroundFX() {
  return (
    <>
      {/* Twinkle stars */}
      {TWINKLE_STARS.map(s => (
        <div key={s.id} className="absolute rounded-full"
          style={{
            left: `${s.x}%`, top: `${s.y}%`,
            width: `${s.size}px`, height: `${s.size}px`,
            background: s.color,
            '--tw-op': s.opacity,
            boxShadow: `0 0 ${s.size * 4}px ${s.color}`,
            animation: `twinkle ${s.duration}s ${s.delay}s ease-in-out infinite`,
          } as React.CSSProperties}
        />
      ))}

      {/* Slow drifting orbs */}
      {SLOW_ORBS.map(o => (
        <div key={o.id} className="absolute rounded-full blur-3xl"
          style={{
            left: `${o.x}%`, top: `${o.y}%`,
            width: `${o.size}px`, height: `${o.size}px`,
            background: `radial-gradient(circle, ${o.color}, transparent 70%)`,
            '--ox': `${o.ox}px`, '--oy': `${o.oy}px`,
            animation: `orb-drift ${o.duration}s ease-in-out infinite alternate`,
          } as React.CSSProperties}
        />
      ))}

      {/* Ring pulse emitters */}
      {RING_EMITTERS.map(r => (
        <div key={r.id} className="absolute"
          style={{
            left: `${r.x}%`, top: `${r.y}%`,
            width: `${r.size}px`, height: `${r.size}px`,
            borderRadius: '50%',
            border: `1px solid ${r.color}60`,
            animation: `ring-expand ${r.duration}s ${r.delay}s ease-out infinite`,
          } as React.CSSProperties}
        />
      ))}

      {/* Shooting stars */}
      {SHOOTING_STARS.map(s => (
        <div key={s.id} className="absolute"
          style={{
            top: `${s.top}%`,
            left: 0,
            height: '1.5px',
            background: `linear-gradient(90deg, transparent, ${s.color}, ${s.color}cc, transparent)`,
            borderRadius: '1px',
            boxShadow: `0 0 6px ${s.color}`,
            animation: `${s.steep ? 'shooting-star-steep' : 'shooting-star'} ${s.duration}s ${s.delay}s infinite linear`,
            opacity: 0,
          } as React.CSSProperties}
        />
      ))}

      {/* Rising particles */}
      {PARTICLE_DATA.map(p => (
        <div key={p.id} className="absolute rounded-full"
          style={{
            left: `${p.x}%`, bottom: '-8px',
            width: `${p.size}px`, height: `${p.size}px`,
            background: p.color,
            '--op': p.opacity, '--dx': `${p.dx}px`,
            animation: `particle-rise ${p.duration}s ${p.delay}s infinite linear`,
            boxShadow: `0 0 ${p.size * 4}px ${p.color}`,
          } as React.CSSProperties}
        />
      ))}
    </>
  );
}

const TRANSITION_MS = 520;

interface PageTransition {
  from: View;
  to: View;
  direction: 'forward' | 'back';
}

function exitAnim(t: PageTransition): string {
  if (t.direction === 'back') return `page-out-back ${TRANSITION_MS}ms cubic-bezier(0.4,0,0.2,1) both`;
  if (t.to === 'receipt') return `page-out-to-receipt ${TRANSITION_MS}ms cubic-bezier(0.4,0,0.2,1) both`;
  if (t.to === 'items')   return `page-out-to-items ${TRANSITION_MS}ms cubic-bezier(0.4,0,0.2,1) both`;
  return `page-out-forward ${TRANSITION_MS}ms cubic-bezier(0.4,0,0.2,1) both`;
}

function enterAnim(t: PageTransition): string {
  if (t.direction === 'back') return `page-in-back ${TRANSITION_MS}ms cubic-bezier(0.34,1.56,0.64,1) both`;
  if (t.to === 'receipt') return `page-in-receipt ${TRANSITION_MS}ms cubic-bezier(0.34,1.56,0.64,1) both`;
  if (t.to === 'items')   return `page-in-items ${TRANSITION_MS}ms cubic-bezier(0.34,1.56,0.64,1) both`;
  if (t.to === 'results') return `page-in-results 700ms cubic-bezier(0.34,1.56,0.64,1) both`;
  return `page-in-forward ${TRANSITION_MS}ms cubic-bezier(0.34,1.56,0.64,1) both`;
}

export default function App() {
  const [view, setView] = useState<View>('setup');
  const [transition, setTransition] = useState<PageTransition | null>(null);
  const [sessionId, setSessionId] = useState('');
  const [people, setPeople] = useState<string[]>([]);
  const [preloadedItems, setPreloadedItems] = useState<Item[]>([]);
  const [parsedTax, setParsedTax] = useState<number>(0);
  const [results, setResults] = useState<Record<string, number>>({});
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory);

  const goTo = (newView: View) => {
    const fromIdx = STEPS.findIndex(s => s.key === view);
    const toIdx   = STEPS.findIndex(s => s.key === newView);
    const direction = toIdx >= fromIdx ? 'forward' : 'back';
    setTransition({ from: view, to: newView, direction });
    setTimeout(() => {
      setView(newView);
      setTransition(null);
    }, TRANSITION_MS + 60);
  };

  // Handle ?s=<sessionId> share URL on load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sid = params.get('s');
    if (!sid) return;
    window.history.replaceState({}, '', window.location.pathname);
    getSession(sid).then(async session => {
      setPeople(session.people);
      setSessionId(sid);
      const r = await calculate(sid);
      setResults(r);
      setView('results');
    }).catch(() => {});
  }, []);

  const activeView = transition?.to ?? view;
  const stepIdx = STEPS.findIndex(s => s.key === activeView);

  const handleResults = (r: Record<string, number>) => {
    setResults(r);
    const entry: HistoryEntry = {
      sessionId,
      date: new Date().toISOString(),
      people,
      results: r,
      total: Object.values(r).reduce((s, v) => s + v, 0),
    };
    saveHistory(entry);
    setHistory(loadHistory());
    goTo('results');
  };

  const handleReset = () => {
    setSessionId(''); setPeople([]); setPreloadedItems([]); setParsedTax(0); setResults({});
    goTo('setup');
  };

  const handleLoadHistory = (entry: HistoryEntry) => {
    setSessionId(entry.sessionId);
    setPeople(entry.people);
    setResults(entry.results);
    goTo('results');
  };

  const renderPage = (v: View) => {
    switch (v) {
      case 'setup':
        return (
          <SetupPage
            history={history}
            onCreated={(id, names) => { setSessionId(id); setPeople(names); goTo('receipt'); }}
            onLoadHistory={handleLoadHistory}
          />
        );
      case 'receipt':
        return (
          <ReceiptPage
            people={people}
            onDone={(items, tax) => { setPreloadedItems(items); setParsedTax(tax); goTo('items'); }}
            onSkip={() => goTo('items')}
            onBack={() => goTo('setup')}
          />
        );
      case 'items':
        return (
          <ItemsPage
            sessionId={sessionId}
            people={people}
            preloadedItems={preloadedItems}
            parsedTax={parsedTax}
            onDone={handleResults}
            onBack={() => goTo('receipt')}
          />
        );
      case 'results':
        return (
          <ResultsPage
            results={results}
            sessionId={sessionId}
            onReset={handleReset}
            onBack={() => goTo('items')}
          />
        );
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{
      background: 'linear-gradient(135deg, #0a0a0f 0%, #0f0508 50%, #0a0a0f 100%)',
    }}>
      {/* Animated ambient blobs + full FX layer */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 0 }}>
        {/* Large anchor blobs */}
        <div className="absolute w-[600px] h-[600px] rounded-full blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(220,38,38,0.32), transparent 70%)', top: '-10rem', left: '-10rem', animation: 'blob-drift 14s ease-in-out infinite' }} />
        <div className="absolute w-96 h-96 rounded-full blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(124,58,237,0.22), transparent 70%)', bottom: '6rem', right: '-5rem', animation: 'blob-drift-2 18s ease-in-out infinite' }} />
        <div className="absolute w-80 h-80 rounded-full blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(37,99,235,0.18), transparent 70%)', top: '30%', left: '50%', animation: 'blob-drift 22s ease-in-out infinite reverse' }} />
        <div className="absolute w-64 h-64 rounded-full blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(249,115,22,0.15), transparent 70%)', top: '60%', left: '15%', animation: 'blob-drift-2 16s ease-in-out infinite 4s' }} />
        <div className="absolute w-56 h-56 rounded-full blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(236,72,153,0.14), transparent 70%)', top: '10%', right: '20%', animation: 'blob-drift-3 20s ease-in-out infinite 2s' }} />
        <div className="absolute w-48 h-48 rounded-full blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.12), transparent 70%)', bottom: '20%', left: '40%', animation: 'blob-drift 25s ease-in-out infinite 7s reverse' }} />
        <BackgroundFX />
      </div>

      {/* Header */}
      <header className="relative z-10 px-6 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(20px)' }}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center font-black text-white shadow-lg logo-float" style={{ background: 'linear-gradient(135deg, #ef4444, #b91c1c)', boxShadow: '0 0 20px rgba(220,38,38,0.5)' }}>
            C
          </div>
          <div>
            <p className="text-white font-bold text-sm leading-none">Costco Splitter</p>
            <p className="text-xs mt-0.5" style={{ color: 'rgba(239,68,68,0.6)' }}>Expense calculator</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {STEPS.map((step, i) => (
            <div key={step.key} className="flex items-center gap-2">
              <div className="flex items-center gap-1.5">
                <div className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300" style={
                  i < stepIdx ? { background: 'rgba(34,197,94,0.2)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.4)' } :
                  i === stepIdx ? { background: 'linear-gradient(135deg, #ef4444, #b91c1c)', color: 'white', boxShadow: '0 0 10px rgba(220,38,38,0.5)' } :
                  { background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.2)', border: '1px solid rgba(255,255,255,0.08)' }
                }>
                  {i < stepIdx ? '✓' : i + 1}
                </div>
                <span className="text-xs font-medium hidden sm:block transition-all duration-300" style={{ color: i === stepIdx ? 'white' : i < stepIdx ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.15)' }}>
                  {step.label}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div className="w-6 h-px transition-all duration-500" style={{ background: i < stepIdx ? 'rgba(34,197,94,0.3)' : 'rgba(255,255,255,0.08)' }} />
              )}
            </div>
          ))}
        </div>
      </header>

      <div className="flex flex-1 relative z-10">
        {/* Sidebar */}
        <aside className="w-56 hidden md:flex flex-col p-5 gap-4" style={{ borderRight: '1px solid rgba(255,255,255,0.05)', background: 'rgba(0,0,0,0.2)', backdropFilter: 'blur(10px)' }}>
          <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.15)' }}>Session</p>

          {people.length > 0 && (
            <div className="rounded-2xl p-4" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
              <p className="text-xs mb-3" style={{ color: 'rgba(255,255,255,0.3)' }}>Splitting between</p>
              <div className="flex flex-col gap-2">
                {people.map((p, i) => (
                  <div key={p} className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ background: ['#ef4444','#3b82f6','#8b5cf6','#10b981','#f59e0b','#ec4899'][i % 6] }}>
                      {p[0].toUpperCase()}
                    </div>
                    <span className="text-sm font-medium" style={{ color: 'rgba(255,255,255,0.7)' }}>{p}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-auto rounded-2xl p-4" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <div className="flex justify-between mb-2">
              <span className="text-xs" style={{ color: 'rgba(255,255,255,0.25)' }}>Progress</span>
              <span className="text-xs font-medium" style={{ color: 'rgba(255,255,255,0.4)' }}>{stepIdx + 1}/{STEPS.length}</span>
            </div>
            <div className="h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
              <div className="h-full rounded-full transition-all duration-700" style={{ width: `${((stepIdx + 1) / STEPS.length) * 100}%`, background: 'linear-gradient(90deg, #ef4444, #f97316)' }} />
            </div>
          </div>
        </aside>

        <main className="flex-1 overflow-hidden relative" style={{ perspective: '1200px' }}>
          {transition ? (
            <>
              {/* Exiting page */}
              <div key={`exit-${transition.from}`}
                className="absolute inset-0 p-6 md:p-10 overflow-y-auto"
                style={{ animation: exitAnim(transition), transformOrigin: 'center center', pointerEvents: 'none' }}>
                {renderPage(transition.from)}
              </div>
              {/* Entering page */}
              <div key={`enter-${transition.to}`}
                className="absolute inset-0 p-6 md:p-10 overflow-y-auto"
                style={{ animation: enterAnim(transition), transformOrigin: 'center center' }}>
                {renderPage(transition.to)}
              </div>
            </>
          ) : (
            <div key={view} className="h-full p-6 md:p-10 overflow-y-auto">
              {renderPage(view)}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
