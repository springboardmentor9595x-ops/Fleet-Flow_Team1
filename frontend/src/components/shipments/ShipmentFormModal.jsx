import React, { useState, useEffect } from 'react';
import { X, Package, MapPin, User, Scale, Calendar, CheckCircle2, AlertCircle } from 'lucide-react';
import { createShipment, updateShipment } from '../../api/shipments';

const ShipmentFormModal = ({ isOpen, onClose, shipmentToEdit, onSaved }) => {
  const [source, setSource] = useState('');
  const [destination, setDestination] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [shipmentWeight, setShipmentWeight] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [driverId, setDriverId] = useState('');
  const [expectedDelivery, setExpectedDelivery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (shipmentToEdit) {
      setSource(shipmentToEdit.source || '');
      setDestination(shipmentToEdit.destination || '');
      setCustomerName(shipmentToEdit.customer_name || '');
      setShipmentWeight(shipmentToEdit.shipment_weight || '');
      setVehicleId(shipmentToEdit.vehicle_id || '');
      setDriverId(shipmentToEdit.driver_id || '');
      setExpectedDelivery(shipmentToEdit.expected_delivery_time ? shipmentToEdit.expected_delivery_time.slice(0, 16) : '');
    } else {
      setSource('');
      setDestination('');
      setCustomerName('');
      setShipmentWeight('');
      setVehicleId('');
      setDriverId('');
      setExpectedDelivery('');
    }
  }, [shipmentToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!source.trim() || !destination.trim() || !customerName.trim() || !shipmentWeight) {
      setError('Please fill in all required fields.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        source,
        destination,
        customer_name: customerName,
        shipment_weight: parseFloat(shipmentWeight),
        vehicle_id: vehicleId || null,
        driver_id: driverId || null,
        expected_delivery_time: expectedDelivery ? new Date(expectedDelivery).toISOString() : null
      };

      if (shipmentToEdit) {
        await updateShipment(shipmentToEdit.shipment_id, payload);
      } else {
        await createShipment(payload);
      }

      if (onSaved) onSaved();
      onClose();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save shipment.');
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
        style={{ width: '100%', maxWidth: '540px', padding: '32px', position: 'relative' }}
      >
        <button onClick={onClose} style={{ position: 'absolute', top: '16px', right: '16px', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
          <X size={20} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
          <div style={{ padding: '10px', borderRadius: '12px', background: 'rgba(99, 102, 241, 0.15)', color: '#6366f1' }}>
            <Package size={24} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800 }}>{shipmentToEdit ? 'Edit Shipment' : 'Create New Shipment'}</h2>
            <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Enter cargo & destination parameters</p>
          </div>
        </div>

        {error && (
          <div className="alert-error" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="form-group">
              <label className="form-label">Source Origin</label>
              <input type="text" className="form-input" placeholder="e.g. New York, NY" value={source} onChange={(e) => setSource(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Destination</label>
              <input type="text" className="form-input" placeholder="e.g. Boston, MA" value={destination} onChange={(e) => setDestination(e.target.value)} required />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="form-group">
              <label className="form-label">Customer Name</label>
              <input type="text" className="form-input" placeholder="Acme Logistics" value={customerName} onChange={(e) => setCustomerName(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Cargo Weight (kg)</label>
              <input type="number" step="0.1" className="form-input" placeholder="1250" value={shipmentWeight} onChange={(e) => setShipmentWeight(e.target.value)} required />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Expected Delivery Time</label>
            <input type="datetime-local" className="form-input" value={expectedDelivery} onChange={(e) => setExpectedDelivery(e.target.value)} />
          </div>

          <button type="submit" className="btn-primary" disabled={loading} style={{ marginTop: '12px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 size={18} />
            <span>{loading ? 'Saving...' : shipmentToEdit ? 'Update Shipment' : 'Create Shipment'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

export default ShipmentFormModal;
