import { useState, useEffect, useCallback, type CSSProperties } from "react";
import { residents as residentsApi, property } from "../../api";
import type { Resident, ResidentDetail, Building, Flat, Phase } from "../../types";

// ─── Helpers ────────────────────────────────────────────────────

function initials(name: string) {
  return name.split(" ").map((n) => n[0] ?? "").join("").toUpperCase().slice(0, 2);
}
const AVATAR_COLORS = ["#1565C0", "#FF6B35", "#2E7D32", "#AD1457", "#6A1B9A", "#0277BD"];
function avatarColor(name: string) {
  const s = name.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  return AVATAR_COLORS[s % AVATAR_COLORS.length];
}
function fmtDate(d?: string | null) {
  if (!d) return "-";
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

// ─── Styles ─────────────────────────────────────────────────────

const S: Record<string, CSSProperties> = {
  page:       { padding: "24px", fontFamily: "inherit" },
  pageHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  title:      { fontSize: 22, fontWeight: 700, color: "#1a237e", margin: 0 },
  row:        { display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 16 },
  input:      { padding: "8px 12px", border: "1px solid #ddd", borderRadius: 6, fontSize: 14 },
  select:     { padding: "8px 10px", border: "1px solid #ddd", borderRadius: 6, fontSize: 14, background: "#fff" },
  btnPrimary:   { padding: "9px 18px", background: "#1565C0", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: 600, fontSize: 14 },
  btnSecondary: { padding: "9px 18px", background: "#f5f5f5", color: "#333", border: "1px solid #ccc", borderRadius: 6, cursor: "pointer", fontSize: 14 },
  btnDanger:    { padding: "6px 12px", background: "#c62828", color: "#fff", border: "none", borderRadius: 5, cursor: "pointer", fontSize: 12 },
  btnSmall:     { padding: "5px 12px", background: "#1565C0", color: "#fff", border: "none", borderRadius: 5, cursor: "pointer", fontSize: 12 },
  statsRow:   { display: "flex", gap: 14, marginBottom: 20, flexWrap: "wrap" },
  statCard:   { flex: "1 1 110px", background: "#fff", borderRadius: 10, padding: "14px 18px", boxShadow: "0 1px 6px rgba(0,0,0,.07)", textAlign: "center" },
  statNum:    { fontSize: 26, fontWeight: 700 },
  statLabel:  { fontSize: 12, color: "#888", marginTop: 2 },
  cards:      { display: "flex", flexWrap: "wrap", gap: 14 },
  card:       { background: "#fff", borderRadius: 10, padding: "16px", width: 280, boxShadow: "0 1px 6px rgba(0,0,0,.08)", cursor: "pointer" },
  avatar:     { width: 44, height: 44, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: 16, flexShrink: 0 },
  badge:      { display: "inline-block", padding: "2px 8px", borderRadius: 10, fontSize: 11, fontWeight: 600 },
  overlay:    { position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", overflowY: "auto", padding: "20px 0" },
  modal:      { background: "#fff", borderRadius: 12, width: "min(98vw, 680px)", boxShadow: "0 8px 40px rgba(0,0,0,.25)", margin: "auto" },
  mHead:      { padding: "18px 24px 14px", borderBottom: "1px solid #eee", display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky" as const, top: 0, background: "#fff", borderRadius: "12px 12px 0 0", zIndex: 1 },
  mTitle:     { fontSize: 18, fontWeight: 700, color: "#1a237e", margin: 0 },
  mBody:      { padding: "20px 24px", overflowY: "auto" as const, maxHeight: "calc(90vh - 130px)" },
  mFoot:      { padding: "14px 24px", borderTop: "1px solid #eee", display: "flex", justifyContent: "flex-end", gap: 10, position: "sticky" as const, bottom: 0, background: "#fff", borderRadius: "0 0 12px 12px" },
  section:    { marginBottom: 20 },
  secTitle:   { fontSize: 11, fontWeight: 700, color: "#1565C0", textTransform: "uppercase" as const, letterSpacing: 0.8, marginBottom: 12, borderBottom: "1px solid #e8eaf6", paddingBottom: 6 },
  grid2:      { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px 20px" },
  field:      { display: "flex", flexDirection: "column", gap: 4 },
  label:      { fontSize: 12, color: "#666", fontWeight: 600 },
  fi:         { padding: "8px 10px", border: "1px solid #ddd", borderRadius: 6, fontSize: 14, outline: "none" },
  flatInfo:   { background: "#e8f5e9", border: "1px solid #a5d6a7", borderRadius: 8, padding: "12px 16px", display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "6px 16px", marginBottom: 0 },
  flatInfoLabel: { fontSize: 11, color: "#388e3c", fontWeight: 600 },
  flatInfoValue: { fontSize: 14, fontWeight: 700, color: "#1b5e20" },
  phoneRow:   { display: "flex", gap: 8 },
  detailSection: { marginBottom: 18 },
  dsTitle:    { fontSize: 11, fontWeight: 700, color: "#1565C0", textTransform: "uppercase" as const, letterSpacing: 0.8, marginBottom: 8, borderBottom: "1px solid #e8eaf6", paddingBottom: 4 },
  dGrid:      { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 24px" },
  dLabel:     { fontSize: 11, color: "#888" },
  dValue:     { fontSize: 14, fontWeight: 500, color: "#222" },
  histCard:   { borderLeft: "3px solid #1565C0", paddingLeft: 12, marginBottom: 10, paddingBottom: 6 },
  vRow:       { display: "flex", alignItems: "center", gap: 12, background: "#f8f9fa", borderRadius: 8, padding: "10px 14px", marginBottom: 8 },
  docRow:     { display: "flex", alignItems: "center", gap: 12, background: "#f8f9fa", borderRadius: 8, padding: "10px 14px", marginBottom: 8 },
  infoBox:    { background: "#fffde7", border: "1px solid #f9a825", borderRadius: 8, padding: "10px 14px", fontSize: 13, color: "#5d4037" },
};

// ─── Small field components ──────────────────────────────────────

function F({ label, value, onChange, type = "text", required = false, readOnly = false, placeholder = "" }: {
  label: string; value: string | number; onChange?: (v: string) => void;
  type?: string; required?: boolean; readOnly?: boolean; placeholder?: string;
}) {
  return (
    <div style={S.field}>
      <label style={S.label}>{label}{required && " *"}</label>
      <input style={{ ...S.fi, background: readOnly ? "#f5f5f5" : "#fff", color: readOnly ? "#666" : "#000" }}
        type={type} value={value} readOnly={readOnly} placeholder={placeholder}
        onChange={e => onChange?.(e.target.value)} />
    </div>
  );
}

function Sel({ label, value, onChange, opts, required = false }: {
  label: string; value: string; onChange: (v: string) => void;
  opts: { value: string; label: string }[]; required?: boolean;
}) {
  return (
    <div style={S.field}>
      <label style={S.label}>{label}{required && " *"}</label>
      <select style={S.fi} value={value} onChange={e => onChange(e.target.value)} required={required}>
        {opts.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

function Phone({ label, cc, phone, onCC, onPhone, required = false }: {
  label: string; cc: string; phone: string; onCC: (v: string) => void; onPhone: (v: string) => void; required?: boolean;
}) {
  return (
    <div style={S.field}>
      <label style={S.label}>{label}{required && " *"}</label>
      <div style={S.phoneRow}>
        <input style={{ ...S.fi, width: 72 }} value={cc} onChange={e => onCC(e.target.value)} placeholder="+91" />
        <input style={{ ...S.fi, flex: 1 }} value={phone} onChange={e => onPhone(e.target.value)} placeholder="Phone number" />
      </div>
    </div>
  );
}

// ─── Blank form ──────────────────────────────────────────────────

const BLANK = {
  buildingId: "", flatId: "",
  residentType: "Owner", fullName: "", email: "",
  countryCode: "+91", phoneNumber: "",
  secondaryCountryCode: "+91", secondaryPhone: "",
  whatsAppCountryCode: "+91", whatsAppNumber: "",
  dateOfBirth: "", profession: "", nationality: "Indian", isNRI: false,
  moveInDate: new Date().toISOString().split("T")[0], familyMembers: "1",
  emergencyContact: "", emergencyPhone: "",
  aadhaarNumber: "", panNumber: "", permanentAddress: "", notes: "",
  // tenant-only
  leaseStartDate: "", leaseEndDate: "", monthlyRent: "", securityDeposit: "",
  ownerName: "", ownerCountryCode: "+91", ownerPhone: "", ownerEmail: "", ownerAadhaar: "", ownerPan: "",
};
type Form = typeof BLANK;

// ─── Main Page ───────────────────────────────────────────────────

export default function ResidentsPage() {
  // List state
  const [list, setList]         = useState<Resident[]>([]);
  const [total, setTotal]       = useState(0);
  const [loading, setLoading]   = useState(true);
  const [fPhase, setFPhase]     = useState("");
  const [fBuilding, setFBuilding] = useState("");
  const [fType, setFType]       = useState("");
  const [fSearch, setFSearch]   = useState("");
  const [inclHistory, setInclHistory] = useState(false);
  const [page, setPage]         = useState(1);
  const PAGE = 20;

  // Reference data
  const [phases, setPhases]       = useState<Phase[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [allFlats, setAllFlats]   = useState<Flat[]>([]);   // all flats, used in form

  // Form modal
  const [showForm, setShowForm]   = useState(false);
  const [editId, setEditId]       = useState<number | null>(null);
  const [form, setForm]           = useState<Form>(BLANK);
  const [formFlats, setFormFlats] = useState<Flat[]>([]);
  const [selFlat, setSelFlat]     = useState<Flat | null>(null);
  const [saving, setSaving]       = useState(false);
  const [err, setErr]             = useState("");

  // Detail drawer
  const [detail, setDetail]     = useState<ResidentDetail | null>(null);
  const [history, setHistory]   = useState<Resident[]>([]);
  const [showAddVeh, setShowAddVeh] = useState(false);
  const [showAddDoc, setShowAddDoc] = useState(false);
  const [newVeh, setNewVeh] = useState({ registrationNo: "", vehicleType: "Car", make: "", model: "", color: "" });
  const [newDoc, setNewDoc] = useState({ documentType: "Other", documentName: "", notes: "" });

  // Load reference data once
  useEffect(() => {
    property.getPhases().then(setPhases).catch(() => {});
    property.getBuildings().then(setBuildings).catch(() => {});
    property.getFlats({ pageSize: 2000 }).then(r => setAllFlats(r.items)).catch(() => {});
  }, []);

  // Load resident list
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await residentsApi.list({
        phaseId:    fPhase    ? Number(fPhase)    : undefined,
        buildingId: fBuilding ? Number(fBuilding) : undefined,
        residentType: fType   || undefined,
        search:     fSearch   || undefined,
        includeHistory: inclHistory,
        page, pageSize: PAGE,
      });
      setList(r.items); setTotal(r.totalCount);
    } finally { setLoading(false); }
  }, [fPhase, fBuilding, fType, fSearch, inclHistory, page]);

  useEffect(() => { load(); }, [load]);

  // When building changes in form, filter flats ascending
  useEffect(() => {
    if (!form.buildingId) { setFormFlats([]); setSelFlat(null); return; }
    const bId = Number(form.buildingId);
    const filtered = allFlats
      .filter(f => f.buildingId === bId)
      .sort((a, b) => a.flatNumber.localeCompare(b.flatNumber, undefined, { numeric: true }));
    setFormFlats(filtered);
    setForm(prev => ({ ...prev, flatId: "" }));
    setSelFlat(null);
  }, [form.buildingId, allFlats]);

  // When flat selected in form, populate flat info
  useEffect(() => {
    if (!form.flatId) { setSelFlat(null); return; }
    const f = formFlats.find(f => f.flatId === Number(form.flatId)) ?? null;
    setSelFlat(f);
  }, [form.flatId, formFlats]);

  // Sorted buildings for form dropdown
  const sortedBuildings = [...buildings].sort((a, b) => a.buildingCode.localeCompare(b.buildingCode));

  function upd<K extends keyof Form>(key: K, val: Form[K]) {
    setForm(prev => ({ ...prev, [key]: val }));
  }

  function openAdd() {
    setForm(BLANK); setEditId(null); setErr(""); setShowForm(true);
  }

  async function openEdit(r: Resident) {
    const d = await residentsApi.get(r.residentId);
    setEditId(r.residentId);
    // pre-select building from flat
    const flat = allFlats.find(f => f.flatId === d.flatId);
    setForm({
      buildingId: flat ? String(flat.buildingId) : "",
      flatId: String(d.flatId),
      residentType: d.residentType, fullName: d.fullName, email: d.email ?? "",
      countryCode: d.countryCode ?? "+91", phoneNumber: d.phoneNumber ?? "",
      secondaryCountryCode: d.secondaryCountryCode ?? "+91", secondaryPhone: d.secondaryPhone ?? "",
      whatsAppCountryCode: d.whatsAppCountryCode ?? "+91", whatsAppNumber: d.whatsAppNumber ?? "",
      dateOfBirth: d.dateOfBirth ?? "", profession: d.profession ?? "",
      nationality: d.nationality ?? "Indian", isNRI: d.isNRI,
      moveInDate: d.moveInDate?.split("T")[0] ?? "", familyMembers: String(d.familyMembers),
      emergencyContact: d.emergencyContact ?? "", emergencyPhone: d.emergencyPhone ?? "",
      aadhaarNumber: d.aadhaarNumber ?? "", panNumber: d.panNumber ?? "",
      permanentAddress: d.permanentAddress ?? "", notes: d.notes ?? "",
      leaseStartDate: d.leaseStartDate?.split("T")[0] ?? "", leaseEndDate: d.leaseEndDate?.split("T")[0] ?? "",
      monthlyRent: d.monthlyRent ? String(d.monthlyRent) : "",
      securityDeposit: d.securityDeposit ? String(d.securityDeposit) : "",
      ownerName: d.ownerName ?? "", ownerCountryCode: d.ownerCountryCode ?? "+91",
      ownerPhone: d.ownerPhone ?? "", ownerEmail: d.ownerEmail ?? "",
      ownerAadhaar: d.ownerAadhaar ?? "", ownerPan: d.ownerPan ?? "",
    });
    setErr(""); setShowForm(true);
  }

  async function save() {
    if (!form.flatId)    { setErr("Please select a flat."); return; }
    if (!form.fullName)  { setErr("Full name is required."); return; }
    if (!form.moveInDate){ setErr("Move-in date is required."); return; }
    setSaving(true); setErr("");
    try {
      const body = {
        flatId: Number(form.flatId), fullName: form.fullName, email: form.email || undefined,
        phoneNumber: form.phoneNumber || undefined, residentType: form.residentType,
        countryCode: form.countryCode, secondaryPhone: form.secondaryPhone || undefined,
        secondaryCountryCode: form.secondaryCountryCode, whatsAppNumber: form.whatsAppNumber || undefined,
        whatsAppCountryCode: form.whatsAppCountryCode, dateOfBirth: form.dateOfBirth || undefined,
        profession: form.profession || undefined, permanentAddress: form.permanentAddress || undefined,
        isNRI: form.isNRI, nationality: form.nationality,
        moveInDate: form.moveInDate, familyMembers: Number(form.familyMembers),
        emergencyContact: form.emergencyContact || undefined, emergencyPhone: form.emergencyPhone || undefined,
        aadhaarNumber: form.aadhaarNumber || undefined, panNumber: form.panNumber || undefined,
        notes: form.notes || undefined,
        leaseStartDate: form.residentType === "Tenant" ? (form.leaseStartDate || undefined) : undefined,
        leaseEndDate:   form.residentType === "Tenant" ? (form.leaseEndDate   || undefined) : undefined,
        monthlyRent:    form.residentType === "Tenant" && form.monthlyRent    ? Number(form.monthlyRent) : undefined,
        securityDeposit:form.residentType === "Tenant" && form.securityDeposit? Number(form.securityDeposit) : undefined,
        ownerName:      form.ownerName     || undefined,
        ownerPhone:     form.ownerPhone    || undefined, ownerCountryCode: form.ownerCountryCode,
        ownerEmail:     form.ownerEmail    || undefined, ownerAadhaar: form.ownerAadhaar || undefined,
        ownerPan:       form.ownerPan      || undefined,
      };
      if (editId) await residentsApi.update(editId, body);
      else        await residentsApi.create(body);
      setShowForm(false); load();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Save failed.");
    } finally { setSaving(false); }
  }

  async function openDetail(r: Resident) {
    const d  = await residentsApi.get(r.residentId);
    const hs = await residentsApi.getFlatHistory(d.flatId);
    setDetail(d);
    setHistory(hs.filter(h => h.residentId !== d.residentId));
    setShowAddVeh(false); setShowAddDoc(false);
  }

  async function doMoveOut(d: ResidentDetail) {
    const dt = prompt("Move-out date (YYYY-MM-DD):", new Date().toISOString().split("T")[0]);
    if (!dt) return;
    const reason = prompt("Reason (optional):") || undefined;
    await residentsApi.moveOut(d.residentId, dt, reason);
    setDetail(null); load();
  }

  async function addVehicle() {
    if (!detail) return;
    await residentsApi.addVehicle({ residentId: detail.residentId, ...newVeh });
    setNewVeh({ registrationNo: "", vehicleType: "Car", make: "", model: "", color: "" });
    setShowAddVeh(false);
    setDetail(await residentsApi.get(detail.residentId));
  }

  async function removeVehicle(vId: number) {
    if (!detail || !confirm("Remove vehicle?")) return;
    await residentsApi.removeVehicle(vId);
    setDetail(await residentsApi.get(detail.residentId));
  }

  async function addDoc() {
    if (!detail || !newDoc.documentName) return;
    await residentsApi.addDocument(detail.residentId, newDoc);
    setNewDoc({ documentType: "Other", documentName: "", notes: "" });
    setShowAddDoc(false);
    setDetail(await residentsApi.get(detail.residentId));
  }

  async function removeDoc(dId: number) {
    if (!detail || !confirm("Remove document?")) return;
    await residentsApi.removeDocument(dId);
    setDetail(await residentsApi.get(detail.residentId));
  }

  const owners  = list.filter(r => r.residentType === "Owner").length;
  const tenants = list.filter(r => r.residentType === "Tenant").length;
  const nri     = list.filter(r => r.isNRI).length;

  // ── Render ───────────────────────────────────────────────────

  return (
    <div style={S.page}>
      {/* Page header */}
      <div style={S.pageHeader}>
        <h1 style={S.title}>Residents</h1>
        <button style={S.btnPrimary} onClick={openAdd}>+ Add Resident</button>
      </div>

      {/* Stats */}
      <div style={S.statsRow}>
        {[
          { n: total,   l: "Total",   c: "#1565C0" },
          { n: owners,  l: "Owners",  c: "#2E7D32" },
          { n: tenants, l: "Tenants", c: "#AD1457" },
          { n: nri,     l: "NRI",     c: "#e65100" },
        ].map(s => (
          <div key={s.l} style={S.statCard}>
            <div style={{ ...S.statNum, color: s.c }}>{s.n}</div>
            <div style={S.statLabel}>{s.l}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={S.row}>
        <input style={S.input} placeholder="Search name / phone / flat…" value={fSearch}
          onChange={e => { setFSearch(e.target.value); setPage(1); }} />
        <select style={S.select} value={fPhase} onChange={e => { setFPhase(e.target.value); setPage(1); }}>
          <option value="">All Phases</option>
          {phases.map(p => <option key={p.phaseId} value={p.phaseId}>{p.phaseName}</option>)}
        </select>
        <select style={S.select} value={fBuilding} onChange={e => { setFBuilding(e.target.value); setPage(1); }}>
          <option value="">All Buildings</option>
          {sortedBuildings.map(b => <option key={b.buildingId} value={b.buildingId}>{b.buildingCode}</option>)}
        </select>
        <select style={S.select} value={fType} onChange={e => { setFType(e.target.value); setPage(1); }}>
          <option value="">All Types</option>
          <option value="Owner">Owner</option>
          <option value="Tenant">Tenant</option>
        </select>
        <label style={{ fontSize: 13, display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
          <input type="checkbox" checked={inclHistory} onChange={e => setInclHistory(e.target.checked)} />
          Include past residents
        </label>
        <button style={S.btnSecondary} onClick={() => { setFSearch(""); setFPhase(""); setFBuilding(""); setFType(""); setInclHistory(false); setPage(1); }}>
          Clear
        </button>
      </div>

      {/* Cards */}
      {loading ? <p style={{ color: "#888" }}>Loading…</p> : (
        <>
          {list.length === 0 && <p style={{ color: "#aaa", textAlign: "center", marginTop: 40 }}>No residents found.</p>}
          <div style={S.cards}>
            {list.map(r => (
              <div key={r.residentId} style={{ ...S.card, opacity: r.isCurrentResident ? 1 : 0.65 }}
                onClick={() => openDetail(r)}>
                <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                  <div style={{ ...S.avatar, background: avatarColor(r.fullName) }}>{initials(r.fullName)}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 15, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {r.fullName}
                      {r.isNRI && <span style={{ ...S.badge, background: "#fff3e0", color: "#e65100", marginLeft: 6 }}>NRI</span>}
                    </div>
                    <div style={{ fontSize: 13, color: "#555", marginTop: 2 }}>{r.flatCode}</div>
                    <div style={{ marginTop: 4, display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <span style={{ ...S.badge, background: r.residentType === "Owner" ? "#e3f2fd" : "#f3e5f5", color: r.residentType === "Owner" ? "#1565C0" : "#6A1B9A" }}>
                        {r.residentType}
                      </span>
                      {!r.isCurrentResident && <span style={{ ...S.badge, background: "#fce4ec", color: "#c62828" }}>Past</span>}
                    </div>
                  </div>
                </div>
                <div style={{ marginTop: 10, fontSize: 12, color: "#777", lineHeight: 1.7 }}>
                  <div>{r.countryCode} {r.phoneNumber || "-"}</div>
                  <div>Move-in: {fmtDate(r.moveInDate)}</div>
                  {r.profession && <div>🏢 {r.profession}</div>}
                </div>
                <div style={{ marginTop: 10, display: "flex", justifyContent: "flex-end" }}>
                  <button style={S.btnSmall} onClick={e => { e.stopPropagation(); openEdit(r); }}>Edit</button>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {total > PAGE && (
            <div style={{ display: "flex", gap: 8, marginTop: 20, alignItems: "center" }}>
              <button style={S.btnSecondary} disabled={page === 1} onClick={() => setPage(p => p - 1)}>← Prev</button>
              <span style={{ fontSize: 13 }}>Page {page} of {Math.ceil(total / PAGE)}</span>
              <button style={S.btnSecondary} disabled={page * PAGE >= total} onClick={() => setPage(p => p + 1)}>Next →</button>
            </div>
          )}
        </>
      )}

      {/* ══════════ ADD / EDIT MODAL ══════════ */}
      {showForm && (
        <div style={S.overlay} onClick={() => setShowForm(false)}>
          <div style={S.modal} onClick={e => e.stopPropagation()}>

            {/* Header */}
            <div style={S.mHead}>
              <h2 style={S.mTitle}>{editId ? "Edit Resident" : "Add Resident"}</h2>
              <button style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: "#666" }} onClick={() => setShowForm(false)}>×</button>
            </div>

            {/* Body – single scroll, no tabs */}
            <div style={S.mBody}>

              {/* ── 1. Flat Selection ── */}
              <div style={S.section}>
                <div style={S.secTitle}>Flat Selection</div>
                <div style={S.grid2}>
                  <Sel label="Building *" value={form.buildingId} onChange={v => upd("buildingId", v)}
                    opts={[{ value: "", label: "Select building…" }, ...sortedBuildings.map(b => ({ value: String(b.buildingId), label: `${b.buildingCode} — ${b.buildingName}` }))]}
                    required />
                  <Sel label="Flat Number *" value={form.flatId} onChange={v => upd("flatId", v)}
                    opts={[
                      { value: "", label: form.buildingId ? "Select flat…" : "Select building first" },
                      ...formFlats.map(f => ({
                        value: String(f.flatId),
                        label: `${f.flatNumber} (${f.flatType})${f.isRefugeArea ? " 🔴" : ""}${f.occupancyStatus !== "Vacant" ? " ⚠ Occupied" : ""}`,
                      })),
                    ]}
                    required />
                </div>

                {/* Auto-populated flat info card */}
                {selFlat && (
                  <div style={{ ...S.flatInfo, marginTop: 12 }}>
                    <div>
                      <div style={S.flatInfoLabel}>Flat Code</div>
                      <div style={S.flatInfoValue}>{selFlat.flatCode}</div>
                    </div>
                    <div>
                      <div style={S.flatInfoLabel}>Flat Type</div>
                      <div style={S.flatInfoValue}>{selFlat.flatType}</div>
                    </div>
                    <div>
                      <div style={S.flatInfoLabel}>Area</div>
                      <div style={S.flatInfoValue}>{selFlat.areaSqFt ? `${selFlat.areaSqFt} sq ft` : "—"}</div>
                    </div>
                    <div>
                      <div style={S.flatInfoLabel}>Maintenance</div>
                      <div style={S.flatInfoValue}>₹{selFlat.maintenanceAmountMonthly?.toLocaleString() ?? "—"}/mo</div>
                    </div>
                    <div>
                      <div style={S.flatInfoLabel}>Status</div>
                      <div style={{ ...S.flatInfoValue, color: selFlat.occupancyStatus === "Vacant" ? "#1b5e20" : "#b71c1c" }}>
                        {selFlat.occupancyStatus}
                      </div>
                    </div>
                    {selFlat.isRefugeArea && (
                      <div>
                        <div style={S.flatInfoLabel}>Refuge Area</div>
                        <div style={{ ...S.flatInfoValue, color: "#c62828" }}>Yes 🔴</div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* ── 2. Resident Type & Move-in ── */}
              <div style={S.section}>
                <div style={S.secTitle}>Residency</div>
                <div style={S.grid2}>
                  <Sel label="Resident Type *" value={form.residentType} onChange={v => upd("residentType", v)}
                    opts={[{ value: "Owner", label: "Owner" }, { value: "Tenant", label: "Tenant" }]} required />
                  <F label="Move-in Date *" value={form.moveInDate} onChange={v => upd("moveInDate", v)} type="date" required />
                  <F label="Family Members" value={form.familyMembers} onChange={v => upd("familyMembers", v)} type="number" />
                </div>
              </div>

              {/* ── 3. Personal Info ── */}
              <div style={S.section}>
                <div style={S.secTitle}>Personal Information</div>
                <div style={S.grid2}>
                  <F label="Full Name *" value={form.fullName} onChange={v => upd("fullName", v)} required />
                  <F label="Email" value={form.email} onChange={v => upd("email", v)} type="email" />
                  <F label="Date of Birth" value={form.dateOfBirth} onChange={v => upd("dateOfBirth", v)} type="date" />
                  <F label="Profession" value={form.profession} onChange={v => upd("profession", v)} />
                  <Sel label="Nationality" value={form.nationality} onChange={v => upd("nationality", v)}
                    opts={[{ value: "Indian", label: "Indian" }, { value: "Other", label: "Other" }]} />
                  <div style={S.field}>
                    <label style={S.label}>NRI Status</label>
                    <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8, cursor: "pointer", fontSize: 14 }}>
                      <input type="checkbox" checked={Boolean(form.isNRI)} onChange={e => upd("isNRI", e.target.checked)} />
                      Resident lives outside India (NRI)
                    </label>
                  </div>
                </div>
              </div>

              {/* ── 4. Contact ── */}
              <div style={S.section}>
                <div style={S.secTitle}>Contact Details</div>
                <div style={S.grid2}>
                  <Phone label="Primary Phone" cc={form.countryCode} phone={form.phoneNumber}
                    onCC={v => upd("countryCode", v)} onPhone={v => upd("phoneNumber", v)} />
                  <Phone label="Secondary Phone" cc={form.secondaryCountryCode} phone={form.secondaryPhone}
                    onCC={v => upd("secondaryCountryCode", v)} onPhone={v => upd("secondaryPhone", v)} />
                  <Phone label="WhatsApp" cc={form.whatsAppCountryCode} phone={form.whatsAppNumber}
                    onCC={v => upd("whatsAppCountryCode", v)} onPhone={v => upd("whatsAppNumber", v)} />
                  <F label="Emergency Contact Name" value={form.emergencyContact} onChange={v => upd("emergencyContact", v)} />
                  <F label="Emergency Phone" value={form.emergencyPhone} onChange={v => upd("emergencyPhone", v)} />
                </div>
              </div>

              {/* ── 5. ID & Address ── */}
              <div style={S.section}>
                <div style={S.secTitle}>Identity & Address</div>
                <div style={S.grid2}>
                  <F label="Aadhaar Number" value={form.aadhaarNumber} onChange={v => upd("aadhaarNumber", v)} placeholder="XXXX XXXX XXXX" />
                  <F label="PAN Number" value={form.panNumber} onChange={v => upd("panNumber", v)} placeholder="AAAAA9999A" />
                  <div style={{ gridColumn: "1 / -1", ...S.field }}>
                    <label style={S.label}>Permanent Address</label>
                    <textarea style={{ ...S.fi, minHeight: 70, resize: "vertical" }}
                      value={form.permanentAddress} onChange={e => upd("permanentAddress", e.target.value)} />
                  </div>
                  <div style={{ gridColumn: "1 / -1", ...S.field }}>
                    <label style={S.label}>Notes</label>
                    <textarea style={{ ...S.fi, minHeight: 50, resize: "vertical" }}
                      value={form.notes} onChange={e => upd("notes", e.target.value)} />
                  </div>
                </div>
              </div>

              {/* ── 6. Tenant sections (conditional) ── */}
              {form.residentType === "Tenant" && (
                <>
                  <div style={S.section}>
                    <div style={S.secTitle}>Lease & Rent</div>
                    <div style={S.grid2}>
                      <F label="Lease Start Date" value={form.leaseStartDate} onChange={v => upd("leaseStartDate", v)} type="date" />
                      <F label="Lease End Date" value={form.leaseEndDate} onChange={v => upd("leaseEndDate", v)} type="date" />
                      <F label="Monthly Rent (₹)" value={form.monthlyRent} onChange={v => upd("monthlyRent", v)} type="number" />
                      <F label="Security Deposit (₹)" value={form.securityDeposit} onChange={v => upd("securityDeposit", v)} type="number" />
                    </div>
                  </div>

                  <div style={S.section}>
                    <div style={S.secTitle}>Flat Owner Information</div>
                    <div style={{ ...S.infoBox, marginBottom: 14 }}>
                      Since this resident is a Tenant, please capture the flat owner's details.
                    </div>
                    <div style={S.grid2}>
                      <F label="Owner Full Name" value={form.ownerName} onChange={v => upd("ownerName", v)} />
                      <F label="Owner Email" value={form.ownerEmail} onChange={v => upd("ownerEmail", v)} type="email" />
                      <Phone label="Owner Phone" cc={form.ownerCountryCode} phone={form.ownerPhone}
                        onCC={v => upd("ownerCountryCode", v)} onPhone={v => upd("ownerPhone", v)} />
                      <F label="Owner Aadhaar" value={form.ownerAadhaar} onChange={v => upd("ownerAadhaar", v)} />
                      <F label="Owner PAN" value={form.ownerPan} onChange={v => upd("ownerPan", v)} />
                    </div>
                  </div>
                </>
              )}

              {err && <div style={{ color: "#c62828", fontSize: 13, marginTop: 8, padding: "8px 12px", background: "#ffebee", borderRadius: 6 }}>{err}</div>}
            </div>

            {/* Footer */}
            <div style={S.mFoot}>
              <button style={S.btnSecondary} onClick={() => setShowForm(false)}>Cancel</button>
              <button style={S.btnPrimary} onClick={save} disabled={saving}>{saving ? "Saving…" : (editId ? "Update Resident" : "Add Resident")}</button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════ DETAIL DRAWER ══════════ */}
      {detail && (
        <div style={S.overlay} onClick={() => setDetail(null)}>
          <div style={{ ...S.modal, width: "min(98vw, 640px)" }} onClick={e => e.stopPropagation()}>

            <div style={S.mHead}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ ...S.avatar, background: avatarColor(detail.fullName) }}>{initials(detail.fullName)}</div>
                <div>
                  <h2 style={{ ...S.mTitle, margin: 0 }}>{detail.fullName}</h2>
                  <div style={{ fontSize: 13, color: "#666" }}>
                    {detail.flatCode} · {detail.residentType}
                    {detail.isNRI && <span style={{ ...S.badge, background: "#fff3e0", color: "#e65100", marginLeft: 6 }}>NRI</span>}
                    {!detail.isCurrentResident && <span style={{ ...S.badge, background: "#fce4ec", color: "#c62828", marginLeft: 6 }}>Past Resident</span>}
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                {detail.isCurrentResident && <button style={S.btnDanger} onClick={() => doMoveOut(detail)}>Move Out</button>}
                <button style={S.btnPrimary} onClick={() => { setDetail(null); openEdit(detail); }}>Edit</button>
                <button style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: "#666" }} onClick={() => setDetail(null)}>×</button>
              </div>
            </div>

            <div style={{ ...S.mBody }}>

              {/* Flat info */}
              <div style={S.detailSection}>
                <div style={S.dsTitle}>Flat Details</div>
                <div style={S.dGrid}>
                  {[["Flat Code", detail.flatCode], ["Building", detail.buildingCode], ["Move-in", fmtDate(detail.moveInDate)], ["Move-out", fmtDate(detail.moveOutDate)], ["Family Members", String(detail.familyMembers)]].map(([l, v]) => (
                    <div key={l}><div style={S.dLabel}>{l}</div><div style={S.dValue}>{v}</div></div>
                  ))}
                </div>
              </div>

              {/* Contact */}
              <div style={S.detailSection}>
                <div style={S.dsTitle}>Contact</div>
                <div style={S.dGrid}>
                  {[
                    ["Primary Phone", `${detail.countryCode} ${detail.phoneNumber || "-"}`],
                    ["Email", detail.email || "-"],
                    ["Secondary", detail.secondaryPhone ? `${detail.secondaryCountryCode} ${detail.secondaryPhone}` : "-"],
                    ["WhatsApp", detail.whatsAppNumber ? `${detail.whatsAppCountryCode} ${detail.whatsAppNumber}` : "-"],
                    ["Emergency Contact", detail.emergencyContact || "-"],
                    ["Emergency Phone", detail.emergencyPhone || "-"],
                  ].map(([l, v]) => (
                    <div key={l}><div style={S.dLabel}>{l}</div><div style={S.dValue}>{v}</div></div>
                  ))}
                </div>
              </div>

              {/* Personal */}
              <div style={S.detailSection}>
                <div style={S.dsTitle}>Personal</div>
                <div style={S.dGrid}>
                  {[
                    ["DOB", fmtDate(detail.dateOfBirth)],
                    ["Profession", detail.profession || "-"],
                    ["Nationality", detail.nationality],
                    ["Aadhaar", detail.aadhaarNumber || "-"],
                    ["PAN", detail.panNumber || "-"],
                  ].map(([l, v]) => (
                    <div key={l}><div style={S.dLabel}>{l}</div><div style={S.dValue}>{v}</div></div>
                  ))}
                </div>
                {detail.permanentAddress && <div style={{ marginTop: 8 }}><div style={S.dLabel}>Permanent Address</div><div style={{ ...S.dValue, fontSize: 13 }}>{detail.permanentAddress}</div></div>}
              </div>

              {/* Tenant sections */}
              {detail.residentType === "Tenant" && (
                <>
                  <div style={S.detailSection}>
                    <div style={S.dsTitle}>Lease & Rent</div>
                    <div style={S.dGrid}>
                      {[
                        ["Lease Start", fmtDate(detail.leaseStartDate)],
                        ["Lease End", fmtDate(detail.leaseEndDate)],
                        ["Monthly Rent", detail.monthlyRent ? `₹${detail.monthlyRent.toLocaleString()}` : "-"],
                        ["Security Deposit", detail.securityDeposit ? `₹${detail.securityDeposit.toLocaleString()}` : "-"],
                      ].map(([l, v]) => (
                        <div key={l}><div style={S.dLabel}>{l}</div><div style={S.dValue}>{v}</div></div>
                      ))}
                    </div>
                  </div>

                  {detail.ownerName && (
                    <div style={S.detailSection}>
                      <div style={S.dsTitle}>Flat Owner</div>
                      <div style={S.dGrid}>
                        {[
                          ["Name", detail.ownerName],
                          ["Phone", detail.ownerPhone ? `${detail.ownerCountryCode} ${detail.ownerPhone}` : "-"],
                          ["Email", detail.ownerEmail || "-"],
                          ["Aadhaar", detail.ownerAadhaar || "-"],
                          ["PAN", detail.ownerPan || "-"],
                        ].map(([l, v]) => (
                          <div key={l}><div style={S.dLabel}>{l}</div><div style={S.dValue}>{v}</div></div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* Vehicles */}
              <div style={S.detailSection}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <div style={S.dsTitle}>Vehicles</div>
                  <button style={S.btnSmall} onClick={() => setShowAddVeh(v => !v)}>+ Add</button>
                </div>
                {showAddVeh && (
                  <div style={{ background: "#f0f4ff", borderRadius: 8, padding: 14, marginBottom: 12 }}>
                    <div style={S.grid2}>
                      <F label="Reg No." value={newVeh.registrationNo} onChange={v => setNewVeh(n => ({ ...n, registrationNo: v }))} />
                      <Sel label="Type" value={newVeh.vehicleType} onChange={v => setNewVeh(n => ({ ...n, vehicleType: v }))}
                        opts={["Car", "Bike", "Scooter", "EV", "Other"].map(t => ({ value: t, label: t }))} />
                      <F label="Make" value={newVeh.make} onChange={v => setNewVeh(n => ({ ...n, make: v }))} />
                      <F label="Model" value={newVeh.model} onChange={v => setNewVeh(n => ({ ...n, model: v }))} />
                      <F label="Color" value={newVeh.color} onChange={v => setNewVeh(n => ({ ...n, color: v }))} />
                    </div>
                    <div style={{ marginTop: 10, display: "flex", gap: 8, justifyContent: "flex-end" }}>
                      <button style={S.btnSecondary} onClick={() => setShowAddVeh(false)}>Cancel</button>
                      <button style={S.btnPrimary} onClick={addVehicle}>Add</button>
                    </div>
                  </div>
                )}
                {detail.vehicles.length === 0 && !showAddVeh && <p style={{ fontSize: 13, color: "#aaa" }}>No vehicles registered.</p>}
                {detail.vehicles.map(v => (
                  <div key={v.vehicleId} style={S.vRow}>
                    <span style={{ fontSize: 20 }}>🚗</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{v.registrationNo}</div>
                      <div style={{ fontSize: 12, color: "#888" }}>{[v.vehicleType, v.make, v.model, v.color].filter(Boolean).join(" · ")}</div>
                    </div>
                    <button style={S.btnDanger} onClick={() => removeVehicle(v.vehicleId)}>Remove</button>
                  </div>
                ))}
              </div>

              {/* Documents */}
              <div style={S.detailSection}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <div style={S.dsTitle}>Documents</div>
                  <button style={S.btnSmall} onClick={() => setShowAddDoc(v => !v)}>+ Add</button>
                </div>
                {showAddDoc && (
                  <div style={{ background: "#f0f4ff", borderRadius: 8, padding: 14, marginBottom: 12 }}>
                    <div style={S.grid2}>
                      <Sel label="Type" value={newDoc.documentType} onChange={v => setNewDoc(d => ({ ...d, documentType: v }))}
                        opts={["LeaseAgreement", "AadhaarCard", "PanCard", "Photo", "NOC", "Other"].map(t => ({ value: t, label: t }))} />
                      <F label="Document Name" value={newDoc.documentName} onChange={v => setNewDoc(d => ({ ...d, documentName: v }))} placeholder="e.g. Lease 2024" />
                      <div style={{ gridColumn: "1 / -1" }}>
                        <F label="Notes" value={newDoc.notes} onChange={v => setNewDoc(d => ({ ...d, notes: v }))} />
                      </div>
                    </div>
                    <div style={{ marginTop: 10, display: "flex", gap: 8, justifyContent: "flex-end" }}>
                      <button style={S.btnSecondary} onClick={() => setShowAddDoc(false)}>Cancel</button>
                      <button style={S.btnPrimary} onClick={addDoc}>Add</button>
                    </div>
                  </div>
                )}
                {detail.documents.length === 0 && !showAddDoc && <p style={{ fontSize: 13, color: "#aaa" }}>No documents.</p>}
                {detail.documents.map(d => (
                  <div key={d.documentId} style={S.docRow}>
                    <span style={{ fontSize: 20 }}>📄</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{d.documentName}</div>
                      <div style={{ fontSize: 12, color: "#888" }}>{d.documentType} · {fmtDate(d.uploadedAt)}</div>
                      {d.notes && <div style={{ fontSize: 11, color: "#aaa" }}>{d.notes}</div>}
                    </div>
                    <button style={S.btnDanger} onClick={() => removeDoc(d.documentId)}>Remove</button>
                  </div>
                ))}
              </div>

              {/* History */}
              {history.length > 0 && (
                <div style={S.detailSection}>
                  <div style={S.dsTitle}>Past Residents (this flat)</div>
                  {history.map(h => (
                    <div key={h.residentId} style={S.histCard}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{h.fullName}
                        <span style={{ ...S.badge, background: "#f5f5f5", color: "#555", marginLeft: 8 }}>{h.residentType}</span>
                      </div>
                      <div style={{ fontSize: 12, color: "#888" }}>{fmtDate(h.moveInDate)} → {fmtDate(h.moveOutDate)}</div>
                    </div>
                  ))}
                </div>
              )}

              {detail.notes && (
                <div style={S.detailSection}>
                  <div style={S.dsTitle}>Notes</div>
                  <div style={{ background: "#fffde7", padding: "10px 14px", borderRadius: 8, fontSize: 13, color: "#5d4037" }}>{detail.notes}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
