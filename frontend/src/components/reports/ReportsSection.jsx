import React, { useState } from 'react';
import { FileText, Download, Printer, Table, Filter, Calendar } from 'lucide-react';
import { previewReport, getExportCsvUrl, getExportPdfUrl } from '../../api/reports';

const REPORT_TYPES = [
  { id: 'utilization', label: 'Fleet Utilization Report', desc: 'Vehicle status, capacities, and active assignment ratios' },
  { id: 'fuel', label: 'Fuel Consumption & Spend Report', desc: 'Refill dates, fuel volumes, odometer readings, and costs' },
  { id: 'delivery', label: 'Delivery & Logistics Performance', desc: 'Shipment tracking, on-time delivery rates, and delays' },
  { id: 'maintenance', label: 'Vehicle Maintenance & Spend Report', desc: 'Routine servicing logs, costs, overdue status, and technicians' },
  { id: 'driver_performance', label: 'Driver Performance & Mileage Report', desc: 'Completed trips, distance driven, and driver assignments' },
];

const ReportsSection = ({ user }) => {
  const [reportType, setReportType] = useState('utilization');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [previewData, setPreviewData] = useState(null);
  const [loading, setLoading] = useState(false);

  const handlePreview = async () => {
    setLoading(true);
    try {
      const data = await previewReport({
        report_type: reportType,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      });
      setPreviewData(data);
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to generate report preview');
    } finally {
      setLoading(false);
    }
  };

  const handleExportCsv = () => {
    window.open(getExportCsvUrl(reportType, startDate, endDate), '_blank');
  };

  const handleExportPdf = () => {
    window.open(getExportPdfUrl(reportType, startDate, endDate), '_blank');
  };

  // Filter allowed report types based on role
  const availableReports = REPORT_TYPES.filter((r) => {
    if (user?.role === 'Dispatcher') return r.id === 'delivery';
    if (user?.role === 'Driver') return r.id === 'driver_performance';
    return true; // Admin & FleetManager get all
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/60 p-5 rounded-2xl border border-slate-800 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-purple-500/10 text-purple-400 rounded-xl border border-purple-500/20">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-100">Enterprise Reports & Export Hub</h2>
            <p className="text-xs text-slate-400">Generate on-demand operational audits, CSV spreadsheets, and print-ready PDF reports</p>
          </div>
        </div>
      </div>

      {/* Control Panel */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">Select Report Category</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:ring-2 focus:ring-purple-500"
            >
              {availableReports.map((r) => (
                <option key={r.id} value={r.id}>{r.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">Start Date (Optional)</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">End Date (Optional)</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
          <button
            onClick={handlePreview}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-600/30 transition"
          >
            <Table className="w-4 h-4" /> {loading ? 'Compiling...' : 'Preview Report'}
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCsv}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 rounded-xl text-xs font-semibold transition"
            >
              <Download className="w-4 h-4" /> Export as Excel (CSV)
            </button>
            <button
              onClick={handleExportPdf}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600/20 hover:bg-purple-600/30 text-purple-400 border border-purple-500/30 rounded-xl text-xs font-semibold transition"
            >
              <Printer className="w-4 h-4" /> Print / Export PDF
            </button>
          </div>
        </div>
      </div>

      {/* Preview Section */}
      {previewData && (
        <div className="space-y-4">
          {/* Summary KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {Object.entries(previewData.summary_metrics || {}).map(([key, val]) => (
              <div key={key} className="p-4 bg-slate-900/60 border border-slate-800 rounded-2xl">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">{key}</span>
                <span className="text-lg font-black text-slate-100 mt-1 block">{val}</span>
              </div>
            ))}
          </div>

          {/* Table Preview */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-800/30">
              <span className="text-xs font-bold text-slate-200">
                Data Preview ({previewData.total_records} Records • {previewData.date_range})
              </span>
            </div>
            <div className="overflow-x-auto max-h-[400px]">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-800/80 sticky top-0 text-slate-400 uppercase text-[10px] font-bold tracking-wider border-b border-slate-800">
                  <tr>
                    {previewData.headers.map((h, i) => (
                      <th key={i} className="p-3.5">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {previewData.rows.length === 0 ? (
                    <tr><td colSpan={previewData.headers.length} className="p-8 text-center text-slate-500">No records found for specified date range.</td></tr>
                  ) : (
                    previewData.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-slate-800/40 transition">
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="p-3.5 text-slate-300">{cell}</td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportsSection;
