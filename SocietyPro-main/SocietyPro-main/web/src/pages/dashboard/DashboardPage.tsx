import { type CSSProperties, type ReactNode, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { dashboard } from '../../api';
import type { DashboardSummary } from '../../types';
import { useAuthStore } from '../../store/authStore';

/* ─── tiny reusable pieces ─── */
const Badge = ({ children, color, bg }: { children: ReactNode; color: string; bg: string }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700, color, background: bg }}>{children}</span>
);

const Card = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <div style={{ background: '#fff', borderRadius: 'var(--r)', boxShadow: 'var(--sh)', border: '1px solid var(--border)', ...style }}>{children}</div>
);

const CardHeader = ({ title, right }: { title: string; right?: ReactNode }) => (
  <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
    <div style={{ fontSize: 14, fontWeight: 800 }}>{title}</div>
    {right}
  </div>
);

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

/* ─── stat card ─── */
const StatCard = ({ icon, iconBg, value, label, sub, subColor }: {
  icon: string; iconBg: string; value: string | number; label: string; sub?: string; subColor?: string;
}) => (
  <div style={{ background: '#fff', borderRadius: 'var(--r)', padding: 18, boxShadow: 'var(--sh)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 14 }}>
    <div style={{ width: 50, height: 50, borderRadius: 12, background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 23, flexShrink: 0 }}>{icon}</div>
    <div>
      <div style={{ fontSize: 25, fontWeight: 800, lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 3 }}>{label}</div>
      {sub && <div style={{ fontSize: 11, fontWeight: 700, marginTop: 3, color: subColor ?? 'var(--text-sub)' }}>{sub}</div>}
    </div>
  </div>
);

/* ─── quick action ─── */
const QuickAction = ({ icon, label, onClick }: { icon: string; label: string; onClick?: () => void }) => (
  <div onClick={onClick} style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 10, padding: '15px 10px', textAlign: 'center', cursor: 'pointer', transition: 'all .2s' }}
    onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--primary)'; (e.currentTarget as HTMLDivElement).style.background = '#EFF6FF'; (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-2px)'; }}
    onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--border)'; (e.currentTarget as HTMLDivElement).style.background = '#fff'; (e.currentTarget as HTMLDivElement).style.transform = 'none'; }}>
    <div style={{ fontSize: 26, marginBottom: 7 }}>{icon}</div>
    <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-sub)' }}>{label}</div>
  </div>
);

/* ─── activity dot item ─── */
const ActItem = ({ dot, title, time }: { dot: string; title: string; time: string }) => (
  <div style={{ display: 'flex', gap: 10, padding: '11px 0', borderBottom: '1px solid var(--border)' }}>
    <div style={{ width: 10, height: 10, borderRadius: '50%', background: dot, marginTop: 4, flexShrink: 0 }} />
    <div>
      <div style={{ fontSize: 13, fontWeight: 700 }}>{title}</div>
      <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>{time}</div>
    </div>
  </div>
);

/* ─── bar chart bar ─── */
const Bar = ({ height, color, label }: { height: number; color: string; label: string }) => (
  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
    <div style={{ flex: height, width: '100%', background: color, borderRadius: '4px 4px 0 0', minHeight: 10 }} />
    <span style={{ fontSize: 9, color: 'var(--text-sub)', marginTop: 5 }}>{label}</span>
  </div>
);

