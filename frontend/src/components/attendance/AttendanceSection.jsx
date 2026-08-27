import React, { useState, useEffect } from 'react';
import { CalendarCheck, Plus, CheckCircle2, XCircle, Clock, User, Award } from 'lucide-react';
import { getAttendanceList, markAttendance, getDriverAttendanceSummary } from '../../api/attendance';

const AttendanceSection = ({ user, drivers = [] }) => {
  const [records, setRecords] = useState([]);
  const [selectedDriver, setSelectedDriver] = useState('');
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    driver_id: '',
    date: new Date().toISOString().split('T')[0],
    status: 'Present',
    remarks: ''
  });

  const canManage = user?.role === 'Admin' || user?.role === 'FleetManager';
  const isDriver = user?.role === 'Driver';

  const fetchData = async () => {
    setLoading(true);
    try {
      const listRes = await getAttendanceList({
        driver_id: selectedDriver || undefined
      });
      setRecords(listRes);

      if (selectedDriver) {
        const sumRes = await getDriverAttendanceSummary(selectedDriver).catch(() => null);
        setSummary(sumRes);
      } else {
        setSummary(null);
      }
    } catch (err) {
      console.error('Error loading attendance:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedDriver]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await markAttendance(formData);
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to mark attendance');
    }
  };

  const handleSelfCheckIn = async () => {
    try {
      const myDriverRecord = drivers.find(d => d.user_id === user?.user_id);
      if (!myDriverRecord) {
        alert('Driver profile not found.');
        return;
      }
      await markAttendance({
        driver_id: myDriverRecord.driver_id,
        date: new Date().toISOString().split('T')[0],
        status: 'Present',
        remarks: 'Self Check-in via Portal'
      });
      alert('Checked in successfully!');
      fetchData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Check-in failed');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/60 p-5 rounded-2xl border border-slate-800 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-cyan-500/10 text-cyan-400 rounded-xl border border-cyan-500/20">
            <CalendarCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-100">Driver Attendance & Shift Records</h2>
            <p className="text-xs text-slate-400">Daily duty check-ins, leave tracking, and driver reliability metrics</p>
          </div>
        </div>

        <div className="flex gap-2">
          {isDriver && (
            <button
              onClick={handleSelfCheckIn}
              className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-emerald-600/30 transition"
            >
              <CheckCircle2 className="w-4 h-4" /> Check-in Today
            </button>
          )}
          {canManage && (
            <button
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-cyan-600/30 transition"
            >
              <Plus className="w-4 h-4" /> Mark Attendance
            </button>
          )}
        </div>
      </div>

      {/* Driver Summary Card if selected */}
      {summary && (
        <div className="p-5 bg-slate-900/60 border border-slate-800 rounded-2xl flex flex-wrap items-center justify-between gap-4 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-indigo-500/15 text-indigo-400 rounded-xl">
              <User className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-100">{summary.driver_name}</h3>
              <p className="text-xs text-slate-400">Attendance Statistics for Active Period</p>
            </div>
          </div>
          <div className="flex gap-6">
            <div className="text-center">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Present</span>
              <span className="text-lg font-black text-emerald-400">{summary.present_days} Days</span>
            </div>
            <div className="text-center">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Leaves</span>
              <span className="text-lg font-black text-amber-400">{summary.leave_days} Days</span>
            </div>
            <div className="text-center">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Reliability</span>
              <span className="text-lg font-black text-cyan-400">{summary.attendance_rate_pct}%</span>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-800/30">
          <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Attendance Register</h3>
          {canManage && (
            <select
              value={selectedDriver}
              onChange={(e) => setSelectedDriver(e.target.value)}
              className="bg-slate-800 border border-slate-700 text-slate-200 text-xs rounded-lg px-3 py-1.5"
            >
              <option value="">All Drivers</option>
              {drivers.map((d) => (
                <option key={d.driver_id} value={d.driver_id}>
                  {d.driver_name || d.license_number} ({d.license_number})
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-800/50 text-slate-400 uppercase text-[10px] font-bold tracking-wider border-b border-slate-800">
              <tr>
                <th className="p-3.5">Date</th>
                <th className="p-3.5">Driver</th>
                <th className="p-3.5">License #</th>
                <th className="p-3.5">Duty Status</th>
                <th className="p-3.5">Check-in Time</th>
                <th className="p-3.5">Remarks / Marked By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr><td colSpan="6" className="p-8 text-center text-slate-500">Loading attendance register...</td></tr>
              ) : records.length === 0 ? (
                <tr><td colSpan="6" className="p-8 text-center text-slate-500">No attendance entries found.</td></tr>
              ) : (
                records.map((r) => (
                  <tr key={r.attendance_id} className="hover:bg-slate-800/40 transition">
                    <td className="p-3.5 font-semibold text-slate-200">{r.date}</td>
                    <td className="p-3.5 font-bold text-slate-100">{r.driver_name || 'Driver'}</td>
                    <td className="p-3.5 text-slate-400">{r.license_number || 'N/A'}</td>
                    <td className="p-3.5">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        r.status === 'Present' || r.status === 'On Trip' ? 'bg-emerald-500/15 text-emerald-400' :
                        r.status === 'Leave' ? 'bg-amber-500/15 text-amber-400' :
                        'bg-rose-500/15 text-rose-400'
                      }`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-400">
                      {r.check_in_time ? new Date(r.check_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                    </td>
                    <td className="p-3.5 text-slate-400">
                      {r.remarks || 'Standard Shift'}
                      {r.marked_by && <span className="block text-[10px] text-slate-500">Marked by {r.marked_by}</span>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mark Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <CalendarCheck className="w-5 h-5 text-cyan-400" /> Record Driver Attendance
            </h3>
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Driver *</label>
                <select
                  required
                  value={formData.driver_id}
                  onChange={(e) => setFormData({ ...formData, driver_id: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
                >
                  <option value="">Select driver...</option>
                  {drivers.map((d) => (
                    <option key={d.driver_id} value={d.driver_id}>
                      {d.driver_name || d.license_number} ({d.license_number})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Status *</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
                  >
                    <option value="Present">Present</option>
                    <option value="On Trip">On Trip</option>
                    <option value="Leave">Leave</option>
                    <option value="Absent">Absent</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Remarks</label>
                <textarea
                  rows="2"
                  placeholder="Notes on shift or leave reason..."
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
                  className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-cyan-600/30"
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceSection;
