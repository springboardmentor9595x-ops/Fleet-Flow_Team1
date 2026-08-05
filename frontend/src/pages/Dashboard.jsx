import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Truck, MapPin, Package, Wrench, Users, LogOut, Shield, Activity, Fuel, Bell,
  Clock, CheckCircle2, TrendingUp, AlertTriangle, Plus, Route, Navigation, Play, Check, UserX
} from 'lucide-react';
import { getShipments, updateShipmentStatus, cancelShipment, getShipmentAlerts } from '../api/shipments';
import { getTrips, startTrip, endTrip } from '../api/trips';
import LiveTrackingMap from '../components/map/LiveTrackingMap';
import ShipmentList from '../components/shipments/ShipmentList';
import ShipmentFormModal from '../components/shipments/ShipmentFormModal';
import ShipmentDetailModal from '../components/shipments/ShipmentDetailModal';
import TripSchedulerModal from '../components/trips/TripSchedulerModal';

const Dashboard = () => {
  const { user, logout, deleteAccount } = useAuth();
  const [activeTab, setActiveTab] = useState('overview'); // overview, shipments, tracking, trips
  const [shipments, setShipments] = useState([]);
  const [trips, setTrips] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [isShipmentFormOpen, setIsShipmentFormOpen] = useState(false);
  const [shipmentToEdit, setShipmentToEdit] = useState(null);
  const [selectedShipmentDetail, setSelectedShipmentDetail] = useState(null);
  const [isTripSchedulerOpen, setIsTripSchedulerOpen] = useState(false);

  // Live WebSocket Telemetry state
  const [vehicleLocation, setVehicleLocation] = useState({ latitude: 37.7749, longitude: -122.4194, speed: 68 });
  const [geofenceNotice, setGeofenceNotice] = useState(null);

  const handleDeleteAccount = async () => {
    if (!window.confirm('Warning: Are you sure you want to permanently delete your user account? This cannot be undone.')) {
      return;
    }
    try {
      await deleteAccount();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to delete account.');
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // WebSocket for Live Location Streaming
  useEffect(() => {
    const wsUrl = `ws://${window.location.hostname}:8000/ws/gps/veh-v102`;
    let ws = null;
    try {
      ws = new WebSocket(wsUrl);
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'LOCATION_UPDATE') {
            setVehicleLocation({
              latitude: data.latitude,
              longitude: data.longitude,
              speed: data.speed
            });
            if (data.geofence_event) {
              setGeofenceNotice(data.geofence_event.message);
              fetchDashboardData();
            }
          }
        } catch (e) {
          console.error('WS parse error', e);
        }
      };
    } catch (err) {
      console.warn('WebSocket connection fallback mode', err);
    }
    return () => {
      if (ws) ws.close();
    };
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [shipmentsData, tripsData, alertsData] = await Promise.all([
        getShipments().catch(() => []),
        getTrips().catch(() => []),
        getShipmentAlerts().catch(() => [])
      ]);
      setShipments(shipmentsData);
      setTrips(tripsData);
      setAlerts(alertsData);
    } catch (err) {
      console.error('Dashboard data fetch error', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (shipmentId, status) => {
    try {
      await updateShipmentStatus(shipmentId, status);
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update status');
    }
  };

  const handleCancelShipment = async (shipmentId) => {
    if (!window.confirm('Are you sure you want to cancel this shipment?')) return;
    try {
      await cancelShipment(shipmentId);
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to cancel shipment');
    }
  };

  const handleStartTrip = async (tripId) => {
    try {
      await startTrip(tripId);
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to start trip');
    }
  };

  const handleEndTrip = async (tripId) => {
    try {
      await endTrip(tripId);
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to end trip');
    }
  };

  const inTransitCount = shipments.filter(s => s.status === 'In Transit').length;
  const delayedCount = shipments.filter(s => s.status === 'Delayed').length;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-dark)' }}>
      {/* Top Header Navigation */}
      <header style={{
        background: 'var(--glass-bg)', backdropFilter: 'blur(16px)',
        borderBottom: '1px solid var(--border-color)', padding: '14px 32px',
        position: 'sticky', top: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '40px', height: '40px', borderRadius: '10px',
              background: 'linear-gradient(135deg, #6366f1, #06b6d4)',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <Truck size={22} color="white" />
            </div>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, lineHeight: 1.1 }}>FleetFlow</h2>
              <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Logistics Intelligence System</span>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav style={{ display: 'flex', gap: '8px', background: 'rgba(15, 23, 42, 0.6)', padding: '4px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
            {[
              { id: 'overview', label: 'Command Center' },
              { id: 'shipments', label: `Shipments (${shipments.length})` },
              { id: 'tracking', label: 'Live GPS Tracking' },
              { id: 'trips', label: `Trips (${trips.length})` }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  background: activeTab === tab.id ? '#6366f1' : 'transparent',
                  color: activeTab === tab.id ? '#ffffff' : '#94a3b8',
                  border: 'none', padding: '6px 14px', borderRadius: '8px',
                  fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s ease'
                }}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'rgba(30, 41, 59, 0.6)', padding: '6px 14px', borderRadius: '30px', border: '1px solid var(--border-color)' }}>
            <Shield size={16} color="#6366f1" />
            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{user?.full_name}</span>
            <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: '10px', background: 'rgba(99, 102, 241, 0.2)', color: '#818cf8' }}>
              {user?.role}
            </span>
          </div>

          <button onClick={logout} style={{ background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.1)', color: '#cbd5e1', padding: '8px 14px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, fontSize: '0.85rem' }}>
            <LogOut size={16} /> Logout
          </button>

          <button onClick={handleDeleteAccount} style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#f87171', padding: '8px 14px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, fontSize: '0.85rem' }}>
            <UserX size={16} /> Delete Account
          </button>
        </div>
      </header>

      {/* Main Dashboard Body */}
      <main style={{ flex: 1, padding: '28px 32px', maxWidth: '1440px', margin: '0 auto', width: '100%' }}>
        {/* Geofence Notice Banner */}
        {geofenceNotice && (
          <div style={{ marginBottom: '20px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.4)', color: '#34d399', padding: '12px 16px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, fontSize: '0.9rem' }}>
              <CheckCircle2 size={18} />
              <span>{geofenceNotice}</span>
            </div>
            <button onClick={() => setGeofenceNotice(null)} style={{ background: 'none', border: 'none', color: '#34d399', cursor: 'pointer', fontSize: '0.8rem', textDecoration: 'underline' }}>Dismiss</button>
          </div>
        )}

        {/* Metric Cards Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '28px' }}>
          <div className="glass-card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
              <span style={{ color: '#94a3b8', fontSize: '0.85rem', fontWeight: 600 }}>Active Fleet Vehicles</span>
              <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(99, 102, 241, 0.15)', color: '#6366f1' }}><Truck size={20} /></div>
            </div>
            <h2 style={{ fontSize: '2rem', fontWeight: 800 }}>42 / 48</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#10b981', marginTop: '6px' }}>
              <TrendingUp size={14} /> <span>87.5% operational utilization</span>
            </div>
          </div>

          <div className="glass-card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
              <span style={{ color: '#94a3b8', fontSize: '0.85rem', fontWeight: 600 }}>Shipments In-Transit</span>
              <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(6, 182, 212, 0.15)', color: '#06b6d4' }}><Package size={20} /></div>
            </div>
            <h2 style={{ fontSize: '2rem', fontWeight: 800 }}>{inTransitCount} Active</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#38bdf8', marginTop: '6px' }}>
              <Activity size={14} /> <span>Live telemetry streaming</span>
            </div>
          </div>

          <div className="glass-card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
              <span style={{ color: '#94a3b8', fontSize: '0.85rem', fontWeight: 600 }}>Delayed Shipment Alerts</span>
              <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' }}><AlertTriangle size={20} /></div>
            </div>
            <h2 style={{ fontSize: '2rem', fontWeight: 800, color: delayedCount > 0 ? '#fbbf24' : '#f8fafc' }}>{delayedCount} Flagged</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#fbbf24', marginTop: '6px' }}>
              <Clock size={14} /> <span>Approaching delivery window</span>
            </div>
          </div>

          <div className="glass-card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
              <span style={{ color: '#94a3b8', fontSize: '0.85rem', fontWeight: 600 }}>Scheduled Trips</span>
              <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981' }}><Route size={20} /></div>
            </div>
            <h2 style={{ fontSize: '2rem', fontWeight: 800 }}>{trips.length} Routes</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#34d399', marginTop: '6px' }}>
              <CheckCircle2 size={14} /> <span>Traffic-aware routing active</span>
            </div>
          </div>
        </div>

        {/* Tab Content Rendering */}
        {activeTab === 'overview' && (
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Live Fleet Tracking Map</h3>
                <span style={{ fontSize: '0.8rem', color: '#06b6d4', fontWeight: 600 }}>● Live Telemetry Pings</span>
              </div>
              <LiveTrackingMap vehicleLocation={vehicleLocation} />

              <div style={{ marginTop: '24px' }}>
                <ShipmentList
                  shipments={shipments.slice(0, 5)}
                  userRole={user?.role}
                  onViewDetails={(s) => setSelectedShipmentDetail(s)}
                  onEditShipment={(s) => { setShipmentToEdit(s); setIsShipmentFormOpen(true); }}
                  onCancelShipment={handleCancelShipment}
                  onUpdateStatus={handleUpdateStatus}
                  onOpenCreateModal={() => { setShipmentToEdit(null); setIsShipmentFormOpen(true); }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="glass-card" style={{ padding: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Trip Scheduling</h3>
                  {user?.role !== 'Driver' && (
                    <button className="btn-primary" onClick={() => setIsTripSchedulerOpen(true)} style={{ padding: '4px 10px', fontSize: '0.75rem' }}>
                      + Schedule Trip
                    </button>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {trips.length === 0 ? (
                    <div style={{ fontSize: '0.85rem', color: '#64748b' }}>No active trips scheduled.</div>
                  ) : (
                    trips.map(trip => (
                      <div key={trip.trip_id} style={{ padding: '12px', borderRadius: '10px', background: 'rgba(15, 23, 42, 0.6)', border: '1px solid var(--border-color)', fontSize: '0.85rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#818cf8' }}>
                          <span>{trip.start_location} → {trip.destination}</span>
                          <span className={`badge badge-${trip.status.toLowerCase().replace(' ', '')}`}>{trip.status}</span>
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '4px' }}>
                          Dist: {trip.distance} km | Route: <strong style={{ color: '#38bdf8' }}>{trip.route_type}</strong>
                        </div>

                        <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                          {trip.status === 'Scheduled' && (
                            <button onClick={() => handleStartTrip(trip.trip_id)} style={{ background: 'rgba(16, 185, 129, 0.2)', border: '1px solid rgba(16, 185, 129, 0.4)', color: '#34d399', padding: '4px 8px', borderRadius: '6px', cursor: 'pointer', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <Play size={12} /> Start Trip
                            </button>
                          )}
                          {trip.status === 'In Transit' && (
                            <button onClick={() => handleEndTrip(trip.trip_id)} style={{ background: 'rgba(6, 182, 212, 0.2)', border: '1px solid rgba(6, 182, 212, 0.4)', color: '#38bdf8', padding: '4px 8px', borderRadius: '6px', cursor: 'pointer', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <Check size={12} /> End Trip
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'shipments' && (
          <ShipmentList
            shipments={shipments}
            userRole={user?.role}
            onViewDetails={(s) => setSelectedShipmentDetail(s)}
            onEditShipment={(s) => { setShipmentToEdit(s); setIsShipmentFormOpen(true); }}
            onCancelShipment={handleCancelShipment}
            onUpdateStatus={handleUpdateStatus}
            onOpenCreateModal={() => { setShipmentToEdit(null); setIsShipmentFormOpen(true); }}
          />
        )}

        {activeTab === 'tracking' && (
          <div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '16px' }}>Real-Time GPS Tracking Map</h2>
            <LiveTrackingMap vehicleLocation={vehicleLocation} />
          </div>
        )}

        {activeTab === 'trips' && (
          <div className="glass-card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Trip Schedules & Route Optimization</h2>
              {user?.role !== 'Driver' && (
                <button className="btn-primary" onClick={() => setIsTripSchedulerOpen(true)}>+ Schedule New Trip</button>
              )}
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', color: '#94a3b8' }}>
                    <th style={{ padding: '12px' }}>Route</th>
                    <th style={{ padding: '12px' }}>Distance / Duration</th>
                    <th style={{ padding: '12px' }}>Route Profile</th>
                    <th style={{ padding: '12px' }}>Status</th>
                    <th style={{ padding: '12px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {trips.map(trip => (
                    <tr key={trip.trip_id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      <td style={{ padding: '14px 12px', fontWeight: 600 }}>{trip.start_location} → {trip.destination}</td>
                      <td style={{ padding: '14px 12px', color: '#94a3b8' }}>{trip.distance} km ({trip.estimated_duration} mins)</td>
                      <td style={{ padding: '14px 12px', color: '#38bdf8', fontWeight: 600 }}>{trip.route_type}</td>
                      <td style={{ padding: '14px 12px' }}>
                        <span className={`badge badge-${trip.status.toLowerCase().replace(' ', '')}`}>{trip.status}</span>
                      </td>
                      <td style={{ padding: '14px 12px', textAlign: 'right' }}>
                        {trip.status === 'Scheduled' && (
                          <button onClick={() => handleStartTrip(trip.trip_id)} className="btn-primary" style={{ padding: '4px 10px', fontSize: '0.8rem' }}>Start</button>
                        )}
                        {trip.status === 'In Transit' && (
                          <button onClick={() => handleEndTrip(trip.trip_id)} style={{ background: '#10b981', color: 'white', border: 'none', padding: '4px 10px', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem' }}>End Trip</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Modals */}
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
    </div>
  );
};

export default Dashboard;
