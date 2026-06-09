import { useState, useEffect, useCallback } from 'react';
import { property as propertyApi } from '../../api';
import type { Phase, Building } from '../../types';

const PHASE_COLORS: Record<number, string> = { 1: '#1565C0', 2: '#2E7D32', 3: '#AD1457' };
const DEFAULT_COLOR = '#607D8B';

// ── Shared UI helpers ─────────────────────────────────────────────────────────

function Btn({ children, onClick, variant = 'outline', color = '#1976D2', disabled = false, small = false }:
  { children: React.ReactNode; onClick?: () => void; variant?: 'solid' | 'outline' | 'ghost'; color?: string; disabled?: boolean; small?: boolean }) {
  const pad = small ? '5px 12px' : '8px 18px';
  const base: React.CSSProperties = {
    padding: pad, borderRadius: 8, fontSize: small ? 12 : 13, fontWeight: 700,
    cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.6 : 1,
    border: variant === 'solid' ? 'none' : `1.5px solid ${color}`,
    background: variant === 'solid' ? color : variant === 'ghost' ? 'transparent' : `${color}11`,
    color: variant === 'solid' ? '#fff' : color,
  };
  return <button style={base} onClick={onClick} disabled={disabled}>{children}</button>;
}

function Input({ value, onChange, placeholder, type = 'text', width }:
  { value: string | number; onChange: (v: string) => void; placeholder?: string; type?: string; width?: number }) {
  return (
    <input
      type={type}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      style={{ padding: '6px 10px', borderRadius: 6, border: '1.5px solid #ddd', fontSize: 13, width: width ?? 'auto', outline: 'none' }}
    />
  );
}

function Badge({ label, color }: { label: string; color: string }) {
  return <span style={{ padding: '2px 10px', borderRadius: 20, background: color, color: '#fff', fontSize: 12, fontWeight: 700 }}>{label}</span>;
}

// ── Phase Row ─────────────────────────────────────────────────────────────────

function PhaseRow({ phase, onSaved }: { phase: Phase; onSaved: (p: Phase) => void }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(phase.phaseName);
  const [code, setCode] = useState(phase.phaseCode);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const updated = await propertyApi.updatePhase(phase.phaseId, { phaseName: name, phaseCode: code });
      onSaved(updated as unknown as Phase);
      setEditing(false);
    } finally { setSaving(false); }
  };

  const cancel = () => { setEditing(false); setName(phase.phaseName); setCode(phase.phaseCode); };
  const color = PHASE_COLORS[phase.phaseId] ?? DEFAULT_COLOR;

  return (
    <tr style={{ borderBottom: '1px solid #f0f0f0' }}>
      <td style={{ padding: '12px 16px' }}><Badge label={phase.phaseCode} color={color} /></td>
      <td style={{ padding: '12px 16px' }}>
        {editing ? <Input value={name} onChange={setName} width={200} /> : <span style={{ fontWeight: 600 }}>{phase.phaseName}</span>}
      </td>
      <td style={{ padding: '12px 16px' }}>
        {editing ? <Input value={code} onChange={setCode} width={90} /> : <span style={{ color: '#888' }}>{phase.phaseCode}</span>}
      </td>
      <td style={{ padding: '12px 16px', textAlign: 'center' }}>{phase.buildingCount}</td>
      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
        {editing ? (
          <span style={{ display: 'inline-flex', gap: 6 }}>
            <Btn variant="solid" onClick={save} disabled={saving} small>{saving ? '…' : '✓ Save'}</Btn>
            <Btn variant="ghost" onClick={cancel} small>✕</Btn>
          </span>
        ) : (
          <Btn variant="ghost" onClick={() => setEditing(true)} small>✎ Edit</Btn>
        )}
      </td>
    </tr>
  );
}

// ── Building Row ──────────────────────────────────────────────────────────────

