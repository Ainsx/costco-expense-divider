import { useEffect, useRef, useState } from 'react';
import type { Session, Item } from '../api';
import { addItem, addItemsBulk, calculate, deleteItem, getSession, parseReceipt, setTax, updateItem } from '../api';

interface Props {
  sessionId: string;
  people: string[];
  preloadedItems: Item[];
  parsedTax: number;
  onDone: (results: Record<string, number>) => void;
  onBack: () => void;
}

const COLORS = ['#ef4444','#3b82f6','#8b5cf6','#10b981','#f59e0b','#ec4899'];

interface EditState {
  index: number;
  name: string;
  price: string;
  taxable: boolean;
  owners: string[];
  customSplit: boolean;
  shares: Record<string, string>; // person -> percent string
}

export default function ItemsPage({ sessionId, people, preloadedItems, parsedTax, onDone, onBack }: Props) {
  const [session, setSession] = useState<Session | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [selectedOwners, setSelectedOwners] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [editState, setEditState] = useState<EditState | null>(null);
  const [deletingIdx, setDeletingIdx] = useState<number | null>(null);
  const [addingReceipt, setAddingReceipt] = useState(false);
  const extraReceiptRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getSession(sessionId).then(async (s) => {
      if (preloadedItems.length > 0 && s.items.length === 0) {
        setSeeding(true);
        try {
          const updated = await addItemsBulk(sessionId, preloadedItems);
          setSession(updated);
        } catch (e) {
          console.error('Failed to seed items:', e);
          // Fall back to whatever is in the session already
          setSession(s);
        } finally {
          setSeeding(false);
        }
      } else {
        setSession(s);
      }
    }).catch(() => setSeeding(false));
  }, [sessionId]);

  const toggleOwner = (person: string) => setSelectedOwners(prev =>
    prev.includes(person) ? prev.filter(p => p !== person) : [...prev, person]
  );

  const selectAll = () => setSelectedOwners([...people]);

  const handleAddItem = async () => {
    if (!itemName.trim() || !itemPrice || selectedOwners.length === 0)
      return alert('Fill in name, price, and select at least one person.');
    const updated = await addItem(sessionId, {
      name: itemName.trim(),
      price: parseFloat(itemPrice),
      taxable: false,
      owners: selectedOwners,
    });
    setSession(updated);
    setItemName(''); setItemPrice(''); setSelectedOwners([]);
  };

  const handleDelete = async (index: number) => {
    setDeletingIdx(index);
    const updated = await deleteItem(sessionId, index);
    setSession(updated);
    setDeletingIdx(null);
  };

  const openEdit = (index: number) => {
    const item = session!.items[index];
    const hasShares = item.ownerShares && Object.keys(item.ownerShares).length > 0;
    const owners = hasShares ? Object.keys(item.ownerShares!) : item.owners;
    const shares: Record<string, string> = {};
    if (hasShares) {
      for (const [p, r] of Object.entries(item.ownerShares!)) {
        shares[p] = (r * 100).toFixed(0);
      }
    } else {
      const eq = owners.length > 0 ? (100 / owners.length).toFixed(0) : '0';
      for (const p of owners) shares[p] = eq;
    }
    setEditState({ index, name: item.name, price: String(item.price), taxable: item.taxable, owners, customSplit: !!hasShares, shares });
  };

  const editToggleOwner = (person: string) => {
    if (!editState) return;
    const owners = editState.owners.includes(person)
      ? editState.owners.filter(p => p !== person)
      : [...editState.owners, person];
    const shares = { ...editState.shares };
    if (!editState.owners.includes(person)) {
      shares[person] = '0';
    } else {
      delete shares[person];
    }
    setEditState({ ...editState, owners, shares });
  };

  const shareSum = () => {
    if (!editState) return 0;
    return editState.owners.reduce((s, p) => s + (parseFloat(editState.shares[p] || '0') || 0), 0);
  };

  const handleSaveEdit = async () => {
    if (!editState || !session) return;
    const price = parseFloat(editState.price);
    if (!editState.name.trim() || isNaN(price) || editState.owners.length === 0) {
      alert('Name, price, and at least one owner required.');
      return;
    }
    let ownerShares: Record<string, number> | undefined;
    if (editState.customSplit) {
      const sum = shareSum();
      if (Math.abs(sum - 100) > 0.5) {
        alert(`Percentages must sum to 100% (currently ${sum.toFixed(1)}%).`);
        return;
      }
      ownerShares = {};
      for (const p of editState.owners) {
        ownerShares[p] = (parseFloat(editState.shares[p] || '0') || 0) / 100;
      }
    }
    const updated = await updateItem(sessionId, editState.index, {
      name: editState.name.trim(),
      price,
      taxable: editState.taxable,
      owners: editState.owners,
      ownerShares,
    });
    setSession(updated);
    setEditState(null);
  };

  const handleExtraReceipt = async (file: File) => {
    setAddingReceipt(true);
    try {
      const { items: parsed } = await parseReceipt(file);
      let updated = session!;
      for (const item of parsed) {
        updated = await addItem(sessionId, { ...item, owners: [] });
      }
      setSession(updated);
    } finally {
      setAddingReceipt(false);
    }
  };

  const handleCalculate = async () => {
    setLoading(true);
    await setTax(sessionId, parsedTax);
    const results = await calculate(sessionId);
    setLoading(false);
    onDone(results);
  };

  if (!session || seeding) return (
    <div className="flex items-center gap-3" style={{ color: 'rgba(255,255,255,0.3)' }}>
      <div className="w-5 h-5 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: '#ef4444', borderTopColor: 'transparent' }} />
      {seeding ? 'Loading receipt items...' : 'Loading...'}
    </div>
  );

  const subtotal = session.items.reduce((sum, i) => sum + i.price, 0);
  const taxableTotal = session.items.reduce((sum, i) => i.taxable ? sum + i.price : sum, 0);

  return (
    <div className="max-w-2xl mx-auto pt-4 flex flex-col gap-5">
      <button onClick={onBack} className="flex items-center gap-2 self-start text-sm font-medium transition-all hover:opacity-100"
        style={{ color: 'rgba(255,255,255,0.3)', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', padding: '6px 14px', borderRadius: '999px' }}>
        ← Back
      </button>
      {/* Edit modal */}
      {editState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)' }}>
          <div className="w-full max-w-md rounded-3xl p-6 flex flex-col gap-4" style={{ background: '#141014', border: '1px solid rgba(255,255,255,0.1)', maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="flex items-center justify-between">
              <p className="text-white font-bold text-lg">Edit Item</p>
              <button onClick={() => setEditState(null)} className="text-2xl leading-none" style={{ color: 'rgba(255,255,255,0.3)' }}>×</button>
            </div>

            <div className="flex gap-2">
              <input className="flex-1 rounded-2xl px-4 py-2.5 text-sm text-white outline-none" style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}
                placeholder="Item name" value={editState.name} onChange={e => setEditState({ ...editState, name: e.target.value })} />
              <input className="w-28 rounded-2xl px-4 py-2.5 text-sm text-white outline-none" style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}
                placeholder="Price" type="number" min="0" step="0.01" value={editState.price} onChange={e => setEditState({ ...editState, price: e.target.value })} />
            </div>

            {/* Taxable toggle */}
            <button onClick={() => setEditState({ ...editState, taxable: !editState.taxable })} className="flex items-center gap-3 px-4 py-3 rounded-2xl transition-all"
              style={{ background: editState.taxable ? 'rgba(251,191,36,0.1)' : 'rgba(255,255,255,0.03)', border: `1px solid ${editState.taxable ? 'rgba(251,191,36,0.3)' : 'rgba(255,255,255,0.08)'}` }}>
              <div className="w-4 h-4 rounded flex items-center justify-center text-xs" style={{ background: editState.taxable ? '#fbbf24' : 'rgba(255,255,255,0.1)' }}>
                {editState.taxable ? '✓' : ''}
              </div>
              <span className="text-sm" style={{ color: editState.taxable ? '#fbbf24' : 'rgba(255,255,255,0.4)' }}>Taxable item</span>
            </button>

            {/* Owners */}
            <div>
              <p className="text-xs mb-2" style={{ color: 'rgba(255,255,255,0.3)' }}>Who bought this?</p>
              <div className="flex flex-wrap gap-2">
                {people.map((person, pi) => (
                  <button key={person} onClick={() => editToggleOwner(person)} className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                    style={editState.owners.includes(person) ? { background: COLORS[pi % COLORS.length], color: 'white' } : { background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.4)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    {person}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom split toggle */}
            {editState.owners.length > 1 && (
              <div>
                <button onClick={() => setEditState({ ...editState, customSplit: !editState.customSplit })} className="flex items-center gap-2 text-xs transition-all"
                  style={{ color: editState.customSplit ? '#a78bfa' : 'rgba(255,255,255,0.3)' }}>
                  <div className="w-8 h-4 rounded-full relative transition-all" style={{ background: editState.customSplit ? '#8b5cf6' : 'rgba(255,255,255,0.1)' }}>
                    <div className="absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all" style={{ left: editState.customSplit ? '17px' : '2px' }} />
                  </div>
                  Custom split percentages
                </button>

                {editState.customSplit && (
                  <div className="mt-3 flex flex-col gap-2">
                    {editState.owners.map((person, pi) => {
                      const ci = people.indexOf(person);
                      return (
                        <div key={person} className="flex items-center gap-3">
                          <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                            style={{ background: COLORS[(ci >= 0 ? ci : pi) % COLORS.length] }}>
                            {person[0].toUpperCase()}
                          </div>
                          <span className="flex-1 text-sm" style={{ color: 'rgba(255,255,255,0.7)' }}>{person}</span>
                          <div className="flex items-center gap-1">
                            <input type="number" min="0" max="100" step="1" value={editState.shares[person] || '0'}
                              onChange={e => setEditState({ ...editState, shares: { ...editState.shares, [person]: e.target.value } })}
                              className="w-16 rounded-xl px-2 py-1 text-sm text-white text-right outline-none"
                              style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }} />
                            <span className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>%</span>
                          </div>
                        </div>
                      );
                    })}
                    <p className="text-xs text-right" style={{ color: Math.abs(shareSum() - 100) < 0.5 ? '#4ade80' : '#f87171' }}>
                      Total: {shareSum().toFixed(1)}%
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="flex gap-2 mt-2">
              <button onClick={() => setEditState(null)} className="flex-1 rounded-2xl py-3 text-sm font-semibold" style={{ border: '1px solid rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.3)' }}>
                Cancel
              </button>
              <button onClick={handleSaveEdit} className="flex-1 rounded-2xl py-3 text-sm font-bold text-white"
                style={{ background: 'linear-gradient(135deg, #8b5cf6, #7c3aed)' }}>
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mb-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold mb-5" style={{ background: 'rgba(139,92,246,0.1)', color: '#a78bfa', border: '1px solid rgba(139,92,246,0.2)' }}>
          <span className="w-1.5 h-1.5 rounded-full bg-violet-400" />
          Step 3
        </div>
        <h1 className="font-black text-white leading-none mb-2" style={{ fontSize: '2.5rem', letterSpacing: '-0.03em' }}>Review Items</h1>
        <p className="text-sm" style={{ color: 'rgba(255,255,255,0.35)' }}>Add any missing items or adjust assignments.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Items', value: String(session.items.length), color: '#3b82f6' },
          { label: 'Subtotal', value: `$${subtotal.toFixed(2)}`, color: '#10b981' },
          { label: 'Taxable', value: `$${taxableTotal.toFixed(2)}`, color: '#f59e0b' },
        ].map(stat => (
          <div key={stat.label} className="rounded-2xl p-4" style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${stat.color}20` }}>
            <p className="text-xs mb-1" style={{ color: stat.color + '80' }}>{stat.label}</p>
            <p className="text-white font-black text-xl">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Add item */}
      <div className="rounded-3xl p-5" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
        <p className="text-white font-bold mb-4">Add Item</p>
        <div className="flex gap-2 mb-3">
          <input className="flex-1 rounded-2xl px-4 py-2.5 text-sm text-white outline-none" style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)' }}
            placeholder="Item name" value={itemName} onChange={e => setItemName(e.target.value)} />
          <input className="w-28 rounded-2xl px-4 py-2.5 text-sm text-white outline-none" style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)' }}
            placeholder="Price" type="number" min="0" step="0.01" value={itemPrice} onChange={e => setItemPrice(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-2 mb-1">
          {people.map((person, pi) => (
            <button key={person} onClick={() => toggleOwner(person)} className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
              style={selectedOwners.includes(person) ? { background: COLORS[pi % COLORS.length], color: 'white', boxShadow: `0 2px 12px ${COLORS[pi % COLORS.length]}50` } : { background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.4)', border: '1px solid rgba(255,255,255,0.08)' }}>
              {person}
            </button>
          ))}
          <button onClick={selectAll} className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
            style={{ background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.25)', border: '1px dashed rgba(255,255,255,0.1)' }}>
            All
          </button>
        </div>
        <p className="text-xs mb-3" style={{ color: 'rgba(255,255,255,0.15)' }}>Tip / membership fee? Hit "All" to split equally.</p>
        <button onClick={handleAddItem} className="w-full rounded-2xl py-2.5 text-sm font-medium transition-all" style={{ border: '1px solid rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.35)' }}>
          + Add Item
        </button>
      </div>

      {/* Upload another receipt */}
      <div>
        <input ref={extraReceiptRef} type="file" accept="application/pdf" className="hidden"
          onChange={e => e.target.files?.[0] && handleExtraReceipt(e.target.files[0])} />
        <button onClick={() => extraReceiptRef.current?.click()} disabled={addingReceipt}
          className="w-full rounded-2xl py-3 text-sm font-semibold transition-all"
          style={{ border: '1px dashed rgba(59,130,246,0.25)', color: addingReceipt ? 'rgba(255,255,255,0.2)' : 'rgba(59,130,246,0.6)', background: 'rgba(59,130,246,0.04)' }}>
          {addingReceipt ? 'Parsing receipt...' : '+ Add items from another receipt'}
        </button>
      </div>

      {/* Items list */}
      {session.items.length > 0 && (
        <div className="rounded-3xl overflow-hidden" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)' }}>
          <div className="px-5 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
            <p className="text-white font-bold text-sm">Items <span style={{ color: 'rgba(255,255,255,0.25)' }}>· click pencil to edit</span></p>
          </div>
          <ul>
            {session.items.map((item, i) => {
              const isCustom = item.ownerShares && Object.keys(item.ownerShares).length > 0;
              return (
                <li key={i} className="flex items-center px-5 py-3 gap-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                  <div className="w-7 h-7 rounded-xl flex items-center justify-center text-xs font-bold flex-shrink-0"
                    style={{ background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.3)' }}>{i + 1}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm truncate" style={{ color: 'rgba(255,255,255,0.75)' }}>{item.name}</p>
                    <p className="text-xs truncate" style={{ color: 'rgba(255,255,255,0.25)' }}>
                      {isCustom
                        ? Object.entries(item.ownerShares!).map(([p, r]) => `${p} ${(r * 100).toFixed(0)}%`).join(' · ')
                        : item.owners.join(', ')}
                    </p>
                  </div>
                  {item.taxable && <span className="text-xs px-2 py-0.5 rounded-md font-semibold flex-shrink-0" style={{ background: 'rgba(251,191,36,0.12)', color: '#fbbf24' }}>T</span>}
                  {isCustom && <span className="text-xs px-2 py-0.5 rounded-md font-semibold flex-shrink-0" style={{ background: 'rgba(139,92,246,0.12)', color: '#a78bfa' }}>%</span>}
                  <span className="font-bold text-sm flex-shrink-0" style={{ color: '#f87171' }}>${item.price.toFixed(2)}</span>
                  <button onClick={() => openEdit(i)} className="w-7 h-7 flex-shrink-0 rounded-xl flex items-center justify-center text-sm transition-all hover:opacity-100"
                    style={{ background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.3)' }} title="Edit">✎</button>
                  <button onClick={() => handleDelete(i)} disabled={deletingIdx === i}
                    className="w-7 h-7 flex-shrink-0 rounded-xl flex items-center justify-center text-sm transition-all hover:opacity-100"
                    style={{ background: 'rgba(239,68,68,0.08)', color: 'rgba(239,68,68,0.5)' }} title="Delete">×</button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Tax + calculate */}
      <div className="rounded-3xl p-5" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
        <div className="flex items-center justify-between mb-5">
          <div>
            <p className="text-white font-bold">Sales Tax</p>
            <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.25)' }}>Parsed from receipt · prorated by taxable items</p>
          </div>
          <span className="text-white font-black text-2xl">${parsedTax.toFixed(2)}</span>
        </div>
        <button onClick={handleCalculate} disabled={loading || session.items.length === 0}
          className="w-full rounded-2xl py-4 text-sm font-bold text-white transition-all disabled:opacity-40"
          style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)', boxShadow: '0 8px 32px rgba(239,68,68,0.3)' }}>
          {loading ? 'Calculating...' : 'Calculate →'}
        </button>
      </div>
    </div>
  );
}
