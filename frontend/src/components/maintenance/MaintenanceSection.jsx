import React, { useState, useEffect } from 'react';
import { Wrench, Plus, AlertTriangle, Clock, CheckCircle2, Calendar, DollarSign, UserCheck, Trash2 } from 'lucide-react';
import { getMaintenanceList, getMaintenanceAlerts, scheduleMaintenance, updateMaintenance, deleteMaintenance } from '../../api/maintenance';

const SERVICE_TYPES = [
  'Oil Change',
  'Tire Replacement',
  'Engine Service',
  'Brake Service',
  'General Inspection',
  'Battery & Electrical'
];

const MaintenanceSection = ({ user, vehicles = [] }) => {
  const [records, setRecords] = useState([]);
  const [alerts, setAlerts] = useState({ overdue: [], upcoming: [] });
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Form state
  const [formData, setFormData] = useState({
    vehicle_id: '',
    maintenance_type: 'Oil Change',
    service_date: new Date().toISOString().split('T')[0],
    next_service_date: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    cost: 150.0,
    status: 'Scheduled',
    remarks: '',
    performed_by: ''
  });

  const canManage = user?.role === 'Admin' || user?.role === 'FleetManager';

  const fetchData = async () => {
    setLoading(true);
    try {
      const [listRes, alertRes] = await Promise.all([
        getMaintenanceList({
          vehicle_id: selectedVehicle || undefined,
          status_filter: statusFilter || undefined
        }),
        getMaintenanceAlerts().catch(() => ({ overdue: [], upcoming: [] }))
      ]);
      setRecords(listRes);
      setAlerts(alertRes);
    } catch (err) {
      console.error('Error loading maintenance data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedVehicle, statusFilter]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await scheduleMaintenance(formData);
      setIsModalOpen(false);
      setFormData({
        vehicle_id: '',
        maintenance_type: 'Oil Change',
        service_date: new Date().toISOString().split('T')[0],
        next_service_date: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
        cost: 150.0,
        status: 'Scheduled',
        remarks: '',
        performed_by: ''
      });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to schedule maintenance');
    }
  };

  const handleStatusChange = async (maintenanceId, newStatus) => {
    try {
      await updateMaintenance(maintenanceId, { status: newStatus });
      fetchData();
    } catch (err) {
      alert('Failed to update maintenance status');
    }
  };

  const handleDelete = async (maintenanceId) => {
    if (!window.confirm('Delete this maintenance record?')) return;
    try {
      await deleteMaintenance(maintenanceId);
      fetchData();
    } catch (err) {
      alert('Failed to delete maintenance record');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/60 p-5 rounded-2xl border border-slate-800 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20">
            <Wrench className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-100">Vehicle Maintenance & Service Scheduling</h2>
            <p className="text-xs text-slate-400">Track routine servicing, overdue flags, and auto-fleet status switching</p>
          </div>
        </div>

        {canManage && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-600/30 transition self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" /> Schedule Service
          </button>
        )}
      </div>

      {/* Overdue / Upcoming Alerts Banner */}
      {(alerts?.overdue?.length > 0 || alerts?.upcoming?.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {alerts.overdue?.length > 0 && (
            <div className="p-4 bg-rose-950/30 border border-rose-800/40 rounded-2xl flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-rose-300">Overdue Maintenance ({alerts.overdue.length})</h4>
                <p className="text-[11px] text-rose-400/80 mt-1">
                  Vehicles requiring urgent inspection: {alerts.overdue.map(m => m.vehicle_license_plate || m.vehicle_id).join(', ')}
                </p>
              </div>
            </div>
          )}

          {alerts.upcoming?.length > 0 && (
            <div className="p-4 bg-amber-950/30 border border-amber-800/40 rounded-2xl flex items-start gap-3">
              <Clock className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-amber-300">Upcoming in 7 Days ({alerts.upcoming.length})</h4>
                <p className="text-[11px] text-amber-400/80 mt-1">
                  Scheduled upcoming: {alerts.upcoming.map(m => `${m.vehicle_license_plate || m.vehicle_id} (${m.maintenance_type})`).join(', ')}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 bg-slate-900/40 p-4 rounded-xl border border-slate-800/60">
        <select
          value={selectedVehicle}
          onChange={(e) => setSelectedVehicle(e.target.value)}
          className="bg-slate-800 border border-slate-700 text-slate-200 text-xs rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Vehicles</option>
          {vehicles.map((v) => (
            <option key={v.vehicle_id} value={v.vehicle_id}>
              {v.license_plate} ({v.make_model})
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-slate-800 border border-slate-700 text-slate-200 text-xs rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Statuses</option>
          <option value="Scheduled">Scheduled</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {/* Records Table */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-800/50 text-slate-400 uppercase text-[10px] font-bold tracking-wider border-b border-slate-800">
              <tr>
                <th className="p-3.5">Vehicle</th>
                <th className="p-3.5">Service Type</th>
                <th className="p-3.5">Service Date</th>
                <th className="p-3.5">Next Due</th>
                <th className="p-3.5">Cost</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Technician / Remarks</th>
                {canManage && <th className="p-3.5 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr><td colSpan="8" className="p-8 text-center text-slate-500">Loading maintenance logs...</td></tr>
              ) : records.length === 0 ? (
                <tr><td colSpan="8" className="p-8 text-center text-slate-500">No maintenance records found.</td></tr>
              ) : (
                records.map((r) => (
                  <tr key={r.maintenance_id} className="hover:bg-slate-800/40 transition">
                    <td className="p-3.5 font-bold text-slate-200">
                      {r.vehicle_license_plate || r.vehicle_id}
                      <span className="block text-[10px] font-normal text-slate-500">{r.vehicle_make_model}</span>
                    </td>
                    <td className="p-3.5 font-medium text-slate-300">{r.maintenance_type}</td>
                    <td className="p-3.5 text-slate-400">{r.service_date}</td>
                    <td className="p-3.5">
                      <span className={r.is_overdue ? 'text-rose-400 font-bold' : r.is_upcoming_7_days ? 'text-amber-400 font-bold' : 'text-slate-400'}>
                        {r.next_service_date}
                        {r.is_overdue && ' ⚠️'}
                      </span>
                    </td>
                    <td className="p-3.5 font-semibold text-emerald-400">${r.cost?.toFixed(2)}</td>
                    <td className="p-3.5">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        r.status === 'Completed' ? 'bg-emerald-500/15 text-emerald-400' :
                        r.status === 'In Progress' ? 'bg-cyan-500/15 text-cyan-400' :
                        r.status === 'Cancelled' ? 'bg-rose-500/15 text-rose-400' :
                        'bg-amber-500/15 text-amber-400'
                      }`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-400">
                      {r.performed_by || 'Internal'}
                      {r.remarks && <span className="block text-[10px] text-slate-500 truncate max-w-xs">{r.remarks}</span>}
                    </td>
                    {canManage && (
                      <td className="p-3.5 text-right space-x-2">
                        {r.status !== 'Completed' && (
                          <button
                            onClick={() => handleStatusChange(r.maintenance_id, 'Completed')}
                            className="px-2 py-1 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 rounded text-[10px] font-semibold transition"
                            title="Mark as Completed"
                          >
                            Complete
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(r.maintenance_id)}
                          className="p-1 text-slate-500 hover:text-rose-400 transition"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5 inline" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Schedule Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <Wrench className="w-5 h-5 text-indigo-400" /> Schedule Maintenance
            </h3>
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Target Vehicle *</label>
                <select
                  required
                  value={formData.vehicle_id}
                  onChange={(e) => setFormData({ ...formData, vehicle_id: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
                >
                  <option value="">Select vehicle...</option>
                  {vehicles.map((v) => (
                    <option key={v.vehicle_id} value={v.vehicle_id}>
                      {v.license_plate} — {v.make_model} ({v.status})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Maintenance Type *</label>
                <select
                  value={formData.maintenance_type}
                  onChange={(e) => setFormData({ ...formData, maintenance_type: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
                >
                  {SERVICE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Service Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.service_date}
                    onChange={(e) => setFormData({ ...formData, service_date: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Next Due Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.next_service_date}
                    onChange={(e) => setFormData({ ...formData, next_service_date: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Cost ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.cost}
                    onChange={(e) => setFormData({ ...formData, cost: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Service Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
                  >
                    <option value="Scheduled">Scheduled</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Technician / Workshop</label>
                <input
                  type="text"
                  placeholder="e.g. MasterCare Garage"
                  value={formData.performed_by}
                  onChange={(e) => setFormData({ ...formData, performed_by: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Remarks / Checklist Notes</label>
                <textarea
                  rows="2"
                  placeholder="Inspection notes or replaced part numbers..."
                  value={formData.remarks}
                  onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-600/30"
                >
                  Schedule Service
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MaintenanceSection;
