'use client';
import { useState, useEffect, useCallback } from 'react';
import { api, formatCurrency } from '@/lib/api';
import { useApp } from '@/lib/i18n';

interface BedData {
  id: string;
  number: string;
  isOccupied: boolean;
  admissions: {
    id: string;
    admissionDate: string;
    patient: {
      id: string;
      firstName: string;
      lastName: string;
      invoices: { id: string; total: string; status: string }[];
    };
    doctor: { id: string; firstName: string; lastName: string; specialty: string } | null;
  }[];
}

interface RoomData {
  id: string;
  name: string;
  floor: number;
  type: string;
  department: string;
  beds: BedData[];
}

interface GridData {
  grid: Record<string, Record<number, RoomData[]>>;
  stats: Record<string, { total: number; occupied: number }>;
}

function getRoomColor(room: RoomData): string {
  if (room.type === 'LUX') {
    const hasOccupied = room.beds.some(b => b.isOccupied);
    const hasDebt = room.beds.some(b =>
      b.admissions.some(a => a.patient.invoices && a.patient.invoices.length > 0)
    );
    if (hasDebt) return 'room-debt';
    if (hasOccupied) return 'room-lux-full';
    return 'room-lux';
  }

  const totalBeds = room.beds.length;
  const occupiedBeds = room.beds.filter(b => b.isOccupied).length;
  const hasDebt = room.beds.some(b =>
    b.admissions.some(a => a.patient.invoices && a.patient.invoices.length > 0)
  );

  if (hasDebt) return 'room-debt';
  if (occupiedBeds === totalBeds) return 'room-full';
  if (occupiedBeds > 0) return 'room-partial';
  return 'room-empty';
}

