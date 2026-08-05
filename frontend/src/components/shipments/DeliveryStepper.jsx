import React from 'react';
import { CheckCircle2, Clock, Truck, PackageCheck, AlertTriangle } from 'lucide-react';

const steps = [
  { key: 'Created', label: 'Created', icon: Clock },
  { key: 'Assigned', label: 'Assigned', icon: PackageCheck },
  { key: 'In Transit', label: 'In Transit', icon: Truck },
  { key: 'Delivered', label: 'Delivered', icon: CheckCircle2 }
];

const DeliveryStepper = ({ currentStatus }) => {
  const isDelayed = currentStatus === 'Delayed';
  const isCancelled = currentStatus === 'Cancelled';

  const getStepStatus = (stepKey, index) => {
    if (isCancelled) return 'cancelled';
    const statusOrder = ['Created', 'Assigned', 'In Transit', 'Delivered'];
    const currentIndex = statusOrder.indexOf(currentStatus === 'Delayed' ? 'In Transit' : currentStatus);
    
    if (currentIndex > index) return 'completed';
    if (currentIndex === index) return isDelayed ? 'delayed' : 'active';
    return 'pending';
  };

  return (
    <div style={{ width: '100%', padding: '16px 0' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative' }}>
        {/* Background Connector Bar */}
        <div style={{
          position: 'absolute',
          top: '20px',
          left: '30px',
          right: '30px',
          height: '3px',
          background: 'rgba(255, 255, 255, 0.1)',
          zIndex: 0
        }} />

        {steps.map((step, index) => {
          const stepStatus = getStepStatus(step.key, index);
          const Icon = step.icon;

          let badgeBg = 'rgba(30, 41, 59, 0.9)';
          let badgeBorder = '#334155';
          let iconColor = '#64748b';
          let textColor = '#64748b';

          if (stepStatus === 'completed') {
            badgeBg = 'rgba(16, 185, 129, 0.2)';
            badgeBorder = '#10b981';
            iconColor = '#34d399';
            textColor = '#f8fafc';
          } else if (stepStatus === 'active') {
            badgeBg = 'linear-gradient(135deg, #6366f1, #06b6d4)';
            badgeBorder = '#6366f1';
            iconColor = '#ffffff';
            textColor = '#38bdf8';
          } else if (stepStatus === 'delayed') {
            badgeBg = 'rgba(245, 158, 11, 0.2)';
            badgeBorder = '#f59e0b';
            iconColor = '#fbbf24';
            textColor = '#fbbf24';
          }

          return (
            <div key={step.key} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 1, position: 'relative' }}>
              <div style={{
                width: '42px',
                height: '42px',
                borderRadius: '50%',
                background: badgeBg,
                border: `2px solid ${badgeBorder}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: stepStatus === 'active' ? '0 0 16px rgba(99, 102, 241, 0.5)' : 'none',
                transition: 'all 0.3s ease'
              }}>
                <Icon size={20} color={iconColor} />
              </div>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, marginTop: '8px', color: textColor }}>
                {step.label}
              </span>
            </div>
          );
        })}
      </div>

      {isDelayed && (
        <div style={{
          marginTop: '16px',
          background: 'rgba(245, 158, 11, 0.15)',
          border: '1px solid rgba(245, 158, 11, 0.3)',
          color: '#fbbf24',
          padding: '8px 14px',
          borderRadius: '8px',
          fontSize: '0.8rem',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <AlertTriangle size={16} />
          <span>Alert: Shipment is approaching or past its expected delivery time window.</span>
        </div>
      )}
    </div>
  );
};

export default DeliveryStepper;
