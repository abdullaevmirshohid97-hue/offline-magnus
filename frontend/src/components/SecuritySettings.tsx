'use client';
import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { useApp } from '@/lib/i18n';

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

function PwInput({ value, onChange, required }: { value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; required?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <div className="password-wrapper">
      <input className="input" type={show ? "text" : "password"} value={value} onChange={onChange} required={required} />
      <button type="button" className="password-toggle" onClick={() => setShow(!show)} tabIndex={-1}>
        {show ? <EyeOffIcon /> : <EyeIcon />}
      </button>
    </div>
  );
}

export default function SecuritySettings({ user }: { user: any }) {
  const { t } = useApp();
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changeMsg, setChangeMsg] = useState('');
  const [changeErr, setChangeErr] = useState('');
  const [changingPw, setChangingPw] = useState(false);

  const [users, setUsers] = useState<any[]>([]);
  const [resetUserId, setResetUserId] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetMsg, setResetMsg] = useState('');
  const [resetErr, setResetErr] = useState('');
  const [resetting, setResetting] = useState(false);

  const [loginHistory, setLoginHistory] = useState<any[]>([]);

  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [mfaSetupData, setMfaSetupData] = useState<any>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaMsg, setMfaMsg] = useState('');
  const [mfaErr, setMfaErr] = useState('');
  const [disablePassword, setDisablePassword] = useState('');
  const [showDisable, setShowDisable] = useState(false);

  const isDirector = user.role === 'DIRECTOR';

  useEffect(() => {
    if (isDirector) {
      api('/users').then(setUsers).catch(() => {});
      api('/auth/login-history').then((data) => setLoginHistory(Array.isArray(data) ? data : data.data || [])).catch(() => {});
      api('/auth/profile').then((data) => setMfaEnabled(!!data.totpEnabled)).catch(() => {});
    }
  }, [isDirector]);

  const validatePassword = (pw: string) => {
    return pw.length >= 8 && /[A-Z]/.test(pw) && /[a-z]/.test(pw) && /[0-9]/.test(pw);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangeMsg('');
    setChangeErr('');
    if (newPassword !== confirmPassword) {
      setChangeErr(t.security.passwordMismatch);
      return;
    }
    if (!validatePassword(newPassword)) {
      setChangeErr(t.security.passwordPolicy);
      return;
    }
    setChangingPw(true);
    try {
      await api('/auth/change-password', { method: 'POST', body: JSON.stringify({ oldPassword, newPassword }) });
      setChangeMsg(t.security.passwordChanged);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setChangeErr(err.message || 'Error');
    } finally {
      setChangingPw(false);
    }
  };

  const handleForceReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetMsg('');
    setResetErr('');
    if (!resetUserId || !resetNewPassword) return;
    setResetting(true);
    try {
      await api('/auth/force-reset', { method: 'POST', body: JSON.stringify({ userId: resetUserId, newPassword: resetNewPassword }) });
      setResetMsg(t.security.resetSuccess);
      setResetNewPassword('');
    } catch (err: any) {
      setResetErr(err.message || 'Error');
    } finally {
      setResetting(false);
    }
  };

  const handleMfaSetup = async () => {
    setMfaMsg('');
    setMfaErr('');
    try {
      const data = await api('/auth/totp/setup', { method: 'POST' });
      setMfaSetupData(data);
    } catch (err: any) {
      setMfaErr(err.message || 'Error');
    }
  };

  const handleMfaVerify = async () => {
    setMfaMsg('');
    setMfaErr('');
    try {
      await api('/auth/totp/verify', { method: 'POST', body: JSON.stringify({ code: mfaCode }) });
      setMfaEnabled(true);
      setMfaSetupData(null);
      setMfaCode('');
      setMfaMsg(t.security.mfaEnabled);
    } catch (err: any) {
      setMfaErr(err.message || 'Error');
    }
  };

  const handleMfaDisable = async () => {
    setMfaMsg('');
    setMfaErr('');
    try {
      await api('/auth/totp/disable', { method: 'POST', body: JSON.stringify({ password: disablePassword }) });
      setMfaEnabled(false);
      setShowDisable(false);
      setDisablePassword('');
      setMfaMsg(t.security.mfaDisabled);
    } catch (err: any) {
      setMfaErr(err.message || 'Error');
    }
  };

  const actionBadge = (action: string) => {
    switch (action) {
      case 'LOGIN': return <span className="badge badge-green">{action}</span>;
      case 'LOGIN_FAILED': return <span className="badge badge-red">{action}</span>;
      case 'ACCOUNT_LOCKED': return <span className="badge badge-yellow">{action}</span>;
      default: return <span className="badge badge-blue">{action}</span>;
    }
  };

  return (
    <div>
      <div className="page-header"><h2>{t.security.title}</h2></div>

      <div className="grid grid-2">
        <div className="card">
          <h3 style={{ fontWeight: 700, marginBottom: 16 }}>{t.security.changePassword}</h3>
          <p className="text-sm text-muted mb-4">{t.security.passwordPolicy}</p>
          <form onSubmit={handleChangePassword}>
            <div className="form-group">
              <label className="label">{t.security.currentPassword}</label>
              <PwInput value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="label">{t.security.newPassword}</label>
              <PwInput value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="label">{t.security.confirmPassword}</label>
              <PwInput value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
            </div>
            {changeErr && <p className="error-text mb-4">{changeErr}</p>}
            {changeMsg && <p style={{ color: 'var(--success)', fontSize: 13, marginBottom: 16 }}>{changeMsg}</p>}
            <button className="btn btn-primary" type="submit" disabled={changingPw}>
              {changingPw ? t.common.loading : t.security.changePassword}
            </button>
          </form>
        </div>

        {isDirector && (
          <div className="card">
            <h3 style={{ fontWeight: 700, marginBottom: 8 }}>{t.security.forceReset}</h3>
            <p className="text-sm text-muted mb-4">{t.security.forceResetDesc}</p>
            <form onSubmit={handleForceReset}>
              <div className="form-group">
                <label className="label">{t.security.selectUser}</label>
                <select className="input" value={resetUserId} onChange={(e) => setResetUserId(e.target.value)} required>
                  <option value="">{t.security.selectUser}</option>
                  {users.map((u: any) => (
                    <option key={u.id} value={u.id}>{u.firstName} {u.lastName} ({u.email})</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="label">{t.security.newPassword}</label>
                <PwInput value={resetNewPassword} onChange={(e) => setResetNewPassword(e.target.value)} required />
              </div>
              {resetErr && <p className="error-text mb-4">{resetErr}</p>}
              {resetMsg && <p style={{ color: 'var(--success)', fontSize: 13, marginBottom: 16 }}>{resetMsg}</p>}
              <button className="btn btn-primary" type="submit" disabled={resetting}>
                {resetting ? t.common.loading : t.security.resetPassword}
              </button>
            </form>
          </div>
        )}

        {isDirector && (
          <div className="card">
            <h3 style={{ fontWeight: 700, marginBottom: 8 }}>{t.security.mfa}</h3>
            <p className="text-sm text-muted mb-4">{t.security.mfaDesc}</p>
            <div className="mb-4">
              <span className={`badge ${mfaEnabled ? 'badge-green' : 'badge-red'}`}>
                {mfaEnabled ? t.security.mfaEnabled : t.security.mfaDisabled}
              </span>
            </div>
            {mfaErr && <p className="error-text mb-4">{mfaErr}</p>}
            {mfaMsg && <p style={{ color: 'var(--success)', fontSize: 13, marginBottom: 16 }}>{mfaMsg}</p>}

            {!mfaEnabled && !mfaSetupData && (
              <button className="btn btn-primary" onClick={handleMfaSetup}>{t.security.mfaSetup}</button>
            )}

            {mfaSetupData && (
              <div>
                <p className="text-sm mb-4">{t.security.mfaScanQr}</p>
                {mfaSetupData.qrCode && (
                  <div style={{ textAlign: 'center', marginBottom: 16 }}>
                    <img src={mfaSetupData.qrCode} alt="QR Code" style={{ maxWidth: 200 }} />
                  </div>
                )}
                <div className="form-group">
                  <label className="label">{t.security.mfaEnterCode}</label>
                  <input className="input" value={mfaCode} onChange={(e) => setMfaCode(e.target.value)} maxLength={6} placeholder="000000" />
                </div>
                <button className="btn btn-primary" onClick={handleMfaVerify}>{t.security.mfaVerifyCode}</button>
              </div>
            )}

            {mfaEnabled && !showDisable && (
              <button className="btn btn-danger" onClick={() => setShowDisable(true)}>{t.security.mfaDisable}</button>
            )}

            {showDisable && (
              <div>
                <div className="form-group">
                  <label className="label">{t.security.mfaConfirmDisable}</label>
                  <PwInput value={disablePassword} onChange={(e) => setDisablePassword(e.target.value)} />
                </div>
                <div className="flex gap-2">
                  <button className="btn btn-danger" onClick={handleMfaDisable}>{t.security.mfaDisable}</button>
                  <button className="btn btn-ghost" onClick={() => { setShowDisable(false); setDisablePassword(''); }}>{t.common.cancel}</button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {isDirector && (
        <div style={{ marginTop: 20 }}>
          <div className="card">
            <h3 style={{ fontWeight: 700, marginBottom: 16 }}>{t.security.loginHistory}</h3>
            <table>
              <thead>
                <tr>
                  <th>{t.security.action}</th>
                  <th>{t.security.user}</th>
                  <th>{t.security.ip}</th>
                  <th>{t.security.time}</th>
                </tr>
              </thead>
              <tbody>
                {loginHistory.length === 0 && (
                  <tr><td colSpan={4} className="text-center text-muted" style={{ padding: 32 }}>{t.common.noData}</td></tr>
                )}
                {loginHistory.map((entry: any, idx: number) => (
                  <tr key={idx}>
                    <td>{actionBadge(entry.action)}</td>
                    <td>{entry.user ? `${entry.user.firstName} ${entry.user.lastName}` : entry.email || '-'}</td>
                    <td className="text-sm text-muted">{entry.ipAddress || entry.ip || '-'}</td>
                    <td className="text-sm">{new Date(entry.createdAt || entry.timestamp).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
