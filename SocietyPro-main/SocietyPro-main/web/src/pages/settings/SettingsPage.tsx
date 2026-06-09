import { useState, useEffect, type FormEvent, type CSSProperties } from 'react';
import { useSocietyStore } from '../../store/societyStore';
import { useAuthStore } from '../../store/authStore';
import type { SocietySettings } from '../../types';

type SettingsForm = Omit<SocietySettings, 'updatedAt' | 'updatedByName'>;

export default function SettingsPage() {
  const { settings, update, fetch } = useSocietyStore();
  const { user } = useAuthStore();
  const isAdmin = user?.roleName === 'SuperAdmin' || user?.roleName === 'CommitteeAdmin';

  const [form, setForm] = useState<SettingsForm>({
    societyName: '',
    tagline: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    contactEmail: '',
    contactPhone: '',
    registrationNo: '',
    establishedYear: undefined,
    logoUrl: '',
    websiteUrl: '',
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  // Populate form when settings load
  useEffect(() => {
    if (settings) {
      setForm({
        societyName: settings.societyName ?? '',
        tagline: settings.tagline ?? '',
        address: settings.address ?? '',
        city: settings.city ?? '',
        state: settings.state ?? '',
        pincode: settings.pincode ?? '',
        contactEmail: settings.contactEmail ?? '',
        contactPhone: settings.contactPhone ?? '',
        registrationNo: settings.registrationNo ?? '',
        establishedYear: settings.establishedYear,
        logoUrl: settings.logoUrl ?? '',
        websiteUrl: settings.websiteUrl ?? '',
      });
    }
  }, [settings]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.societyName.trim()) { setError('Society name is required.'); return; }
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      await update(form);
      await fetch(); // refresh store
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      setError('Failed to save settings. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  const set = (key: keyof SettingsForm, value: string | number | undefined) =>
    setForm(f => ({ ...f, [key]: value }));

  return (
    <div style={{ padding: '24px', maxWidth: '860px' }}>

      {/* Header */}
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#1a1a2e', margin: 0 }}>Society Settings</h1>
        <p style={{ color: '#888', margin: '4px 0 0', fontSize: '14px' }}>
          Configure your society's name, contact details, and other information
        </p>
      </div>

      {/* Current value preview */}
      <div style={{ background: 'linear-gradient(135deg, #1565C0 0%, #0d47a1 100%)', borderRadius: '14px', padding: '20px 24px', marginBottom: '28px', color: '#fff', display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div style={{ width: 52, height: 52, background: 'rgba(255,255,255,0.2)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', flexShrink: 0 }}>🏘️</div>
        <div>
          <div style={{ fontSize: '20px', fontWeight: 700 }}>{settings?.societyName ?? '—'}</div>
          <div style={{ fontSize: '13px', opacity: 0.75, marginTop: '2px' }}>{settings?.tagline ?? 'No tagline set'}</div>
          {settings?.city && <div style={{ fontSize: '12px', opacity: 0.6, marginTop: '2px' }}>📍 {[settings.city, settings.state, settings.pincode].filter(Boolean).join(', ')}</div>}
        </div>
        {settings?.updatedByName && (
          <div style={{ marginLeft: 'auto', textAlign: 'right', fontSize: '12px', opacity: 0.65 }}>
            <div>Last updated by</div>
            <div style={{ fontWeight: 600 }}>{settings.updatedByName}</div>
            <div>{new Date(settings.updatedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
          </div>
        )}
      </div>

      {!isAdmin ? (
        <div style={{ background: '#fff3e0', border: '1px solid #ffcc02', borderRadius: '10px', padding: '16px 20px', color: '#795548', fontSize: '14px' }}>
          ⚠️ You need <strong>SuperAdmin</strong> or <strong>CommitteeAdmin</strong> role to edit society settings.
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          {error && (
            <div style={{ background: '#ffebee', color: '#c62828', padding: '12px 16px', borderRadius: '8px', marginBottom: '20px', border: '1px solid #ef9a9a', fontSize: '14px' }}>
              ⚠️ {error}
            </div>
          )}
          {saved && (
            <div style={{ background: '#e8f5e9', color: '#2e7d32', padding: '12px 16px', borderRadius: '8px', marginBottom: '20px', border: '1px solid #a5d6a7', fontSize: '14px' }}>
              ✓ Settings saved successfully!
            </div>
          )}

          {/* Basic Info */}
          <Section title="Basic Information" icon="🏢">
            <div style={styles.grid2}>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={styles.label}>Society Name *</label>
                <input value={form.societyName} onChange={e => set('societyName', e.target.value)} style={styles.input} placeholder="e.g. Mantra Monarch Society" required />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={styles.label}>Tagline <Opt /></label>
                <input value={form.tagline} onChange={e => set('tagline', e.target.value)} style={styles.input} placeholder="e.g. Modern Living, Smart Management" />
              </div>
              <div>
                <label style={styles.label}>Registration No. <Opt /></label>
                <input value={form.registrationNo} onChange={e => set('registrationNo', e.target.value)} style={styles.input} placeholder="e.g. MH-2019-COOP-4521" />
              </div>
              <div>
                <label style={styles.label}>Established Year <Opt /></label>
                <input value={form.establishedYear ?? ''} onChange={e => set('establishedYear', e.target.value ? Number(e.target.value) : undefined)} style={styles.input} type="number" min={1900} max={new Date().getFullYear()} placeholder="e.g. 2019" />
              </div>
            </div>
          </Section>

          {/* Address */}
          <Section title="Address" icon="📍">
            <div style={styles.grid2}>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={styles.label}>Street Address <Opt /></label>
                <input value={form.address} onChange={e => set('address', e.target.value)} style={styles.input} placeholder="e.g. Survey No. 45/2, Hadapsar" />
              </div>
              <div>
                <label style={styles.label}>City <Opt /></label>
                <input value={form.city} onChange={e => set('city', e.target.value)} style={styles.input} placeholder="e.g. Pune" />
              </div>
              <div>
                <label style={styles.label}>State <Opt /></label>
                <input value={form.state} onChange={e => set('state', e.target.value)} style={styles.input} placeholder="e.g. Maharashtra" />
              </div>
              <div>
                <label style={styles.label}>Pincode <Opt /></label>
                <input value={form.pincode} onChange={e => set('pincode', e.target.value)} style={styles.input} placeholder="e.g. 411028" maxLength={6} />
              </div>
            </div>
          </Section>

          {/* Contact */}
          <Section title="Contact Details" icon="📞">
            <div style={styles.grid2}>
              <div>
                <label style={styles.label}>Contact Email <Opt /></label>
                <input value={form.contactEmail} onChange={e => set('contactEmail', e.target.value)} style={styles.input} type="email" placeholder="admin@society.in" />
              </div>
              <div>
                <label style={styles.label}>Contact Phone <Opt /></label>
                <input value={form.contactPhone} onChange={e => set('contactPhone', e.target.value)} style={styles.input} placeholder="10-digit mobile / landline" />
              </div>
              <div>
                <label style={styles.label}>Website URL <Opt /></label>
                <input value={form.websiteUrl} onChange={e => set('websiteUrl', e.target.value)} style={styles.input} placeholder="https://society.in" />
              </div>
              <div>
                <label style={styles.label}>Logo URL <Opt /></label>
                <input value={form.logoUrl} onChange={e => set('logoUrl', e.target.value)} style={styles.input} placeholder="https://cdn.../logo.png" />
              </div>
            </div>
          </Section>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', paddingTop: '8px' }}>
            <button type="button" onClick={() => settings && setForm({ societyName: settings.societyName, tagline: settings.tagline ?? '', address: settings.address ?? '', city: settings.city ?? '', state: settings.state ?? '', pincode: settings.pincode ?? '', contactEmail: settings.contactEmail ?? '', contactPhone: settings.contactPhone ?? '', registrationNo: settings.registrationNo ?? '', establishedYear: settings.establishedYear, logoUrl: settings.logoUrl ?? '', websiteUrl: settings.websiteUrl ?? '' })} style={styles.outlineBtn}>
              Reset
            </button>
            <button type="submit" disabled={saving} style={{ ...styles.primaryBtn, opacity: saving ? 0.7 : 1 }}>
              {saving ? '⏳ Saving...' : '💾 Save Settings'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function Opt() {
  return <span style={{ color: '#bbb', fontWeight: 400, fontSize: '11px' }}> (optional)</span>;
}

function Section({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  return (
    <div style={{ background: '#fff', borderRadius: '12px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)', marginBottom: '20px', overflow: 'hidden' }}>
      <div style={{ padding: '14px 20px', borderBottom: '1px solid #f0f0f0', background: '#fafafa', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{ fontSize: '18px' }}>{icon}</span>
        <span style={{ fontWeight: 700, fontSize: '15px', color: '#1a1a2e' }}>{title}</span>
      </div>
      <div style={{ padding: '20px' }}>{children}</div>
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' },
  label: { display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: 600, color: '#555' },
  input: { width: '100%', padding: '9px 12px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px', boxSizing: 'border-box', fontFamily: 'inherit' },
  primaryBtn: { padding: '11px 28px', background: '#1565C0', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 700, fontSize: '14px' },
  outlineBtn: { padding: '11px 24px', border: '1px solid #ddd', borderRadius: '8px', background: '#fff', cursor: 'pointer', fontWeight: 600, color: '#555', fontSize: '14px' },
};
