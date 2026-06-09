import { useState, useEffect, type FormEvent } from 'react';
import { property } from '../../api';
import type { MaintenanceRate, FlatType } from '../../types';

const FLAT_TYPE_COLOR: Record<string, string> = {
  '2BHK':   '#1565C0',
  '3BHK':   '#2E7D32',
  'Duplex': '#6A1B9A',
};
const FLAT_TYPE_BG: Record<string, string> = {
  '2BHK':   '#E3F2FD',
  '3BHK':   '#E8F5E9',
  'Duplex': '#F3E5F5',
};

// ─── Rate Form Modal ──────────────────────────────────────────────────────────

function RateModal({ rate, flatTypes, onClose, onSaved }: {
  rate: MaintenanceRate | null;
  flatTypes: FlatType[];
  onClose: () => void;
  onSaved: (r: MaintenanceRate) => void;
}) {
  const [typeId, setTypeId]   = useState(rate?.flatTypeId ?? flatTypes[0]?.flatTypeId ?? 1);
  const [area, setArea]       = useState(rate?.areaSqFt ?? 0);
  const [amount, setAmount]   = useState(rate?.monthlyAmount ?? 0);
  const [saving, setSaving]   = useState(false);
  const [err, setErr]         = useState('');

  // When type changes, prefill area from FlatType default
  function handleTypeChange(id: number) {
    setTypeId(id);
    if (!rate) {
      const ft = flatTypes.find(f => f.flatTypeId === id);
      if (ft?.areaSqFt) setArea(ft.areaSqFt);
    }
  }

  // Compute suggested rate at ₹2/sq.ft
  function suggestAmount() {
    setAmount(Math.round(area * 2));
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault(); setSaving(true); setErr('');
    try {
      const saved = await property.saveMaintenanceRate(rate?.rateId ?? null, {
        flatTypeId: typeId, areaSqFt: area, monthlyAmount: amount,
      });
      onSaved(saved);
    } catch { setErr('Failed to save rate.'); }
    finally { setSaving(false); }
  }

  const label = (text: string) => (
    <span style={{ fontSize: 12, fontWeight: 600, color: '#888', textTransform: 'uppercase' as const, letterSpacing: '.04em' }}>{text}</span>
  );
  const inp = { display: 'block' as const, width: '100%', marginTop: 6, padding: '9px 12px', border: '1px solid #ddd', borderRadius: 8, fontSize: 14, boxSizing: 'border-box' as const };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={onClose}>
      <div style={{ background: '#fff', borderRadius: 14, padding: '28px 32px', width: 440, boxShadow: '0 8px 40px rgba(0,0,0,.18)' }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>{rate ? 'Edit Rate' : 'Add Maintenance Rate'}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#888' }}>✕</button>
        </div>

        {err && <div style={{ background: '#FFEBEE', color: '#c62828', padding: '10px 14px', borderRadius: 8, marginBottom: 14, fontSize: 13 }}>{err}</div>}

        <form onSubmit={handleSave}>
          <label style={{ display: 'block', marginBottom: 14 }}>
            {label('Flat Type')}
            <select value={typeId} onChange={e => handleTypeChange(Number(e.target.value))} style={{ ...inp, background: '#fff' }}>
              {flatTypes.map(ft => <option key={ft.flatTypeId} value={ft.flatTypeId}>{ft.typeName} (default {ft.areaSqFt} sq.ft)</option>)}
            </select>
          </label>

          <label style={{ display: 'block', marginBottom: 14 }}>
            {label('Area (sq.ft)')}
            <input type="number" value={area} onChange={e => setArea(Number(e.target.value))} step={0.01} min={1} required style={inp} />
            <span style={{ fontSize: 11, color: '#888' }}>
              2BHK = 684.91 · 3BHK = 872.64 · Duplex = 1271.44
            </span>
          </label>

          <label style={{ display: 'block', marginBottom: 20 }}>
            {label('Monthly Maintenance (₹)')}
            <div style={{ display: 'flex', gap: 8 }}>
              <input type="number" value={amount} onChange={e => setAmount(Number(e.target.value))} step={1} min={0} required
                style={{ ...inp, flex: 1 }} />
              <button type="button" onClick={suggestAmount}
                style={{ padding: '0 14px', borderRadius: 8, border: '1px solid #C8E6C9', background: '#E8F5E9', color: '#2E7D32', cursor: 'pointer', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>
                Suggest ₹2/sq.ft
              </button>
            </div>
            {area > 0 && <span style={{ fontSize: 11, color: '#888' }}>₹ per sq.ft = {(amount / area).toFixed(2)}</span>}
          </label>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <button type="button" onClick={onClose}
              style={{ padding: '9px 20px', borderRadius: 8, border: '1px solid #ddd', background: '#fff', cursor: 'pointer', fontSize: 14 }}>
              Cancel
            </button>
            <button type="submit" disabled={saving}
              style={{ padding: '9px 22px', borderRadius: 8, border: 'none', background: '#1976D2', color: '#fff', cursor: saving ? 'not-allowed' : 'pointer', fontWeight: 700, fontSize: 14, opacity: saving ? .7 : 1 }}>
              {saving ? 'Saving…' : (rate ? 'Update Rate' : 'Add Rate')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function MaintenanceRatePage() {
  const [rates, setRates]       = useState<MaintenanceRate[]>([]);
  const [flatTypes, setFlatTypes] = useState<FlatType[]>([]);
  const [loading, setLoading]   = useState(true);
  const [editRate, setEditRate] = useState<MaintenanceRate | null | undefined>(undefined); // undefined=closed, null=new

  useEffect(() => {
    Promise.all([property.getMaintenanceRates(), property.getFlatTypes()]).then(([r, ft]) => {
      setRates(r); setFlatTypes(ft); setLoading(false);
    });
  }, []);

  function handleSaved(saved: MaintenanceRate) {
    setRates(prev => {
      const idx = prev.findIndex(r => r.rateId === saved.rateId);
      return idx >= 0 ? prev.map(r => r.rateId === saved.rateId ? saved : r) : [...prev, saved];
    });
    setEditRate(undefined);
  }

  async function handleDelete(rateId: number) {
    if (!confirm('Delete this maintenance rate?')) return;
    await property.deleteMaintenanceRate(rateId);
    setRates(prev => prev.filter(r => r.rateId !== rateId));
  }

  // Group rates by flat type for summary
  const grouped = flatTypes.map(ft => ({
    ft,
    rates: rates.filter(r => r.flatTypeId === ft.flatTypeId),
  }));

  return (
    <div>
      {editRate !== undefined && (
        <RateModal
          rate={editRate}
          flatTypes={flatTypes}
          onClose={() => setEditRate(undefined)}
          onSaved={handleSaved}
        />
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
            <a href="/buildings"
              style={{ padding: '6px 14px', borderRadius: 7, border: '1px solid #ddd', background: '#fff', textDecoration: 'none', color: '#555', fontSize: 13, fontWeight: 600 }}>
              ← Buildings
            </a>
            <h1 style={{ fontSize: 23, fontWeight: 800, margin: 0 }}>⚙️ Maintenance Rate Configuration</h1>
          </div>
          <p style={{ fontSize: 13, color: '#888', margin: 0 }}>
            Define monthly maintenance amounts per flat type and area. Rates are used as defaults when generating bills.
          </p>
        </div>
        <button onClick={() => setEditRate(null)}
          style={{ padding: '10px 22px', borderRadius: 10, border: 'none', background: '#1976D2', color: '#fff', cursor: 'pointer', fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap' }}>
          + Add Rate
        </button>
      </div>

      {/* Standard flat type reference */}
      <div style={{ background: '#FFFDE7', border: '1px solid #F9A825', borderRadius: 12, padding: '14px 20px', marginBottom: 22, fontSize: 13 }}>
        <strong>Standard Areas:</strong>
        &nbsp; 2BHK = 684.91 sq.ft &nbsp;·&nbsp; 3BHK = 872.64 sq.ft &nbsp;·&nbsp; Duplex = 1271.44 sq.ft
        &nbsp;|&nbsp; <em>Maintenance is calculated proportional to area (₹/sq.ft/month)</em>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 80, color: '#888' }}>Loading rates…</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {grouped.map(({ ft, rates: ftRates }) => {
            const color = FLAT_TYPE_COLOR[ft.typeName] ?? '#555';
            const bg    = FLAT_TYPE_BG[ft.typeName] ?? '#F5F5F5';
            return (
              <div key={ft.flatTypeId} style={{ background: '#fff', borderRadius: 14, border: '1px solid #eee', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,.05)' }}>
                {/* Header row */}
                <div style={{ background: bg, borderBottom: `2px solid ${color}22`, padding: '14px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ fontWeight: 900, fontSize: 16, color }}>{ft.typeName}</span>
                    <span style={{ fontSize: 12, color: '#888' }}>Default area: {ft.areaSqFt} sq.ft</span>
                    <span style={{ fontSize: 12, background: `${color}18`, color, padding: '2px 10px', borderRadius: 20, fontWeight: 700 }}>
                      {ftRates.length} rate{ftRates.length !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <button onClick={() => setEditRate(null)}
                    style={{ padding: '6px 14px', borderRadius: 7, border: `1px solid ${color}`, background: '#fff', color, cursor: 'pointer', fontSize: 12, fontWeight: 700 }}>
                    + Add {ft.typeName} Rate
                  </button>
                </div>

                {ftRates.length === 0 ? (
                  <div style={{ padding: '24px', textAlign: 'center', color: '#aaa', fontSize: 14 }}>
                    No rates configured for {ft.typeName} yet.
                  </div>
                ) : (
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ background: '#FAFAFA' }}>
                        {['Area (sq.ft)', 'Monthly (₹)', '₹ per sq.ft', 'Status', 'Actions'].map(h => (
                          <th key={h} style={{ textAlign: 'left', padding: '10px 24px', fontSize: 12, fontWeight: 700, color: '#888', textTransform: 'uppercase', letterSpacing: '.04em', borderBottom: '1px solid #eee' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {ftRates.map((r, i) => {
                        const perSqFt = (r.monthlyAmount / r.areaSqFt).toFixed(2);
                        return (
                          <tr key={r.rateId} style={{ borderBottom: i < ftRates.length - 1 ? '1px solid #F5F5F5' : 'none' }}>
                            <td style={{ padding: '14px 24px', fontWeight: 700, fontSize: 15 }}>{r.areaSqFt.toFixed(2)}</td>
                            <td style={{ padding: '14px 24px', fontWeight: 800, fontSize: 16, color }}>₹ {r.monthlyAmount.toLocaleString('en-IN')}</td>
                            <td style={{ padding: '14px 24px', color: '#888', fontSize: 13 }}>₹ {perSqFt}</td>
                            <td style={{ padding: '14px 24px' }}>
                              <span style={{ fontSize: 12, fontWeight: 700, padding: '3px 10px', borderRadius: 20, background: r.isActive ? '#E8F5E9' : '#F5F5F5', color: r.isActive ? '#2E7D32' : '#888' }}>
                                {r.isActive ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                            <td style={{ padding: '14px 24px' }}>
                              <div style={{ display: 'flex', gap: 8 }}>
                                <button onClick={() => setEditRate(r)}
                                  style={{ padding: '6px 12px', borderRadius: 7, border: '1px solid #ddd', background: '#FAFAFA', cursor: 'pointer', fontSize: 12, fontWeight: 600, color: '#555' }}>
                                  ✏️ Edit
                                </button>
                                <button onClick={() => handleDelete(r.rateId)}
                                  style={{ padding: '6px 10px', borderRadius: 7, border: '1px solid #FFCDD2', background: '#FFEBEE', cursor: 'pointer', fontSize: 12, color: '#C62828', fontWeight: 600 }}>
                                  🗑
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
