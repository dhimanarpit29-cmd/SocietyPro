import { useState } from 'react';
import UserManagementPage from './UserManagementPage';
import RolePermissionsPage from './RolePermissionsPage';
import { useAuthStore } from '../../store/authStore';
import { useNavigate } from 'react-router-dom';

const tabs = [
  { key: 'users',       label: '👤 User Management',   desc: 'Create and manage system users' },
  { key: 'permissions', label: '🔐 Role Permissions',   desc: 'Map menus to roles'              },
];

export default function AdminPage() {
  const [tab, setTab] = useState('users');
  const { user } = useAuthStore();
  const navigate = useNavigate();

  if (user?.roleName !== 'SuperAdmin') {
    return (
      <div style={{ padding: 60, textAlign: 'center' }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>🔒</div>
        <div style={{ fontSize: 18, fontWeight: 700, color: '#1e293b' }}>Access Restricted</div>
        <div style={{ fontSize: 14, color: '#64748b', margin: '8px 0 24px' }}>Only SuperAdmin can access the Administration panel</div>
        <button onClick={() => navigate('/')} style={{ padding: '10px 24px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 14, fontWeight: 600 }}>
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* Tab bar */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 28, borderBottom: '2px solid #e2e8f0', paddingBottom: 0 }}>
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            style={{ padding: '10px 20px', border: 'none', background: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 600, color: tab === t.key ? '#2563eb' : '#64748b', borderBottom: tab === t.key ? '2px solid #2563eb' : '2px solid transparent', marginBottom: -2, transition: 'all .15s' }}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'users'       && <UserManagementPage />}
      {tab === 'permissions' && <RolePermissionsPage />}
    </div>
  );
}