function BuildingRow({ building, phases, onSaved }: {
  building: Building; phases: Phase[]; onSaved: (b: Building) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(building.buildingName);
  const [code, setCode] = useState(building.buildingCode);
  const [floors, setFloors] = useState(building.totalFloors);
  const [isActive, setIsActive] = useState(building.isActive);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const updated = await propertyApi.updateBuilding(building.buildingId, {
        buildingName: name, buildingCode: code, totalFloors: floors, isActive,
      });
      onSaved(updated as unknown as Building);
      setEditing(false);
    } finally { setSaving(false); }
  };

  const cancel = () => {
    setEditing(false);
    setName(building.buildingName); setCode(building.buildingCode);
    setFloors(building.totalFloors); setIsActive(building.isActive);
  };

  const phaseColor = PHASE_COLORS[building.phaseId] ?? DEFAULT_COLOR;

  return (
    <tr style={{ borderBottom: '1px solid #f0f0f0', opacity: building.isActive ? 1 : 0.5 }}>
      <td style={{ padding: '12px 16px' }}>
        {editing ? <Input value={code} onChange={setCode} width={70} /> : <strong>{building.buildingCode}</strong>}
      </td>
      <td style={{ padding: '12px 16px' }}>
        {editing ? <Input value={name} onChange={setName} width={170} /> : building.buildingName}
      </td>
      <td style={{ padding: '12px 16px' }}><Badge label={building.phaseName} color={phaseColor} /></td>
      <td style={{ padding: '12px 16px', textAlign: 'center' }}>
        {editing
          ? <Input type="number" value={floors} onChange={v => setFloors(Number(v))} width={60} />
          : building.totalFloors}
      </td>
      <td style={{ padding: '12px 16px', textAlign: 'center' }}>
        {editing ? (
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 13 }}>
            <input type="checkbox" checked={isActive} onChange={e => setIsActive(e.target.checked)} />
            {isActive ? 'Active' : 'Inactive'}
          </label>
        ) : (
          <span style={{ padding: '2px 10px', borderRadius: 20, fontSize: 12, fontWeight: 700,
            background: building.isActive ? '#E8F5E9' : '#F5F5F5', color: building.isActive ? '#2E7D32' : '#888' }}>
            {building.isActive ? 'Active' : 'Inactive'}
          </span>
        )}
      </td>
      <td style={{ padding: '12px 16px', textAlign: 'center' }}>{building.totalFlats}</td>
      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
        {editing ? (
          <span style={{ display: 'inline-flex', gap: 6 }}>
            <Btn variant="solid" onClick={save} disabled={saving} small>{saving ? '…' : '✓ Save'}</Btn>
            <Btn variant="ghost" onClick={cancel} small>✕</Btn>
          </span>
        ) : (
          <Btn variant="ghost" onClick={() => setEditing(true)} small>✎ Edit</Btn>
        )}
      </td>
    </tr>
  );
}

// ── Add Phase Dialog ──────────────────────────────────────────────────────────

function AddPhaseDialog({ open, onClose, onAdded }: {
  open: boolean; onClose: () => void; onAdded: (p: Phase) => void;
}) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const reset = () => { setName(''); setCode(''); setError(''); };

  const submit = async () => {
    if (!name.trim() || !code.trim()) { setError('Phase name and code are required.'); return; }
    setSaving(true);
    try {
      const created = await propertyApi.createPhase({ phaseName: name.trim(), phaseCode: code.trim() });
      onAdded(created as unknown as Phase);
      onClose(); reset();
    } catch { setError('Failed to create phase.'); }
    finally { setSaving(false); }
  };

  if (!open) return null;
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)', zIndex: 9000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ background: '#fff', borderRadius: 14, padding: 28, width: 360, boxShadow: '0 8px 40px rgba(0,0,0,.18)' }}>
        <h3 style={{ margin: '0 0 18px', fontSize: 17, fontWeight: 800 }}>➕ Add New Phase</h3>
        {error && <div style={{ color: '#c62828', background: '#ffebee', borderRadius: 6, padding: '8px 12px', fontSize: 13, marginBottom: 12 }}>{error}</div>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <label style={{ fontSize: 13, fontWeight: 600, color: '#555' }}>
            Phase Name
            <div style={{ marginTop: 4 }}><Input value={name} onChange={setName} placeholder="e.g. Phase 4" width={300} /></div>
          </label>
          <label style={{ fontSize: 13, fontWeight: 600, color: '#555' }}>
            Phase Code
            <div style={{ marginTop: 4 }}><Input value={code} onChange={setCode} placeholder="e.g. PH4" width={300} /></div>
          </label>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
          <Btn variant="ghost" onClick={() => { onClose(); reset(); }}>Cancel</Btn>
          <Btn variant="solid" onClick={submit} disabled={saving}>{saving ? 'Creating…' : 'Create Phase'}</Btn>
        </div>
      </div>
    </div>
  );
}

