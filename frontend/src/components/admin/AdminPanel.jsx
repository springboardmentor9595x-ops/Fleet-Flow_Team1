import React, { useState, useEffect, useCallback } from 'react';
import {
  Truck, Users, Trash2, Plus, RefreshCw, Edit3, CheckCircle2,
  AlertTriangle, X, Shield, ShieldCheck, Package, ChevronDown
} from 'lucide-react';
import {
  getVehicles, addVehicle, editVehicle, removeVehicle,
  getDrivers, assignDriver, setDriverStatus, removeDriver,
  getUsers,
  purgeCompletedShipments, deleteShipmentAdmin,
} from '../../api/admin';
import PendingUsersPanel from './PendingUsersPanel';

// ── Tiny status badge ─────────────────────────────────────────────────────────
const Badge = ({ label, color }) => (
  <span style={{
    background: `${color}22`, color, padding: '2px 10px', borderRadius: '20px',
    fontSize: '0.7rem', fontWeight: 700, whiteSpace: 'nowrap',
  }}>{label}</span>
);

const VEHICLE_STATUS_COLORS = {
  Available: '#10b981', 'In Transit': '#06b6d4', Maintenance: '#f59e0b',
};
const DRIVER_STATUS_COLORS = {
  Available: '#10b981', 'On Duty': '#06b6d4', 'Off Duty': '#94a3b8',
};

// ── Section header ─────────────────────────────────────────────────────────────
const SectionTitle = ({ icon: Icon, color, title, count }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
    <div style={{ padding: '8px', borderRadius: '10px', background: `${color}18`, color }}>
      <Icon size={18} />
    </div>
    <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{title}</h3>
    {count != null && (
      <span style={{ fontSize: '0.75rem', background: 'rgba(255,255,255,0.07)', padding: '2px 9px', borderRadius: '12px', color: '#94a3b8' }}>
        {count}
      </span>
    )}
  </div>
);

