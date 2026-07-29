import React from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Truck, 
  MapPin, 
  Package, 
  Wrench, 
  Users, 
  LogOut, 
  Shield, 
  Activity, 
  Fuel, 
  Bell,
  Clock,
  CheckCircle2,
  TrendingUp
} from 'lucide-react';

const Dashboard = () => {
  const { user, logout } = useAuth();

  const mockTrips = [
    { id: 'TRIP-802', vehicle: 'Volvo FH16 (NY-8492)', driver: 'Alexander Wright', origin: 'New York, NY', destination: 'Boston, MA', status: 'In Progress', eta: '45 mins' },
    { id: 'TRIP-803', vehicle: 'Freightliner Cascadia (CA-1029)', driver: 'Marcus Vance', origin: 'Los Angeles, CA', destination: 'Phoenix, AZ', status: 'In Progress', eta: '2 hrs 10 mins' },
    { id: 'TRIP-804', vehicle: 'Scania R500 (TX-9931)', driver: 'Elena Rostova', origin: 'Houston, TX', destination: 'Dallas, TX', status: 'Completed', eta: 'Arrived' },
    { id: 'TRIP-805', vehicle: 'Kenworth T680 (FL-4012)', driver: 'David Miller', origin: 'Miami, FL', destination: 'Atlanta, GA', status: 'Scheduled', eta: 'Departs 18:00' }
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Top Header Navigation */}
      <header style={{
        background: 'var(--glass-bg)',
        backdropFilter: 'blur(16px)',
        borderBottom: '1px solid var(--border-color)',
        padding: '16px 32px',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '10px',
            background: 'linear-gradient(135deg, #6366f1, #06b6d4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Truck size={22} color="white" />
          </div>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, lineHeight: 1.1 }}>FleetFlow</h2>
            <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Logistics Intelligence System</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'rgba(30, 41, 59, 0.6)', padding: '6px 14px', borderRadius: '30px', border: '1px solid var(--border-color)' }}>
            <Shield size={16} color="#6366f1" />
            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{user?.full_name}</span>
            <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: '10px', background: 'rgba(99, 102, 241, 0.2)', color: '#818cf8' }}>
              {user?.role}
            </span>
          </div>

          <button 
            onClick={logout}
            style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.2)',
              color: '#f87171',
              padding: '8px 14px',
              borderRadius: '8px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontWeight: 600,
              fontSize: '0.85rem'
            }}
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </header>

      {/* Main Dashboard Body */}
      <main style={{ flex: 1, padding: '32px', maxWidth: '1400px', margin: '0 auto', width: '100%' }}>
        {/* Welcome Banner */}
        <div style={{ marginBottom: '28px' }}>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 800 }}>Command Center Overview</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.95rem' }}>
            Real-time telemetry, shipment tracking, and fleet operations telemetry.
          </p>
        </div>

        {/* Metric Cards Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '20px',
          marginBottom: '32px'
        }}>
          <div className="glass-card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
              <span style={{ color: '#94a3b8', fontSize: '0.85rem', fontWeight: 600 }}>Active Fleet Vehicles</span>
              <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(99, 102, 241, 0.15)', color: '#6366f1' }}>
                <Truck size={20} />
              </div>
            </div>
            <h2 style={{ fontSize: '2rem', fontWeight: 800 }}>42 / 48</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#10b981', marginTop: '6px' }}>
              <TrendingUp size={14} />
              <span>87.5% operational utilization</span>
            </div>
          </div>

          <div className="glass-card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
              <span style={{ color: '#94a3b8', fontSize: '0.85rem', fontWeight: 600 }}>Shipments In-Transit</span>
              <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(6, 182, 212, 0.15)', color: '#06b6d4' }}>
                <Package size={20} />
              </div>
            </div>
            <h2 style={{ fontSize: '2rem', fontWeight: 800 }}>128 Cargo</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#38bdf8', marginTop: '6px' }}>
              <Activity size={14} />
              <span>12 express high-priority</span>
            </div>
          </div>

          <div className="glass-card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
              <span style={{ color: '#94a3b8', fontSize: '0.85rem', fontWeight: 600 }}>Active GPS Telemetry</span>
              <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981' }}>
                <MapPin size={20} />
              </div>
            </div>
            <h2 style={{ fontSize: '2rem', fontWeight: 800 }}>Live Tracking</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#34d399', marginTop: '6px' }}>
              <CheckCircle2 size={14} />
              <span>Sub-second lat/long pinging</span>
            </div>
          </div>

          <div className="glass-card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
              <span style={{ color: '#94a3b8', fontSize: '0.85rem', fontWeight: 600 }}>Pending Maintenance</span>
              <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' }}>
                <Wrench size={20} />
              </div>
            </div>
            <h2 style={{ fontSize: '2rem', fontWeight: 800 }}>3 Scheduled</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#fbbf24', marginTop: '6px' }}>
              <Clock size={14} />
              <span>Next: Engine inspection tomorrow</span>
            </div>
          </div>
        </div>

        {/* Content Section Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
          {/* Active Trips Table */}
          <div className="glass-card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Live Dispatch & Route Tracking</h3>
              <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Real-time updates</span>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', color: '#94a3b8' }}>
                    <th style={{ padding: '12px' }}>Trip ID</th>
                    <th style={{ padding: '12px' }}>Vehicle / Driver</th>
                    <th style={{ padding: '12px' }}>Route</th>
                    <th style={{ padding: '12px' }}>ETA</th>
                    <th style={{ padding: '12px' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {mockTrips.map((trip) => (
                    <tr key={trip.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      <td style={{ padding: '14px 12px', fontWeight: 700, color: '#818cf8' }}>{trip.id}</td>
                      <td style={{ padding: '14px 12px' }}>
                        <div style={{ fontWeight: 600 }}>{trip.vehicle}</div>
                        <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{trip.driver}</div>
                      </td>
                      <td style={{ padding: '14px 12px' }}>
                        <div style={{ fontSize: '0.85rem' }}>{trip.origin} →</div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{trip.destination}</div>
                      </td>
                      <td style={{ padding: '14px 12px', color: '#94a3b8' }}>{trip.eta}</td>
                      <td style={{ padding: '14px 12px' }}>
                        <span className={`badge badge-${trip.status.toLowerCase().replace(' ', '')}`}>
                          {trip.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Side Widget: Fleet Alerts & Driver Status */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div className="glass-card" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <Bell size={18} color="#06b6d4" />
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>System Notifications</h3>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ padding: '12px', borderRadius: '10px', background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.2)' }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#fbbf24' }}>Speed Warning Alert</div>
                  <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '2px' }}>Vehicle CA-1029 exceeded 75mph on Interstate 10.</div>
                </div>

                <div style={{ padding: '12px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#34d399' }}>Delivery Completed</div>
                  <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '2px' }}>Shipment #SHP-9201 delivered to Houston Hub.</div>
                </div>
              </div>
            </div>

            <div className="glass-card" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <Fuel size={18} color="#6366f1" />
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Fuel & Efficiency</h3>
              </div>
              <div style={{ fontSize: '0.9rem', color: '#94a3b8' }}>
                Average Fleet Fuel Consumption: <strong style={{ color: '#f8fafc' }}>7.8 MPG</strong>
              </div>
              <div style={{ marginTop: '12px', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', overflow: 'hidden' }}>
                <div style={{ width: '82%', height: '100%', background: 'linear-gradient(90deg, #6366f1, #06b6d4)' }}></div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
