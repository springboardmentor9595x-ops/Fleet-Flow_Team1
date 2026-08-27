import React, { useState, useEffect } from 'react';
import { Fuel, Plus, DollarSign, Gauge, TrendingUp, Calendar, Trash2 } from 'lucide-react';
import { getFuelRecords, logFuelRefill, getFuelEfficiencyAnalytics, deleteFuelRecord } from '../../api/fuel';

const FuelSection = ({ user, vehicles = [] }) => {
  const [records, setRecords] = useState([]);
  const [efficiencyList, setEfficiencyList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState('');

  const [formData, setFormData] = useState({
    vehicle_id: '',
    fuel_amount_liters: 50.0,
    fuel_cost: 75.0,
    odometer_reading: 10000.0,
    fuel_station: 'Shell Station',
    notes: ''
  });

  const canManage = user?.role === 'Admin' || user?.role === 'FleetManager' || user?.role === 'Driver';

  const fetchData = async () => {
    setLoading(true);
    try {
      const [recordsRes, effRes] = await Promise.all([
        getFuelRecords({ vehicle_id: selectedVehicle || undefined }),
        user?.role !== 'Driver' ? getFuelEfficiencyAnalytics() : Promise.resolve([])
      ]);
      setRecords(recordsRes);
      setEfficiencyList(effRes);
    } catch (err) {
      console.error('Error loading fuel data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedVehicle]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await logFuelRefill(formData);
      setIsModalOpen(false);
      setFormData({
        vehicle_id: '',
        fuel_amount_liters: 50.0,
        fuel_cost: 75.0,
        odometer_reading: 10000.0,
        fuel_station: 'Shell Station',
        notes: ''
      });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to log fuel refill');
    }
  };

  const handleDelete = async (fuelId) => {
    if (!window.confirm('Delete this fuel entry?')) return;
    try {
      await deleteFuelRecord(fuelId);
      fetchData();
    } catch (err) {
      alert('Failed to delete fuel record');
    }
  };

  const totalFuelLiters = records.reduce((acc, r) => acc + (r.fuel_amount_liters || 0), 0);
  const totalFuelCost = records.reduce((acc, r) => acc + (r.fuel_cost || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/60 p-5 rounded-2xl border border-slate-800 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
            <Fuel className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-100">Fuel Monitoring & Mileage Analytics</h2>
            <p className="text-xs text-slate-400">Track fuel consumption, refill expenditures, and OSRM-based km/L efficiency</p>
          </div>
        </div>

        {canManage && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-emerald-600/30 transition self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" /> Log Refill
          </button>
        )}
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-2xl">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Total Fuel Consumed</span>
          <p className="text-2xl font-black text-slate-100 mt-1">{totalFuelLiters.toFixed(1)} <span className="text-sm font-normal text-slate-400">Liters</span></p>
        </div>
        <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-2xl">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Total Fuel Expenditure</span>
          <p className="text-2xl font-black text-emerald-400 mt-1">${totalFuelCost.toFixed(2)}</p>
        </div>
        <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-2xl">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Avg Cost Per Liter</span>
          <p className="text-2xl font-black text-indigo-400 mt-1">
            ${totalFuelLiters > 0 ? (totalFuelCost / totalFuelLiters).toFixed(2) : '0.00'} <span className="text-sm font-normal text-slate-400">/L</span>
          </p>
        </div>
      </div>

      {/* Fuel Efficiency by Vehicle Table */}
      {efficiencyList.length > 0 && (
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 shadow-xl">
          <h3 className="text-sm font-bold text-slate-100 mb-3 flex items-center gap-2">
            <Gauge className="w-4 h-4 text-emerald-400" /> Fleet Vehicle Mileage & Efficiency Breakdown
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {efficiencyList.map((eff) => (
              <div key={eff.vehicle_id} className="p-3.5 bg-slate-800/40 border border-slate-700/60 rounded-xl space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-xs text-slate-200">{eff.license_plate}</span>
                  <span className="text-xs font-black text-emerald-400">{eff.average_km_per_liter} km/L</span>
                </div>
                <div className="text-[11px] text-slate-400 flex justify-between">
                  <span>Distance: {eff.total_distance_km} km</span>
                  <span>Fuel: {eff.total_fuel_liters} L</span>
                </div>
                <div className="text-[10px] text-slate-500 flex justify-between border-t border-slate-700/40 pt-1">
                  <span>Cost/km: ${eff.cost_per_km.toFixed(2)}</span>
                  <span>Refills: {eff.refill_count}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Refill Log History Table */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-800/30">
          <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Fuel Refill Logs</h3>
          <select
            value={selectedVehicle}
            onChange={(e) => setSelectedVehicle(e.target.value)}
            className="bg-slate-800 border border-slate-700 text-slate-200 text-xs rounded-lg px-3 py-1.5"
          >
            <option value="">All Vehicles</option>
            {vehicles.map((v) => (
              <option key={v.vehicle_id} value={v.vehicle_id}>{v.license_plate}</option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-800/50 text-slate-400 uppercase text-[10px] font-bold tracking-wider border-b border-slate-800">
              <tr>
                <th className="p-3.5">Refill Date</th>
                <th className="p-3.5">Vehicle</th>
                <th className="p-3.5">Fuel Volume</th>
                <th className="p-3.5">Total Cost</th>
                <th className="p-3.5">Rate ($/L)</th>
                <th className="p-3.5">Odometer</th>
                <th className="p-3.5">Station / Notes</th>
                {user?.role === 'Admin' && <th className="p-3.5 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr><td colSpan="8" className="p-8 text-center text-slate-500">Loading fuel records...</td></tr>
              ) : records.length === 0 ? (
                <tr><td colSpan="8" className="p-8 text-center text-slate-500">No fuel refill entries recorded.</td></tr>
              ) : (
                records.map((r) => (
                  <tr key={r.fuel_id} className="hover:bg-slate-800/40 transition">
                    <td className="p-3.5 text-slate-400">{new Date(r.refill_date).toLocaleDateString()}</td>
                    <td className="p-3.5 font-bold text-slate-200">{r.vehicle_license_plate || r.vehicle_id}</td>
                    <td className="p-3.5 font-semibold text-slate-100">{r.fuel_amount_liters} L</td>
                    <td className="p-3.5 font-bold text-emerald-400">${r.fuel_cost.toFixed(2)}</td>
                    <td className="p-3.5 text-indigo-300">${r.cost_per_liter?.toFixed(2) || 'N/A'}</td>
                    <td className="p-3.5 text-slate-400">{r.odometer_reading ? `${r.odometer_reading} km` : 'N/A'}</td>
                    <td className="p-3.5 text-slate-400">
                      {r.fuel_station || 'N/A'}
                      {r.notes && <span className="block text-[10px] text-slate-500">{r.notes}</span>}
                    </td>
                    {user?.role === 'Admin' && (
                      <td className="p-3.5 text-right">
                        <button
                          onClick={() => handleDelete(r.fuel_id)}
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

      {/* Log Refill Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <Fuel className="w-5 h-5 text-emerald-400" /> Log Fuel Refill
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
                      {v.license_plate} ({v.make_model})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Fuel Volume (Liters) *</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={formData.fuel_amount_liters}
                    onChange={(e) => setFormData({ ...formData, fuel_amount_liters: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Total Cost ($) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formData.fuel_cost}
                    onChange={(e) => setFormData({ ...formData, fuel_cost: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Current Odometer (km)</label>
                  <input
                    type="number"
                    step="1"
                    value={formData.odometer_reading}
                    onChange={(e) => setFormData({ ...formData, odometer_reading: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Fuel Station</label>
                  <input
                    type="text"
                    placeholder="e.g. Shell Highway 10"
                    value={formData.fuel_station}
                    onChange={(e) => setFormData({ ...formData, fuel_station: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Notes</label>
                <textarea
                  rows="2"
                  placeholder="Receipt number or notes..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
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
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-emerald-600/30"
                >
                  Save Fuel Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FuelSection;
