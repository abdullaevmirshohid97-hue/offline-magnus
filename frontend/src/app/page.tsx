'use client';

import { useState, useEffect } from 'react';
import { api, setTokens, setUser, clearTokens, getUser, formatCurrency } from '@/lib/api';
import { AppCtx, useApp, getTranslations, getLang, setLang as saveLang, getTheme, setTheme as saveTheme, Lang, Translations } from '@/lib/i18n';
import BillingWorkflow from '@/components/BillingWorkflow';
import DirectorDashboard from '@/components/DirectorDashboard';
import SecuritySettings from '@/components/SecuritySettings';

const EyeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
);

const EyeOffIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
    <line x1="1" y1="1" x2="23" y2="23"/>
  </svg>
);

function PasswordInput({ value, onChange, placeholder, required, disabled, className }: {
  value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string; required?: boolean; disabled?: boolean; className?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="password-wrapper">
      <input className={className || "input"} type={show ? "text" : "password"} value={value} onChange={onChange} placeholder={placeholder} required={required} disabled={disabled} />
      <button type="button" className="password-toggle" onClick={() => setShow(!show)} tabIndex={-1}>
        {show ? <EyeOffIcon /> : <EyeIcon />}
      </button>
    </div>
  );
}

function LoginPage({ onLogin, t }: { onLogin: (user: any) => void; t: Translations }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [mfaRequired, setMfaRequired] = useState(false);
  const [totpCode, setTotpCode] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password, totpCode: totpCode || undefined }) });
      if (data.mfaRequired) {
        setMfaRequired(true);
        setLoading(false);
        return;
      }
      setTokens(data.accessToken, data.refreshToken);
      setUser(data.user);
      onLogin(data.user);
    } catch (err: any) {
      setError(err.message || t.auth.loginFailed);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h1>{t.common.appName}</h1>
        <p>{t.common.appSubtitle}</p>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="label">{t.auth.email}</label>
            <input className="input" type="text" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t.auth.email} required disabled={mfaRequired} />
          </div>
          <div className="form-group">
            <label className="label">{t.auth.password}</label>
            <PasswordInput className="input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t.auth.password} required disabled={mfaRequired} />
          </div>
          {mfaRequired && (
            <div className="form-group">
              <label className="label">{t.security?.mfaEnterCode || 'Enter 6-digit code'}</label>
              <input className="input" value={totpCode} onChange={(e) => setTotpCode(e.target.value)} maxLength={6} placeholder="000000" autoFocus />
            </div>
          )}
          {error && <p className="error-text mb-4">{error}</p>}
          <button className="btn btn-primary w-full" disabled={loading} type="submit">
            {loading ? t.auth.signingIn : mfaRequired ? (t.security?.mfaVerifyCode || 'Verify Code') : t.auth.signIn}
          </button>
        </form>
      </div>
    </div>
  );
}

function ForceChangePassword({ user, onComplete, t }: { user: any; onComplete: (u: any) => void; t: Translations }) {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError(t.security?.passwordMismatch || 'Passwords do not match');
      return;
    }
    if (newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      setError(t.security?.passwordPolicy || 'Min 8 chars, uppercase, lowercase, number');
      return;
    }
    setLoading(true);
    try {
      await api('/auth/change-password', { method: 'POST', body: JSON.stringify({ oldPassword, newPassword }) });
      onComplete({ ...user, mustChangePassword: false });
    } catch (err: any) {
      setError(err.message || 'Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h1 style={{ fontSize: 20 }}>{t.security?.mustChangePassword || 'You must change your password'}</h1>
        <p>{t.security?.passwordPolicy || 'Min 8 chars, uppercase, lowercase, number'}</p>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="label">{t.security?.currentPassword || 'Current Password'}</label>
            <PasswordInput className="input" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="label">{t.security?.newPassword || 'New Password'}</label>
            <PasswordInput className="input" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="label">{t.security?.confirmPassword || 'Confirm Password'}</label>
            <PasswordInput className="input" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
          </div>
          {error && <p className="error-text mb-4">{error}</p>}
          <button className="btn btn-primary w-full" disabled={loading} type="submit">
            {loading ? t.common.loading : (t.security?.changePassword || 'Change Password')}
          </button>
        </form>
      </div>
    </div>
  );
}

