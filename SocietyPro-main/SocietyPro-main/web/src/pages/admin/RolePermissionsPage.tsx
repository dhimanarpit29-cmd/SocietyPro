import { useState, useEffect } from 'react';
import { adminApi } from '../../api';
import type { AppMenu, RolePermissions } from '../../types';

const ROLE_DESC: Record<string, string> = {
  SuperAdmin: 'Full system access — cannot be restricted',
  CommitteeAdmin: 'Phase-level committee management',
  BuildingAdmin: 'Building-level operations',
  Owner: 'Flat owner — resident self-service',
  Tenant: 'Tenant — limited self-service',
  SecurityGuard: 'Gate entry & security incidents',
  MaintenanceStaff: 'Complaints & work orders',
  Accountant: 'Financial module access',
};

export default function RolePermissionsPage() {
  const [menus, setMenus] = useState<AppMenu[]>([]);
  const [allPerms, setAllPerms] = useState<RolePermissions[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<number>(2);
  const [menuIds, setMenuIds] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([adminApi.getMenus(), adminApi.getAllRolePermissions()])
      .then(([m, p]) => {
        setMenus(m);
        setAllPerms(p);
        const first = p.find(x => x.roleId === selectedRoleId);
        if (first) setMenuIds(first.allowedMenuIds);
      })
      .finally(() => setLoading(false));
  }, []);

  const selectRole = (roleId: number) => {
    setSelectedRoleId(roleId);
    const perm = allPerms.find(p => p.roleId === roleId);
    setMenuIds(perm?.allowedMenuIds ?? []);
    setSaved(false);
  };

  const toggleMenu = (menuId: number) => {
    setMenuIds(prev => prev.includes(menuId) ? prev.filter(id => id !== menuId) : [...prev, menuId]);
    setSaved(false);
  };

  const selectAll  = () => setMenuIds(menus.map(m => m.menuId));
  const clearAll   = () => setMenuIds([]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await adminApi.updateRolePermissions(selectedRoleId, menuIds);
      setAllPerms(prev => prev.map(p => p.roleId === selectedRoleId ? updated : p));
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  const currentRole = allPerms.find(p => p.roleId === selectedRoleId);
  const isSuperAdmin = currentRole?.roleName === 'SuperAdmin';

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>Loading permissions...</div>;

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ margin: 0, fontSize: 22, color: '#1e293b' }}>Role Permissions</h2>
        <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 14 }}>Configure which menu items each role can access</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 20, alignItems: 'start' }}>
        {/* Role list */}
        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', overflow: 'hidden' }}>
          <div style={{ padding: '14px 16px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: '#64748b' }}>
            Roles
          </div>
          {allPerms.map(p => (
            <div key={p.roleId} onClick={() => selectRole(p.roleId)}
              style={{ padding: '14px 16px', cursor: 'pointer', borderBottom: '1px solid #f1f5f9', background: p.roleId === selectedRoleId ? '#eff6ff' : '#fff', borderLeft: p.roleId === selectedRoleId ? '3px solid #2563eb' : '3px solid transparent', transition: 'all .15s' }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: p.roleId === selectedRoleId ? '#1d4ed8' : '#1e293b' }}>{p.roleName}</div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{p.allowedMenuIds.length} menus</div>
            </div>
          ))}
        </div>

        {/* Permission grid */}
        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0' }}>
          {/* Header */}
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#1e293b' }}>{currentRole?.roleName}</div>
              <div style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>{ROLE_DESC[currentRole?.roleName ?? '']}</div>
            </div>
            {!isSuperAdmin && (
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={selectAll} style={{ padding: '7px 14px', background: '#f1f5f9', border: 'none', borderRadius: 6, fontSize: 12, cursor: 'pointer', fontWeight: 600, color: '#475569' }}>Select All</button>
                <button onClick={clearAll} style={{ padding: '7px 14px', background: '#f1f5f9', border: 'none', borderRadius: 6, fontSize: 12, cursor: 'pointer', fontWeight: 600, color: '#475569' }}>Clear All</button>
              </div>
            )}
          </div>

          {isSuperAdmin ? (
            <div style={{ padding: 32, textAlign: 'center' }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>🛡️</div>
              <div style={{ fontSize: 15, fontWeight: 600, color: '#1e293b' }}>SuperAdmin has unrestricted access</div>
              <div style={{ fontSize: 13, color: '#64748b', marginTop: 6 }}>All menus are always visible to SuperAdmin regardless of this configuration</div>
            </div>
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 0 }}>
                {menus.map(menu => {
                  const allowed = menuIds.includes(menu.menuId);
                  return (
                    <div key={menu.menuId} onClick={() => toggleMenu(menu.menuId)}
                      style={{ padding: '16px 20px', cursor: 'pointer', borderBottom: '1px solid #f1f5f9', borderRight: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: 12, background: allowed ? '#f0fdf4' : '#fff', transition: 'background .15s' }}>
                      <div style={{ width: 20, height: 20, borderRadius: 5, border: allowed ? 'none' : '2px solid #cbd5e1', background: allowed ? '#16a34a' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        {allowed && <span style={{ color: '#fff', fontSize: 12 }}>✓</span>}
                      </div>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: allowed ? '#15803d' : '#1e293b' }}>{menu.menuName}</div>
                        <div style={{ fontSize: 11, color: '#94a3b8' }}>{menu.menuPath}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Save bar */}
              <div style={{ padding: '16px 20px', borderTop: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#f8fafc' }}>
                <div style={{ fontSize: 13, color: '#64748b' }}>
                  {menuIds.length} of {menus.length} menus selected
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  {saved && <span style={{ color: '#16a34a', fontSize: 13, fontWeight: 600 }}>✓ Saved successfully</span>}
                  <button onClick={handleSave} disabled={saving}
                    style={{ padding: '9px 20px', background: saving ? '#94a3b8' : '#2563eb', color: '#fff', border: 'none', borderRadius: 8, cursor: saving ? 'default' : 'pointer', fontSize: 14, fontWeight: 600 }}>
                    {saving ? 'Saving...' : 'Save Permissions'}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
