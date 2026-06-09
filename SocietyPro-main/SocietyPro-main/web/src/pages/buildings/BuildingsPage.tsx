import { useState, useEffect, useRef, type CSSProperties, type FormEvent } from 'react';
import { property } from '../../api';
import type { Building, Floor, Flat, Phase, FlatType, MaintenanceRate } from '../../types';

// ─── Constants ────────────────────────────────────────────────────────────────

const PHASE_COLOR: Record<number, string> = { 1: '#1565C0', 2: '#2E7D32', 3: '#AD1457' };
const PHASE_BG:    Record<number, string> = { 1: '#E3F2FD', 2: '#E8F5E9', 3: '#FCE4EC' };

const STATUS_COLOR: Record<string, string> = {
  Vacant: '#2E7D32', Occupied: '#1565C0', UnderMaintenance: '#E65100',
};

/** Clockwise compass cycle */
const DIR_CYCLE = ['North', 'East', 'South', 'West'] as const;
/** Position offsets: 0=top, 1=right, 2=bottom, 3=left */
const SIDE_OFFSET: Record<string, number> = { top: 0, right: 1, bottom: 2, left: 3 };

/**
 * Returns the direction label for each side given a facing direction (= top side).
 * Clockwise from top: top → right → bottom → left
 */
function getCompassLabels(facingDir: string) {
  const idx = DIR_CYCLE.indexOf(facingDir as typeof DIR_CYCLE[number]);
  const i = idx === -1 ? 0 : idx;
  return {
    top:    DIR_CYCLE[i],
    right:  DIR_CYCLE[(i + 1) % 4],
    bottom: DIR_CYCLE[(i + 2) % 4],
    left:   DIR_CYCLE[(i + 3) % 4],
  };
}

/**
 * Given which side the user clicked and the direction they want on that side,
 * compute the new facingDirection (= top direction).
 */
function sideToFacing(side: string, dir: string): string {
  const p = SIDE_OFFSET[side] ?? 0;
  const d = DIR_CYCLE.indexOf(dir as typeof DIR_CYCLE[number]);
  if (d === -1) return 'North';
  return DIR_CYCLE[(d - p + 4) % 4];
}
const STATUS_BG: Record<string, string> = {
  Vacant: '#E8F5E9', Occupied: '#E3F2FD', UnderMaintenance: '#FFF3E0',
};
const STATUS_LABEL: Record<string, string> = {
  Vacant: 'Vacant', Occupied: 'Occupied', UnderMaintenance: 'Maintenance',
};

const DIR_ICON: Record<string, string>  = { North: '↑', South: '↓', East: '→', West: '←' };
const DIR_COLOR: Record<string, string> = { East: '#1565C0', West: '#2E7D32', North: '#6A1B9A', South: '#C62828' };
const DIR_BG:    Record<string, string> = { East: '#E3F2FD', West: '#E8F5E9', North: '#F3E5F5', South: '#FFEBEE' };

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * CSS grid-area for each sortOrder — clockwise from top-left:
 *   1 = TL (x01), 2 = TR (x02), 3 = BR (x03), 4 = BL (x04)
 * Drag-drop swaps sortOrders; CSS places each flat in the correct cell automatically.
 */
const CLOCKWISE_AREA: Record<number, string> = {
  1: '1 / 1',  // Top-Left    → first flat  (101, 201…)
  2: '1 / 2',  // Top-Right   → second flat (102, 202…)
  3: '2 / 2',  // Bottom-Right → third flat  (103, 203…)
  4: '2 / 1',  // Bottom-Left  → fourth flat (104, 204…)
};

// ─── Flat Edit Modal ──────────────────────────────────────────────────────────

