import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Truck, MapPin, Package, LogOut, Shield, Activity, Bell,
  Clock, CheckCircle2, TrendingUp, AlertTriangle, Route, Navigation, Play, Check,
  UserX, Zap, Fuel, RefreshCw, ChevronRight, Target, Eye, Trash2, Plus
} from 'lucide-react';
import { getShipments, updateShipmentStatus, cancelShipment, deleteShipment, getShipmentAlerts } from '../api/shipments';
import { getTrips, startTrip, endTrip, deleteTrip, getRouteOptions } from '../api/trips';
import LiveTrackingMap from '../components/map/LiveTrackingMap';
import ShipmentList from '../components/shipments/ShipmentList';
import ShipmentFormModal from '../components/shipments/ShipmentFormModal';
import ShipmentDetailModal from '../components/shipments/ShipmentDetailModal';
import TripSchedulerModal from '../components/trips/TripSchedulerModal';
import AdminPanel from '../components/admin/AdminPanel';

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
  const [loading, setLoading]     = useState(true);

  // Modals
  const [isShipmentFormOpen,   setIsShipmentFormOpen]   = useState(false);
  const [shipmentToEdit,        setShipmentToEdit]        = useState(null);
  const [selectedShipmentDetail,setSelectedShipmentDetail]= useState(null);
  const [isTripSchedulerOpen,  setIsTripSchedulerOpen]  = useState(false);

  // Live telemetry
  const [vehicleLocation, setVehicleLocation] = useState({ latitude: 20.5937, longitude: 78.9629, speed: 0 });
  const [geofenceNotice,  setGeofenceNotice]  = useState(null);

  // Route overlay state
  const [activeTrackingTrip, setActiveTrackingTrip] = useState(null);
  const [routeOptions,       setRouteOptions]       = useState(null);
  const [liveEtaData,        setLiveEtaData]        = useState(null);

  // ── Auth ──────────────────────────────────────────────────────────────────
  const handleDeleteAccount = async () => {
    if (!window.confirm('Warning: Permanently delete your account? This cannot be undone.')) return;
    try { await deleteAccount(); } catch (err) { alert(err.response?.data?.detail || 'Failed.'); }
  };

  // ── Data fetching ─────────────────────────────────────────────────────────
  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [shipmentsData, tripsData, alertsData] = await Promise.all([
        getShipments().catch(() => []),
        getTrips().catch(() => []),
        getShipmentAlerts().catch(() => []),
      ]);
      setShipments(shipmentsData);
      setTrips(tripsData);
      setAlerts(alertsData);

      // Auto-select first in-transit trip for the tracking panel
      const inTransit = tripsData.find(t => t.status === 'In Transit');
      if (inTransit && !activeTrackingTrip) {
        setActiveTrackingTrip(inTransit);
        fetchRouteForTrip(inTransit);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchDashboardData(); }, []);

  // ── WebSocket live GPS ────────────────────────────────────────────────────
  useEffect(() => {
    const wsUrl = `ws://${window.location.hostname}:8000/ws/gps/veh-v102`;
    let ws;
    try {
      ws = new WebSocket(wsUrl);
      ws.onmessage = (ev) => {
        try {
          const data = JSON.parse(ev.data);
          if (data.type === 'LOCATION_UPDATE') {
            setVehicleLocation({ latitude: data.latitude, longitude: data.longitude, speed: data.speed });
            if (data.geofence_event) {
              setGeofenceNotice(data.geofence_event.message);
              fetchDashboardData();
            }
          }
        } catch (_) {}
      };
    } catch (_) {}
    return () => ws?.close();
  }, []);

  // ── Route loading for a selected trip ────────────────────────────────────
  const fetchRouteForTrip = async (trip) => {
    if (!trip) return;
    try {
      const opts = await getRouteOptions(
        trip.start_lat   || 20.5937,
        trip.start_lng   || 78.9629,
        trip.destination_lat || 28.6139,
        trip.destination_lng || 77.2090,
      );
      setRouteOptions(opts);
    } catch (_) {}
  };

  const handleSelectTrackingTrip = (trip) => {
    setActiveTrackingTrip(trip);
    fetchRouteForTrip(trip);
    setActiveTab('tracking');
  };

  // ── Trip actions ──────────────────────────────────────────────────────────
  const handleStartTrip = async (tripId) => {
    try { await startTrip(tripId); fetchDashboardData(); }
    catch (err) { alert(err.response?.data?.detail || 'Failed to start trip'); }
  };

  const handleEndTrip = async (tripId) => {
    try {
      await endTrip(tripId);
      if (activeTrackingTrip?.trip_id === tripId) {
        setActiveTrackingTrip(null);
        setRouteOptions(null);
      }
      fetchDashboardData();
    } catch (err) { alert(err.response?.data?.detail || 'Failed to end trip'); }
  };

  const handleDeleteTrip = async (tripId) => {
    if (!window.confirm('Permanently delete this trip record? This cannot be undone.')) return;
    try {
      await deleteTrip(tripId);
      if (activeTrackingTrip?.trip_id === tripId) {
        setActiveTrackingTrip(null);
        setRouteOptions(null);
      }
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to delete trip');
    }
  };

  // ── Shipment actions ──────────────────────────────────────────────────────
  const handleUpdateStatus = async (shipmentId, status) => {
    try { await updateShipmentStatus(shipmentId, status); fetchDashboardData(); }
    catch (err) { alert(err.response?.data?.detail || 'Failed to update status'); }
  };

  const handleCancelShipment = async (shipmentId) => {
    if (!window.confirm('Are you sure you want to cancel this shipment?')) return;
    try { await cancelShipment(shipmentId); fetchDashboardData(); }
    catch (err) { alert(err.response?.data?.detail || 'Failed to cancel shipment'); }
  };

  const handleDeleteShipment = async (shipmentId) => {
    if (!window.confirm('Permanently delete this shipment from the database? This cannot be undone.')) return;
    try { await deleteShipment(shipmentId); fetchDashboardData(); }
    catch (err) { alert(err.response?.data?.detail || 'Failed to delete shipment'); }
  };

  // ── Computed stats ────────────────────────────────────────────────────────
  const inTransitCount = shipments.filter(s => s.status === 'In Transit').length;
  const delayedCount   = shipments.filter(s => s.status === 'Delayed').length;
  const activeRoute    = activeTrackingTrip && routeOptions
    ? routeOptions[activeTrackingTrip.route_type] || routeOptions['fastest']
    : null;

  // Source / dest coords for the active trip
  const sourceCoords = activeTrackingTrip
    ? { lat: activeTrackingTrip.start_lat || 20.5937,   lng: activeTrackingTrip.start_lng || 78.9629 }
    : null;
  const destCoords = activeTrackingTrip
    ? { lat: activeTrackingTrip.destination_lat || 28.6139, lng: activeTrackingTrip.destination_lng || 77.2090 }
    : null;

  // ── Styles shorthand ──────────────────────────────────────────────────────
  const tabBtn = (id) => ({
    background: activeTab === id ? '#6366f1' : 'transparent',
    color:      activeTab === id ? '#ffffff' : '#94a3b8',
    border: 'none', padding: '7px 16px', borderRadius: '8px',
    fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s',
  });

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-dark)' }}>

      {/* ── Sticky Header ── */}
      <header style={{
        background: 'var(--glass-bg)', backdropFilter: 'blur(16px)',
        borderBottom: '1px solid var(--border-color)', padding: '12px 28px',
        position: 'sticky', top: 0, zIndex: 50,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'linear-gradient(135deg, #6366f1, #06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Truck size={20} color="white" />
            </div>
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 800, lineHeight: 1.1 }}>FleetFlow</h2>
              <span style={{ fontSize: '0.7rem', color: '#475569' }}>Logistics Intelligence System</span>
            </div>
          </div>

          {/* Navigation tabs */}
          <nav style={{ display: 'flex', gap: '4px', background: 'rgba(15,23,42,0.6)', padding: '4px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
            {[
              { id: 'overview',   label: 'Command Center' },
              { id: 'shipments',  label: `Shipments (${shipments.length})` },
              { id: 'tracking',   label: '🗺 Live Navigation' },
              { id: 'trips',      label: `Trips (${trips.length})` },
              ...(['Admin', 'FleetManager'].includes(user?.role)
                ? [{ id: 'admin', label: '🚚 Fleet & Admin' }]
                : []),
            ].map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={tabBtn(tab.id)}>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* User info + actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(30,41,59,0.6)', padding: '6px 12px', borderRadius: '30px', border: '1px solid var(--border-color)' }}>
            <Shield size={14} color="#6366f1" />
            <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>{user?.full_name}</span>
            <span style={{ fontSize: '0.68rem', padding: '2px 8px', borderRadius: '10px', background: 'rgba(99,102,241,0.2)', color: '#818cf8' }}>{user?.role}</span>
          </div>
          <button onClick={logout} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#cbd5e1', padding: '7px 12px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.82rem', fontWeight: 600 }}>
            <LogOut size={14} /> Logout
          </button>
          <button onClick={handleDeleteAccount} style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', color: '#f87171', padding: '7px 12px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.82rem', fontWeight: 600 }}>
            <UserX size={14} /> Delete Account
          </button>
        </div>
      </header>

      {/* ── Main body ── */}
      <main style={{ flex: 1, padding: '24px 28px', maxWidth: '1500px', margin: '0 auto', width: '100%' }}>

        {/* Geofence banner */}
        {geofenceNotice && (
          <div style={{ marginBottom: '18px', background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.3)', color: '#34d399', padding: '10px 16px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, fontSize: '0.88rem' }}>
              <CheckCircle2 size={16} /> {geofenceNotice}
            </div>
            <button onClick={() => setGeofenceNotice(null)} style={{ background: 'none', border: 'none', color: '#34d399', cursor: 'pointer', fontSize: '0.78rem', textDecoration: 'underline' }}>Dismiss</button>
          </div>
        )}

        {/* ── KPI Cards ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '18px', marginBottom: '24px' }}>
          {[
            { label: 'Active Fleet',       value: '42 / 48',        sub: '87.5% utilization',       icon: Truck,         color: '#6366f1' },
            { label: 'Shipments In-Transit', value: `${inTransitCount} Active`, sub: 'Live telemetry', icon: Package,       color: '#06b6d4' },
            { label: 'Delay Alerts',       value: `${delayedCount} Flagged`, sub: 'Approaching window', icon: AlertTriangle, color: '#f59e0b' },
            { label: 'Scheduled Trips',    value: `${trips.length} Routes`,  sub: 'Traffic-aware routing', icon: Route,    color: '#10b981' },
          ].map(({ label, value, sub, icon: Icon, color }) => (
            <div key={label} className="glass-card" style={{ padding: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                <span style={{ color: '#94a3b8', fontSize: '0.82rem', fontWeight: 600 }}>{label}</span>
                <div style={{ padding: '7px', borderRadius: '9px', background: `${color}1a`, color }}><Icon size={18} /></div>
              </div>
              <h2 style={{ fontSize: '1.8rem', fontWeight: 800 }}>{value}</h2>
              <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <TrendingUp size={12} color={color} /> {sub}
              </div>
            </div>
          ))}
        </div>

        {/* ════════════ OVERVIEW TAB ════════════ */}
        {activeTab === 'overview' && (
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Live Fleet Tracking Map</h3>
                <span style={{ fontSize: '0.78rem', color: '#06b6d4', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10b981', display: 'inline-block', animation: 'pulse 1.5s infinite' }} />
                  Live Telemetry
                </span>
              </div>
              <LiveTrackingMap
                vehicleLocation={vehicleLocation}
                routeGeometry={activeRoute?.geometry}
                sourceCoords={sourceCoords}
                destCoords={destCoords}
                sourceName={activeTrackingTrip?.start_location}
                destName={activeTrackingTrip?.destination}
                tripStatus={activeTrackingTrip?.status}
              />
              <div style={{ marginTop: '22px' }}>
                <ShipmentList
                  shipments={shipments.slice(0, 5)}
                  userRole={user?.role}
                  onViewDetails={s => setSelectedShipmentDetail(s)}
                  onEditShipment={s => { setShipmentToEdit(s); setIsShipmentFormOpen(true); }}
                  onCancelShipment={handleCancelShipment}
                  onDeleteShipment={handleDeleteShipment}
                  onUpdateStatus={handleUpdateStatus}
                  onOpenCreateModal={() => { setShipmentToEdit(null); setIsShipmentFormOpen(true); }}
                />
              </div>
            </div>

            {/* Right column */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {/* Trip Quick Panel */}
              <div className="glass-card" style={{ padding: '18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Active Trips</h3>
                  {user?.role !== 'Driver' && (
                    <button className="btn-primary" onClick={() => setIsTripSchedulerOpen(true)} style={{ padding: '4px 10px', fontSize: '0.73rem' }}>
                      + Schedule
                    </button>
                  )}
                </div>

                {trips.length === 0 ? (
                  <div style={{ fontSize: '0.82rem', color: '#64748b', textAlign: 'center', padding: '20px 0' }}>No trips scheduled.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {trips.slice(0, 6).map(trip => {
                      const meta = ROUTE_TYPE_META[trip.route_type] || {};
                      return (
                        <div key={trip.trip_id} style={{
                          padding: '11px 13px', borderRadius: '10px',
                          background: activeTrackingTrip?.trip_id === trip.trip_id ? 'rgba(99,102,241,0.12)' : 'rgba(15,23,42,0.6)',
                          border: activeTrackingTrip?.trip_id === trip.trip_id ? '1px solid rgba(99,102,241,0.4)' : '1px solid var(--border-color)',
                          fontSize: '0.82rem',
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#818cf8', marginBottom: '4px' }}>
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '170px' }}>
                              {trip.start_location} → {trip.destination}
                            </span>
                            <StatusBadge status={trip.status} />
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b', marginBottom: '7px' }}>
                            {trip.distance} km · {trip.estimated_duration} min ·{' '}
                            <span style={{ color: meta.color }}>{meta.label || trip.route_type}</span>
                          </div>
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            {trip.status === 'Scheduled' && (
                              <button onClick={() => handleStartTrip(trip.trip_id)} style={{ background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.3)', color: '#34d399', padding: '3px 9px', borderRadius: '6px', cursor: 'pointer', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <Play size={11} /> Start
                              </button>
                            )}
                            {trip.status === 'In Transit' && (
                              <button onClick={() => handleEndTrip(trip.trip_id)} style={{ background: 'rgba(6,182,212,0.15)', border: '1px solid rgba(6,182,212,0.3)', color: '#38bdf8', padding: '3px 9px', borderRadius: '6px', cursor: 'pointer', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <Check size={11} /> End
                              </button>
                            )}
                            <button onClick={() => handleSelectTrackingTrip(trip)} style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)', color: '#818cf8', padding: '3px 9px', borderRadius: '6px', cursor: 'pointer', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <Eye size={11} /> Track
                            </button>
                            {user?.role !== 'Driver' && (
                              <button onClick={() => handleDeleteTrip(trip.trip_id)} style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.25)', color: '#f87171', padding: '3px 7px', borderRadius: '6px', cursor: 'pointer', fontSize: '0.72rem' }} title="Delete Trip">
                                <Trash2 size={11} />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Alert panel */}
              {alerts.length > 0 && (
                <div className="glass-card" style={{ padding: '18px' }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#fbbf24', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '7px' }}>
                    <AlertTriangle size={16} /> Delay Alerts
                  </h3>
                  {alerts.slice(0, 4).map(a => (
                    <div key={a.shipment_id} style={{ padding: '8px 10px', borderRadius: '8px', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', marginBottom: '7px', fontSize: '0.78rem' }}>
                      <div style={{ fontWeight: 700, color: '#fbbf24' }}>{a.tracking_number}</div>
                      <div style={{ color: '#94a3b8' }}>{a.source} → {a.destination}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ════════════ SHIPMENTS TAB ════════════ */}
        {activeTab === 'shipments' && (
          <ShipmentList
            shipments={shipments}
            userRole={user?.role}
            onViewDetails={s => setSelectedShipmentDetail(s)}
            onEditShipment={s => { setShipmentToEdit(s); setIsShipmentFormOpen(true); }}
            onCancelShipment={handleCancelShipment}
            onDeleteShipment={handleDeleteShipment}
            onUpdateStatus={handleUpdateStatus}
            onOpenCreateModal={() => { setShipmentToEdit(null); setIsShipmentFormOpen(true); }}
          />
        )}

        {/* ════════════ LIVE NAVIGATION TAB ════════════ */}
        {activeTab === 'tracking' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '20px', alignItems: 'start' }}>
            {/* Main map */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                <div>
                  <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '2px' }}>Live Navigation & Route View</h2>
                  {activeTrackingTrip && (
                    <p style={{ fontSize: '0.82rem', color: '#64748b' }}>
                      Tracking: {activeTrackingTrip.start_location} → {activeTrackingTrip.destination} · {' '}
                      <StatusBadge status={activeTrackingTrip.status} />
                    </p>
                  )}
                </div>
                <button onClick={fetchDashboardData} style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)', color: '#818cf8', padding: '7px 14px', borderRadius: '9px', cursor: 'pointer', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <RefreshCw size={14} /> Refresh
                </button>
              </div>

              <LiveTrackingMap
                vehicleLocation={vehicleLocation}
                routeGeometry={activeRoute?.geometry}
                sourceCoords={sourceCoords}
                destCoords={destCoords}
                sourceName={activeTrackingTrip?.start_location || 'Origin'}
                destName={activeTrackingTrip?.destination || 'Destination'}
                eta={activeRoute?.eta}
                remainingDistance={activeRoute?.distance_km}
                remainingDuration={activeRoute?.duration_minutes}
                tripStatus={activeTrackingTrip?.status}
              />
            </div>

            {/* Right sidebar: trip selector & route profile */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

              {/* Trip selector */}
              <div className="glass-card" style={{ padding: '18px' }}>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Navigation size={15} color="#06b6d4" /> Select Trip to Track
                </h3>
                {trips.length === 0 ? (
                  <div style={{ fontSize: '0.82rem', color: '#64748b' }}>No trips available.</div>
                ) : (
                  trips.map(trip => (
                    <div
                      key={trip.trip_id}
                      onClick={() => { setActiveTrackingTrip(trip); fetchRouteForTrip(trip); }}
                      style={{
                        padding: '10px 12px', borderRadius: '10px', cursor: 'pointer', marginBottom: '6px',
                        background: activeTrackingTrip?.trip_id === trip.trip_id ? 'rgba(99,102,241,0.15)' : 'rgba(15,23,42,0.5)',
                        border: activeTrackingTrip?.trip_id === trip.trip_id ? '1px solid rgba(99,102,241,0.5)' : '1px solid var(--border-color)',
                        transition: 'all 0.2s',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#c7d2fe', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '200px' }}>
                          {trip.start_location} → {trip.destination}
                        </span>
                        <ChevronRight size={14} color="#6366f1" />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
                        <span style={{ fontSize: '0.7rem', color: '#64748b' }}>{trip.distance} km</span>
                        <StatusBadge status={trip.status} />
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Route profiles */}
              {routeOptions && (
                <div className="glass-card" style={{ padding: '18px' }}>
                  <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Route size={15} color="#818cf8" /> Route Profiles
                  </h3>
                  {Object.entries(ROUTE_TYPE_META).map(([key, meta]) => {
                    const opt = routeOptions[key];
                    if (!opt) return null;
                    const Icon = meta.icon;
                    const isActive = activeTrackingTrip?.route_type === key;
                    return (
                      <div key={key} style={{
                        padding: '10px 12px', borderRadius: '10px', marginBottom: '8px',
                        background: isActive ? `${meta.color}18` : 'rgba(15,23,42,0.5)',
                        border: isActive ? `1px solid ${meta.color}66` : '1px solid var(--border-color)',
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '5px' }}>
                          <Icon size={13} color={meta.color} />
                          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: isActive ? meta.color : '#94a3b8' }}>{meta.label}</span>
                          {isActive && <span style={{ fontSize: '0.65rem', background: `${meta.color}33`, color: meta.color, padding: '1px 7px', borderRadius: '8px', fontWeight: 700 }}>Active</span>}
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px', fontSize: '0.73rem', color: '#64748b' }}>
                          <span>📏 {opt.distance_km} km</span>
                          <span>⏱ {opt.duration_minutes} min</span>
                          <span style={{ gridColumn: '1 / -1' }}>🕐 ETA {new Date(opt.eta).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Trip start/end buttons */}
              {activeTrackingTrip && (
                <div className="glass-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <h3 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '4px' }}>Trip Controls</h3>
                  {activeTrackingTrip.status === 'Scheduled' && (
                    <button onClick={() => handleStartTrip(activeTrackingTrip.trip_id)} style={{ background: 'linear-gradient(135deg,#10b981,#059669)', border: 'none', color: '#fff', padding: '10px', borderRadius: '10px', cursor: 'pointer', fontWeight: 700, fontSize: '0.88rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '7px' }}>
                      <Play size={16} /> Start Trip
                    </button>
                  )}
                  {activeTrackingTrip.status === 'In Transit' && (
                    <button onClick={() => handleEndTrip(activeTrackingTrip.trip_id)} style={{ background: 'linear-gradient(135deg,#06b6d4,#0891b2)', border: 'none', color: '#fff', padding: '10px', borderRadius: '10px', cursor: 'pointer', fontWeight: 700, fontSize: '0.88rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '7px' }}>
                      <Check size={16} /> End Trip — Mark Delivered
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ════════════ ADMIN TAB ════════════ */}
        {activeTab === 'admin' && ['Admin', 'FleetManager'].includes(user?.role) && (
          <div className="glass-card" style={{ padding: '26px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '22px' }}>
              <div style={{ padding: '10px', borderRadius: '12px', background: 'rgba(99,102,241,0.15)', color: '#818cf8' }}>
                <Shield size={20} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '2px' }}>Admin Control Panel</h2>
                <p style={{ fontSize: '0.8rem', color: '#64748b' }}>Manage fleet vehicles, driver assignments, and purge old transaction history</p>
              </div>
            </div>
            <AdminPanel
              userRole={user?.role}
              shipments={shipments}
              onShipmentsRefresh={fetchDashboardData}
            />
          </div>
        )}

        {/* ════════════ TRIPS TAB ════════════ */}
        {activeTab === 'trips' && (
          <div className="glass-card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Trip Schedules & Route Optimization</h2>
              <div style={{ display: 'flex', gap: '10px' }}>
                {['Admin', 'FleetManager'].includes(user?.role) && (
                  <button onClick={() => setActiveTab('admin')} style={{ background: 'rgba(6,182,212,0.15)', border: '1px solid rgba(6,182,212,0.3)', color: '#38bdf8', padding: '8px 14px', borderRadius: '9px', cursor: 'pointer', fontWeight: 600, fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Truck size={15} /> + Manage / Add Vehicles
                  </button>
                )}
                {user?.role !== 'Driver' && (
                  <button className="btn-primary" onClick={() => setIsTripSchedulerOpen(true)}>+ Schedule New Trip</button>
                )}
              </div>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', color: '#64748b' }}>
                    {['Route', 'Distance / Duration', 'Route Profile', 'Status', 'Actions'].map(h => (
                      <th key={h} style={{ padding: '10px 12px', fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {trips.map(trip => {
                    const meta = ROUTE_TYPE_META[trip.route_type] || {};
                    return (
                      <tr key={trip.trip_id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td style={{ padding: '13px 12px', fontWeight: 600 }}>{trip.start_location} → {trip.destination}</td>
                        <td style={{ padding: '13px 12px', color: '#94a3b8' }}>{trip.distance} km ({trip.estimated_duration} min)</td>
                        <td style={{ padding: '13px 12px' }}>
                          <span style={{ color: meta.color || '#94a3b8', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '5px' }}>
                            {meta.icon && React.createElement(meta.icon, { size: 13 })}
                            {meta.label || trip.route_type}
                          </span>
                        </td>
                        <td style={{ padding: '13px 12px' }}><StatusBadge status={trip.status} /></td>
                        <td style={{ padding: '13px 12px', display: 'flex', gap: '7px', flexWrap: 'wrap' }}>
                          {trip.status === 'Scheduled' && (
                            <button onClick={() => handleStartTrip(trip.trip_id)} className="btn-primary" style={{ padding: '4px 10px', fontSize: '0.76rem' }}>Start</button>
                          )}
                          {trip.status === 'In Transit' && (
                            <button onClick={() => handleEndTrip(trip.trip_id)} style={{ background: '#10b981', color: '#fff', border: 'none', padding: '4px 10px', borderRadius: '6px', cursor: 'pointer', fontSize: '0.76rem' }}>End Trip</button>
                          )}
                          <button onClick={() => handleSelectTrackingTrip(trip)} style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)', color: '#818cf8', padding: '4px 10px', borderRadius: '6px', cursor: 'pointer', fontSize: '0.76rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Eye size={12} /> Track
                          </button>
                          {user?.role !== 'Driver' && (
                            <button onClick={() => handleDeleteTrip(trip.trip_id)} style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.25)', color: '#f87171', padding: '4px 10px', borderRadius: '6px', cursor: 'pointer', fontSize: '0.76rem', display: 'flex', alignItems: 'center', gap: '4px' }} title="Delete Trip">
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
          </div>
        )}

      </main>

      {/* ── Modals ── */}
      <ShipmentFormModal
        isOpen={isShipmentFormOpen}
        onClose={() => setIsShipmentFormOpen(false)}
        shipmentToEdit={shipmentToEdit}
        onSaved={fetchDashboardData}
      />
      <ShipmentDetailModal
        isOpen={!!selectedShipmentDetail}
        onClose={() => setSelectedShipmentDetail(null)}
        shipment={selectedShipmentDetail}
      />
      <TripSchedulerModal
        isOpen={isTripSchedulerOpen}
        onClose={() => setIsTripSchedulerOpen(false)}
        shipments={shipments}
        onScheduled={fetchDashboardData}
      />

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity:1; transform:scale(1); }
          50% { opacity:0.5; transform:scale(1.5); }
        }
      `}</style>
    </div>
  );
};

export default Dashboard;
