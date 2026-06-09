import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './components/ui/ProtectedRoute';
import { AppLayout }      from './components/layout/AppLayout';
import LoginPage          from './pages/LoginPage';
import DashboardPage      from './pages/dashboard/DashboardPage';
import ResidentsPage      from './pages/residents/ResidentsPage';
import BuildingsPage      from './pages/buildings/BuildingsPage';
import MaintenanceRatePage from './pages/buildings/MaintenanceRatePage';
import BuildingConfigPage  from './pages/buildings/BuildingConfigPage';
import SettingsPage       from './pages/settings/SettingsPage';
import AdminPage          from './pages/admin/AdminPage';

// Styled placeholder for modules still in development
const PlaceholderPage = ({ name, icon }: { name: string; icon: string }) => (
  <div>
    <div style={{ marginBottom: 22 }}>
      <h1 style={{ fontSize: 23, fontWeight: 800, margin: '0 0 4px' }}>{icon} {name}</h1>
      <p style={{ fontSize: 13, color: 'var(--text-sub)' }}>This module is being built — API endpoints are ready.</p>
    </div>
    <div style={{ background: '#fff', borderRadius: 'var(--r)', border: '1px solid var(--border)', boxShadow: 'var(--sh)', padding: 48, textAlign: 'center' }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>{icon}</div>
      <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8, color: 'var(--primary)' }}>{name}</div>
      <p style={{ color: 'var(--text-sub)', fontSize: 14 }}>Full UI coming soon. The backend API for this module is already live.</p>
    </div>
  </div>
);

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/"           element={<DashboardPage />} />
            <Route path="/buildings"           element={<BuildingsPage />} />
            <Route path="/buildings/config"    element={<BuildingConfigPage />} />
            <Route path="/maintenance-rates"   element={<MaintenanceRatePage />} />
            <Route path="/residents"  element={<ResidentsPage />} />
            <Route path="/financials" element={<PlaceholderPage name="Financials"           icon="💰" />} />
            <Route path="/complaints" element={<PlaceholderPage name="Complaints"           icon="🛠️" />} />
            <Route path="/visitors"   element={<PlaceholderPage name="Visitor Management"  icon="🚪" />} />
            <Route path="/notices"    element={<PlaceholderPage name="Notice Board"         icon="📢" />} />
            <Route path="/amenities"  element={<PlaceholderPage name="Amenity Booking"      icon="🏊" />} />
            <Route path="/parking"    element={<PlaceholderPage name="Parking Management"  icon="🚗" />} />
            <Route path="/staff"      element={<PlaceholderPage name="Staff & Vendors"      icon="👷" />} />
            <Route path="/meetings"   element={<PlaceholderPage name="Meetings & Voting"    icon="📅" />} />
            <Route path="/documents"  element={<PlaceholderPage name="Documents"            icon="📁" />} />
            <Route path="/security"   element={<PlaceholderPage name="Gate & Security"      icon="🔒" />} />
            <Route path="/settings"   element={<SettingsPage />} />
            <Route path="/admin/*"    element={<AdminPage />} />
          </Route>
        </Route>

        <Route path="/unauthorized" element={<PlaceholderPage name="Access Denied" icon="⛔" />} />
        <Route path="*"             element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
