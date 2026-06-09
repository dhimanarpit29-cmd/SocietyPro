import { useState, useEffect, type FormEvent } from 'react';
import { adminApi } from '../../api';
import type { User, Phase, AppMenu } from '../../types';

interface Role { item1: number; item2: string }

const ROLE_COLORS: Record<string, string> = {
  SuperAdmin: '#7c3aed', CommitteeAdmin: '#2563eb', BuildingAdmin: '#0891b2',
  Owner: '#16a34a', Tenant: '#d97706', SecurityGuard: '#dc2626',
  MaintenanceStaff: '#9333ea', Accountant: '#0d9488',
};

const emptyForm = { fullName: '', email: '', phoneNumber: '', password: '', roleId: 2, phaseId: undefined as number | undefined, isActive: true };

export default function UserManagementPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [phases, setPhases] = useState<Phase[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [searchQ, setSearchQ] = useState('');
  const [filterRole, setFilterRole] = useState('');

  useEffect(() => {
    Promise.all([adminApi.getUsers(), adminApi.getRoles(), adminApi.getPhases()])
      .then(([u, r, p]) => { setUsers(u); setRoles(r); setPhases(p); })
      .finally(() => setLoading(false));
  }, []);

  const openCreate = () => {
    setEditUser(null);
    setForm({ ...emptyForm });
    setError('');
    setShowModal(true);
  };

  const openEdit = (u: User) => {
    setEditUser(u);
    setForm({ fullName: u.fullName, email: u.email ?? '', phoneNumber: u.phoneNumber, password: '', roleId: u.roleId, phaseId: u.phaseId, isActive: u.isActive });
    setError('');
    setShowModal(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editUser) {
        const updated = await adminApi.updateUser(editUser.userId, { ...form, phaseId: form.phaseId || null });
        setUsers(prev => prev.map(u => u.userId === editUser.userId ? updated : u));
      } else {
        const created = await adminApi.createUser({ ...form, phaseId: form.phaseId || null });
        setUsers(prev => [...prev, created]);
      }
      setShowModal(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save user');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (u: User) => {
    if (!confirm(`Delete user "${u.fullName}"? This cannot be undone.`)) return;
    await adminApi.deleteUser(u.userId);
    setUsers(prev => prev.filter(x => x.userId !== u.userId));
  };

  const filtered = users.filter(u => {
    const q = searchQ.toLowerCase();
    const matchQ = !q || u.fullName.toLowerCase().includes(q) || u.phoneNumber.includes(q) || u.email?.toLowerCase().includes(q);
    const matchR = !filterRole || u.roleName === filterRole;
    return matchQ && matchR;
  });

  const roleNeedsPhase = (roleId: number) => {
    const role = roles.find(r => r.item1 === roleId);
    return role && !['SuperAdmin', 'Accountant'].includes(role.item2);
  };

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>Loading users...</div>;

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, color: '#1e293b' }}>User Management</h2>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 14 }}>{users.length} users · Create accounts, assign roles and phase scope</p>
        </div>
        <button onClick={openCreate} style={{ background: '#2563eb', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 20px', fontWeight: 600, cursor: 'pointer', fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          ＋ Add User
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        <input
          value={searchQ} onChange={e => setSearchQ(e.target.value)}
          placeholder="Search by name, phone or email..."
          style={{ flex: 1, padding: '10px 14px', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 14 }}
        />
        <select value={filterRole} onChange={e => setFilterRole(e.target.value)}
          style={{ padding: '10px 14px', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 14, minWidth: 160 }}>
          <option value="">All Roles</option>
          {roles.map(r => <option key={r.item1} value={r.item2}>{r.item2}</option>)}
        </select>
      </div>

      {/* Table */}
      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
              {['User', 'Phone', 'Role', 'Phase', 'Status', 'Actions'].map(h => (
                <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.05em' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((u, i) => (
              <tr key={u.userId} style={{ borderBottom: i < filtered.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                <td style={{ padding: '14px 16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 36, height: 36, borderRadius: 8, background: ROLE_COLORS[u.roleName] ?? '#94a3b8', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 13, flexShrink: 0 }}>
                      {u.fullName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14, color: '#1e293b' }}>{u.fullName}</div>
                      {u.email && <div style={{ fontSize: 12, color: '#64748b' }}>{u.email}</div>}
                    </div>
                  </div>
                </td>
                <td style={{ padding: '14px 16px', fontSize: 13, color: '#475569' }}>{u.phoneNumber}</td>
                <td style={{ padding: '14px 16px' }}>
                  <span style={{ background: ROLE_COLORS[u.roleName] + '18', color: ROLE_COLORS[u.roleName] ?? '#475569', padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600 }}>
                    {u.roleName}
                  </span>
                </td>
                <td style={{ padding: '14px 16px', fontSize: 13, color: '#475569' }}>
                  {u.phaseName
                    ? <span style={{ background: '#dbeafe', color: '#1d4ed8', padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600 }}>{u.phaseName}</span>
                    : <span style={{ color: '#94a3b8', fontSize: 12 }}>—</span>}
                </td>
                <td style={{ padding: '14px 16px' }}>
                  <span style={{ background: u.isActive ? '#dcfce7' : '#fee2e2', color: u.isActive ? '#16a34a' : '#dc2626', padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600 }}>
                    {u.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td style={{ padding: '14px 16px' }}>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => openEdit(u)} style={{ padding: '6px 14px', background: '#f1f5f9', border: 'none', borderRadius: 6, fontSize: 12, cursor: 'pointer', fontWeight: 600, color: '#475569' }}>Edit</button>
                    {u.roleName !== 'SuperAdmin' && (
                      <button onClick={() => handleDelete(u)} style={{ padding: '6px 14px', background: '#fee2e2', border: 'none', borderRadius: 6, fontSize: 12, cursor: 'pointer', fontWeight: 600, color: '#dc2626' }}>Delete</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={6} style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>No users found</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 16, width: 520, maxHeight: '90vh', overflow: 'auto', padding: 32 }}>
            <h3 style={{ margin: '0 0 24px', fontSize: 18, color: '#1e293b' }}>{editUser ? 'Edit User' : 'Create New User'}</h3>
            {error && <div style={{ background: '#fee2e2', color: '#dc2626', padding: '10px 14px', borderRadius: 8, marginBottom: 16, fontSize: 13 }}>{error}</div>}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Full Name *</label>
                <input required value={form.fullName} onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))}
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 14, boxSizing: 'border-box' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Phone Number *</label>
                  <input required value={form.phoneNumber} onChange={e => setForm(f => ({ ...f, phoneNumber: e.target.value }))}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 14, boxSizing: 'border-box' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Email</label>
                  <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 14, boxSizing: 'border-box' }} />
                </div>
              </div>
              {!editUser && (
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Password *</label>
                  <input required type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 14, boxSizing: 'border-box' }} />
                </div>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Role *</label>
                  <select required value={form.roleId} onChange={e => setForm(f => ({ ...f, roleId: +e.target.value, phaseId: undefined }))}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 14 }}>
                    {roles.filter(r => r.item2 !== 'SuperAdmin').map(r => (
                      <option key={r.item1} value={r.item1}>{r.item2}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                    Phase {roleNeedsPhase(form.roleId) ? '*' : '(optional)'}
                  </label>
                  <select value={form.phaseId ?? ''} onChange={e => setForm(f => ({ ...f, phaseId: e.target.value ? +e.target.value : undefined }))}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 14 }}>
                    <option value="">No Phase (All Society)</option>
                    {phases.map(p => <option key={p.phaseId} value={p.phaseId}>{p.phaseName}</option>)}
                  </select>
                </div>
              </div>
              {editUser && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <input type="checkbox" id="isActive" checked={form.isActive} onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))} />
                  <label htmlFor="isActive" style={{ fontSize: 14, color: '#374151', cursor: 'pointer' }}>Active Account</label>
                </div>
              )}
              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 8 }}>
                <button type="button" onClick={() => setShowModal(false)} style={{ padding: '10px 20px', background: '#f1f5f9', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 14 }}>Cancel</button>
                <button type="submit" disabled={saving} style={{ padding: '10px 24px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 14, fontWeight: 600 }}>
                  {saving ? 'Saving...' : editUser ? 'Update User' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