// ── Add Building Dialog ───────────────────────────────────────────────────────

function AddBuildingDialog({ open, phases, onClose, onAdded }: {
  open: boolean; phases: Phase[]; onClose: () => void; onAdded: (b: Building) => void;
}) {
  const [phaseId, setPhaseId] = useState<number>(0);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [floors, setFloors] = useState('20');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (phases.length) setPhaseId(phases[0].phaseId);
  }, [phases]);

  const reset = () => { setCode(''); setName(''); setFloors('20'); setError(''); };

  const submit = async () => {
    if (!phaseId || !code.trim() || !name.trim() || Number(floors) < 1) {
      setError('All fields required; floors must be ≥ 1.'); return;
    }
    setSaving(true);
    try {
      const created = await propertyApi.createBuilding({ phaseId, buildingCode: code.trim(), buildingName: name.trim(), totalFloors: Number(floors) });
      onAdded(created as unknown as Building);
      onClose(); reset();
    } catch { setError('Failed to create building.'); }
    finally { setSaving(false); }
  };

  if (!open) return null;
  const sel: React.CSSProperties = { padding: '7px 10px', borderRadius: 6, border: '1.5px solid #ddd', fontSize: 13, width: 300 };
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)', zIndex: 9000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ background: '#fff', borderRadius: 14, padding: 28, width: 380, boxShadow: '0 8px 40px rgba(0,0,0,.18)' }}>
        <h3 style={{ margin: '0 0 18px', fontSize: 17, fontWeight: 800 }}>🏗️ Add New Building</h3>
        {error && <div style={{ color: '#c62828', background: '#ffebee', borderRadius: 6, padding: '8px 12px', fontSize: 13, marginBottom: 12 }}>{error}</div>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <label style={{ fontSize: 13, fontWeight: 600, color: '#555' }}>
            Phase
            <div style={{ marginTop: 4 }}>
              <select value={phaseId} onChange={e => setPhaseId(Number(e.target.value))} style={sel}>
                {phases.map(p => <option key={p.phaseId} value={p.phaseId}>{p.phaseName} ({p.phaseCode})</option>)}
              </select>
            </div>
          </label>
          <label style={{ fontSize: 13, fontWeight: 600, color: '#555' }}>
            Building Code
            <div style={{ marginTop: 4 }}><Input value={code} onChange={setCode} placeholder="e.g. A6" width={300} /></div>
          </label>
          <label style={{ fontSize: 13, fontWeight: 600, color: '#555' }}>
            Building Name
            <div style={{ marginTop: 4 }}><Input value={name} onChange={setName} placeholder="e.g. Tower A6" width={300} /></div>
          </label>
          <label style={{ fontSize: 13, fontWeight: 600, color: '#555' }}>
            Total Floors
            <div style={{ marginTop: 4 }}><Input type="number" value={floors} onChange={setFloors} width={100} /></div>
          </label>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
          <Btn variant="ghost" onClick={() => { onClose(); reset(); }}>Cancel</Btn>
          <Btn variant="solid" onClick={submit} disabled={saving}>{saving ? 'Creating…' : 'Create Building'}</Btn>
        </div>
      </div>
    </div>
  );
}

// ── Section Header ────────────────────────────────────────────────────────────

