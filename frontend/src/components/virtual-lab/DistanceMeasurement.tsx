import React, { useState } from 'react';
import { Html, Line } from '@react-three/drei';
import * as THREE from 'three';

interface DistanceMeasurementProps {
  worldDistance: number;
  distanceCm: number;
  echoTimeUs: number;
  inRange: boolean;
}

export const DistanceMeasurement: React.FC<DistanceMeasurementProps> = ({
  worldDistance,
  distanceCm,
  echoTimeUs,
  inRange,
}) => {
  const [hovered, setHovered] = useState(false);
  const startZ = 0.3;
  const endZ = Math.max(startZ + 0.15, worldDistance - 0.12);
  const midZ = (startZ + endZ) / 2;

  const linePoints = [
    new THREE.Vector3(0, 0.04, startZ),
    new THREE.Vector3(0, 0.04, endZ),
  ];

  const color = inRange ? '#2563EB' : '#DC2626';

  return (
    <group
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setHovered(false);
      }}
    >
      <Line points={linePoints} color={color} lineWidth={2} dashed dashSize={0.1} gapSize={0.05} />
      {hovered && (
        <Html position={[0, 0.12, midZ]} center distanceFactor={8}>
          <div
            className="px-2 py-0 rounded-pill fw-bold"
            style={{
              fontSize: '0.66rem',
              background: 'rgba(255,255,255,0.94)',
              color,
              border: `1px solid ${color}`,
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
            }}
          >
            {inRange ? `${distanceCm} cm • ${echoTimeUs} µs` : 'OUT OF RANGE (>400 cm)'}
          </div>
        </Html>
      )}
    </group>
  );
};