// ── Main Admin Panel ──────────────────────────────────────────────────────────
const AdminPanel = ({ userRole, shipments = [], onShipmentsRefresh }) => {
  const [vehicles, setVehicles]     = useState([]);
  const [drivers, setDrivers]       = useState([]);
  const [users, setUsers]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [activeSection, setSection] = useState('pending'); // pending | vehicles | drivers | history

  // ── Vehicle form state ──────────────────────────────────────────────────────
  const [showVehicleForm, setShowVehicleForm] = useState(false);
  const [editingVehicle,  setEditingVehicle]  = useState(null);
  const [vehicleForm, setVehicleForm]         = useState({
    license_plate: '', make_model: '', vehicle_type: 'Truck', capacity_kg: 5000,
  });

  // ── Driver form state ───────────────────────────────────────────────────────
  const [showDriverForm, setShowDriverForm] = useState(false);
  const [driverForm, setDriverForm]         = useState({ user_id: '', license_number: '' });

  // ── Feedback ────────────────────────────────────────────────────────────────
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // ── Fetch data ──────────────────────────────────────────────────────────────
  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [v, d, u] = await Promise.all([
        getVehicles().catch(() => []),
        getDrivers().catch(() => []),
        getUsers().catch(() => []),
      ]);
      setVehicles(v);
      setDrivers(d);
      setUsers(u);
    } catch (_) {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAll(); }, []);

  // ── Vehicle actions ─────────────────────────────────────────────────────────
  const handleVehicleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingVehicle) {
        await editVehicle(editingVehicle.vehicle_id, vehicleForm);
        showToast('Vehicle updated successfully.');
      } else {
        await addVehicle(vehicleForm);
        showToast('Vehicle added to fleet.');
      }
      setShowVehicleForm(false);
      setEditingVehicle(null);
      setVehicleForm({ license_plate: '', make_model: '', vehicle_type: 'Truck', capacity_kg: 5000 });
      fetchAll();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to save vehicle.', 'error');
    }
  };

  const handleEditVehicle = (v) => {
    setEditingVehicle(v);
    setVehicleForm({
      license_plate: v.license_plate,
      make_model: v.make_model,
      vehicle_type: v.vehicle_type,
      capacity_kg: v.capacity_kg,
    });
    setShowVehicleForm(true);
  };

  const handleDeleteVehicle = async (id) => {
    if (!window.confirm('Delete this vehicle from the fleet?')) return;
    try {
      await removeVehicle(id);
      showToast('Vehicle removed.');
      fetchAll();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to delete vehicle.', 'error');
    }
  };

  // ── Driver actions ──────────────────────────────────────────────────────────
  const handleDriverSubmit = async (e) => {
    e.preventDefault();
    try {
      await assignDriver(driverForm);
      showToast('Driver assigned successfully.');
      setShowDriverForm(false);
      setDriverForm({ user_id: '', license_number: '' });
      fetchAll();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to assign driver.', 'error');
    }
  };

  const handleDriverStatusChange = async (driverId, status) => {
    try {
      await setDriverStatus(driverId, status);
      showToast(`Driver status set to ${status}.`);
      fetchAll();
    } catch (_) {
      showToast('Failed to update driver status.', 'error');
    }
  };

  const handleDeleteDriver = async (id) => {
    if (!window.confirm('Remove this driver record?')) return;
    try {
      await removeDriver(id);
      showToast('Driver removed.');
      fetchAll();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed.', 'error');
    }
  };

  // ── History cleanup ─────────────────────────────────────────────────────────
  const handlePurgeHistory = async () => {
    const completed = shipments.filter(s => ['Delivered', 'Cancelled'].includes(s.status));
    if (!window.confirm(`This will permanently delete ${completed.length} Delivered/Cancelled shipment(s). Continue?`)) return;
    try {
      const result = await purgeCompletedShipments();
      showToast(`${result.deleted_count} shipment records purged.`);
      if (onShipmentsRefresh) onShipmentsRefresh();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Purge failed.', 'error');
    }
  };

  const handleDeleteSingleShipment = async (id) => {
    if (!window.confirm('Permanently delete this shipment record?')) return;
    try {
      await deleteShipmentAdmin(id);
      showToast('Shipment deleted.');
      if (onShipmentsRefresh) onShipmentsRefresh();
    } catch (_) {
      showToast('Failed to delete shipment.', 'error');
    }
  };

  // ── Styles ──────────────────────────────────────────────────────────────────
  const sectionTab = (id, label) => ({
    style: {
      background: activeSection === id ? 'rgba(99,102,241,0.15)' : 'transparent',
      border: activeSection === id ? '1px solid rgba(99,102,241,0.4)' : '1px solid transparent',
      color: activeSection === id ? '#818cf8' : '#64748b',
      padding: '7px 18px', borderRadius: '9px', cursor: 'pointer',
      fontSize: '0.84rem', fontWeight: 700, transition: 'all 0.2s',
    },
    onClick: () => setSection(id),
  });

  const completedShipments = shipments.filter(s => ['Delivered', 'Cancelled'].includes(s.status));

  return (
    <div style={{ position: 'relative' }}>

      {/* ── Toast ── */}
      {toast && (
        <div style={{
          position: 'fixed', top: '20px', right: '24px', zIndex: 9999,
          background: toast.type === 'error' ? 'rgba(239,68,68,0.95)' : 'rgba(16,185,129,0.95)',
          color: '#fff', padding: '12px 20px', borderRadius: '12px',
          fontWeight: 600, fontSize: '0.88rem',
          boxShadow: '0 8px 30px rgba(0,0,0,0.4)',
          display: 'flex', alignItems: 'center', gap: '8px',
          animation: 'slideIn 0.3s ease',
        }}>
          {toast.type === 'error' ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
          {toast.msg}
        </div>
      )}

      {/* ── Section tabs ── */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '22px', flexWrap: 'wrap' }}>
        <button {...sectionTab('pending',  'Pending Approvals')}>🔐 Pending Approvals</button>
        <button {...sectionTab('vehicles', 'Fleet Vehicles')}>🚛 Fleet Vehicles ({vehicles.length})</button>
        <button {...sectionTab('drivers',  'Drivers')}>👤 Drivers ({drivers.length})</button>
        <button {...sectionTab('history',  'Shipment History')}>
          🗑 Shipment History
          {completedShipments.length > 0 && (
            <span style={{ marginLeft: '7px', background: 'rgba(239,68,68,0.25)', color: '#f87171', padding: '1px 7px', borderRadius: '10px', fontSize: '0.7rem' }}>
              {completedShipments.length} purgeable
            </span>
          )}
        </button>
        <button onClick={fetchAll} style={{ marginLeft: 'auto', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', padding: '7px 14px', borderRadius: '9px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.82rem' }}>
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* ════════════ PENDING APPROVALS ════════════ */}
      {activeSection === 'pending' && (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
            <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(245,158,11,0.15)', color: '#fbbf24' }}>
              <ShieldCheck size={18} />
            </div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Pending User Approvals</h3>
          </div>
          <div style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: '12px', padding: '12px 16px', marginBottom: '18px', fontSize: '0.8rem', color: '#fbbf24', display: 'flex', alignItems: 'flex-start', gap: '9px' }}>
            <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: '1px' }} />
            <span>
              New users register with <strong>Pending</strong> role. An OTP is sent to your email — enter it here to confirm the approval and assign their access level.
            </span>
          </div>
          <PendingUsersPanel />
        </div>
      )}

      {/* ════════════ FLEET VEHICLES ════════════ */}
      {activeSection === 'vehicles' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <SectionTitle icon={Truck} color="#6366f1" title="Fleet Vehicles" count={vehicles.length} />
            <button
              onClick={() => { setEditingVehicle(null); setVehicleForm({ license_plate: '', make_model: '', vehicle_type: 'Truck', capacity_kg: 5000 }); setShowVehicleForm(true); }}
              style={{ background: 'linear-gradient(135deg,#6366f1,#818cf8)', border: 'none', color: '#fff', padding: '8px 16px', borderRadius: '9px', cursor: 'pointer', fontWeight: 700, fontSize: '0.83rem', display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Plus size={15} /> Add Vehicle
            </button>
          </div>

          {/* Vehicle form */}
          {showVehicleForm && (
            <div className="glass-card" style={{ padding: '20px', marginBottom: '18px', border: '1px solid rgba(99,102,241,0.3)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <h4 style={{ fontWeight: 700, color: '#818cf8' }}>{editingVehicle ? 'Edit Vehicle' : 'Add New Vehicle'}</h4>
                <button onClick={() => setShowVehicleForm(false)} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}><X size={18} /></button>
              </div>
              <form onSubmit={handleVehicleSubmit}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  {[
                    { label: 'License Plate', key: 'license_plate', placeholder: 'MH-12-AB-1234' },
                    { label: 'Make & Model',  key: 'make_model',    placeholder: 'Tata Prima 4930S' },
                  ].map(({ label, key, placeholder }) => (
                    <div key={key} className="form-group">
                      <label className="form-label">{label}</label>
                      <input
                        className="form-input"
                        placeholder={placeholder}
                        value={vehicleForm[key]}
                        onChange={e => setVehicleForm(f => ({ ...f, [key]: e.target.value }))}
                        required
                      />
                    </div>
                  ))}
                  <div className="form-group">
                    <label className="form-label">Vehicle Type</label>
                    <select
                      className="form-select"
                      value={vehicleForm.vehicle_type}
                      onChange={e => setVehicleForm(f => ({ ...f, vehicle_type: e.target.value }))}
                    >
                      {['Truck', 'Van', 'Motorcycle', 'Pickup', 'Container', 'Tanker'].map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Capacity (kg)</label>
                    <input
                      type="number" className="form-input"
                      value={vehicleForm.capacity_kg}
                      onChange={e => setVehicleForm(f => ({ ...f, capacity_kg: parseFloat(e.target.value) }))}
                      min={100} step={100} required
                    />
                  </div>
                </div>
                <button type="submit" className="btn-primary" style={{ marginTop: '14px', display: 'flex', alignItems: 'center', gap: '7px' }}>
                  <CheckCircle2 size={16} />
                  {editingVehicle ? 'Save Changes' : 'Add to Fleet'}
                </button>
              </form>
            </div>
          )}

          {/* Vehicle table */}
          {loading ? (
            <div style={{ color: '#64748b', fontSize: '0.88rem', padding: '20px' }}>Loading vehicles...</div>
          ) : vehicles.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#475569', padding: '40px 0', fontSize: '0.9rem' }}>No vehicles registered. Add your first vehicle above.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', color: '#64748b' }}>
                    {['License Plate', 'Make & Model', 'Type', 'Capacity', 'Status', 'Actions'].map(h => (
                      <th key={h} style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 600, fontSize: '0.73rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {vehicles.map(v => (
                    <tr key={v.vehicle_id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      <td style={{ padding: '12px', fontWeight: 700, color: '#c7d2fe' }}>{v.license_plate}</td>
                      <td style={{ padding: '12px' }}>{v.make_model}</td>
                      <td style={{ padding: '12px', color: '#94a3b8' }}>{v.vehicle_type}</td>
                      <td style={{ padding: '12px', color: '#94a3b8' }}>{v.capacity_kg.toLocaleString()} kg</td>
                      <td style={{ padding: '12px' }}>
                        <Badge label={v.status} color={VEHICLE_STATUS_COLORS[v.status] || '#94a3b8'} />
                      </td>
                      <td style={{ padding: '12px', display: 'flex', gap: '7px' }}>
                        <button
                          onClick={() => handleEditVehicle(v)}
                          style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)', color: '#818cf8', padding: '4px 10px', borderRadius: '7px', cursor: 'pointer', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                        >
                          <Edit3 size={12} /> Edit
                        </button>
                        {['Admin', 'FleetManager'].includes(userRole) && (
                          <button
                            onClick={() => handleDeleteVehicle(v.vehicle_id)}
                            style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', color: '#f87171', padding: '4px 10px', borderRadius: '7px', cursor: 'pointer', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                          >
                            <Trash2 size={12} /> Delete
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ════════════ DRIVERS ════════════ */}
      {activeSection === 'drivers' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <SectionTitle icon={Users} color="#06b6d4" title="Driver Management" count={drivers.length} />
            <button
              onClick={() => { setDriverForm({ user_id: '', license_number: '' }); setShowDriverForm(true); }}
              style={{ background: 'linear-gradient(135deg,#06b6d4,#0891b2)', border: 'none', color: '#fff', padding: '8px 16px', borderRadius: '9px', cursor: 'pointer', fontWeight: 700, fontSize: '0.83rem', display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Plus size={15} /> Assign Driver
            </button>
          </div>

          {/* Driver assign form */}
          {showDriverForm && (
            <div className="glass-card" style={{ padding: '20px', marginBottom: '18px', border: '1px solid rgba(6,182,212,0.3)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <h4 style={{ fontWeight: 700, color: '#38bdf8' }}>Assign Driver Role to User</h4>
                <button onClick={() => setShowDriverForm(false)} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}><X size={18} /></button>
              </div>
              <form onSubmit={handleDriverSubmit}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label">Select User</label>
                    <select
                      className="form-select"
                      value={driverForm.user_id}
                      onChange={e => setDriverForm(f => ({ ...f, user_id: e.target.value }))}
                      required
                    >
                      <option value="">-- Select User --</option>
                      {users
                        .filter(u => !drivers.find(d => d.user_id === u.user_id))
                        .map(u => (
                          <option key={u.user_id} value={u.user_id}>
                            {u.full_name} ({u.email}) — {u.role}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">License Number</label>
                    <input
                      className="form-input"
                      placeholder="DL-1234567890"
                      value={driverForm.license_number}
                      onChange={e => setDriverForm(f => ({ ...f, license_number: e.target.value }))}
                      required
                    />
                  </div>
                </div>
                <button type="submit" className="btn-primary" style={{ marginTop: '14px', display: 'flex', alignItems: 'center', gap: '7px' }}>
                  <CheckCircle2 size={16} /> Assign Driver
                </button>
              </form>
            </div>
          )}

          {/* Driver table */}
          {loading ? (
            <div style={{ color: '#64748b', fontSize: '0.88rem', padding: '20px' }}>Loading drivers...</div>
          ) : drivers.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#475569', padding: '40px 0', fontSize: '0.9rem' }}>No drivers assigned. Use the button above to assign a driver.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', color: '#64748b' }}>
                    {['Driver ID', 'User', 'License', 'Status', 'Actions'].map(h => (
                      <th key={h} style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 600, fontSize: '0.73rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {drivers.map(d => {
                    const linkedUser = users.find(u => u.user_id === d.user_id);
                    return (
                      <tr key={d.driver_id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td style={{ padding: '12px', fontFamily: 'monospace', fontSize: '0.75rem', color: '#475569' }}>{d.driver_id.split('-')[0]}…</td>
                        <td style={{ padding: '12px', fontWeight: 600 }}>
                          {linkedUser ? (
                            <div>
                              <div style={{ color: '#c7d2fe' }}>{linkedUser.full_name}</div>
                              <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{linkedUser.email}</div>
                            </div>
                          ) : d.user_id}
                        </td>
                        <td style={{ padding: '12px', color: '#94a3b8' }}>{d.license_number}</td>
                        <td style={{ padding: '12px' }}>
                          <select
                            value={d.status}
                            onChange={e => handleDriverStatusChange(d.driver_id, e.target.value)}
                            style={{
                              background: `${DRIVER_STATUS_COLORS[d.status] || '#94a3b8'}18`,
                              border: `1px solid ${DRIVER_STATUS_COLORS[d.status] || '#94a3b8'}44`,
                              color: DRIVER_STATUS_COLORS[d.status] || '#94a3b8',
                              borderRadius: '8px', padding: '4px 10px',
                              fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer',
                            }}
                          >
                            {['Available', 'On Duty', 'Off Duty'].map(s => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </td>
                        <td style={{ padding: '12px' }}>
                        {['Admin', 'FleetManager'].includes(userRole) && (
                          <button
                            onClick={() => handleDeleteDriver(d.driver_id)}
                            style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', color: '#f87171', padding: '4px 10px', borderRadius: '7px', cursor: 'pointer', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                          >
                            <Trash2 size={12} /> Remove
                          </button>
                        )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ════════════ SHIPMENT HISTORY ════════════ */}
      {activeSection === 'history' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <SectionTitle icon={Package} color="#f59e0b" title="Shipment History & Cleanup" />
            <button
              onClick={handlePurgeHistory}
              disabled={completedShipments.length === 0}
              style={{
                background: completedShipments.length > 0 ? 'rgba(239,68,68,0.9)' : 'rgba(239,68,68,0.25)',
                border: 'none', color: '#fff', padding: '8px 16px', borderRadius: '9px',
                cursor: completedShipments.length > 0 ? 'pointer' : 'not-allowed',
                fontWeight: 700, fontSize: '0.83rem', display: 'flex', alignItems: 'center', gap: '6px',
              }}
            >
              <Trash2 size={15} />
              Purge All Completed ({completedShipments.length})
            </button>
          </div>

          {/* Warning banner */}
          {completedShipments.length > 0 && (
            <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: '12px', padding: '12px 16px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.84rem', color: '#fca5a5' }}>
              <AlertTriangle size={16} color="#ef4444" />
              <span><strong>Warning:</strong> Purging will permanently delete all Delivered and Cancelled shipments and their history logs. This action cannot be undone.</span>
            </div>
          )}

          {shipments.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#475569', padding: '40px 0', fontSize: '0.9rem' }}>No shipments found.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', color: '#64748b' }}>
                    {['Tracking #', 'Route', 'Customer', 'Status', 'Created', 'Action'].map(h => (
                      <th key={h} style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 600, fontSize: '0.73rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {shipments.map(s => {
                    const isCompleted = ['Delivered', 'Cancelled'].includes(s.status);
                    const statusColors = {
                      Delivered: '#10b981', Cancelled: '#ef4444', 'In Transit': '#06b6d4',
                      Assigned: '#f59e0b', Created: '#94a3b8', Delayed: '#fbbf24',
                    };
                    return (
                      <tr key={s.shipment_id} style={{
                        borderBottom: '1px solid rgba(255,255,255,0.04)',
                        background: isCompleted ? 'rgba(239,68,68,0.03)' : 'transparent',
                        opacity: isCompleted ? 0.8 : 1,
                      }}>
                        <td style={{ padding: '11px 12px', fontFamily: 'monospace', fontWeight: 700, color: '#818cf8' }}>{s.tracking_number}</td>
                        <td style={{ padding: '11px 12px', maxWidth: '220px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {s.source} → {s.destination}
                        </td>
                        <td style={{ padding: '11px 12px', color: '#94a3b8' }}>{s.customer_name}</td>
                        <td style={{ padding: '11px 12px' }}>
                          <Badge label={s.status} color={statusColors[s.status] || '#94a3b8'} />
                        </td>
                        <td style={{ padding: '11px 12px', color: '#64748b', fontSize: '0.75rem' }}>
                          {new Date(s.created_at).toLocaleDateString()}
                        </td>
                        <td style={{ padding: '11px 12px' }}>
                          {isCompleted && (
                            <button
                              onClick={() => handleDeleteSingleShipment(s.shipment_id)}
                              style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.3)', color: '#f87171', padding: '4px 10px', borderRadius: '7px', cursor: 'pointer', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                            >
                              <Trash2 size={12} /> Delete
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <style>{`
        @keyframes slideIn {
          from { opacity: 0; transform: translateX(20px); }
          to   { opacity: 1; transform: translateX(0);    }
        }
      `}</style>
    </div>
  );
};

export default AdminPanel;