/* ─── building occupancy row ─── */
const OccRow = ({ name, phase, phColor, count, total, barColor }: {
  name: string; phase: string; phColor: string; count: number; total: number; barColor: string;
}) => (
  <div>
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 5 }}>
      <span><strong>{name}</strong> <span style={{ display: 'inline-flex', padding: '2px 8px', borderRadius: 5, fontSize: 10, fontWeight: 800, background: phColor, color: '#fff', marginLeft: 4 }}>{phase}</span></span>
      <span style={{ fontWeight: 700, color: barColor }}>{count}/{total}</span>
    </div>
    <div style={{ background: 'var(--border)', borderRadius: 4, height: 8, overflow: 'hidden' }}>
      <div style={{ width: `${(count / total) * 100}%`, height: '100%', background: barColor, borderRadius: 4 }} />
    </div>
  </div>
);

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    dashboard.getSummary().then(setSummary).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const fmt = (n: number) => n >= 100000 ? `₹${(n / 100000).toFixed(1)}L` : `₹${n.toLocaleString('en-IN')}`;
  const s = summary;

  return (
    <div>
      {/* Page heading */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 23, fontWeight: 800, margin: 0 }}>{getGreeting()}, {user?.fullName?.split(' ')[0] ?? 'Admin'} 👋</h1>
          <p style={{ fontSize: 13, color: 'var(--text-sub)', marginTop: 3 }}>Here's what's happening at Green Valley Society today — {today}</p>
        </div>
        <button style={{ padding: '9px 18px', background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13.5, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
          📥 Export Report
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-sub)' }}>Loading…</div>
      ) : (
        <>
          {/* ── Stats ── */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14, marginBottom: 22 }}>
            <StatCard icon="🏠" iconBg="#EFF6FF" value={s?.totalFlats ?? 500}    label="Total Flats"       sub={`↑ ${s?.occupiedFlats ?? 0} occupied`} subColor="var(--success)" />
            <StatCard icon="👨‍👩‍👧" iconBg="#ECFDF5" value={s?.occupiedFlats ?? 0}   label="Occupied Flats"    sub={`${s?.vacantFlats ?? 0} vacant`} subColor="var(--text-sub)" />
            <StatCard icon="💰" iconBg="#FFFBEB" value={fmt(s?.pendingThisMonth ?? 0)} label="Pending Dues"   sub="Overdue flats" subColor="var(--danger)" />
            <StatCard icon="🛠️" iconBg="#FEF2F2" value={s?.openComplaints ?? 0}  label="Open Complaints"   sub="Check & resolve" subColor="var(--danger)" />
            <StatCard icon="🚪" iconBg="#F5F3FF" value={s?.visitorsToday ?? 0}   label="Visitors Today"    sub="Active passes" subColor="var(--text-sub)" />
            <StatCard icon="🏊" iconBg="#ECFDF5" value={s?.activeNotices ?? 0}   label="Active Notices"    sub="Notice board" subColor="var(--text-sub)" />
          </div>

          {/* ── Quick Actions ── */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(115px, 1fr))', gap: 11, marginBottom: 22 }}>
            <QuickAction icon="💸" label="Collect Payment"  onClick={() => navigate('/financials')} />
            <QuickAction icon="🚶" label="Log Visitor"      onClick={() => navigate('/visitors')} />
            <QuickAction icon="📝" label="New Complaint"    onClick={() => navigate('/complaints')} />
            <QuickAction icon="📢" label="Post Notice"      onClick={() => navigate('/notices')} />
            <QuickAction icon="🏸" label="Book Amenity"     onClick={() => navigate('/amenities')} />
            <QuickAction icon="📊" label="Generate Bill"    onClick={() => navigate('/financials')} />
            <QuickAction icon="👤" label="Add Resident"     onClick={() => navigate('/residents')} />
            <QuickAction icon="🗳️" label="Start Poll"       onClick={() => navigate('/meetings')} />
          </div>

          {/* ── Row 2: Chart + Occupancy ── */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18, marginBottom: 18 }}>
            {/* Bar chart */}
            <Card>
              <CardHeader title="📈 Monthly Collection (2026)" right={
                <select style={{ fontSize: 12, padding: '4px 8px', border: '1px solid var(--border)', borderRadius: 6 }}>
                  <option>2026</option><option>2025</option>
                </select>
              } />
              <div style={{ padding: 18 }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 140, paddingBottom: 24 }}>
                  <Bar height={0.72} color="#BFDBFE" label="Jan" />
                  <Bar height={0.80} color="#93C5FD" label="Feb" />
                  <Bar height={0.88} color="#60A5FA" label="Mar" />
                  <Bar height={1.00} color="#2563EB" label="Apr" />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-sub)' }}>
                  <span>{fmt(s?.collectedThisMonth ?? 0)} collected this month</span>
                  <span style={{ color: 'var(--success)', fontWeight: 700 }}>↑ 8% vs last month</span>
                </div>
              </div>
            </Card>

            {/* Building occupancy */}
            <Card>
              <CardHeader title="🏢 Building Occupancy" right={<Badge color="#065F46" bg="#ECFDF5">92.4% avg</Badge>} />
              <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 11 }}>
                <OccRow name="A1" phase="Ph1" phColor="var(--primary)"    count={96} total={100} barColor="var(--success)" />
                <OccRow name="A2" phase="Ph1" phColor="var(--primary)"    count={94} total={100} barColor="var(--success)" />
                <OccRow name="A3" phase="Ph2" phColor="var(--secondary)"  count={88} total={100} barColor="var(--warning)" />
                <OccRow name="A4" phase="Ph3" phColor="#7C3AED"           count={92} total={100} barColor="var(--warning)" />
                <OccRow name="A5" phase="Ph3" phColor="#7C3AED"           count={92} total={100} barColor="var(--success)" />
              </div>
            </Card>
          </div>

          {/* ── Row 3: Activity + Complaints ── */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
            {/* Activity feed */}
            <Card>
              <CardHeader title="🕐 Recent Activity" right={
                <button style={{ padding: '5px 12px', background: '#fff', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>View All</button>
              } />
              <div style={{ padding: '4px 16px' }}>
                <ActItem dot="var(--success)" title="Payment received — A2-1204 (₹3,200)"       time="2 min ago · Rajesh Kumar" />
                <ActItem dot="var(--danger)"  title="Complaint — Lift not working · A1-0803 🔴" time="18 min ago" />
                <ActItem dot="var(--info)"    title="Visitor entry — A3-1501 approved John Doe" time="34 min ago" />
                <ActItem dot="var(--warning)" title="Move-out request — A4-0602 (Priya Sharma)" time="1 hr ago · NOC pending" />
                <ActItem dot="var(--success)" title="Amenity booked — Clubhouse, A5-0901"       time="2 hrs ago · 6PM–8PM" />
              </div>
            </Card>

            {/* Complaints summary */}
            <Card>
              <CardHeader title="🛠️ Complaints Summary" right={
                <button onClick={() => navigate('/complaints')} style={{ padding: '5px 12px', background: '#fff', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>Manage</button>
              } />
              <div style={{ padding: 18 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 16 }}>
                  {/* Donut */}
                  <div style={{ width: 110, height: 110, borderRadius: '50%', background: 'conic-gradient(var(--success) 0% 65%, var(--warning) 65% 80%, var(--danger) 80% 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <div style={{ width: 65, height: 65, background: '#fff', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, fontWeight: 800 }}>
                      {s?.openComplaints ?? 12}
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                    {[['var(--success)', 'Resolved'], ['var(--warning)', 'In Progress'], ['var(--danger)', 'Open/Urgent']].map(([c, l]) => (
                      <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12.5 }}>
                        <div style={{ width: 10, height: 10, borderRadius: 2, background: c, flexShrink: 0 }} />
                        {l}
                      </div>
                    ))}
                  </div>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-sub)', borderTop: '1px solid var(--border)', paddingTop: 11 }}>
                  Most common: <strong>Plumbing (4)</strong>, Lift (3), Housekeeping (3)
                </div>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
