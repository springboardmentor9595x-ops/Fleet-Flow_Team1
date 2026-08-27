import React, { useState, useEffect } from 'react';
import { X, Navigation, Route, Clock, Zap, ShieldAlert, Fuel, CheckCircle2, AlertCircle } from 'lucide-react';
import { getRouteOptions, createTrip } from '../../api/trips';
import { formatDurationHuman } from '../../utils/formatters';

const TripSchedulerModal = ({ isOpen, onClose, shipments, onScheduled }) => {
  const [selectedShipmentId, setSelectedShipmentId] = useState('');
  const [vehicleId, setVehicleId] = useState('veh-v102');
  const [driverId, setDriverId] = useState('drv-d501');
  const [selectedRouteType, setSelectedRouteType] = useState('fastest');
  const [routeOptions, setRouteOptions] = useState(null);
  const [loadingRoutes, setLoadingRoutes] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const selectedShipment = shipments?.find(s => s.shipment_id === selectedShipmentId);

  useEffect(() => {
    if (selectedShipment) {
      if (selectedShipment.source_lat && selectedShipment.destination_lat) {
        fetchRoutes(selectedShipment.source_lat, selectedShipment.source_lng, selectedShipment.destination_lat, selectedShipment.destination_lng);
      }
    }
  }, [selectedShipmentId, selectedShipment]);

  const fetchRoutes = async (sLat, sLng, dLat, dLng) => {
    setLoadingRoutes(true);
    try {
      const res = await getRouteOptions(sLat, sLng, dLat, dLng);
      setRouteOptions(res);
    } catch (err) {
      console.error('Failed to fetch route options', err);
    } finally {
      setLoadingRoutes(false);
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!selectedShipmentId) {
      setError('Please select a shipment to schedule.');
      return;
    }

    setLoading(true);
    try {
      await createTrip({
        vehicle_id: vehicleId,
        driver_id: driverId,
        shipment_id: selectedShipmentId,
        start_location: selectedShipment.source,
        destination: selectedShipment.destination,
        start_lat: selectedShipment.source_lat || 37.7749,
        start_lng: selectedShipment.source_lng || -122.4194,
        destination_lat: selectedShipment.destination_lat || 34.0522,
        destination_lng: selectedShipment.destination_lng || -118.2437,
        route_type: selectedRouteType
      });

      if (onScheduled) onScheduled();
      onClose();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to schedule trip.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.85)', backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px'
      }}
    >
      <div
        className="glass-card"
        onClick={(e) => e.stopPropagation()}
        style={{ width: '100%', maxWidth: '640px', padding: '32px', position: 'relative', maxHeight: '90vh', overflowY: 'auto' }}
      >
        <button onClick={onClose} style={{ position: 'absolute', top: '16px', right: '16px', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
          <X size={20} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
          <div style={{ padding: '12px', borderRadius: '14px', background: 'linear-gradient(135deg, #06b6d4, #6366f1)', color: 'white' }}>
            <Route size={26} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800 }}>Schedule Trip & Optimize Route</h2>
            <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Traffic-aware route planning engine</p>
          </div>
        </div>

        {error && (
          <div className="alert-error" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div className="form-group">
            <label className="form-label">Select Shipment</label>
            <select className="form-select" value={selectedShipmentId} onChange={(e) => setSelectedShipmentId(e.target.value)} required>
              <option value="">-- Choose Shipment --</option>
              {shipments?.map(s => (
                <option key={s.shipment_id} value={s.shipment_id}>
                  {s.tracking_number} | {s.source} → {s.destination} ({s.customer_name})
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="form-group">
              <label className="form-label">Assigned Vehicle</label>
              <input type="text" className="form-input" value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Assigned Driver</label>
              <input type="text" className="form-input" value={driverId} onChange={(e) => setDriverId(e.target.value)} required />
            </div>
          </div>

          {/* Route Options Selection Grid */}
          <div>
            <label className="form-label" style={{ marginBottom: '10px', display: 'block' }}>
              Select Optimized Route Option
            </label>

            {loadingRoutes ? (
              <div style={{ padding: '20px', textCenter: 'center', color: '#94a3b8', fontSize: '0.9rem' }}>
                Calculating traffic-aware route profiles...
              </div>
            ) : routeOptions ? (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                {[
                  { key: 'fastest', name: 'Fastest Route', icon: Zap, color: '#6366f1' },
                  { key: 'shortest', name: 'Shortest Route', icon: Route, color: '#06b6d4' },
                  { key: 'traffic_avoidance', name: 'Traffic Avoidance', icon: ShieldAlert, color: '#f59e0b' },
                  { key: 'fuel_efficient', name: 'Fuel-Efficient', icon: Fuel, color: '#10b981' }
                ].map(opt => {
                  const info = routeOptions[opt.key];
                  const isSelected = selectedRouteType === opt.key;
                  const Icon = opt.icon;

                  return (
                    <div
                      key={opt.key}
                      onClick={() => setSelectedRouteType(opt.key)}
                      style={{
                        padding: '14px',
                        borderRadius: '12px',
                        cursor: 'pointer',
                        background: isSelected ? 'rgba(99, 102, 241, 0.15)' : 'rgba(15, 23, 42, 0.6)',
                        border: isSelected ? `2px solid ${opt.color}` : '1px solid #334155',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, fontSize: '0.85rem', color: isSelected ? '#f8fafc' : '#cbd5e1' }}>
                          <Icon size={16} color={opt.color} />
                          <span>{opt.name}</span>
                        </div>
                        {isSelected && <CheckCircle2 size={16} color={opt.color} />}
                      </div>

                      {info && (
                        <div style={{ fontSize: '0.75rem', color: '#94a3b8', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          <div><strong>Dist:</strong> {info.distance_km} km | <strong>Time:</strong> {info.duration_formatted || formatDurationHuman(info.duration_minutes)}</div>
                          <div><strong>Traffic:</strong> <span style={{ color: opt.color }}>{info.traffic_condition}</span></div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ fontSize: '0.8rem', color: '#64748b', fontStyle: 'italic' }}>
                Select a shipment above to compute 4 live traffic route options.
              </div>
            )}
          </div>

          <button type="submit" className="btn-primary" disabled={loading} style={{ marginTop: '12px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 size={18} />
            <span>{loading ? 'Scheduling...' : 'Schedule Trip & Assign Route'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

export default TripSchedulerModal;
