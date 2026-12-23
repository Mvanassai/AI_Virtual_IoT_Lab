import React from 'react';
import { Cpu } from 'lucide-react';

interface BrandLogoProps {
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false }) => {
  return (
    <div className="d-inline-flex align-items-center gap-2">
      <div
        className="d-flex align-items-center justify-content-center rounded-3 text-white"
        style={{
          width: 36,
          height: 36,
          background: 'linear-gradient(135deg, #2563EB 0%, #38BDF8 100%)',
          boxShadow: '0 4px 12px rgba(37, 99, 235, 0.28)',
          flexShrink: 0,
        }}
      >
        <Cpu size={20} />
      </div>
      {!compact && (
        <div className="d-flex flex-column lh-1">
          <span className="fw-bold font-display" style={{ fontSize: '0.98rem', color: 'var(--iot-text)' }}>
            AI Virtual <span style={{ color: '#2563EB' }}>IoT Lab</span>
          </span>
          <span style={{ fontSize: '0.68rem', color: 'var(--iot-text-secondary)' }}>
            3D Simulation Studio
          </span>
        </div>
      )}
    </div>
  );
};
