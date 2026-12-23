import React, { useState } from 'react';
import { Html } from '@react-three/drei';
import type { PinDefinition } from '../../types/iot';

interface PinSelector3DProps {
  pins: PinDefinition[];
  selectedPinId?: string | null;
  pendingPinId?: string | null;
  showLabels?: boolean;
  onSelectPin?: (pin: PinDefinition) => void;
}

export const PinSelector3D: React.FC<PinSelector3DProps> = ({
  pins,
  selectedPinId,
  pendingPinId,
  showLabels = false,
  onSelectPin,
}) => {
  const [hoveredPinId, setHoveredPinId] = useState<string | null>(null);

  return (
    <group>
      {pins.map((pin) => {
        const isSelected = selectedPinId === pin.id;
        const isPending = pendingPinId === pin.id;
        const isHovered = hoveredPinId === pin.id;
        const active = isSelected || isPending || isHovered;
        const size = pins.length > 12 ? 0.038 : 0.055;
        const hitboxSize = pins.length > 12 ? 0.064 : 0.09;

        return (
          <group key={pin.id} position={pin.offset}>
            {/* True-to-life metallic pin contact pad */}
            <mesh>
              <boxGeometry args={[size, 0.025, size]} />
              <meshStandardMaterial
                color={active ? '#38BDF8' : '#D4AF37'}
                metalness={active ? 0.2 : 0.85}
                roughness={active ? 0.25 : 0.22}
                emissive={active ? '#38BDF8' : '#000000'}
                emissiveIntensity={active ? 1.4 : 0}
              />
            </mesh>

            {/* Dedicated Interactive 3D Hitbox bound to this physical pin */}
            <mesh
              position={[0, 0.02, 0]}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredPinId(pin.id);
                document.body.style.cursor = 'crosshair';
              }}
              onPointerOut={(e) => {
                e.stopPropagation();
                setHoveredPinId((prev) => (prev === pin.id ? null : prev));
                document.body.style.cursor = 'auto';
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectPin?.(pin);
              }}
            >
              <boxGeometry args={[hitboxSize, 0.08, hitboxSize]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>

            {(isHovered || isPending || (showLabels && isSelected)) && (
              <Html position={[0, 0.13, 0]} center distanceFactor={6}>
                <div
                  className="px-2 py-1 rounded fw-semibold shadow-sm"
                  style={{
                    fontSize: '0.62rem',
                    background: 'rgba(15, 23, 42, 0.92)',
                    color: '#FFFFFF',
                    border: '1px solid #38BDF8',
                    whiteSpace: 'nowrap',
                    pointerEvents: 'none',
                  }}
                >
                  <span style={{ color: '#38BDF8' }}>{pin.label}</span>
                  <span className="ms-1 fw-normal" style={{ opacity: 0.88 }}>
                    • {pin.purpose}
                  </span>
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
};
