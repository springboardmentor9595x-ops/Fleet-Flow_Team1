import React from 'react';
import { X, Package, Clock, MapPin, User, Truck, CheckCircle2, History, AlertTriangle } from 'lucide-react';
import DeliveryStepper from './DeliveryStepper';

const ShipmentDetailModal = ({ isOpen, onClose, shipment }) => {
  if (!isOpen || !shipment) return null;

  let historyLogs = [];
  try {
    historyLogs = JSON.parse(shipment.status_history || '[]');
  } catch (e) {
    historyLogs = [];
  }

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
        style={{ width: '100%', maxWidth: '620px', padding: '32px', position: 'relative', maxHeight: '90vh', overflowY: 'auto' }}
      >
        <button onClick={onClose} style={{ position: 'absolute', top: '16px', right: '16px', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
          <X size={20} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
          <div style={{ padding: '12px', borderRadius: '14px', background: 'linear-gradient(135deg, #6366f1, #06b6d4)', color: 'white' }}>
            <Package size={26} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: '#818cf8', fontWeight: 700 }}>{shipment.tracking_number}</div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800 }}>Shipment Details & Timeline</h2>
          </div>
        </div>

        {/* Stepper */}
        <DeliveryStepper currentStatus={shipment.status} />

        {/* Details Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', margin: '20px 0', background: 'rgba(30, 41, 59, 0.5)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
          <div>
            <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Origin → Destination</span>
            <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#f8fafc', marginTop: '2px' }}>
              {shipment.source} → {shipment.destination}
            </div>
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Customer & Weight</span>
            <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#f8fafc', marginTop: '2px' }}>
              {shipment.customer_name} ({shipment.shipment_weight} kg)
            </div>
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Expected Delivery</span>
            <div style={{ fontWeight: 600, fontSize: '0.85rem', color: '#38bdf8', marginTop: '2px' }}>
              {shipment.expected_delivery_time ? new Date(shipment.expected_delivery_time).toLocaleString() : 'N/A'}
            </div>
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Current Status</span>
            <div style={{ marginTop: '2px' }}>
              <span className={`badge badge-${shipment.status.toLowerCase().replace(' ', '')}`}>
                {shipment.status}
              </span>
            </div>
          </div>
        </div>

        {/* Status History Timeline */}
        <div style={{ marginTop: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
            <History size={18} color="#6366f1" />
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Status History & Audit Log</h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {historyLogs.length === 0 ? (
              <div style={{ fontSize: '0.85rem', color: '#64748b' }}>No status logs recorded yet.</div>
            ) : (
              historyLogs.map((log, index) => (
                <div key={index} style={{ padding: '12px 16px', borderRadius: '10px', background: 'rgba(15, 23, 42, 0.6)', borderLeft: '4px solid #6366f1', fontSize: '0.85rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 700, color: '#f8fafc' }}>{log.status}</span>
                    <span style={{ color: '#64748b', fontSize: '0.75rem' }}>{new Date(log.timestamp).toLocaleString()}</span>
                  </div>
                  <div style={{ color: '#94a3b8', fontSize: '0.8rem' }}>{log.note || 'Status updated'}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShipmentDetailModal;