function MainApp({ user, onLogout }: { user: any; onLogout: () => void }) {
  const [activeTab, setActiveTab] = useState(user.role === 'RECEPTION' ? 'billing' : 'dashboard');
  const [patients, setPatients] = useState<any>(null);
  const [admissions, setAdmissions] = useState<any>(null);
  const [rooms, setRooms] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const { t, lang, switchLang, theme, toggleTheme } = useApp();

  const loadTab = async (tab: string) => {
    setActiveTab(tab);
    if (tab === 'dashboard' || tab === 'billing') return;
    setLoading(true);
    try {
      switch (tab) {
        case 'patients': setPatients(await api('/patients')); break;
        case 'admissions': setAdmissions(await api('/admissions')); break;
        case 'rooms': setRooms(await api('/rooms')); break;
        case 'invoices': setInvoices(await api('/invoices')); break;
        case 'users': if (user.role === 'DIRECTOR') setUsers(await api('/users')); break;
        case 'audit': if (user.role === 'DIRECTOR') setAuditLogs(await api('/audit')); break;
      }
    } catch (err) { console.error('Failed to load:', err); }
    finally { setLoading(false); }
  };

  const handleLogout = async () => {
    try { await api('/auth/logout', { method: 'POST' }); } catch {}
    clearTokens();
    onLogout();
  };

  const tabs = user.role === 'RECEPTION'
    ? [
        { id: 'billing', label: t.nav.billing },
        { id: 'patients', label: t.nav.patients },
        { id: 'invoices', label: t.nav.invoices },
        { id: 'security', label: t.security?.title || 'Security' },
      ]
    : [
        { id: 'dashboard', label: t.nav.dashboard },
        { id: 'billing', label: t.nav.billing },
        { id: 'patients', label: t.nav.patients },
        { id: 'admissions', label: t.nav.admissions },
        { id: 'rooms', label: t.nav.rooms },
        { id: 'invoices', label: t.nav.invoices },
        { id: 'users', label: t.nav.users },
        { id: 'audit', label: t.nav.audit },
        { id: 'security', label: t.security?.title || 'Security' },
      ];

  const statusBadge = (status: string) => {
    switch (status) {
      case 'PAID': return <span className="badge badge-green">{t.invoices.paid}</span>;
      case 'ISSUED': return <span className="badge badge-yellow">{t.invoices.issued}</span>;
      case 'PARTIALLY_PAID': return <span className="badge badge-yellow">{t.invoices.partiallyPaid}</span>;
      case 'DRAFT': return <span className="badge badge-gray">{t.invoices.draft}</span>;
      case 'CANCELLED': return <span className="badge badge-red">{t.invoices.cancelled}</span>;
      case 'ADMITTED': return <span className="badge badge-green">{t.admissions.admitted}</span>;
      case 'DISCHARGED': return <span className="badge badge-gray">{t.admissions.discharged}</span>;
      default: return <span className="badge badge-gray">{status}</span>;
    }
  };

  return (
    <div>
      <nav className="nav">
        <h1>{t.common.appName}</h1>
        <div className="nav-links">
          {tabs.map((tb) => (
            <a key={tb.id} className={activeTab === tb.id ? 'active' : ''} onClick={() => loadTab(tb.id)} href="#">{tb.label}</a>
          ))}
        </div>
        <div className="nav-right">
          <div className="lang-switcher">
            {(['uz', 'ru', 'en'] as Lang[]).map((l) => (
              <button key={l} className={lang === l ? 'active' : ''} onClick={() => switchLang(l)}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
          <button className="theme-toggle" onClick={toggleTheme} title={theme === 'dark' ? t.theme.light : t.theme.dark}>
            {theme === 'dark' ? '☀' : '☾'}
          </button>
          <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13 }}>{user.firstName}</span>
          <span className={`badge ${user.role === 'DIRECTOR' ? 'badge-blue' : 'badge-green'}`} style={{ fontSize: 10 }}>{user.role === 'DIRECTOR' ? t.users.director : t.users.reception}</span>
          <button className="btn btn-ghost btn-sm" style={{ color: 'rgba(255,255,255,0.6)' }} onClick={handleLogout}>{t.auth.logout}</button>
        </div>
      </nav>

      <div className="container" style={{ paddingTop: 16, paddingBottom: 40 }}>
        {loading && <div className="flex-center" style={{ padding: 60 }}><span className="text-muted">{t.common.loading}</span></div>}

        {!loading && activeTab === 'dashboard' && <DirectorDashboard />}

        {!loading && activeTab === 'billing' && <BillingWorkflow user={user} />}

        {!loading && activeTab === 'patients' && patients && (
          <div>
            <div className="page-header"><h2>{t.patients.title} ({patients.total || 0})</h2></div>
            <div className="card">
              <table>
                <thead><tr><th>{t.patients.name}</th><th>{t.patients.gender}</th><th>{t.patients.phone}</th><th>{t.patients.nationalId}</th><th>{t.common.status}</th></tr></thead>
                <tbody>
                  {patients.data?.length === 0 && <tr><td colSpan={5} className="text-center text-muted" style={{ padding: 32 }}>{t.common.noData}</td></tr>}
                  {patients.data?.map((p: any) => (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 500 }}>{p.firstName} {p.lastName}</td>
                      <td>{p.gender}</td>
                      <td>{p.phone || '-'}</td>
                      <td>{p.nationalId || '-'}</td>
                      <td><span className={`badge ${p.isActive ? 'badge-green' : 'badge-red'}`}>{p.isActive ? t.patients.active : t.patients.inactive}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!loading && activeTab === 'admissions' && admissions && (
          <div>
            <div className="page-header"><h2>{t.admissions.title} ({admissions.total || 0})</h2></div>
            <div className="card">
              <table>
                <thead><tr><th>{t.admissions.patient}</th><th>{t.admissions.roomBed}</th><th>{t.common.status}</th><th>{t.admissions.admissionDate}</th><th>{t.admissions.diagnosis}</th></tr></thead>
                <tbody>
                  {admissions.data?.length === 0 && <tr><td colSpan={5} className="text-center text-muted" style={{ padding: 32 }}>{t.common.noData}</td></tr>}
                  {admissions.data?.map((a: any) => (
                    <tr key={a.id}>
                      <td style={{ fontWeight: 500 }}>{a.patient?.firstName} {a.patient?.lastName}</td>
                      <td>{a.bed?.room?.name} / {t.rooms.bed} {a.bed?.number}</td>
                      <td>{statusBadge(a.status)}</td>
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
            <div className="page-header"><h2>{t.rooms.title}</h2></div>
            <div className="grid grid-2">
              {rooms.map((room: any) => (
                <div key={room.id} className="card">
                  <div className="flex-between mb-4">
                    <h3 style={{ fontWeight: 700 }}>{room.name}</h3>
                    <span className="badge badge-blue">{room.type} - {t.rooms.floor} {room.floor}</span>
                  </div>
                  <div className="grid grid-4" style={{ gap: 8 }}>
                    {room.beds?.map((bed: any) => (
                      <div key={bed.id} style={{ padding: 12, borderRadius: 'var(--radius-sm)', textAlign: 'center', background: bed.isOccupied ? 'var(--danger-light)' : 'var(--success-light)', border: `1px solid ${bed.isOccupied ? 'var(--danger)' : 'var(--success)'}` }}>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{t.rooms.bed} {bed.number}</div>
                        <div style={{ fontSize: 11, marginTop: 4, color: 'var(--text-secondary)' }}>{bed.isOccupied ? t.rooms.occupied : t.rooms.available}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {rooms.length === 0 && <div className="card"><p className="text-muted">{t.common.noData}</p></div>}
            </div>
          </div>
        )}

        {!loading && activeTab === 'invoices' && invoices && (
          <div>
            <div className="page-header"><h2>{t.invoices.title} ({invoices.total || 0})</h2></div>
            <div className="card">
              <table>
                <thead><tr><th>{t.invoices.invoiceNumber}</th><th>{t.invoices.patient}</th><th>{t.common.total}</th><th>{t.common.status}</th><th>{t.common.date}</th></tr></thead>
                <tbody>
                  {invoices.data?.length === 0 && <tr><td colSpan={5} className="text-center text-muted" style={{ padding: 32 }}>{t.common.noData}</td></tr>}
                  {invoices.data?.map((inv: any) => (
                    <tr key={inv.id}>
                      <td style={{ fontWeight: 500 }}>{inv.invoiceNumber}</td>
                      <td>{inv.patient?.firstName} {inv.patient?.lastName}</td>
                      <td style={{ fontWeight: 600 }}>{formatCurrency(inv.total)} {t.common.currency}</td>
                      <td>{statusBadge(inv.status)}</td>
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
            <div className="page-header"><h2>{t.users.title}</h2></div>
            <div className="card">
              <table>
                <thead><tr><th>{t.users.name}</th><th>{t.users.email}</th><th>{t.users.role}</th><th>{t.common.status}</th><th>{t.users.lastLogin}</th></tr></thead>
                <tbody>
                  {users.map((u: any) => (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 500 }}>{u.firstName} {u.lastName}</td>
                      <td>{u.email}</td>
                      <td><span className={`badge ${u.role === 'DIRECTOR' ? 'badge-blue' : 'badge-green'}`}>{u.role === 'DIRECTOR' ? t.users.director : t.users.reception}</span></td>
                      <td><span className={`badge ${u.isActive ? 'badge-green' : 'badge-red'}`}>{u.isActive ? t.patients.active : t.patients.inactive}</span></td>
                      <td>{u.lastLogin ? new Date(u.lastLogin).toLocaleString() : t.users.never}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!loading && activeTab === 'audit' && user.role === 'DIRECTOR' && auditLogs && (
          <div>
            <div className="page-header"><h2>{t.audit.title} ({auditLogs.total || 0})</h2></div>
            <div className="card">
              <table>
                <thead><tr><th>{t.audit.action}</th><th>{t.audit.entity}</th><th>{t.audit.user}</th><th>{t.audit.ip}</th><th>{t.audit.timestamp}</th></tr></thead>
                <tbody>
                  {auditLogs.data?.length === 0 && <tr><td colSpan={5} className="text-center text-muted" style={{ padding: 32 }}>{t.common.noData}</td></tr>}
                  {auditLogs.data?.map((log: any) => (
                    <tr key={log.id}>
                      <td><span className={`badge ${log.action === 'CREATE' ? 'badge-green' : log.action === 'DELETE' ? 'badge-red' : log.action === 'LOGIN' ? 'badge-blue' : 'badge-yellow'}`}>{log.action}</span></td>
                      <td>{log.entity}</td>
                      <td>{log.user ? `${log.user.firstName} ${log.user.lastName}` : t.audit.system}</td>
                      <td className="text-sm text-muted">{log.ipAddress || '-'}</td>
                      <td className="text-sm">{new Date(log.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!loading && activeTab === 'security' && <SecuritySettings user={user} />}
      </div>
    </div>
  );
}

export default function Home() {
  const [user, setUserState] = useState<any>(null);
  const [checking, setChecking] = useState(true);
  const [lang, setLangState] = useState<Lang>('en');
  const [theme, setThemeState] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const savedLang = getLang();
    const savedTheme = getTheme();
    setLangState(savedLang);
    setThemeState(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);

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

  const switchLang = (l: Lang) => {
    setLangState(l);
    saveLang(l);
  };

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setThemeState(next);
    saveTheme(next);
  };

  const t = getTranslations(lang);

  if (checking) return <div className="flex-center" style={{ height: '100vh' }}><span className="text-muted">{t.common.loading}</span></div>;

  return (
    <AppCtx.Provider value={{ t, lang, switchLang, theme, toggleTheme }}>
      {!user ? (
        <LoginPage onLogin={(u) => setUserState(u)} t={t} />
      ) : user.mustChangePassword ? (
        <ForceChangePassword user={user} onComplete={(updatedUser) => setUserState({ ...user, mustChangePassword: false })} t={t} />
      ) : (
        <MainApp user={user} onLogout={() => setUserState(null)} />
      )}
    </AppCtx.Provider>
  );
}