function SectionHeader({ icon, title, actionLabel, onAction }: { icon: string; title: string; actionLabel: string; onAction: () => void }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', background: '#F8F9FA', borderBottom: '1px solid #eee', borderRadius: '12px 12px 0 0' }}>
      <span style={{ fontWeight: 800, fontSize: 15 }}>{icon} {title}</span>
      <Btn variant="outline" onClick={onAction} small>+ {actionLabel}</Btn>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function BuildingConfigPage() {
  const [phases, setPhases] = useState<Phase[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [loading, setLoading] = useState(true);
  const [addPhaseOpen, setAddPhaseOpen] = useState(false);
  const [addBuildingOpen, setAddBuildingOpen] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [p, b] = await Promise.all([propertyApi.getPhases(), propertyApi.getBuildings()]);
      setPhases(p); setBuildings(b);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const thStyle: React.CSSProperties = { padding: '10px 16px', fontWeight: 700, fontSize: 12, color: '#666', textTransform: 'uppercase', letterSpacing: .5, background: '#FAFAFA', borderBottom: '2px solid #eee', textAlign: 'left' };

  if (loading) return <div style={{ textAlign: 'center', padding: 80, color: '#888' }}>Loading…</div>;

  return (
    <div>
      {/* Page header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 24 }}>
        <a href="/buildings" style={{ color: '#1976D2', textDecoration: 'none', fontSize: 13, fontWeight: 600 }}>← Buildings</a>
        <div>
          <h1 style={{ fontSize: 23, fontWeight: 800, margin: '0 0 3px' }}>🏗️ Building Configuration</h1>
          <p style={{ fontSize: 13, color: '#888', margin: 0 }}>Manage phase names, building codes and add new buildings</p>
        </div>
      </div>

      {/* Phases */}
      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #eee', boxShadow: '0 2px 8px rgba(0,0,0,.05)', marginBottom: 28 }}>
        <SectionHeader icon="📂" title="Phases" actionLabel="Add Phase" onAction={() => setAddPhaseOpen(true)} />
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {['Color', 'Phase Name', 'Code', 'Buildings', 'Actions'].map((h, i) => (
                  <th key={h} style={{ ...thStyle, textAlign: i >= 3 ? 'center' : 'left', width: i === 4 ? 120 : 'auto' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {phases.map(p => (
                <PhaseRow key={p.phaseId} phase={p}
                  onSaved={updated => setPhases(ps => ps.map(x => x.phaseId === updated.phaseId ? updated : x))} />
              ))}
              {phases.length === 0 && (
                <tr><td colSpan={5} style={{ padding: 32, textAlign: 'center', color: '#aaa' }}>No phases configured.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Buildings */}
      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #eee', boxShadow: '0 2px 8px rgba(0,0,0,.05)' }}>
        <SectionHeader icon="🏢" title="Buildings" actionLabel="Add Building" onAction={() => setAddBuildingOpen(true)} />
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {['Code', 'Name', 'Phase', 'Floors', 'Status', 'Flats', 'Actions'].map((h, i) => (
                  <th key={h} style={{ ...thStyle, textAlign: i >= 3 ? 'center' : 'left', width: i === 6 ? 120 : 'auto' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {buildings.map(b => (
                <BuildingRow key={b.buildingId} building={b} phases={phases}
                  onSaved={updated => setBuildings(bs => bs.map(x => x.buildingId === updated.buildingId ? updated : x))} />
              ))}
              {buildings.length === 0 && (
                <tr><td colSpan={7} style={{ padding: 32, textAlign: 'center', color: '#aaa' }}>No buildings configured.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AddPhaseDialog open={addPhaseOpen} onClose={() => setAddPhaseOpen(false)}
        onAdded={p => setPhases(ps => [...ps, p])} />
      <AddBuildingDialog open={addBuildingOpen} phases={phases} onClose={() => setAddBuildingOpen(false)}
        onAdded={b => setBuildings(bs => [...bs, b])} />
    </div>
  );
}