function FlatEditModal({ flat, flatTypes, maintenanceRates, onClose, onSaved }: {
  flat: Flat; flatTypes: FlatType[]; maintenanceRates: MaintenanceRate[];
  onClose: () => void; onSaved: (updated: Flat) => void;
}) {
  const [status, setStatus] = useState(flat.occupancyStatus);
  const [typeId, setTypeId] = useState(flat.flatTypeId);
  const [refuge, setRefuge] = useState(flat.isRefugeArea);
  const [saving, setSaving] = useState(false);
  const [err, setErr]       = useState('');

  const selectedRate = maintenanceRates.find(r => r.flatTypeId === typeId);
  const area   = selectedRate?.areaSqFt ?? 0;
  const amount = selectedRate?.monthlyAmount ?? 0;

  async function handleSave(e: FormEvent) {
    e.preventDefault(); setSaving(true); setErr('');
    try {
      const updated = await property.updateFlat(flat.flatId, {
        occupancyStatus: status,
        flatTypeId: typeId,
        isRefugeArea: refuge,
      });
      onSaved(updated);
    } catch { setErr('Failed to save. Please try again.'); }
    finally { setSaving(false); }
  }

  const readonlyStyle: CSSProperties = {
    display: 'block', width: '100%', marginTop: 6, padding: '9px 12px',
    border: '1px solid #eee', borderRadius: 8, fontSize: 14,
    background: '#F8F9FA', color: '#333', boxSizing: 'border-box', fontWeight: 600,
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={onClose}>
      <div style={{ background: '#fff', borderRadius: 14, padding: '28px 32px', width: 460, boxShadow: '0 8px 40px rgba(0,0,0,.18)' }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>{flat.flatCode}</h2>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: '#888' }}>Edit flat details</p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#888' }}>✕</button>
        </div>

        {err && <div style={{ background: '#FFEBEE', color: '#c62828', padding: '10px 14px', borderRadius: 8, marginBottom: 14, fontSize: 13 }}>{err}</div>}

        <form onSubmit={handleSave}>
          {/* Flat Type */}
          <label style={{ display: 'block', marginBottom: 14 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#888', textTransform: 'uppercase', letterSpacing: '.04em' }}>Flat Type</span>
            <select value={typeId} onChange={e => setTypeId(Number(e.target.value))}
              style={{ display: 'block', width: '100%', marginTop: 6, padding: '9px 12px', border: '1px solid #ddd', borderRadius: 8, fontSize: 14, background: '#fff' }}>
              {flatTypes.map(ft => <option key={ft.flatTypeId} value={ft.flatTypeId}>{ft.typeName}</option>)}
            </select>
          </label>

          {/* Area + Maintenance — read-only, derived from config */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
            <div>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#888', textTransform: 'uppercase', letterSpacing: '.04em' }}>Area (sq.ft)</span>
              <div style={readonlyStyle}>{area} sq.ft</div>
              <span style={{ fontSize: 11, color: '#aaa' }}>From flat type</span>
            </div>
            <div>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#888', textTransform: 'uppercase', letterSpacing: '.04em' }}>Monthly Maintenance</span>
              <div style={readonlyStyle}>₹{amount?.toLocaleString('en-IN')}</div>
              <span style={{ fontSize: 11, color: '#aaa' }}>From rate config</span>
            </div>
          </div>

          {/* Status */}
          <label style={{ display: 'block', marginBottom: 14 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#888', textTransform: 'uppercase', letterSpacing: '.04em' }}>Status</span>
            <select value={status} onChange={e => setStatus(e.target.value as Flat['occupancyStatus'])}
              style={{ display: 'block', width: '100%', marginTop: 6, padding: '9px 12px', border: '1px solid #ddd', borderRadius: 8, fontSize: 14, background: '#fff' }}>
              <option value="Vacant">Vacant</option>
              <option value="Occupied">Occupied</option>
              <option value="UnderMaintenance">Under Maintenance</option>
            </select>
          </label>

          {/* Refuge */}
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px', border: '1px solid #ddd', borderRadius: 8, marginBottom: 20, cursor: 'pointer' }}>
            <input type="checkbox" checked={refuge} onChange={e => setRefuge(e.target.checked)}
              style={{ width: 18, height: 18, accentColor: '#E53935', cursor: 'pointer' }} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, color: '#E53935' }}>🚒 Mark as Refuge Area</div>
              <div style={{ fontSize: 12, color: '#888' }}>This flat serves as an emergency refuge/exit on this floor</div>
            </div>
          </label>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <button type="button" onClick={onClose}
              style={{ padding: '9px 20px', borderRadius: 8, border: '1px solid #ddd', background: '#fff', cursor: 'pointer', fontSize: 14 }}>Cancel</button>
            <button type="submit" disabled={saving}
              style={{ padding: '9px 22px', borderRadius: 8, border: 'none', background: '#1976D2', color: '#fff', cursor: saving ? 'not-allowed' : 'pointer', fontWeight: 700, fontSize: 14, opacity: saving ? .7 : 1 }}>
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Add Flat Modal ───────────────────────────────────────────────────────────

function AddFlatModal({ floor, flatTypes, maintenanceRates, existingCount, onClose, onAdded }: {
  floor: Floor; flatTypes: FlatType[]; maintenanceRates: MaintenanceRate[];
  existingCount: number; onClose: () => void; onAdded: (flat: Flat) => void;
}) {
  const [typeId, setTypeId] = useState(flatTypes[0]?.flatTypeId ?? 1);
  const [num, setNum]       = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr]       = useState('');

  const selectedRate = maintenanceRates.find(r => r.flatTypeId === typeId);
  const area   = selectedRate?.areaSqFt ?? 0;
  const amount = selectedRate?.monthlyAmount ?? 0;

  const floorOrdinal = floor.floorNumber - 1;
  const nextNum = `${floorOrdinal * 100 + existingCount + 1}`;

  async function handleAdd(e: FormEvent) {
    e.preventDefault(); setSaving(true); setErr('');
    try {
      const added = await property.addFlat({ floorId: floor.floorId, flatTypeId: typeId, flatNumber: num || nextNum });
      onAdded(added);
    } catch { setErr('Failed to add flat.'); }
    finally { setSaving(false); }
  }

  const readonlyStyle: CSSProperties = {
    display: 'block', width: '100%', marginTop: 6, padding: '9px 12px',
    border: '1px solid #eee', borderRadius: 8, fontSize: 14,
    background: '#F8F9FA', color: '#333', boxSizing: 'border-box', fontWeight: 600,
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={onClose}>
      <div style={{ background: '#fff', borderRadius: 14, padding: '28px 32px', width: 400, boxShadow: '0 8px 40px rgba(0,0,0,.18)' }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Add Flat — {floor.floorLabel}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#888' }}>✕</button>
        </div>
        {err && <div style={{ background: '#FFEBEE', color: '#c62828', padding: '10px 14px', borderRadius: 8, marginBottom: 14, fontSize: 13 }}>{err}</div>}
        <form onSubmit={handleAdd}>
          <label style={{ display: 'block', marginBottom: 14 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#888', textTransform: 'uppercase', letterSpacing: '.04em' }}>Flat Number</span>
            <input value={num} onChange={e => setNum(e.target.value)} placeholder={nextNum}
              style={{ display: 'block', width: '100%', marginTop: 6, padding: '9px 12px', border: '1px solid #ddd', borderRadius: 8, fontSize: 14, boxSizing: 'border-box' }} />
            <span style={{ fontSize: 11, color: '#888' }}>Suggested: {nextNum}</span>
          </label>
          <label style={{ display: 'block', marginBottom: 14 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#888', textTransform: 'uppercase', letterSpacing: '.04em' }}>Flat Type</span>
            <select value={typeId} onChange={e => setTypeId(Number(e.target.value))}
              style={{ display: 'block', width: '100%', marginTop: 6, padding: '9px 12px', border: '1px solid #ddd', borderRadius: 8, fontSize: 14, background: '#fff' }}>
              {flatTypes.map(ft => <option key={ft.flatTypeId} value={ft.flatTypeId}>{ft.typeName}</option>)}
            </select>
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 20 }}>
            <div>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#888', textTransform: 'uppercase', letterSpacing: '.04em' }}>Area (sq.ft)</span>
              <div style={readonlyStyle}>{area} sq.ft</div>
              <span style={{ fontSize: 11, color: '#aaa' }}>From flat type</span>
            </div>
            <div>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#888', textTransform: 'uppercase', letterSpacing: '.04em' }}>Maintenance/mo</span>
              <div style={readonlyStyle}>₹{amount?.toLocaleString('en-IN')}</div>
              <span style={{ fontSize: 11, color: '#aaa' }}>From rate config</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <button type="button" onClick={onClose} style={{ padding: '9px 20px', borderRadius: 8, border: '1px solid #ddd', background: '#fff', cursor: 'pointer', fontSize: 14 }}>Cancel</button>
            <button type="submit" disabled={saving}
              style={{ padding: '9px 22px', borderRadius: 8, border: 'none', background: '#2E7D32', color: '#fff', cursor: saving ? 'not-allowed' : 'pointer', fontWeight: 700, fontSize: 14 }}>
              {saving ? 'Adding…' : '+ Add Flat'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Flat Card ────────────────────────────────────────────────────────────────

function FlatCard({ flat, isDragging, isOver, onDragStart, onDragOver, onDrop, onEdit, onDelete }: {
  flat: Flat; isDragging: boolean; isOver: boolean;
  onDragStart: () => void; onDragOver: (e: React.DragEvent) => void;
  onDrop: () => void; onEdit: () => void; onDelete: () => void;
}) {
  const sc = STATUS_COLOR[flat.occupancyStatus] ?? '#888';

  return (
    <div
      draggable onDragStart={onDragStart} onDragOver={onDragOver} onDrop={onDrop}
      style={{
        background: flat.isRefugeArea ? '#FFF8E1' : (isOver ? '#F0F4FF' : '#fff'),
        border: flat.isRefugeArea ? '2px solid #F57F17' : isOver ? '2px dashed #1976D2' : `2px solid ${sc}22`,
        borderRadius: 12, padding: '14px 16px', cursor: 'grab',
        opacity: isDragging ? 0.4 : 1, transition: 'all .15s', userSelect: 'none', position: 'relative',
      }}>

      {flat.isRefugeArea && (
        <div style={{ position: 'absolute', top: 8, left: 12, background: '#F57F17', color: '#fff', fontSize: 10, fontWeight: 800, padding: '2px 8px', borderRadius: 10, letterSpacing: '.05em' }}>
          🚒 REFUGE
        </div>
      )}

      <div style={{ position: 'absolute', top: 8, right: 12, color: '#ccc', fontSize: 13, cursor: 'grab' }}>⠿</div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: flat.isRefugeArea ? 16 : 0, marginBottom: 6 }}>
        <div style={{ fontSize: 17, fontWeight: 900 }}>{flat.flatCode}</div>
        <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20, background: '#EDE7F6', color: '#5E35B1' }}>{flat.flatType}</span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
        <div style={{ width: 8, height: 8, borderRadius: '50%', background: sc }} />
        <span style={{ fontSize: 12, fontWeight: 600, color: sc }}>{STATUS_LABEL[flat.occupancyStatus]}</span>
      </div>

      <div style={{ fontSize: 11, color: '#888', marginBottom: 12 }}>
        📐 {flat.areaSqFt} sq.ft · ₹{flat.maintenanceAmountMonthly?.toLocaleString('en-IN')}/mo
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={e => { e.stopPropagation(); onEdit(); }}
          style={{ flex: 1, padding: '6px', borderRadius: 7, border: '1px solid #ddd', background: '#FAFAFA', cursor: 'pointer', fontSize: 12, color: '#555', fontWeight: 600 }}>✏️ Edit</button>
        <button onClick={e => { e.stopPropagation(); onDelete(); }}
          style={{ padding: '6px 10px', borderRadius: 7, border: '1px solid #FFCDD2', background: '#FFEBEE', cursor: 'pointer', fontSize: 12, color: '#C62828', fontWeight: 600 }}>🗑</button>
      </div>
    </div>
  );
}

// ─── Direction Modal ──────────────────────────────────────────────────────────

function DirectionModal({ current, onSelect, onClose }: {
  current?: string; onSelect: (dir: string) => void; onClose: () => void;
}) {
  const dirs = ['North', 'South', 'East', 'West'];
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100 }} onClick={onClose}>
      <div style={{ background: '#fff', borderRadius: 14, padding: '28px 32px', width: 320, boxShadow: '0 8px 40px rgba(0,0,0,.18)' }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>🧭 Building Direction</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#888' }}>✕</button>
        </div>
        <p style={{ margin: '0 0 16px', fontSize: 13, color: '#888' }}>Select the primary facing direction of this building.</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {dirs.map(d => (
            <button key={d} onClick={() => { onSelect(d); onClose(); }}
              style={{
                padding: '14px', borderRadius: 10,
                border: `2px solid ${current === d ? (DIR_COLOR[d] ?? '#1976D2') : '#eee'}`,
                background: current === d ? (DIR_BG[d] ?? '#E3F2FD') : '#fff',
                cursor: 'pointer', fontWeight: 700, fontSize: 15,
                color: current === d ? (DIR_COLOR[d] ?? '#1565C0') : '#333',
              }}>
              {DIR_ICON[d]} {d}
            </button>
          ))}
        </div>
        {current && (
          <button onClick={() => { onSelect(''); onClose(); }}
            style={{ marginTop: 12, width: '100%', padding: '8px', borderRadius: 8, border: '1px solid #eee', background: '#fafafa', cursor: 'pointer', fontSize: 13, color: '#888' }}>
            Clear Direction
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Floor Plan View ──────────────────────────────────────────────────────────

function FloorPlanView({ building, flatTypes, maintenanceRates, onBack, onDirUpdated }: {
  building: Building; flatTypes: FlatType[]; maintenanceRates: MaintenanceRate[];
  onBack: () => void; onDirUpdated: (dir: string) => void;
}) {
  const [floors, setFloors]       = useState<Floor[]>([]);
  const [selectedFloor, setFloor] = useState<Floor | null>(null);
  const [flats, setFlats]         = useState<Flat[]>([]);
  const [loading, setLoading]     = useState(true);
  const [loadingFlats, setLF]     = useState(false);
  const [editFlat, setEditFlat]   = useState<Flat | null>(null);
  const [addFlatFloor, setAFF]    = useState<Floor | null>(null);
  const [draggedId, setDraggedId] = useState<number | null>(null);
  const [overId, setOverId]       = useState<number | null>(null);
  const [addingFloor, setAddingFloor] = useState(false);
  const [showDirModal, setShowDirModal] = useState(false);
  const [buildingDir, setBuildingDir]   = useState(building.facingDirection ?? '');
  const [compassPickerSide, setCompassPickerSide] = useState<string | null>(null);
  const [refugeFloorIds, setRefugeFloorIds] = useState<Set<number>>(new Set());
  const saveTimer                 = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    property.getFloors(building.buildingId).then(data => {
      const residential = data.filter(f => f.floorNumber > 1);
      setFloors(residential);
      if (residential.length) setFloor(residential[0]);
      setLoading(false);
    });
  }, [building.buildingId]);

  useEffect(() => {
    if (!selectedFloor) return;
    setLF(true);
    property.getFlats({ buildingId: building.buildingId, floorId: selectedFloor.floorId, pageSize: 20 })
      .then(r => { setFlats([...r.items].sort((a, b) => a.sortOrder - b.sortOrder)); setLF(false); });
  }, [selectedFloor, building.buildingId]);

  // Load all flats for the building to detect which floors have refuge areas
  useEffect(() => {
    property.getFlats({ buildingId: building.buildingId, pageSize: 500 })
      .then(r => {
        const ids = new Set<number>(r.items.filter(f => f.isRefugeArea).map(f => f.floorId));
        setRefugeFloorIds(ids);
      });
  }, [building.buildingId]);

  function handleFlatSaved(updated: Flat) {
    setFlats(prev => prev.map(f => f.flatId === updated.flatId ? updated : f));
    setEditFlat(null);
    // Re-derive refuge status for this floor from updated flats list
    setRefugeFloorIds(prev => {
      const next = new Set(prev);
      const currentFlats = flats.map(f => f.flatId === updated.flatId ? updated : f);
      if (currentFlats.some(f => f.isRefugeArea)) next.add(updated.floorId);
      else next.delete(updated.floorId);
      return next;
    });
  }

  function handleFlatAdded(added: Flat) {
    setFlats(prev => [...prev, added]);
    setAFF(null);
    if (selectedFloor) setFloor({ ...selectedFloor, flatCount: selectedFloor.flatCount + 1 });
  }

  async function handleDeleteFlat(flatId: number) {
    if (!confirm('Remove this flat? This cannot be undone if residents are assigned.')) return;
    await property.deleteFlat(flatId);
    setFlats(prev => prev.filter(f => f.flatId !== flatId));
  }

  async function handleDeleteFloor(floorId: number) {
    if (!confirm('Delete this entire floor and all its flats? This cannot be undone.')) return;
    try {
      await property.deleteFloor(floorId);
      const newFloors = floors.filter(f => f.floorId !== floorId);
      setFloors(newFloors);
      if (selectedFloor?.floorId === floorId) setFloor(newFloors[0] ?? null);
    } catch (e: any) {
      alert(e?.response?.data?.error ?? 'Cannot delete floor with active residents.');
    }
  }

  async function handleAddFloor() {
    setAddingFloor(true);
    try {
      // Next floor number = max existing + 1
      const allFloors = await property.getFloors(building.buildingId);
      const maxFloor = allFloors.reduce((m, f) => Math.max(m, f.floorNumber), 0);
      const nextNum = maxFloor + 1;
      const ordinal = nextNum - 1; // residential ordinal
      const labels: Record<number, string> = { 2: '1st', 3: '2nd', 4: '3rd' };
      const suffix = ordinal >= 4 ? `${ordinal}th` : labels[nextNum] ?? `${ordinal}th`;
      const label = `${suffix} Floor`;
      const newFloor = await property.addFloor({ buildingId: building.buildingId, floorNumber: nextNum, floorLabel: label });
      setFloors(prev => [...prev, newFloor]);
      setFloor(newFloor);
    } catch (e: any) {
      alert(e?.response?.data?.error ?? 'Failed to add floor.');
    } finally { setAddingFloor(false); }
  }

  async function handleBuildingDirSelect(dir: string) {
    setBuildingDir(dir);
    try { await property.updateBuilding(building.buildingId, { facingDirection: dir || undefined }); } catch { /* ignore */ }
    onDirUpdated(dir);
  }

  async function handleCompassPick(dir: string) {
    if (!compassPickerSide) return;
    const newFacing = sideToFacing(compassPickerSide, dir);
    setCompassPickerSide(null);
    await handleBuildingDirSelect(newFacing);
  }

  function rotateCompass() {
    const cur = DIR_CYCLE.indexOf((buildingDir || 'North') as typeof DIR_CYCLE[number]);
    const next = DIR_CYCLE[(cur + 1) % 4];
    handleBuildingDirSelect(next);
  }

  function handleDrop(targetFlatId: number) {
    if (!draggedId || draggedId === targetFlatId) { setDraggedId(null); setOverId(null); return; }
    const dragged = flats.find(f => f.flatId === draggedId)!;
    const target  = flats.find(f => f.flatId === targetFlatId)!;
    const newFlats = flats.map(f => {
      if (f.flatId === draggedId)    return { ...f, sortOrder: target.sortOrder };
      if (f.flatId === targetFlatId) return { ...f, sortOrder: dragged.sortOrder };
      return f;
    }).sort((a, b) => a.sortOrder - b.sortOrder);
    setFlats(newFlats);
    setDraggedId(null); setOverId(null);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      property.reorderFlats(selectedFloor!.floorId, [
        { flatId: draggedId,    sortOrder: target.sortOrder },
        { flatId: targetFlatId, sortOrder: dragged.sortOrder },
      ]);
    }, 400);
  }

  const phColor = PHASE_COLOR[building.phaseId] ?? '#555';
  const phBg    = PHASE_BG[building.phaseId] ?? '#eee';

  return (
    <>
      {editFlat && <FlatEditModal flat={editFlat} flatTypes={flatTypes} maintenanceRates={maintenanceRates} onClose={() => setEditFlat(null)} onSaved={handleFlatSaved} />}
      {addFlatFloor && <AddFlatModal floor={addFlatFloor} flatTypes={flatTypes} maintenanceRates={maintenanceRates} existingCount={flats.length} onClose={() => setAFF(null)} onAdded={handleFlatAdded} />}
      {showDirModal && <DirectionModal current={buildingDir} onSelect={handleBuildingDirSelect} onClose={() => setShowDirModal(false)} />}
      {compassPickerSide && (
        <DirectionModal
          current={buildingDir ? getCompassLabels(buildingDir)[compassPickerSide as keyof ReturnType<typeof getCompassLabels>] : undefined}
          onSelect={handleCompassPick}
          onClose={() => setCompassPickerSide(null)}
        />
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
        <button onClick={onBack}
          style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #ddd', background: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
          ← Back
        </button>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>{building.buildingName}</h2>
            <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20, background: phBg, color: phColor }}>{building.phaseName}</span>
            <button onClick={() => setShowDirModal(true)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 5,
                padding: '4px 12px', borderRadius: 20, border: '1px solid #ddd',
                background: buildingDir ? (DIR_BG[buildingDir] ?? '#f5f5f5') : '#f5f5f5',
                color: buildingDir ? (DIR_COLOR[buildingDir] ?? '#555') : '#888',
                cursor: 'pointer', fontWeight: 700, fontSize: 12,
              }}>
              {buildingDir ? `${DIR_ICON[buildingDir]} ${buildingDir} Facing` : '🧭 Set Direction'}
            </button>
            <button onClick={rotateCompass} title="Rotate compass 90° clockwise"
              style={{ padding: '4px 10px', borderRadius: 20, border: '1px solid #ddd', background: '#f5f5f5', cursor: 'pointer', fontSize: 14, fontWeight: 700, color: '#555' }}>
              ↻ Rotate
            </button>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#888' }}>
            Clockwise from top-left: 01 = TL · 02 = TR · 03 = BR · 04 = BL · Drag ⠿ to rearrange
          </p>
        </div>
      </div>

      {loading ? <div style={{ textAlign: 'center', padding: 60, color: '#888' }}>Loading floors…</div> : (
        <div style={{ display: 'flex', gap: 24 }}>

          {/* Floor selector — horizontal readable tiles */}
          <div style={{ background: '#fff', border: '1px solid #eee', borderRadius: 14, width: 160, flexShrink: 0, display: 'flex', flexDirection: 'column', maxHeight: 640 }}>
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#888', padding: '10px 14px 8px', borderBottom: '1px solid #eee', flexShrink: 0 }}>FLOORS</div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '6px' }}>
              {[...floors].reverse().map(fl => {
                const active = fl.floorId === selectedFloor?.floorId;
                const refuge = refugeFloorIds.has(fl.floorId);

                return (
                  <div key={fl.floorId}
                    title={refuge ? `${fl.floorLabel} · Has refuge flat` : fl.floorLabel}
                    onClick={() => setFloor(fl)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 8,
                      padding: '9px 10px', marginBottom: 3, borderRadius: 9,
                      cursor: 'pointer', userSelect: 'none', position: 'relative',
                      background: active ? '#1976D2' : refuge ? '#FFF8E1' : '#F8F9FA',
                      border: active ? '1.5px solid #1565C0' : refuge ? '1.5px solid #F57F17' : '1.5px solid transparent',
                      transition: 'all .12s',
                    }}>

                    {/* Refuge icon */}
                    {refuge ? (
                      <span style={{ fontSize: 12, lineHeight: 1, flexShrink: 0 }} title="Has refuge flat">🚒</span>
                    ) : (
                      <div style={{ width: 6, height: 6, borderRadius: '50%', flexShrink: 0, background: active ? 'rgba(255,255,255,.5)' : '#D0D0D0' }} />
                    )}

                    {/* Floor label */}
                    <span style={{ flex: 1, fontSize: 13, fontWeight: active ? 800 : 600, color: active ? '#fff' : refuge ? '#BF360C' : '#333', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {fl.floorLabel.replace(' Floor', '')}
                    </span>

                    {/* Flat count badge */}
                    <span style={{
                      fontSize: 10, fontWeight: 700, minWidth: 18, textAlign: 'center',
                      padding: '1px 5px', borderRadius: 10, flexShrink: 0,
                      background: active ? 'rgba(255,255,255,.2)' : refuge ? '#FFE0B2' : '#E8E8E8',
                      color: active ? '#fff' : refuge ? '#E65100' : '#666',
                    }}>
                      {fl.flatCount}
                    </span>

                    {/* Delete button — active floor only */}
                    {active && (
                      <button onClick={e => { e.stopPropagation(); handleDeleteFloor(fl.floorId); }}
                        title="Delete floor"
                        style={{ padding: '2px 5px', borderRadius: 5, border: 'none', background: 'rgba(255,255,255,.15)', color: '#fff', cursor: 'pointer', fontSize: 10, flexShrink: 0 }}>
                        🗑
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Add floor button */}
            <div style={{ borderTop: '1px solid #eee', padding: '8px' }}>
              <button onClick={handleAddFloor} disabled={addingFloor}
                style={{ width: '100%', padding: '8px 0', borderRadius: 8, border: 'none', background: '#E8F5E9', color: '#2E7D32', cursor: addingFloor ? 'not-allowed' : 'pointer', fontWeight: 700, fontSize: 12 }}>
                {addingFloor ? '…' : '+ Add Floor'}
              </button>
            </div>
          </div>

          {/* Flat grid with compass labels */}
          <div style={{ flex: 1 }}>
            {selectedFloor && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <div>
                  <h3 style={{ margin: '0 0 2px', fontSize: 16, fontWeight: 800 }}>{selectedFloor.floorLabel}</h3>
                  <p style={{ margin: 0, fontSize: 13, color: '#888' }}>{flats.length} flats · drag ⠿ to rearrange positions</p>
                </div>
                <button onClick={() => setAFF(selectedFloor)}
                  style={{ padding: '7px 16px', borderRadius: 8, border: 'none', background: '#2E7D32', color: '#fff', cursor: 'pointer', fontWeight: 700, fontSize: 13 }}>
                  + Add Flat
                </button>
              </div>
            )}

            {loadingFlats ? <div style={{ textAlign: 'center', padding: 48, color: '#888' }}>Loading flats…</div> : (
              /* Compass-wrapped flat grid */
              <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr auto', gridTemplateRows: 'auto 1fr auto', gap: 0, alignItems: 'stretch' }}>

                {/* Top label */}
                {(() => {
                  const compass = getCompassLabels(buildingDir || 'North');
                  const topDir  = compass.top;
                  const rightDir = compass.right;
                  const bottomDir = compass.bottom;
                  const leftDir = compass.left;

                  const LabelBtn = ({ side, dir, vertical }: { side: string; dir: string; vertical?: boolean }) => (
                    <button
                      onClick={() => setCompassPickerSide(side)}
                      title={`Click to change — currently ${dir}`}
                      style={{
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4,
                        background: DIR_BG[dir] ?? '#F5F5F5', color: DIR_COLOR[dir] ?? '#888',
                        border: `1px solid ${DIR_COLOR[dir] ?? '#ccc'}44`, borderRadius: 20,
                        padding: vertical ? '6px 8px' : '4px 14px',
                        cursor: 'pointer', fontWeight: 800, fontSize: 11, letterSpacing: '.07em',
                        writingMode: vertical ? 'vertical-rl' : undefined,
                        transform: vertical && side === 'left' ? 'rotate(180deg)' : undefined,
                        whiteSpace: 'nowrap',
                      }}>
                      {side === 'top'    && `↑ ${dir.toUpperCase()}`}
                      {side === 'bottom' && `↓ ${dir.toUpperCase()}`}
                      {side === 'right'  && `${dir.toUpperCase()} →`}
                      {side === 'left'   && `← ${dir.toUpperCase()}`}
                    </button>
                  );

                  return (
                    <>
                      {/* Top */}
                      <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '8px 0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <LabelBtn side="top" dir={topDir} />
                      </div>

                      {/* Left */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 10px' }}>
                        <LabelBtn side="left" dir={leftDir} vertical />
                      </div>

                      {/* Flat grid — clockwise CSS placement by sortOrder */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: 'auto auto', gap: 14 }} onDragOver={e => e.preventDefault()}>
                        {flats.map(flat => {
                          const area = CLOCKWISE_AREA[flat.sortOrder];
                          return (
                            <div key={flat.flatId} style={area ? { gridArea: area } : {}}>
                              <FlatCard flat={flat}
                                isDragging={draggedId === flat.flatId}
                                isOver={overId === flat.flatId && draggedId !== flat.flatId}
                                onDragStart={() => setDraggedId(flat.flatId)}
                                onDragOver={e => { e.preventDefault(); setOverId(flat.flatId); }}
                                onDrop={() => handleDrop(flat.flatId)}
                                onEdit={() => setEditFlat(flat)}
                                onDelete={() => handleDeleteFlat(flat.flatId)}
                              />
                            </div>
                          );
                        })}
                        {flats.length === 0 && (
                          <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 48, color: '#888', border: '2px dashed #ddd', borderRadius: 12 }}>
                            No flats on this floor.
                            <button onClick={() => setAFF(selectedFloor!)}
                              style={{ display: 'block', margin: '12px auto 0', padding: '8px 20px', borderRadius: 8, border: 'none', background: '#1976D2', color: '#fff', cursor: 'pointer', fontWeight: 700 }}>
                              + Add First Flat
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Right */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 10px' }}>
                        <LabelBtn side="right" dir={rightDir} vertical />
                      </div>

                      {/* Bottom */}
                      <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '8px 0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <LabelBtn side="bottom" dir={bottomDir} />
                      </div>
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

// ─── Building Card ────────────────────────────────────────────────────────────

function BuildingCard({ building, onView, onEditDir }: { building: Building; onView: () => void; onEditDir: () => void }) {
  const pct     = building.totalFlats ? Math.round((building.occupiedFlats / building.totalFlats) * 100) : 0;
  const phColor = PHASE_COLOR[building.phaseId] ?? '#555';
  const phBg    = PHASE_BG[building.phaseId] ?? '#eee';
  const vacant  = building.totalFlats - building.occupiedFlats;

  return (
    <div style={{ background: '#fff', borderRadius: 14, padding: '22px 24px', border: '1px solid #eee', boxShadow: '0 2px 8px rgba(0,0,0,.06)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
        <div style={{ width: 52, height: 52, borderRadius: 12, background: '#1976D2', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: '#fff', fontWeight: 900 }}>
          {building.buildingCode}
        </div>
        <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20, background: phBg, color: phColor }}>{building.phaseName}</span>
      </div>

      <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 4 }}>{building.buildingName}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        <span style={{ fontSize: 12, color: '#888' }}>{building.totalFloors} Floors · {building.totalFlats} Flats</span>
        <button onClick={e => { e.stopPropagation(); onEditDir(); }}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 4,
            padding: '2px 9px', borderRadius: 20, border: '1px solid #ddd',
            background: building.facingDirection ? (DIR_BG[building.facingDirection] ?? '#f5f5f5') : '#f5f5f5',
            color: building.facingDirection ? (DIR_COLOR[building.facingDirection] ?? '#555') : '#888',
            cursor: 'pointer', fontWeight: 700, fontSize: 11,
          }}>
          {building.facingDirection ? `${DIR_ICON[building.facingDirection]} ${building.facingDirection}` : '🧭 Set Direction'}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
        {[
          { label: 'Occupied', val: building.occupiedFlats, color: STATUS_COLOR.Occupied, bg: STATUS_BG.Occupied },
          { label: 'Vacant',   val: vacant,                 color: STATUS_COLOR.Vacant,   bg: STATUS_BG.Vacant   },
        ].map(s => (
          <div key={s.label} style={{ background: s.bg, borderRadius: 10, padding: '10px 12px', textAlign: 'center' }}>
            <div style={{ fontWeight: 800, fontSize: 20, color: s.color }}>{s.val}</div>
            <div style={{ fontSize: 11, color: s.color, opacity: .8 }}>{s.label}</div>
          </div>
        ))}
      </div>

      <div style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: 11, color: '#888' }}>
          <span>Occupancy</span><span style={{ fontWeight: 700 }}>{pct}%</span>
        </div>
        <div style={{ height: 7, borderRadius: 4, background: '#EEE' }}>
          <div style={{ height: '100%', borderRadius: 4, background: '#1976D2', width: `${pct}%`, transition: 'width .5s' }} />
        </div>
      </div>

      <button onClick={onView}
        style={{ width: '100%', padding: '9px', borderRadius: 8, border: 'none', background: '#E3F2FD', color: '#1565C0', cursor: 'pointer', fontWeight: 700, fontSize: 13 }}>
        🏢 View Floor Plan
      </button>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function BuildingsPage() {
  const [phases, setPhases]             = useState<Phase[]>([]);
  const [buildings, setBuildings]       = useState<Building[]>([]);
  const [flatTypes, setFlatTypes]       = useState<FlatType[]>([]);
  const [maintenanceRates, setRates]    = useState<MaintenanceRate[]>([]);
  const [loading, setLoading]           = useState(true);
  const [phaseFilter, setPhaseF]        = useState<number | null>(null);
  const [selected, setSelected]         = useState<Building | null>(null);
  const [editDirFor, setEditDirFor]     = useState<Building | null>(null);

  useEffect(() => {
    Promise.all([
      property.getPhases(),
      property.getBuildings(),
      property.getFlatTypes(),
      property.getMaintenanceRates(),
    ]).then(([ph, bl, ft, rates]) => {
      setPhases(ph); setBuildings(bl); setFlatTypes(ft); setRates(rates); setLoading(false);
    });
  }, []);

  const filtered = phaseFilter ? buildings.filter(b => b.phaseId === phaseFilter) : buildings;

  const tabBtn = (active: boolean, color?: string): CSSProperties => ({
    padding: '8px 20px', borderRadius: 20, border: 'none', cursor: 'pointer',
    fontWeight: 700, fontSize: 13,
    background: active ? (color ?? '#1976D2') : '#F3F4F6',
    color: active ? '#fff' : '#333',
  });

  if (selected) return (
    <div>
      <div style={{ marginBottom: 22 }}>
        <h1 style={{ fontSize: 23, fontWeight: 800, margin: '0 0 4px' }}>🏢 Buildings & Units</h1>
      </div>
      <div style={{ background: '#fff', borderRadius: 14, border: '1px solid #eee', boxShadow: '0 2px 8px rgba(0,0,0,.06)', padding: 28 }}>
        <FloorPlanView
          building={selected}
          flatTypes={flatTypes}
          maintenanceRates={maintenanceRates}
          onBack={() => setSelected(null)}
          onDirUpdated={dir => setBuildings(prev => prev.map(b => b.buildingId === selected.buildingId ? { ...b, facingDirection: dir || undefined } : b))}
        />
      </div>
    </div>
  );

  return (
    <div>
      {editDirFor && (
        <DirectionModal
          current={editDirFor.facingDirection}
          onSelect={dir => {
            property.updateBuilding(editDirFor.buildingId, { facingDirection: dir || undefined });
            setBuildings(prev => prev.map(b => b.buildingId === editDirFor.buildingId ? { ...b, facingDirection: dir || undefined } : b));
          }}
          onClose={() => setEditDirFor(null)}
        />
      )}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }}>
        <div>
          <h1 style={{ fontSize: 23, fontWeight: 800, margin: '0 0 4px' }}>🏢 Buildings & Units</h1>
          <p style={{ fontSize: 13, color: '#888', margin: 0 }}>5 buildings · 3 phases · ground floor = lobby/parking</p>
        </div>
        <a href="/maintenance-rates"
          style={{ padding: '9px 18px', borderRadius: 8, background: '#E8F5E9', color: '#2E7D32', textDecoration: 'none', fontSize: 13, fontWeight: 700, border: '1px solid #C8E6C9' }}>
          ⚙️ Maintenance Rates
        </a>
        <a href="/buildings/config"
          style={{ padding: '9px 18px', borderRadius: 8, background: '#EDE7F6', color: '#4527A0', textDecoration: 'none', fontSize: 13, fontWeight: 700, border: '1px solid #D1C4E9', marginLeft: 8 }}>
          🏗️ Configure Buildings
        </a>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'Buildings', val: buildings.length, icon: '🏗️', color: '#1565C0', bg: '#E3F2FD' },
          { label: 'Total Flats', val: buildings.reduce((s, b) => s + b.totalFlats, 0), icon: '🏠', color: '#2E7D32', bg: '#E8F5E9' },
          { label: 'Occupied',   val: buildings.reduce((s, b) => s + b.occupiedFlats, 0), icon: '👥', color: '#E65100', bg: '#FFF3E0' },
          { label: 'Vacant',     val: buildings.reduce((s, b) => s + (b.totalFlats - b.occupiedFlats), 0), icon: '🔑', color: '#6A1B9A', bg: '#F3E5F5' },
        ].map(s => (
          <div key={s.label} style={{ background: s.bg, borderRadius: 14, padding: '20px 22px', border: `1px solid ${s.color}22` }}>
            <div style={{ fontSize: 22, marginBottom: 8 }}>{s.icon}</div>
            <div style={{ fontWeight: 900, fontSize: 28, color: s.color }}>{s.val}</div>
            <div style={{ fontSize: 13, color: s.color, opacity: .75 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Phase filter */}
      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #eee', padding: '14px 20px', marginBottom: 22, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#888', marginRight: 4 }}>Phase:</span>
        <button style={tabBtn(!phaseFilter)} onClick={() => setPhaseF(null)}>All</button>
        {phases.map(ph => (
          <button key={ph.phaseId} style={tabBtn(phaseFilter === ph.phaseId, PHASE_COLOR[ph.phaseId])}
            onClick={() => setPhaseF(ph.phaseId === phaseFilter ? null : ph.phaseId)}>
            {ph.phaseName}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 80, color: '#888', fontSize: 16 }}>Loading buildings…</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 }}>
          {filtered.map(b => (
            <BuildingCard key={b.buildingId} building={b} onView={() => setSelected(b)} onEditDir={() => setEditDirFor(b)} />
          ))}
        </div>
      )}
    </div>
  );
}