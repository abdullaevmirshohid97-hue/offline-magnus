'use client';

import { useState, useEffect } from 'react';
import { api, setTokens, setUser, clearTokens, getUser } from '@/lib/api';

function LoginPage({ onLogin }: { onLogin: (user: any) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setTokens(data.accessToken, data.refreshToken);
      setUser(data.user);
      onLogin(data.user);
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h1>Clinic System</h1>
        <p>Offline-First Management Platform</p>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="label">Email</label>
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="director@clinic.local" required />
          </div>
          <div className="form-group">
            <label className="label">Password</label>
            <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter password" required />
          </div>
          {error && <p className="error-text mb-4">{error}</p>}
          <button className="btn btn-primary" style={{ width: '100%' }} disabled={loading} type="submit">
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}

function StatCard({ title, value, color }: { title: string; value: string | number; color?: string }) {
  return (
    <div className="stat-card">
      <h3>{title}</h3>
      <div className="value" style={{ color: color || 'var(--text)' }}>{value}</div>
    </div>
  );
}

function Dashboard({ user, onLogout }: { user: any; onLogout: () => void }) {
  const [stats, setStats] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [patients, setPatients] = useState<any>(null);
  const [admissions, setAdmissions] = useState<any>(null);
  const [rooms, setRooms] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const data = await api('/dashboard');
      setStats(data);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    }
  };

  const loadTab = async (tab: string) => {
    setActiveTab(tab);
    setLoading(true);
    try {
      switch (tab) {
        case 'patients':
          setPatients(await api('/patients'));
          break;
        case 'admissions':
          setAdmissions(await api('/admissions'));
          break;
        case 'rooms':
          setRooms(await api('/rooms'));
          break;
        case 'invoices':
          setInvoices(await api('/invoices'));
          break;
        case 'users':
          if (user.role === 'DIRECTOR') setUsers(await api('/users'));
          break;
        case 'audit':
          if (user.role === 'DIRECTOR') setAuditLogs(await api('/audit'));
          break;
        case 'dashboard':
          await loadDashboard();
          break;
      }
    } catch (err) {
      console.error('Failed to load:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try { await api('/auth/logout', { method: 'POST' }); } catch {}
    clearTokens();
    onLogout();
  };

  const tabs = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'patients', label: 'Patients' },
    { id: 'admissions', label: 'Admissions' },
    { id: 'rooms', label: 'Rooms & Beds' },
    { id: 'invoices', label: 'Invoices' },
  ];

  if (user.role === 'DIRECTOR') {
    tabs.push({ id: 'users', label: 'Users' });
    tabs.push({ id: 'audit', label: 'Audit Log' });
  }

  return (
    <div>
      <nav className="nav">
        <h1>Clinic System</h1>
        <div className="nav-links">
          {tabs.map((t) => (
            <a key={t.id} className={activeTab === t.id ? 'active' : ''} onClick={() => loadTab(t.id)} href="#">
              {t.label}
            </a>
          ))}
        </div>
        <div className="nav-user">
          <span>{user.firstName} {user.lastName}</span>
          <span className={`badge ${user.role === 'DIRECTOR' ? 'badge-blue' : 'badge-green'}`}>{user.role}</span>
          <button className="btn btn-outline" style={{ color: 'white', borderColor: 'rgba(255,255,255,0.3)' }} onClick={handleLogout}>
            Logout
          </button>
        </div>
      </nav>

      <div className="container" style={{ paddingTop: 24, paddingBottom: 40 }}>
        {loading && <p style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>Loading...</p>}

        {!loading && activeTab === 'dashboard' && stats && (
          <div>
            <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 20 }}>Dashboard Overview</h2>
            <div className="grid grid-4">
              <StatCard title="Total Patients" value={stats.totalPatients} color="var(--primary)" />
              <StatCard title="Active Admissions" value={stats.activeAdmissions} color="var(--success)" />
              <StatCard title="Today's Visits" value={stats.todayVisits} color="var(--warning)" />
              <StatCard title="Pending Invoices" value={stats.pendingInvoices} color="var(--danger)" />
            </div>
            <div className="grid grid-3" style={{ marginTop: 20 }}>
              <StatCard title="Total Beds" value={stats.bedOccupancy.total} />
              <StatCard title="Occupied Beds" value={stats.bedOccupancy.occupied} color="var(--warning)" />
              <StatCard title="Available Beds" value={stats.bedOccupancy.available} color="var(--success)" />
            </div>
            <div className="card" style={{ marginTop: 20 }}>
              <h3 style={{ marginBottom: 12 }}>Today's Revenue</h3>
              <p style={{ fontSize: 36, fontWeight: 700, color: 'var(--success)' }}>${Number(stats.todayRevenue).toFixed(2)}</p>
            </div>
          </div>
        )}

        {!loading && activeTab === 'patients' && patients && (
          <div>
            <div className="page-header">
              <h2>Patients ({patients.total || 0})</h2>
            </div>
            <div className="card">
              <table>
                <thead>
                  <tr><th>Name</th><th>Gender</th><th>Phone</th><th>National ID</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {patients.data?.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>No patients found</td></tr>}
                  {patients.data?.map((p: any) => (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 500 }}>{p.firstName} {p.lastName}</td>
                      <td>{p.gender}</td>
                      <td>{p.phone || '-'}</td>
                      <td>{p.nationalId || '-'}</td>
                      <td><span className={`badge ${p.isActive ? 'badge-green' : 'badge-red'}`}>{p.isActive ? 'Active' : 'Inactive'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!loading && activeTab === 'admissions' && admissions && (
          <div>
            <div className="page-header"><h2>Admissions ({admissions.total || 0})</h2></div>
            <div className="card">
              <table>
                <thead><tr><th>Patient</th><th>Room / Bed</th><th>Status</th><th>Admission Date</th><th>Diagnosis</th></tr></thead>
                <tbody>
                  {admissions.data?.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>No admissions found</td></tr>}
                  {admissions.data?.map((a: any) => (
                    <tr key={a.id}>
                      <td style={{ fontWeight: 500 }}>{a.patient?.firstName} {a.patient?.lastName}</td>
                      <td>{a.bed?.room?.name} / Bed {a.bed?.number}</td>
                      <td><span className={`badge ${a.status === 'ADMITTED' ? 'badge-green' : a.status === 'DISCHARGED' ? 'badge-gray' : 'badge-yellow'}`}>{a.status}</span></td>
                      <td>{new Date(a.admissionDate).toLocaleDateString()}</td>
                      <td>{a.diagnosis || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!loading && activeTab === 'rooms' && (
          <div>
            <div className="page-header"><h2>Rooms & Beds</h2></div>
            <div className="grid grid-2">
              {rooms.map((room: any) => (
                <div key={room.id} className="card">
                  <div className="flex-between mb-4">
                    <h3>{room.name}</h3>
                    <span className="badge badge-blue">{room.type} - Floor {room.floor}</span>
                  </div>
                  <div className="grid grid-4" style={{ gap: 8 }}>
                    {room.beds?.map((bed: any) => (
                      <div key={bed.id} style={{ padding: 12, borderRadius: 6, textAlign: 'center', background: bed.isOccupied ? '#fee2e2' : '#dcfce7', border: `1px solid ${bed.isOccupied ? '#fca5a5' : '#86efac'}` }}>
                        <div style={{ fontWeight: 600 }}>Bed {bed.number}</div>
                        <div style={{ fontSize: 11, marginTop: 4 }}>{bed.isOccupied ? 'Occupied' : 'Available'}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {rooms.length === 0 && <div className="card"><p style={{ color: 'var(--text-secondary)' }}>No rooms configured</p></div>}
            </div>
          </div>
        )}

        {!loading && activeTab === 'invoices' && invoices && (
          <div>
            <div className="page-header"><h2>Invoices ({invoices.total || 0})</h2></div>
            <div className="card">
              <table>
                <thead><tr><th>Invoice #</th><th>Patient</th><th>Total</th><th>Status</th><th>Date</th></tr></thead>
                <tbody>
                  {invoices.data?.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>No invoices found</td></tr>}
                  {invoices.data?.map((inv: any) => (
                    <tr key={inv.id}>
                      <td style={{ fontWeight: 500 }}>{inv.invoiceNumber}</td>
                      <td>{inv.patient?.firstName} {inv.patient?.lastName}</td>
                      <td>${Number(inv.total).toFixed(2)}</td>
                      <td><span className={`badge ${inv.status === 'PAID' ? 'badge-green' : inv.status === 'CANCELLED' ? 'badge-red' : inv.status === 'DRAFT' ? 'badge-gray' : 'badge-yellow'}`}>{inv.status}</span></td>
                      <td>{new Date(inv.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!loading && activeTab === 'users' && user.role === 'DIRECTOR' && (
          <div>
            <div className="page-header"><h2>User Management</h2></div>
            <div className="card">
              <table>
                <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Last Login</th></tr></thead>
                <tbody>
                  {users.map((u: any) => (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 500 }}>{u.firstName} {u.lastName}</td>
                      <td>{u.email}</td>
                      <td><span className={`badge ${u.role === 'DIRECTOR' ? 'badge-blue' : 'badge-green'}`}>{u.role}</span></td>
                      <td><span className={`badge ${u.isActive ? 'badge-green' : 'badge-red'}`}>{u.isActive ? 'Active' : 'Inactive'}</span></td>
                      <td>{u.lastLogin ? new Date(u.lastLogin).toLocaleString() : 'Never'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!loading && activeTab === 'audit' && user.role === 'DIRECTOR' && auditLogs && (
          <div>
            <div className="page-header"><h2>Audit Log ({auditLogs.total || 0})</h2></div>
            <div className="card">
              <table>
                <thead><tr><th>Action</th><th>Entity</th><th>User</th><th>IP</th><th>Timestamp</th></tr></thead>
                <tbody>
                  {auditLogs.data?.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>No audit logs</td></tr>}
                  {auditLogs.data?.map((log: any) => (
                    <tr key={log.id}>
                      <td><span className={`badge ${log.action === 'CREATE' ? 'badge-green' : log.action === 'DELETE' ? 'badge-red' : log.action === 'LOGIN' ? 'badge-blue' : 'badge-yellow'}`}>{log.action}</span></td>
                      <td>{log.entity}</td>
                      <td>{log.user ? `${log.user.firstName} ${log.user.lastName}` : 'System'}</td>
                      <td style={{ fontSize: 12 }}>{log.ipAddress || '-'}</td>
                      <td>{new Date(log.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Home() {
  const [user, setUserState] = useState<any>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const saved = getUser();
    if (saved) {
      api('/auth/profile')
        .then((profile) => { setUserState(profile); setUser(profile); })
        .catch(() => { clearTokens(); })
        .finally(() => setChecking(false));
    } else {
      setChecking(false);
    }
  }, []);

  if (checking) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>Loading...</div>;

  if (!user) return <LoginPage onLogin={(u) => setUserState(u)} />;

  return <Dashboard user={user} onLogout={() => setUserState(null)} />;
}