export default function RoomGrid() {
  const { t } = useApp();
  const [gridData, setGridData] = useState<GridData | null>(null);
  const [activeDept, setActiveDept] = useState<string>('DEPT1');
  const [expandedFloors, setExpandedFloors] = useState<Record<number, boolean>>({});
  const [selectedRoom, setSelectedRoom] = useState<RoomData | null>(null);
  const [loading, setLoading] = useState(true);

  const [showAdmission, setShowAdmission] = useState(false);
  const [patients, setPatients] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [selectedPatient, setSelectedPatient] = useState('');
  const [selectedDoctor, setSelectedDoctor] = useState('');
  const [selectedBedId, setSelectedBedId] = useState('');
  const [patientSearch, setPatientSearch] = useState('');
  const [doctorSearch, setDoctorSearch] = useState('');
  const [admError, setAdmError] = useState('');
  const [admitting, setAdmitting] = useState(false);
  const [admSuccess, setAdmSuccess] = useState('');
  const [discharging, setDischarging] = useState<string | null>(null);

  const loadGrid = useCallback(async () => {
    try {
      const data = await api('/rooms/grid');
      setGridData(data);
      if (selectedRoom) {
        const dept = selectedRoom.department;
        const floor = selectedRoom.floor;
        const rooms = data.grid[dept]?.[floor] || [];
        const updated = rooms.find((r: RoomData) => r.id === selectedRoom.id);
        if (updated) setSelectedRoom(updated);
      }
    } catch (err) {
      console.error('Failed to load room grid:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedRoom]);

  useEffect(() => {
    loadGrid();
  }, []);

  useEffect(() => {
    if (gridData) {
      const floors = Object.keys(gridData.grid[activeDept] || {}).map(Number).sort();
      const exp: Record<number, boolean> = {};
      floors.forEach(f => { exp[f] = true; });
      setExpandedFloors(exp);
    }
  }, [activeDept, gridData]);

  const openAdmission = async (bedId: string) => {
    setSelectedBedId(bedId);
    setShowAdmission(true);
    setAdmError('');
    setAdmSuccess('');
    setSelectedPatient('');
    setSelectedDoctor('');
    setPatientSearch('');
    setDoctorSearch('');
    try {
      const [pats, docs] = await Promise.all([
        api('/patients'),
        api('/doctors'),
      ]);
      setPatients(Array.isArray(pats) ? pats : pats.data || []);
      setDoctors(Array.isArray(docs) ? docs : docs);
    } catch {}
  };

  const handleAdmission = async () => {
    setAdmError('');
    if (!selectedPatient) { setAdmError(t.rooms.patientRequired); return; }
    if (!selectedDoctor) { setAdmError(t.rooms.doctorRequired); return; }
    setAdmitting(true);
    try {
      await api('/admissions', {
        method: 'POST',
        body: JSON.stringify({
          patientId: selectedPatient,
          bedId: selectedBedId,
          doctorId: selectedDoctor,
        }),
      });
      setAdmSuccess(t.rooms.admissionSuccess);
      setShowAdmission(false);
      await loadGrid();
    } catch (err: any) {
      setAdmError(err.message || 'Error');
    } finally {
      setAdmitting(false);
    }
  };

  const handleDischarge = async (admissionId: string) => {
    setDischarging(admissionId);
    try {
      await api(`/admissions/${admissionId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'DISCHARGED' }),
      });
      await loadGrid();
    } catch (err: any) {
      console.error('Discharge failed:', err);
    } finally {
      setDischarging(null);
    }
  };

  const toggleFloor = (floor: number) => {
    setExpandedFloors(prev => ({ ...prev, [floor]: !prev[floor] }));
  };

  if (loading) return <div className="flex-center" style={{ padding: 60 }}><span className="text-muted">{t.common.loading}</span></div>;
  if (!gridData) return null;

  const deptGrid = gridData.grid[activeDept] || {};
  const floors = Object.keys(deptGrid).map(Number).sort();
  const stats = gridData.stats;

  const filteredPatients = patients.filter(p =>
    !patientSearch || `${p.firstName} ${p.lastName} ${p.phone || ''}`.toLowerCase().includes(patientSearch.toLowerCase())
  );
  const filteredDoctors = doctors.filter((d: any) =>
    !doctorSearch || `${d.firstName} ${d.lastName} ${d.specialty}`.toLowerCase().includes(doctorSearch.toLowerCase())
  );

  return (
    <div>
      <div className="page-header">
        <h2>{t.rooms.roomGrid}</h2>
      </div>

      <div className="dept-tabs">
        <button className={`dept-tab ${activeDept === 'DEPT1' ? 'active' : ''}`} onClick={() => { setActiveDept('DEPT1'); setSelectedRoom(null); }}>
          {t.rooms.dept1}
          <span className="dept-count">{stats.DEPT1?.occupied || 0}/{stats.DEPT1?.total || 0}</span>
        </button>
        <button className={`dept-tab ${activeDept === 'DEPT2' ? 'active' : ''}`} onClick={() => { setActiveDept('DEPT2'); setSelectedRoom(null); }}>
          {t.rooms.dept2}
          <span className="dept-count">{stats.DEPT2?.occupied || 0}/{stats.DEPT2?.total || 0}</span>
        </button>
      </div>

      <div className="room-grid-layout">
        <div className="room-grid-left">
          {floors.map(floor => (
            <div key={floor} className="floor-section">
              <button className="floor-header" onClick={() => toggleFloor(floor)}>
                <span>{t.rooms.floor} {floor}</span>
                <span className="floor-arrow">{expandedFloors[floor] ? '▼' : '▶'}</span>
              </button>
              {expandedFloors[floor] && (
                <div className="room-cards-grid">
                  {deptGrid[floor]?.map((room: RoomData) => (
                    <div
                      key={room.id}
                      className={`room-card ${getRoomColor(room)} ${selectedRoom?.id === room.id ? 'selected' : ''}`}
                      onClick={() => { setSelectedRoom(room); setAdmSuccess(''); }}
                    >
                      <div className="room-card-header">
                        <span className="room-number">{room.name}</span>
                        {room.type === 'LUX' && <span className="room-type-badge lux">{t.rooms.lux}</span>}
                      </div>
                      <div className="room-card-body">
                        {room.beds.map(bed => (
                          <div key={bed.id} className="room-bed-line">
                            {bed.isOccupied && bed.admissions[0] ? (
                              <>
                                <div className="bed-patient-name">
                                  {bed.admissions[0].patient.firstName} {bed.admissions[0].patient.lastName}
                                  <span className="bed-date">({new Date(bed.admissions[0].admissionDate).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })})</span>
                                </div>
                                {bed.admissions[0].doctor && (
                                  <div className="bed-doctor">Dr. {bed.admissions[0].doctor.lastName}</div>
                                )}
                                {bed.admissions[0].patient.invoices?.length > 0 && (
                                  <div className="bed-debt-indicator">{t.rooms.debt}</div>
                                )}
                              </>
                            ) : (
                              <div className="bed-empty">[ {t.rooms.emptyBed} ]</div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="room-grid-right">
          {admSuccess && <div className="success-banner">{admSuccess}</div>}

          {showAdmission ? (
            <div className="card">
              <h3 style={{ fontWeight: 700, marginBottom: 16 }}>{t.rooms.newAdmission}</h3>

              <div className="form-group">
                <label className="label">{t.rooms.selectPatient}</label>
                <input className="input" placeholder={t.rooms.searchPatient} value={patientSearch} onChange={e => setPatientSearch(e.target.value)} />
                <div className="select-list">
                  {filteredPatients.slice(0, 8).map((p: any) => (
                    <div
                      key={p.id}
                      className={`select-item ${selectedPatient === p.id ? 'active' : ''}`}
                      onClick={() => setSelectedPatient(p.id)}
                    >
                      <span className="select-item-name">{p.firstName} {p.lastName}</span>
                      <span className="select-item-sub">{p.phone || ''}</span>
                    </div>
                  ))}
                  {filteredPatients.length === 0 && <div className="text-muted text-sm" style={{ padding: 12 }}>{t.common.noData}</div>}
                </div>
              </div>

              <div className="form-group">
                <label className="label">{t.rooms.selectDoctor}</label>
                <input className="input" placeholder={t.rooms.searchDoctor} value={doctorSearch} onChange={e => setDoctorSearch(e.target.value)} />
                <div className="select-list">
                  {filteredDoctors.slice(0, 6).map((d: any) => (
                    <div
                      key={d.id}
                      className={`select-item ${selectedDoctor === d.id ? 'active' : ''}`}
                      onClick={() => setSelectedDoctor(d.id)}
                    >
                      <span className="select-item-name">Dr. {d.firstName} {d.lastName}</span>
                      <span className="select-item-sub">{d.specialty}</span>
                    </div>
                  ))}
                  {filteredDoctors.length === 0 && <div className="text-muted text-sm" style={{ padding: 12 }}>{t.common.noData}</div>}
                </div>
              </div>

              {admError && <p className="error-text mb-4">{admError}</p>}

              <div className="flex gap-2">
                <button className="btn btn-primary" onClick={handleAdmission} disabled={admitting}>
                  {admitting ? t.rooms.admitting : t.rooms.confirmAdmission}
                </button>
                <button className="btn btn-ghost" onClick={() => setShowAdmission(false)}>{t.common.cancel}</button>
              </div>
            </div>
          ) : selectedRoom ? (
            <div className="card">
              <div className="flex-between mb-4">
                <div>
                  <h3 style={{ fontWeight: 700 }}>{selectedRoom.name}</h3>
                  <span className="text-sm text-muted">
                    {selectedRoom.type === 'LUX' ? t.rooms.lux : t.rooms.general} &middot; {t.rooms.floor} {selectedRoom.floor}
                  </span>
                </div>
                <span className={`badge ${getRoomColor(selectedRoom).replace('room-', 'badge-')}`}>
                  {selectedRoom.type === 'LUX' ? t.rooms.lux : (
                    selectedRoom.beds.every(b => b.isOccupied) ? t.rooms.full :
                    selectedRoom.beds.some(b => b.isOccupied) ? t.rooms.partial : t.rooms.empty
                  )}
                </span>
              </div>

              {selectedRoom.beds.map(bed => (
                <div key={bed.id} className="bed-detail-card">
                  <div className="flex-between" style={{ marginBottom: 8 }}>
                    <span style={{ fontWeight: 600, fontSize: 13 }}>{t.rooms.bed} {bed.number}</span>
                    {!bed.isOccupied && (
                      <button className="btn btn-primary btn-sm" onClick={() => openAdmission(bed.id)}>
                        {t.rooms.newAdmission}
                      </button>
                    )}
                  </div>

                  {bed.isOccupied && bed.admissions[0] ? (
                    <div className="bed-detail-info">
                      <div className="bed-detail-row">
                        <span className="bed-detail-label">{t.rooms.patient}:</span>
                        <span style={{ fontWeight: 600 }}>{bed.admissions[0].patient.firstName} {bed.admissions[0].patient.lastName}</span>
                      </div>
                      <div className="bed-detail-row">
                        <span className="bed-detail-label">{t.rooms.doctor}:</span>
                        <span>{bed.admissions[0].doctor ? `Dr. ${bed.admissions[0].doctor.firstName} ${bed.admissions[0].doctor.lastName}` : t.rooms.noDoctor}</span>
                      </div>
                      <div className="bed-detail-row">
                        <span className="bed-detail-label">{t.rooms.admittedOn}:</span>
                        <span>{new Date(bed.admissions[0].admissionDate).toLocaleDateString()}</span>
                      </div>
                      {bed.admissions[0].patient.invoices?.length > 0 && (
                        <div className="debt-warning">
                          {t.rooms.hasDebt}: {bed.admissions[0].patient.invoices.map((inv: any) =>
                            `${formatCurrency(inv.total)} ${t.common.currency}`
                          ).join(', ')}
                        </div>
                      )}
                      <button
                        className="btn btn-danger btn-sm"
                        style={{ marginTop: 8 }}
                        onClick={() => handleDischarge(bed.admissions[0].id)}
                        disabled={discharging === bed.admissions[0].id}
                      >
                        {discharging === bed.admissions[0].id ? t.rooms.discharging : t.rooms.discharge}
                      </button>
                    </div>
                  ) : (
                    <div className="bed-empty-detail">{t.rooms.emptyBed}</div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="card" style={{ textAlign: 'center', padding: 40 }}>
              <p className="text-muted">{t.rooms.selectRoom}</p>
            </div>
          )}
        </div>
      </div>

      <div className="occupancy-bar">
        <div className="occupancy-item">
          <span className="occupancy-label">{t.rooms.dept1}</span>
          <div className="occupancy-progress">
            <div className="occupancy-fill" style={{ width: `${stats.DEPT1?.total ? (stats.DEPT1.occupied / stats.DEPT1.total * 100) : 0}%` }}></div>
          </div>
          <span className="occupancy-count">{stats.DEPT1?.occupied || 0}/{stats.DEPT1?.total || 0}</span>
        </div>
        <div className="occupancy-item">
          <span className="occupancy-label">{t.rooms.dept2}</span>
          <div className="occupancy-progress">
            <div className="occupancy-fill" style={{ width: `${stats.DEPT2?.total ? (stats.DEPT2.occupied / stats.DEPT2.total * 100) : 0}%` }}></div>
          </div>
          <span className="occupancy-count">{stats.DEPT2?.occupied || 0}/{stats.DEPT2?.total || 0}</span>
        </div>
        <div className="occupancy-item occupancy-total">
          <span className="occupancy-label">{t.common.total}</span>
          <span className="occupancy-pct">
            {((stats.DEPT1?.total || 0) + (stats.DEPT2?.total || 0)) > 0
              ? (((stats.DEPT1?.occupied || 0) + (stats.DEPT2?.occupied || 0)) / ((stats.DEPT1?.total || 0) + (stats.DEPT2?.total || 0)) * 100).toFixed(1)
              : '0'}%
          </span>
        </div>
        <div className="room-legend">
          <span className="legend-item"><span className="legend-dot room-full"></span>{t.rooms.full}</span>
          <span className="legend-item"><span className="legend-dot room-partial"></span>{t.rooms.partial}</span>
          <span className="legend-item"><span className="legend-dot room-empty"></span>{t.rooms.empty}</span>
          <span className="legend-item"><span className="legend-dot room-lux"></span>{t.rooms.lux}</span>
          <span className="legend-item"><span className="legend-dot room-debt"></span>{t.rooms.debt}</span>
        </div>
      </div>
    </div>
  );
}
