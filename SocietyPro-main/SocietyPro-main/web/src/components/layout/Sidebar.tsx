import type { CSSProperties } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useSocietyStore } from '../../store/societyStore';

const navGroups = [
  {
    label: 'Main',
    items: [
      { path: '/',          icon: '📊', label: 'Dashboard',       key: 'dashboard'  },
      { path: '/buildings',         icon: '🏢', label: 'Buildings & Units',       key: 'buildings'           },
      { path: '/maintenance-rates', icon: '⚙️', label: 'Maintenance Rates',         key: 'maintenance-rates'   },
      { path: '/residents',         icon: '👥', label: 'Residents',                 key: 'residents'           },
    ],
  },
  {
    label: 'Operations',
    items: [
      { path: '/financials', icon: '💰', label: 'Financials',  key: 'financials' },
      { path: '/complaints', icon: '🛠️', label: 'Complaints', key: 'complaints' },
      { path: '/visitors',   icon: '🚪', label: 'Visitors',    key: 'visitors'   },
      { path: '/parking',    icon: '🚗', label: 'Parking',     key: 'parking'    },
    ],
  },
  {
    label: 'Community',
    items: [
      { path: '/notices',   icon: '📢', label: 'Notice Board',     key: 'notices'   },
      { path: '/amenities', icon: '🏊', label: 'Amenities',        key: 'amenities' },
      { path: '/meetings',  icon: '📅', label: 'Meetings & Voting', key: 'meetings' },
    ],
  },
  {
    label: 'Management',
    items: [
      { path: '/staff',      icon: '👷', label: 'Staff & Vendors', key: 'staff'     },
      { path: '/documents',  icon: '📁', label: 'Documents',       key: 'documents' },
      { path: '/security',   icon: '🔒', label: 'Gate & Security', key: 'security'  },
      { path: '/settings',   icon: '⚙️', label: 'Settings',        key: 'settings'  },
      { path: '/admin/users',icon: '🛡️', label: 'Administration',  key: 'admin'     },
    ],
  },
];

const sidebarStyle: CSSProperties = {
  width: 260,
  minHeight: '100vh',
  background: 'var(--primary-dark)',
  color: '#fff',
  display: 'flex',
  flexDirection: 'column',
  flexShrink: 0,
  position: 'sticky',
  top: 0,
  height: '100vh',
  overflowY: 'auto',
  zIndex: 100,
};

export function Sidebar() {
  const { user, logout, hasPermission } = useAuthStore();
  const { settings } = useSocietyStore();
  const navigate = useNavigate();
  const handleLogout = () => { logout(); navigate('/login'); };

  const societyName = settings?.societyName ?? 'My Society';
  const tagline = settings?.tagline ?? 'Society Management';
  const isSuperAdmin = user?.roleName === 'SuperAdmin';
  const phaseLabel = user?.phaseName ?? null;

  return (
    <nav style={sidebarStyle}>
      {/* Logo */}
      <div style={{ padding: '18px 22px', display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid rgba(255,255,255,.1)' }}>
        <div style={{ width: 40, height: 40, background: 'var(--secondary)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>🏘️</div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#fff', lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{societyName}</div>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,.55)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{tagline}</div>
        </div>
      </div>

      {/* Phase badge for non-SuperAdmin */}
      {phaseLabel && (
        <div style={{ margin: '10px 16px 0', background: 'rgba(255,255,255,.1)', borderRadius: 8, padding: '6px 12px', fontSize: 12, color: 'rgba(255,255,255,.85)', textAlign: 'center' }}>
          🏗️ <strong>{phaseLabel}</strong> — scoped view
        </div>
      )}

      {/* Nav groups */}
      <div style={{ flex: 1, padding: '12px 0' }}>
        {navGroups.map(group => {
          const visibleItems = group.items.filter(item =>
            isSuperAdmin || hasPermission(item.key) || item.key === 'buildings' || item.key === 'maintenance-rates'
          );
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.label}>
              <div style={{ padding: '8px 22px 4px', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: 'rgba(255,255,255,.38)' }}>
                {group.label}
              </div>
              {visibleItems.map(({ path, icon, label }) => (
                <NavLink key={path} to={path} end={path === '/'}
                  style={({ isActive }) => ({
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '11px 22px', textDecoration: 'none',
                    color: isActive ? '#fff' : 'rgba(255,255,255,.72)',
                    background: isActive ? 'rgba(255,255,255,.13)' : 'transparent',
                    borderLeft: isActive ? '3px solid var(--secondary)' : '3px solid transparent',
                    fontSize: 13.5, transition: 'all .2s',
                  })}>
                  <span style={{ fontSize: 17, width: 22, textAlign: 'center' }}>{icon}</span>
                  <span style={{ flex: 1 }}>{label}</span>
                </NavLink>
              ))}
            </div>
          );
        })}
      </div>

      {/* User + Logout */}
      <div style={{ borderTop: '1px solid rgba(255,255,255,.1)' }}>
        {user && (
          <div style={{ padding: '12px 22px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 12, flexShrink: 0 }}>
              {user.fullName?.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.fullName}</div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,.55)' }}>{user.roleName}{phaseLabel ? ` · ${phaseLabel}` : ''}</div>
            </div>
          </div>
        )}
        <button onClick={handleLogout} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '12px 22px', background: 'none', border: 'none', color: 'rgba(255,255,255,.7)', cursor: 'pointer', fontSize: 13.5, borderTop: '1px solid rgba(255,255,255,.08)' }}>
          <span style={{ fontSize: 16 }}>🚪</span> Logout
        </button>
      </div>
    </nav>
  );
}
