import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { useAuthStore } from '../../store/authStore';
import { useSocietyStore } from '../../store/societyStore';

const pageTitles: Record<string, string> = {
  '/':            'Dashboard',
  '/buildings':   'Buildings & Units',
  '/residents':   'Residents',
  '/financials':  'Financials',
  '/complaints':  'Complaints',
  '/visitors':    'Visitor Management',
  '/notices':     'Notice Board',
  '/amenities':   'Amenity Booking',
  '/parking':     'Parking Management',
  '/staff':       'Staff & Vendors',
  '/meetings':    'Meetings & Voting',
  '/documents':   'Documents',
  '/security':    'Gate & Security',
  '/settings':    'Society Settings',
  '/admin/users': 'Administration',
};

export function AppLayout() {
  const location = useLocation();
  const { user } = useAuthStore();
  const { fetch: fetchSettings } = useSocietyStore();
  const title = pageTitles[location.pathname] ?? 'SocietyPro';
  const initials = user?.fullName?.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase() ?? 'SA';

  // Fetch society settings once on mount
  useEffect(() => { fetchSettings(); }, [fetchSettings]);

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg)' }}>
      <Sidebar />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: '100vh', overflow: 'hidden' }}>
        {/* Sticky header */}
        <header style={{
          position: 'sticky', top: 0, height: 64, background: '#fff',
          borderBottom: '1px solid var(--border)', display: 'flex',
          alignItems: 'center', padding: '0 24px', gap: 14, zIndex: 50,
          boxShadow: 'var(--sh)',
        }}>
          <div style={{ fontSize: 19, fontWeight: 700, flex: 1, color: 'var(--text)' }}>{title}</div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {/* Search */}
            <button style={{ width: 38, height: 38, borderRadius: 9, border: '1px solid var(--border)', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17 }}>
              🔍
            </button>

            {/* Notifications */}
            <button style={{ width: 38, height: 38, borderRadius: 9, border: '1px solid var(--border)', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, position: 'relative' }}>
              🔔
              <span style={{ position: 'absolute', top: 6, right: 6, width: 8, height: 8, background: 'var(--danger)', borderRadius: '50%', border: '2px solid #fff' }} />
            </button>

            {/* Avatar */}
            <div style={{ width: 38, height: 38, borderRadius: 9, background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13, cursor: 'pointer', flexShrink: 0 }}>
              {initials}
            </div>

            {/* User info */}
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.3 }}>{user?.fullName ?? 'Admin'}</div>
              <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{user?.roleName ?? 'Super Admin'}</div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
