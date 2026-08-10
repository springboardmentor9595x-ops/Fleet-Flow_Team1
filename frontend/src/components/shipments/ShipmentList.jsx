import React, { useState } from 'react';
import { 
  Package, Search, Plus, Filter, Eye, Edit2, Trash2, XCircle, Play, CheckCircle, AlertTriangle 
} from 'lucide-react';
import DeliveryStepper from './DeliveryStepper';

const ShipmentList = ({ 
  shipments, 
  userRole, 
  onViewDetails, 
  onEditShipment, 
  onCancelShipment, 
  onDeleteShipment,
  onUpdateStatus,
  onOpenCreateModal 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filteredShipments = shipments?.filter(shipment => {
    const matchesSearch = 
      shipment.tracking_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      shipment.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      shipment.source.toLowerCase().includes(searchTerm.toLowerCase()) ||
      shipment.destination.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'ALL' || shipment.status === statusFilter;
    return matchesSearch && matchesStatus;
  }) || [];

  const isDriver = userRole === 'Driver';

  return (
    <div className="glass-card" style={{ padding: '24px' }}>
      {/* Header controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Shipment Management</h2>
          <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Real-time status lifecycle & cargo tracking</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* Search bar */}
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '10px', color: '#94a3b8' }} />
            <input
              type="text"
              className="form-input"
              placeholder="Search tracking #, customer..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ paddingLeft: '36px', height: '36px', fontSize: '0.85rem', width: '220px' }}
            />
          </div>

          {/* Status filter */}
          <select
            className="form-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ height: '36px', fontSize: '0.85rem', padding: '0 12px' }}
          >
            <option value="ALL">All Statuses</option>
            <option value="Created">Created</option>
            <option value="Assigned">Assigned</option>
            <option value="In Transit">In Transit</option>
            <option value="Delayed">Delayed</option>
            <option value="Delivered">Delivered</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          {!isDriver && (
            <button className="btn-primary" onClick={onOpenCreateModal} style={{ height: '36px', padding: '0 14px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Plus size={16} />
              <span>Create Shipment</span>
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', color: '#94a3b8' }}>
              <th style={{ padding: '12px' }}>Tracking #</th>
              <th style={{ padding: '12px' }}>Customer / Weight</th>
              <th style={{ padding: '12px' }}>Route</th>
              <th style={{ padding: '12px' }}>Delivery Window</th>
              <th style={{ padding: '12px' }}>Status</th>
              <th style={{ padding: '12px', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredShipments.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>
                  No shipments found matching criteria.
                </td>
              </tr>
            ) : (
              filteredShipments.map((s) => {
                const isDelayed = s.status === 'Delayed';
                return (
                  <tr key={s.shipment_id} style={{
                    borderBottom: '1px solid rgba(255,255,255,0.04)',
                    background: isDelayed ? 'rgba(245, 158, 11, 0.05)' : 'transparent'
                  }}>
                    <td style={{ padding: '14px 12px', fontWeight: 700, color: '#818cf8' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {s.tracking_number}
                        {isDelayed && (
                          <span style={{ color: '#fbbf24', display: 'inline-flex' }} title="Delayed Alert">
                            <AlertTriangle size={14} />
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: '14px 12px' }}>
                      <div style={{ fontWeight: 600, color: '#f8fafc' }}>{s.customer_name}</div>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{s.shipment_weight} kg</div>
                    </td>
                    <td style={{ padding: '14px 12px' }}>
                      <div>{s.source} →</div>
                      <div style={{ fontWeight: 600 }}>{s.destination}</div>
                    </td>
                    <td style={{ padding: '14px 12px', color: '#94a3b8', fontSize: '0.8rem' }}>
                      {s.expected_delivery_time ? new Date(s.expected_delivery_time).toLocaleString() : 'Unscheduled'}
                    </td>
                    <td style={{ padding: '14px 12px' }}>
                      <span className={`badge badge-${s.status.toLowerCase().replace(' ', '')}`}>
                        {s.status}
                      </span>
                    </td>
                    <td style={{ padding: '14px 12px', textAlign: 'right' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                        <button
                          onClick={() => onViewDetails(s)}
                          title="View Details & Timeline"
                          style={{ background: 'rgba(99, 102, 241, 0.15)', border: 'none', color: '#818cf8', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer' }}
                        >
                          <Eye size={14} />
                        </button>

                        {/* Status Stage Progression Button */}
                        {s.status === 'Assigned' && (
                          <button
                            onClick={() => onUpdateStatus(s.shipment_id, 'In Transit')}
                            title="Start In-Transit"
                            style={{ background: 'rgba(6, 182, 212, 0.15)', border: 'none', color: '#38bdf8', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600 }}
                          >
                            In Transit
                          </button>
                        )}
                        {(s.status === 'In Transit' || s.status === 'Delayed') && (
                          <button
                            onClick={() => onUpdateStatus(s.shipment_id, 'Delivered')}
                            title="Mark Delivered"
                            style={{ background: 'rgba(16, 185, 129, 0.15)', border: 'none', color: '#34d399', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600 }}
                          >
                            Delivered
                          </button>
                        )}

                        {!isDriver && (
                          <>
                            <button
                              onClick={() => onEditShipment(s)}
                              title="Edit Shipment"
                              style={{ background: 'rgba(255, 255, 255, 0.05)', border: 'none', color: '#cbd5e1', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer' }}
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={() => onCancelShipment(s.shipment_id)}
                              title="Cancel Shipment (Mark Cancelled)"
                              style={{ background: 'rgba(245, 158, 11, 0.15)', border: 'none', color: '#fbbf24', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer' }}
                            >
                              <XCircle size={14} />
                            </button>
                            <button
                              onClick={() => onDeleteShipment && onDeleteShipment(s.shipment_id)}
                              title="Delete Shipment Permanently"
                              style={{ background: 'rgba(239, 68, 68, 0.2)', border: '1px solid rgba(239, 68, 68, 0.4)', color: '#f87171', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer' }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ShipmentList;
