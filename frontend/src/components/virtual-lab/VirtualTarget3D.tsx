import React, { useState } from 'react';
import { Html } from '@react-three/drei';

interface VirtualTarget3DProps {
  worldDistance: number;
  distanceCm: number;
  inRange: boolean;
  onChangeDistanceCm: (nextCm: number) => void;
}

export const VirtualTarget3D: React.FC<VirtualTarget3DProps> = ({
  worldDistance,
  distanceCm,
  inRange,
  onChangeDistanceCm,
}) => {
  const [dragging, setDragging] = useState(false);
  const [hovered, setHovered] = useState(false);

  return (
    <group position={[0, 0, worldDistance]}>
      {/* Base stand */}
      <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.72, 0.06, 0.42]} />
        <meshStandardMaterial color="#334155" roughness={0.5} />
      </mesh>

      {/* Target Reflective Obstacle Block */}
      <mesh
        position={[0, 0.34, 0]}
        castShadow
        receiveShadow
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setHovered(false);
        }}
        onPointerDown={(e) => {
          e.stopPropagation();
          setDragging(true);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerMove={(e) => {
          if (!dragging) return;
          e.stopPropagation();
          // Map pointer Z back to cm (35 cm per world unit)
          const approxCm = Math.round(Math.max(2, Math.min(420, e.point.z * 35 + 15)));
          onChangeDistanceCm(approxCm);
        }}
      >
        <boxGeometry args={[0.58, 0.56, 0.24]} />
        <meshStandardMaterial
          color={dragging ? '#38BDF8' : inRange ? '#2563EB' : '#DC2626'}
          roughness={0.35}
          metalness={0.15}
        />
      </mesh>

      {(hovered || dragging) && (
        <Html position={[0, 0.78, 0]} center distanceFactor={8}>
          <div
            className="px-2 py-1 rounded shadow-sm fw-semibold"
            style={{
              fontSize: '0.68rem',
              background: inRange ? 'rgba(15, 23, 42, 0.88)' : '#DC2626',
              color: '#FFFFFF',
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
            }}
          >
            Target Object ({distanceCm} cm)
          </div>
        </Html>
      )}
    </group>
  );
};
