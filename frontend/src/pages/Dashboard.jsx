import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Truck, MapPin, Package, LogOut, Shield, Activity, Bell,
  Clock, CheckCircle2, TrendingUp, AlertTriangle, Route, Navigation, Play, Check,
  UserX, Zap, Fuel, RefreshCw, ChevronRight, Target, Eye, Trash2, Plus, Wrench, CalendarCheck, FileText, BarChart3
} from 'lucide-react';
import { getShipments, updateShipmentStatus, cancelShipment, deleteShipment, getShipmentAlerts } from '../api/shipments';
import { getTrips, startTrip, endTrip, deleteTrip, getRouteOptions } from '../api/trips';
import { getVehicles, getDrivers } from '../api/admin';
import LiveTrackingMap from '../components/map/LiveTrackingMap';
import ShipmentList from '../components/shipments/ShipmentList';
import ShipmentFormModal from '../components/shipments/ShipmentFormModal';
import ShipmentDetailModal from '../components/shipments/ShipmentDetailModal';
import TripSchedulerModal from '../components/trips/TripSchedulerModal';
import AdminPanel from '../components/admin/AdminPanel';
import NotificationBell from '../components/notifications/NotificationBell';
import MaintenanceSection from '../components/maintenance/MaintenanceSection';
import FuelSection from '../components/fuel/FuelSection';
import AttendanceSection from '../components/attendance/AttendanceSection';
import AnalyticsSection from '../components/analytics/AnalyticsSection';
import ReportsSection from '../components/reports/ReportsSection';

const ROUTE_TYPE_META = {
  fastest:          { label: 'Fastest',          color: '#818cf8', icon: Zap },
  shortest:         { label: 'Shortest',          color: '#06b6d4', icon: Route },
  traffic_avoidance:{ label: 'Traffic-Free',      color: '#f59e0b', icon: Shield },
  fuel_efficient:   { label: 'Fuel-Efficient',    color: '#10b981', icon: Fuel },
};

// ── Status badge helper ──────────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const colours = {
    'Scheduled':  { bg: 'rgba(99,102,241,0.15)',  text: '#818cf8'  },
    'In Transit': { bg: 'rgba(6,182,212,0.15)',   text: '#38bdf8'  },
    'Completed':  { bg: 'rgba(16,185,129,0.15)',  text: '#34d399'  },
    'Cancelled':  { bg: 'rgba(239,68,68,0.15)',   text: '#f87171'  },
    'Created':    { bg: 'rgba(148,163,184,0.12)', text: '#94a3b8'  },
    'Assigned':   { bg: 'rgba(251,191,36,0.15)',  text: '#fbbf24'  },
    'Delayed':    { bg: 'rgba(245,158,11,0.2)',   text: '#fbbf24'  },
    'Delivered':  { bg: 'rgba(16,185,129,0.2)',   text: '#34d399'  },
    'Maintenance':{ bg: 'rgba(244,63,94,0.2)',    text: '#fb7185'  },
  };
  const c = colours[status] || { bg: 'rgba(255,255,255,0.08)', text: '#94a3b8' };
  return (
    <span style={{ background: c.bg, color: c.text, padding: '3px 10px', borderRadius: '20px', fontSize: '0.72rem', fontWeight: 700 }}>
      {status}
    </span>
  );
};

