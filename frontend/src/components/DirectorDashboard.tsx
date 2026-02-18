'use client';

import { useState, useEffect } from 'react';
import { api, formatCurrency } from '@/lib/api';
import { useApp } from '@/lib/i18n';

function StatCard({ title, value, sub, color }: { title: string; value: string | number; sub?: string; color?: string }) {
  return (
    <div className="stat-card">
      <h3>{title}</h3>
      <div className="value" style={{ color: color || 'var(--text)' }}>{value}</div>
      {sub && <div className="sub">{sub}</div>}
    </div>
  );
}

export default function DirectorDashboard() {
  const { t } = useApp();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const data = await api('/dashboard');
      setStats(data);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="flex-center" style={{ padding: 60 }}><span className="text-muted">{t.common.loading}</span></div>;
  if (!stats) return null;

  return (
    <div style={{ padding: '20px 0' }}>
      <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 20, letterSpacing: -0.5 }}>{t.dashboard.title}</h2>

      <div className="grid grid-4 mb-4">
        <StatCard title={t.dashboard.todayRevenue} value={`${formatCurrency(stats.todayRevenue)} ${t.common.currency}`} color="var(--success)" />
        <StatCard title={t.dashboard.dailyProcedures} value={stats.dailyProcedures} color="var(--primary)" />
        <StatCard title={t.dashboard.occupancyRate} value={`${stats.bedOccupancy.rate}%`} sub={`${stats.bedOccupancy.occupied}/${stats.bedOccupancy.total}`} color="var(--warning)" />
        <StatCard title={t.dashboard.totalDebt} value={`${formatCurrency(stats.totalDebt)} ${t.common.currency}`} color="var(--danger)" />
      </div>

      <div className="grid grid-3 mb-4">
        <StatCard title={t.dashboard.weeklyRevenue} value={`${formatCurrency(stats.weeklyRevenue)} ${t.common.currency}`} color="var(--success)" />
        <StatCard title={t.dashboard.monthlyRevenue} value={`${formatCurrency(stats.monthlyRevenue)} ${t.common.currency}`} color="var(--success)" />
        <StatCard title={t.dashboard.pendingInvoices} value={stats.pendingInvoices} color="var(--warning)" />
      </div>

      <div className="grid grid-2 mb-4">
        <StatCard title={t.dashboard.totalPatients} value={stats.totalPatients} color="var(--primary)" />
        <StatCard title={t.dashboard.activeAdmissions} value={stats.activeAdmissions} color="var(--success)" />
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h3 style={{ fontWeight: 700, marginBottom: 16 }}>{t.dashboard.topProcedures}</h3>
          {stats.topProcedures?.length > 0 ? (
            <table>
              <thead>
                <tr>
                  <th>{t.receipt.procedure}</th>
                  <th>{t.dashboard.count}</th>
                  <th>{t.dashboard.revenue}</th>
                </tr>
              </thead>
              <tbody>
                {stats.topProcedures.map((p: any, i: number) => (
                  <tr key={i}>
                    <td style={{ fontWeight: 500 }}>{p.name}</td>
                    <td>{p.count}</td>
                    <td style={{ fontWeight: 600 }}>{formatCurrency(p.revenue)} {t.common.currency}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-muted text-sm">{t.common.noData}</p>
          )}
        </div>

        <div className="card">
          <h3 style={{ fontWeight: 700, marginBottom: 16 }}>{t.dashboard.recentPayments}</h3>
          {stats.recentPayments?.length > 0 ? (
            <table>
              <thead>
                <tr>
                  <th>{t.admissions.patient}</th>
                  <th>{t.common.total}</th>
                  <th>{t.common.date}</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentPayments.map((p: any) => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 500 }}>{p.patient}</td>
                    <td style={{ fontWeight: 600 }}>{formatCurrency(p.amount)} {t.common.currency}</td>
                    <td className="text-muted text-sm">{new Date(p.date).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-muted text-sm">{t.common.noData}</p>
          )}
        </div>
      </div>
    </div>
  );
}
