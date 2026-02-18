'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { api, formatCurrency } from '@/lib/api';
import { useApp } from '@/lib/i18n';
import ReceiptPrint from './ReceiptPrint';

interface Procedure {
  id: string;
  name: string;
  category: string;
  prices: { price: number }[];
}

interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
}

interface LineItem {
  procedureId: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

type Step = 'patient' | 'procedures' | 'payment' | 'done';

export default function BillingWorkflow({ user }: { user: any }) {
  const { t } = useApp();
  const [step, setStep] = useState<Step>('patient');
  const [patients, setPatients] = useState<Patient[]>([]);
  const [procedures, setProcedures] = useState<Procedure[]>([]);
  const [patientSearch, setPatientSearch] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [lines, setLines] = useState<LineItem[]>([]);
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [receiptData, setReceiptData] = useState<any>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickPatient, setQuickPatient] = useState({ firstName: '', lastName: '', phone: '', gender: 'MALE', dateOfBirth: '' });
  const [doctors, setDoctors] = useState<any[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
  const [doctorSearch, setDoctorSearch] = useState('');

  const searchRef = useRef<HTMLInputElement>(null);
  const payBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [procData, docData] = await Promise.all([
        api('/procedures'),
        api('/doctors'),
      ]);
      setProcedures(procData);
      setDoctors(Array.isArray(docData) ? docData : []);
    } catch {}
  };

  const searchPatients = useCallback(async (q: string) => {
    if (q.length < 1) { setPatients([]); return; }
    try {
      const data = await api(`/patients?search=${encodeURIComponent(q)}&limit=10`);
      setPatients(data.data || data);
    } catch {}
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => searchPatients(patientSearch), 200);
    return () => clearTimeout(timer);
  }, [patientSearch, searchPatients]);

  const selectPatient = (p: Patient) => {
    setSelectedPatient(p);
    setPatientSearch('');
    setPatients([]);
    setStep('procedures');
  };

  const addProcedure = (proc: Procedure) => {
    const existing = lines.find((l) => l.procedureId === proc.id);
    if (existing) {
      setLines(lines.map((l) => l.procedureId === proc.id ? { ...l, quantity: l.quantity + 1 } : l));
    } else {
      const price = proc.prices?.[0]?.price || 0;
      setLines([...lines, { procedureId: proc.id, description: proc.name, quantity: 1, unitPrice: price }]);
    }
  };

  const removeLine = (idx: number) => {
    setLines(lines.filter((_, i) => i !== idx));
  };


  const subtotal = lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0);
  const grandTotal = subtotal - discount;

  const handlePayment = async () => {
    if (!selectedPatient) { setError(t.billing.patientRequired); return; }
    if (lines.length === 0) { setError(t.billing.procedureRequired); return; }
    if (!selectedDoctor) { setError(t.rooms?.doctorRequired || 'Doctor is required'); return; }

    setLoading(true);
    setError('');
    try {
      const result = await api('/billing/quick', {
        method: 'POST',
        body: JSON.stringify({
          patientId: selectedPatient.id,
          doctorId: selectedDoctor.id,
          items: lines,
          amount: grandTotal,
          paymentMethod,
          discount,
        }),
      });

      setReceiptData({
        ...result.receiptData,
        cashierName: `${user.firstName} ${user.lastName}`,
      });
      setStep('done');
      setShowReceipt(true);
      setTimeout(() => window.print(), 500);
    } catch (err: any) {
      setError(err.message || t.auth.loginFailed);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setSelectedPatient(null);
    setSelectedDoctor(null);
    setDoctorSearch('');
    setLines([]);
    setDiscount(0);
    setPaymentMethod('CASH');
    setError('');
    setReceiptData(null);
    setShowReceipt(false);
    setStep('patient');
    setTimeout(() => searchRef.current?.focus(), 100);
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'F2') { e.preventDefault(); resetForm(); }
      if (e.key === 'Enter' && e.ctrlKey) { e.preventDefault(); handlePayment(); }
      if (e.key === 'Escape') {
        e.preventDefault();
        if (showReceipt) { setShowReceipt(false); }
        else if (showQuickAdd) { setShowQuickAdd(false); }
        else { resetForm(); }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  const handleQuickAddPatient = async () => {
    if (!quickPatient.firstName || !quickPatient.lastName) return;
    try {
      const p = await api('/patients', {
        method: 'POST',
        body: JSON.stringify(quickPatient),
      });
      selectPatient(p);
      setShowQuickAdd(false);
      setQuickPatient({ firstName: '', lastName: '', phone: '', gender: 'MALE', dateOfBirth: '' });
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div style={{ padding: '20px 0' }}>
      <div className="shortcuts-bar mb-4">
        <span>{t.billing.shortcuts}:</span>
        <span><kbd className="kbd">F2</kbd> {t.billing.f2New.split(' - ')[1]}</span>
        <span><kbd className="kbd">Ctrl+Enter</kbd> {t.billing.enterPay.split(' - ')[1]}</span>
        <span><kbd className="kbd">ESC</kbd> {t.billing.escCancel.split(' - ')[1]}</span>
      </div>

      <div className="billing-layout">
        <div className="billing-main">
          <div className="card mb-4">
            <div className="flex-between mb-4">
              <h3 style={{ fontWeight: 700, fontSize: 18 }}>
                {step === 'done' ? t.billing.paymentAccepted : t.billing.title}
              </h3>
              {step === 'done' && (
                <div className="flex gap-2">
                  <button className="btn btn-primary btn-sm" onClick={() => setShowReceipt(true)}>{t.billing.printReceipt}</button>
                  <button className="btn btn-success btn-sm" onClick={resetForm}>{t.billing.newTransaction}</button>
                </div>
              )}
            </div>

            {step !== 'done' && (
              <div className="mb-4">
                <div className="flex-between mb-2">
                  <label className="label" style={{ margin: 0 }}>{t.billing.selectPatient}</label>
                  <button className="btn btn-outline btn-sm" onClick={() => setShowQuickAdd(true)}>+ {t.billing.quickAdd}</button>
                </div>
                {selectedPatient ? (
                  <div className="flex-between" style={{ padding: '10px 16px', background: 'var(--primary-light)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--primary)' }}>
                    <div>
                      <span style={{ fontWeight: 600 }}>{selectedPatient.firstName} {selectedPatient.lastName}</span>
                      {selectedPatient.phone && <span className="text-muted" style={{ marginLeft: 12 }}>{selectedPatient.phone}</span>}
                    </div>
                    <button className="btn btn-ghost btn-sm" onClick={() => { setSelectedPatient(null); setStep('patient'); }}>x</button>
                  </div>
                ) : (
                  <div style={{ position: 'relative' }}>
                    <input
                      ref={searchRef}
                      className="input"
                      placeholder={t.billing.searchPatient}
                      value={patientSearch}
                      onChange={(e) => setPatientSearch(e.target.value)}
                      autoFocus
                    />
                    {patients.length > 0 && (
                      <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', zIndex: 50, maxHeight: 240, overflowY: 'auto', boxShadow: 'var(--shadow-lg)' }}>
                        {patients.map((p) => (
                          <div key={p.id} className="patient-search-item" onClick={() => selectPatient(p)}>
                            <div style={{ fontWeight: 500 }}>{p.firstName} {p.lastName}</div>
                            <div className="text-xs text-muted">{p.phone || ''}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {(step === 'procedures' || step === 'payment') && (
              <>
                <div style={{ marginBottom: 16 }}>
                  <div className="flex-between mb-2">
                    <label className="label" style={{ margin: 0 }}>{t.billing.selectProcedure}</label>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {procedures.map((proc) => (
                      <div
                        key={proc.id}
                        className={`procedure-item ${lines.some((l) => l.procedureId === proc.id) ? 'selected' : ''}`}
                        onClick={() => addProcedure(proc)}
                        style={{ flex: '0 0 auto' }}
                      >
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 13 }}>{proc.name}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            {proc.prices?.[0] ? `${formatCurrency(proc.prices[0].price)} ${t.common.currency}` : '-'}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {lines.length > 0 && (
                  <div>
                    <div className="line-item" style={{ fontWeight: 700, fontSize: 12, color: 'var(--text-muted)', borderBottom: '2px solid var(--border)' }}>
                      <span>{t.receipt.procedure}</span>
                      <span>{t.billing.quantity}</span>
                      <span>{t.billing.unitPrice}</span>
                      <span>{t.billing.lineTotal}</span>
                      <span></span>
                    </div>
                    {lines.map((line, idx) => (
                      <div key={idx} className="line-item">
                        <span style={{ fontWeight: 500 }}>{line.description}</span>
                        <input
                          className="input"
                          type="number"
                          min={1}
                          value={line.quantity}
                          onChange={(e) => setLines(lines.map((l, i) => i === idx ? { ...l, quantity: parseInt(e.target.value) || 1 } : l))}
                          style={{ width: 70, padding: '6px 8px' }}
                        />
                        <span className="text-muted">{formatCurrency(line.unitPrice)}</span>
                        <span style={{ fontWeight: 600 }}>{formatCurrency(line.quantity * line.unitPrice)}</span>
                        <button className="btn btn-ghost btn-sm" onClick={() => removeLine(idx)} style={{ color: 'var(--danger)', fontSize: 16 }}>x</button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {(step === 'procedures' || step === 'payment') && (
              <div style={{ marginBottom: 16 }}>
                <label className="label">{t.rooms?.selectDoctor || 'Select Doctor'}</label>
                {selectedDoctor ? (
                  <div className="flex-between" style={{ padding: '10px 16px', background: 'var(--primary-light)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--primary)' }}>
                    <div>
                      <span style={{ fontWeight: 600 }}>Dr. {selectedDoctor.firstName} {selectedDoctor.lastName}</span>
                      <span className="text-muted" style={{ marginLeft: 12 }}>{selectedDoctor.specialty}</span>
                    </div>
                    <button className="btn btn-ghost btn-sm" onClick={() => setSelectedDoctor(null)}>x</button>
                  </div>
                ) : (
                  <div style={{ position: 'relative' }}>
                    <input
                      className="input"
                      placeholder={t.rooms?.searchDoctor || 'Search doctor...'}
                      value={doctorSearch}
                      onChange={(e) => setDoctorSearch(e.target.value)}
                    />
                    <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', zIndex: 50, maxHeight: 200, overflowY: 'auto', boxShadow: 'var(--shadow-lg)' }}>
                      {doctors
                        .filter(d => !doctorSearch || `${d.firstName} ${d.lastName} ${d.specialty}`.toLowerCase().includes(doctorSearch.toLowerCase()))
                        .slice(0, 6)
                        .map((d: any) => (
                          <div key={d.id} className="patient-search-item" onClick={() => { setSelectedDoctor(d); setDoctorSearch(''); }}>
                            <div style={{ fontWeight: 500 }}>Dr. {d.firstName} {d.lastName}</div>
                            <div className="text-xs text-muted">{d.specialty}</div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {error && <p className="error-text mt-4">{error}</p>}
          </div>
        </div>

        <div className="billing-sidebar">
          <h3 style={{ fontWeight: 700, fontSize: 16, marginBottom: 16 }}>{t.common.total}</h3>

          <div style={{ flex: 1 }}>
            <div className="flex-between mb-2">
              <span className="text-muted text-sm">{t.billing.subtotal}</span>
              <span style={{ fontWeight: 600 }}>{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex-between mb-2">
              <span className="text-muted text-sm">{t.billing.discount}</span>
              <input
                className="input"
                type="number"
                min={0}
                value={discount}
                onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                style={{ width: 100, padding: '4px 8px', textAlign: 'right' }}
              />
            </div>
            <div style={{ borderTop: '2px solid var(--border)', paddingTop: 12, marginTop: 12 }}>
              <div className="flex-between">
                <span style={{ fontWeight: 800, fontSize: 18 }}>{t.billing.grandTotal}</span>
                <span style={{ fontWeight: 800, fontSize: 22, color: 'var(--primary)' }}>{formatCurrency(grandTotal)} <span style={{ fontSize: 13, fontWeight: 500 }}>{t.common.currency}</span></span>
              </div>
            </div>
          </div>

          <div style={{ marginTop: 20 }}>
            <label className="label">{t.billing.paymentMethod}</label>
            <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
              {['CASH', 'CARD', 'BANK_TRANSFER'].map((m) => (
                <button
                  key={m}
                  className={`btn btn-sm ${paymentMethod === m ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setPaymentMethod(m)}
                >
                  {m === 'CASH' ? t.billing.cash : m === 'CARD' ? t.billing.card : t.billing.bankTransfer}
                </button>
              ))}
            </div>
          </div>

          <button
            ref={payBtnRef}
            className="btn btn-success btn-lg w-full mt-4"
            onClick={handlePayment}
            disabled={loading || !selectedPatient || lines.length === 0 || !selectedDoctor}
            style={{ marginTop: 'auto', paddingTop: 16, paddingBottom: 16 }}
          >
            {loading ? t.billing.processing : t.billing.acceptPayment}
          </button>
        </div>
      </div>

      {showReceipt && receiptData && (
        <ReceiptPrint data={receiptData} onClose={() => setShowReceipt(false)} />
      )}

      {showQuickAdd && (
        <div className="modal-overlay" onClick={() => setShowQuickAdd(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{t.billing.quickAdd}</h2>
            <div className="form-group">
              <label className="label">{t.billing.firstName}</label>
              <input className="input" value={quickPatient.firstName} onChange={(e) => setQuickPatient({ ...quickPatient, firstName: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="label">{t.billing.lastName}</label>
              <input className="input" value={quickPatient.lastName} onChange={(e) => setQuickPatient({ ...quickPatient, lastName: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="label">{t.billing.phone}</label>
              <input className="input" value={quickPatient.phone} onChange={(e) => setQuickPatient({ ...quickPatient, phone: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="label">{t.billing.gender}</label>
              <select className="input" value={quickPatient.gender} onChange={(e) => setQuickPatient({ ...quickPatient, gender: e.target.value })}>
                <option value="MALE">{t.billing.male}</option>
                <option value="FEMALE">{t.billing.female}</option>
              </select>
            </div>
            <div className="flex gap-2" style={{ justifyContent: 'flex-end' }}>
              <button className="btn btn-outline" onClick={() => setShowQuickAdd(false)}>{t.common.cancel}</button>
              <button className="btn btn-primary" onClick={handleQuickAddPatient}>{t.common.save}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