const Dashboard = () => {
  const { user, logout, deleteAccount } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [shipments, setShipments] = useState([]);
  const [trips, setTrips]         = useState([]);
  const [alerts, setAlerts]       = useState([]);
  const [vehicles, setVehicles]   = useState([]);
  const [drivers, setDrivers]     = useState([]);
  const [loading, setLoading]     = useState(true);

  // Modals
  const [isShipmentFormOpen,   setIsShipmentFormOpen]   = useState(false);
  const [shipmentToEdit,        setShipmentToEdit]        = useState(null);
  const [selectedShipmentDetail,setSelectedShipmentDetail]= useState(null);
  const [isTripSchedulerOpen,  setIsTripSchedulerOpen]  = useState(false);

  // Live telemetry
  const [vehicleLocation, setVehicleLocation] = useState({ latitude: 20.5937, longitude: 78.9629, speed: 0 });
  const [geofenceNotice,  setGeofenceNotice]  = useState(null);

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const [sRes, tRes, aRes, vRes, dRes] = await Promise.all([
        getShipments().catch(() => []),
        getTrips().catch(() => []),
        getShipmentAlerts().catch(() => []),
        getVehicles().catch(() => []),
        getDrivers().catch(() => []),
      ]);
      setShipments(sRes);
      setTrips(tRes);
      setAlerts(aRes);
      setVehicles(vRes);
      setDrivers(dRes);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Trip action handlers
  const handleStartTrip = async (tripId) => {
    try {
      await startTrip(tripId);
      await fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to start trip');
    }
  };

  const handleEndTrip = async (tripId) => {
    try {
      await endTrip(tripId);
      await fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to end trip');
    }
  };

  const handleDeleteTrip = async (tripId) => {
    if (!window.confirm('Are you sure you want to delete this trip record?')) return;
    try {
      await deleteTrip(tripId);
      await fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to delete trip');
    }
  };

  // Telemetry handlers
  const handleLocationUpdate = (loc) => {
    setVehicleLocation(loc);
  };

  const handleGeofenceEvent = (event) => {
    setGeofenceNotice(event.message || `Vehicle reached destination: ${event.event}`);
    setTimeout(() => setGeofenceNotice(null), 8000);
  };

  // Role permissions
  const isAdmin         = user?.role === 'Admin';
  const isFleetManager  = user?.role === 'FleetManager';
  const isDispatcher    = user?.role === 'Dispatcher';
  const isDriver        = user?.role === 'Driver';

  const canManageFleet   = isAdmin || isFleetManager;
  const canScheduleTrips = isAdmin || isFleetManager || isDispatcher;
  const canManageFuel    = isAdmin || isFleetManager || isDriver;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {/* ── Top Navigation Bar ────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-slate-900/80 backdrop-blur-xl border-b border-slate-800/80 px-4 sm:px-8 py-3.5 flex items-center justify-between shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-tr from-indigo-600 to-indigo-400 rounded-2xl shadow-lg shadow-indigo-500/25">
            <Truck className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-extrabold text-base tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
              FleetFlow
            </span>
            <span className="ml-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              Enterprise v3.0
            </span>
          </div>
        </div>

        {/* User Info & Actions */}
        <div className="flex items-center gap-3">
          <NotificationBell />

          <div className="hidden md:flex flex-col text-right">
            <span className="text-xs font-bold text-slate-200">{user?.full_name || 'User'}</span>
            <span className="text-[10px] font-semibold text-indigo-400">{user?.role}</span>
          </div>

          <button
            onClick={logout}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-slate-300 hover:text-white transition"
            title="Log out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* ── Geofence Notification Toast ───────────────────────────────── */}
      {geofenceNotice && (
        <div className="fixed top-16 right-6 z-50 p-4 bg-emerald-950/90 border border-emerald-500/50 rounded-2xl shadow-2xl backdrop-blur-xl flex items-center gap-3 animate-bounce">
          <Target className="w-5 h-5 text-emerald-400" />
          <span className="text-xs font-bold text-emerald-200">{geofenceNotice}</span>
        </div>
      )}

      {/* ── Navigation Tabs ───────────────────────────────────────────── */}
      <div className="bg-slate-900/50 border-b border-slate-800/60 px-4 sm:px-8 py-2 overflow-x-auto">
        <div className="flex items-center gap-1.5 min-w-max">
          {[
            { id: 'overview',     label: 'Overview',     icon: Activity,      show: true },
            { id: 'shipments',    label: 'Shipments',    icon: Package,       show: true },
            { id: 'trips',        label: 'Trips & Route',icon: Route,         show: true },
            { id: 'live-map',     label: 'Live Telemetry',icon: Navigation,   show: true },
            { id: 'maintenance',  label: 'Maintenance',  icon: Wrench,        show: !isDispatcher },
            { id: 'fuel',         label: 'Fuel Monitoring',icon: Fuel,        show: canManageFuel },
            { id: 'attendance',   label: 'Attendance',   icon: CalendarCheck, show: true },
            { id: 'analytics',    label: 'Analytics',    icon: BarChart3,     show: !isDriver },
            { id: 'reports',      label: 'Reports & Export',icon: FileText,   show: true },
            { id: 'admin-panel',  label: 'Fleet & Users',icon: Shield,        show: canManageFleet || isAdmin },
          ].filter(t => t.show).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Main Tab Content ─────────────────────────────────────────── */}
      <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Quick KPI Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 bg-slate-900/60 border border-slate-800 rounded-2xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Shipments</span>
                <span className="text-2xl font-black text-slate-100 mt-1 block">{shipments.length}</span>
              </div>
              <div className="p-5 bg-slate-900/60 border border-slate-800 rounded-2xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Active Trips</span>
                <span className="text-2xl font-black text-cyan-400 mt-1 block">
                  {trips.filter(t => t.status === 'In Transit' || t.status === 'Scheduled').length}
                </span>
              </div>
              <div className="p-5 bg-slate-900/60 border border-slate-800 rounded-2xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Registered Fleet</span>
                <span className="text-2xl font-black text-indigo-400 mt-1 block">{vehicles.length} Vehicles</span>
              </div>
              <div className="p-5 bg-slate-900/60 border border-slate-800 rounded-2xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Active Hotspots/Alerts</span>
                <span className="text-2xl font-black text-amber-400 mt-1 block">{alerts.length} Warnings</span>
              </div>
            </div>

            {/* Quick Active Trips Stepper Panel */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  <Navigation className="w-4 h-4 text-cyan-400" /> Active Trip In-Transit Tracking
                </h3>
                {canScheduleTrips && (
                  <button
                    onClick={() => setIsTripSchedulerOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition"
                  >
                    <Plus className="w-3.5 h-3.5" /> Schedule Trip
                  </button>
                )}
              </div>

              {trips.filter(t => t.status !== 'Completed').length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">No trips currently in progress.</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {trips.filter(t => t.status !== 'Completed').map((trip) => {
                    const rMeta = ROUTE_TYPE_META[trip.route_type] || ROUTE_TYPE_META.fastest;
                    return (
                      <div key={trip.trip_id} className="p-4 bg-slate-800/40 border border-slate-700/60 rounded-xl space-y-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="font-bold text-xs text-slate-200 block">
                              {trip.start_location} → {trip.destination}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              Vehicle: {trip.vehicle_id} • Driver: {trip.driver_id}
                            </span>
                          </div>
                          <StatusBadge status={trip.status} />
                        </div>

                        <div className="flex justify-between items-center text-xs pt-2 border-t border-slate-700/40">
                          <span className="text-slate-300 font-semibold">{trip.distance_km || 0} km</span>
                          <span className="text-slate-400">ETA: {trip.estimated_duration_hours || 1.5} hrs</span>
                          <div className="flex gap-2">
                            {trip.status === 'Scheduled' && (
                              <button
                                onClick={() => handleStartTrip(trip.trip_id)}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[10px] font-bold"
                              >
                                Start
                              </button>
                            )}
                            {trip.status === 'In Transit' && (
                              <button
                                onClick={() => handleEndTrip(trip.trip_id)}
                                className="px-2.5 py-1 bg-cyan-600 hover:bg-cyan-500 text-white rounded text-[10px] font-bold"
                              >
                                Complete
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: SHIPMENTS */}
        {activeTab === 'shipments' && (
          <ShipmentList
            shipments={shipments}
            onRefresh={fetchDashboardData}
            onOpenCreate={() => setIsShipmentFormOpen(true)}
            onSelectDetail={(s) => setSelectedShipmentDetail(s)}
            userRole={user?.role}
          />
        )}

        {/* TAB 3: TRIPS & ROUTING */}
        {activeTab === 'trips' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center bg-slate-900/60 p-5 rounded-2xl border border-slate-800">
              <div>
                <h2 className="text-lg font-bold text-slate-100">Scheduled Trips & Multi-Route Planning</h2>
                <p className="text-xs text-slate-400">OSRM dynamic routing (Fastest, Shortest, Traffic Avoidance, Fuel Efficient)</p>
              </div>
              {canScheduleTrips && (
                <button
                  onClick={() => setIsTripSchedulerOpen(true)}
                  className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-600/30"
                >
                  <Plus className="w-4 h-4" /> Schedule New Trip
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {trips.map((trip) => (
                <div key={trip.trip_id} className="p-5 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-3 shadow-xl">
                  <div className="flex justify-between items-start">
                    <span className="font-bold text-xs text-slate-200">{trip.start_location} → {trip.destination}</span>
                    <StatusBadge status={trip.status} />
                  </div>
                  <div className="text-xs text-slate-400 space-y-1">
                    <p>Route Mode: <span className="text-indigo-400 font-bold capitalize">{trip.route_type?.replace('_', ' ')}</span></p>
                    <p>Planned Distance: <span className="text-slate-200">{trip.distance_km || 0} km</span></p>
                    <p>Est Duration: <span className="text-slate-200">{trip.estimated_duration_hours || 1.5} hrs</span></p>
                  </div>
                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                    {trip.status === 'Scheduled' && (
                      <button
                        onClick={() => handleStartTrip(trip.trip_id)}
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold"
                      >
                        Start Trip
                      </button>
                    )}
                    {trip.status === 'In Transit' && (
                      <button
                        onClick={() => handleEndTrip(trip.trip_id)}
                        className="px-3 py-1 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-bold"
                      >
                        End Trip
                      </button>
                    )}
                    {isAdmin && (
                      <button
                        onClick={() => handleDeleteTrip(trip.trip_id)}
                        className="p-1 text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: LIVE MAP TELEMETRY */}
        {activeTab === 'live-map' && (
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl p-4">
            <LiveTrackingMap
              vehicleLocation={vehicleLocation}
              trips={trips}
              onLocationUpdate={handleLocationUpdate}
              onGeofenceEvent={handleGeofenceEvent}
            />
          </div>
        )}

        {/* TAB 5: MAINTENANCE (Milestone 3) */}
        {activeTab === 'maintenance' && (
          <MaintenanceSection user={user} vehicles={vehicles} />
        )}

        {/* TAB 6: FUEL MONITORING (Milestone 3) */}
        {activeTab === 'fuel' && (
          <FuelSection user={user} vehicles={vehicles} />
        )}

        {/* TAB 7: DRIVER ATTENDANCE (Milestone 4) */}
        {activeTab === 'attendance' && (
          <AttendanceSection user={user} drivers={drivers} />
        )}

        {/* TAB 8: ANALYTICS (Milestone 3 & 4) */}
        {activeTab === 'analytics' && (
          <AnalyticsSection user={user} />
        )}

        {/* TAB 9: REPORTS & EXPORT (Milestone 4) */}
        {activeTab === 'reports' && (
          <ReportsSection user={user} />
        )}

        {/* TAB 10: ADMIN PANEL */}
        {activeTab === 'admin-panel' && (
          <AdminPanel />
        )}
      </main>

      {/* ── Modals ───────────────────────────────────────────────────── */}
      {isShipmentFormOpen && (
        <ShipmentFormModal
          isOpen={isShipmentFormOpen}
          onClose={() => setIsShipmentFormOpen(false)}
          onSuccess={fetchDashboardData}
          shipmentToEdit={shipmentToEdit}
        />
      )}

      {selectedShipmentDetail && (
        <ShipmentDetailModal
          shipment={selectedShipmentDetail}
          onClose={() => setSelectedShipmentDetail(null)}
        />
      )}

      {isTripSchedulerOpen && (
        <TripSchedulerModal
          isOpen={isTripSchedulerOpen}
          onClose={() => setIsTripSchedulerOpen(false)}
          onSuccess={fetchDashboardData}
          shipments={shipments.filter(s => s.status === 'Created' || s.status === 'Assigned')}
          vehicles={vehicles.filter(v => v.status === 'Available')}
          drivers={drivers.filter(d => d.status === 'Available')}
        />
      )}
    </div>
  );
};

export default Dashboard;
