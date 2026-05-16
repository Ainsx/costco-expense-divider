import { useState } from 'react';
import { createSession } from '../api';
import type { HistoryEntry } from '../App';

interface Props {
  history: HistoryEntry[];
  onCreated: (id: string, people: string[]) => void;
  onLoadHistory: (entry: HistoryEntry) => void;
}

const COLORS = ['#ef4444','#3b82f6','#8b5cf6','#10b981','#f59e0b','#ec4899'];

export default function SetupPage({ history, onCreated, onLoadHistory }: Props) {
  const [names, setNames] = useState<string[]>(['', '']);
  const [loading, setLoading] = useState(false);

  const addPerson = () => setNames([...names, '']);
  const removePerson = (i: number) => setNames(names.filter((_, idx) => idx !== i));
  const updateName = (i: number, val: string) => {
    const updated = [...names]; updated[i] = val; setNames(updated);
  };

  const handleStart = async () => {
    const people = names.map(n => n.trim()).filter(Boolean);
    if (people.length < 2) return alert('Add at least 2 people.');
    setLoading(true);
    const session = await createSession(people);
    setLoading(false);
    onCreated(session.id, people);
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="max-w-md mx-auto pt-4">
      <div className="mb-10 animate-fade-in-up">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold mb-5" style={{ background: 'rgba(239,68,68,0.1)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }}>
          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
          New session
        </div>
        <h1 className="font-black text-white leading-none mb-3" style={{ fontSize: '3.5rem', letterSpacing: '-0.03em' }}>
          Who's<br />
          <span style={{ background: 'linear-gradient(135deg, #ef4444, #f97316)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>splitting?</span>
        </h1>
        <p className="text-sm" style={{ color: 'rgba(255,255,255,0.35)' }}>Add everyone who went to Costco together.</p>
      </div>

      <div className="rounded-3xl p-6 mb-4 shimmer-card animate-fade-in-up" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', backdropFilter: 'blur(10px)', animationDelay: '80ms' }}>
        <div className="flex flex-col gap-3 mb-4">
          {names.map((name, i) => (
            <div key={i} className="flex items-center gap-3 group animate-fade-in-up" style={{ animationDelay: `${120 + i * 60}ms` }}>
              <div className="w-9 h-9 rounded-2xl flex-shrink-0 flex items-center justify-center text-sm font-black text-white shadow-lg transition-all duration-200 group-hover:scale-110 group-hover:rotate-3"
                style={{ background: COLORS[i % COLORS.length], boxShadow: `0 4px 15px ${COLORS[i % COLORS.length]}40` }}>
                {name ? name[0].toUpperCase() : i + 1}
              </div>
              <input
                className="flex-1 rounded-2xl px-4 py-3 text-sm text-white transition-all outline-none"
                style={{ background: 'rgba(255,255,255,0.06)', border: `1px solid ${name ? COLORS[i % COLORS.length] + '60' : 'rgba(255,255,255,0.08)'}`, boxShadow: name ? `0 0 20px ${COLORS[i % COLORS.length]}15` : 'none' }}
                placeholder={`Person ${i + 1}`}
                value={name}
                onChange={e => updateName(i, e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleStart()}
              />
              {names.length > 2 && (
                <button onClick={() => removePerson(i)} className="btn-press text-xl leading-none opacity-0 group-hover:opacity-100 transition-all hover:text-red-400" style={{ color: 'rgba(255,255,255,0.2)' }}>×</button>
              )}
            </div>
          ))}
        </div>
        <button onClick={addPerson} className="btn-press w-full rounded-2xl py-2.5 text-sm font-medium transition-all hover:border-white/20" style={{ border: '1px dashed rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.25)' }}>
          + Add person
        </button>
      </div>

      <button
        onClick={handleStart}
        disabled={loading}
        className="btn-press glow-cta w-full rounded-2xl py-4 text-sm font-bold text-white transition-all disabled:opacity-50 mb-8 animate-fade-in-up"
        style={{ background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 50%, #b91c1c 100%)', letterSpacing: '0.01em', animationDelay: '220ms' }}
      >
        {loading ? 'Creating...' : 'Start Session →'}
      </button>

      {/* History */}
      {history.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: 'rgba(255,255,255,0.15)' }}>Recent Sessions</p>
          <div className="flex flex-col gap-2">
            {history.map(entry => (
              <button key={entry.sessionId} onClick={() => onLoadHistory(entry)}
                className="w-full rounded-2xl p-4 text-left transition-all hover:border-white/15"
                style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)' }}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex -space-x-1">
                    {entry.people.slice(0, 4).map((p, i) => (
                      <div key={p} className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white border"
                        style={{ background: COLORS[i % COLORS.length], borderColor: '#0a0505' }}>
                        {p[0].toUpperCase()}
                      </div>
                    ))}
                    {entry.people.length > 4 && (
                      <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold border" style={{ background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.4)', borderColor: '#0a0505' }}>
                        +{entry.people.length - 4}
                      </div>
                    )}
                  </div>
                  <span className="font-black text-white text-sm">${entry.total.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>{entry.people.join(', ')}</span>
                  <span className="text-xs" style={{ color: 'rgba(255,255,255,0.2)' }}>{formatDate(entry.date)}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
