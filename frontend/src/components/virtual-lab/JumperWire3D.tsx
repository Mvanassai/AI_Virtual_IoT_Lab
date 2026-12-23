import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';

interface JumperWire3DProps {
  start: [number, number, number];
  end: [number, number, number];
  color: string;
  highlighted?: boolean;
  validated?: boolean;
  onSelect?: () => void;
  onDelete?: () => void;
}

export const JumperWire3D: React.FC<JumperWire3DProps> = ({
  start,
  end,
  color,
  highlighted = false,
  validated = true,
  onSelect,
  onDelete,
}) => {
  const [hovered, setHovered] = useState(false);
  const effectiveColor = !validated ? '#DC2626' : color;
  const active = highlighted || hovered;

  const tubeGeometry = useMemo(() => {
    const p1 = new THREE.Vector3(...start);
    const p2 = new THREE.Vector3(...end);
    const dist = p1.distanceTo(p2);
    const arcHeight = Math.min(1.35, Math.max(0.35, dist * 0.32));

    const c1 = new THREE.Vector3(p1.x, p1.y + arcHeight, p1.z);
    const c2 = new THREE.Vector3(p2.x, p2.y + arcHeight, p2.z);
    const curve = new THREE.CubicBezierCurve3(p1, c1, c2, p2);
    return new THREE.TubeGeometry(curve, 28, active ? 0.028 : 0.022, 10, false);
  }, [start, end, active]);

  useEffect(() => {
    return () => {
      tubeGeometry.dispose();
    };
  }, [tubeGeometry]);

  return (
    <group>
      {/* Physical 3D insulated wire */}
      <mesh
        geometry={tubeGeometry}
        castShadow
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
        onClick={(e) => {
          e.stopPropagation();
          onSelect?.();
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          onDelete?.();
        }}
      >
        <meshStandardMaterial
          color={effectiveColor}
          roughness={0.35}
          metalness={0.08}
          emissive={active ? effectiveColor : '#000000'}
          emissiveIntensity={active ? 0.45 : 0}
        />
      </mesh>

      {/* Male-to-male DuPont black plastic connector housings & gold tips */}
      {[start, end].map((pos, idx) => (
        <group key={idx} position={pos}>
          <mesh position={[0, 0.07, 0]} castShadow>
            <boxGeometry args={[0.065, 0.14, 0.065]} />
            <meshStandardMaterial color="#0F172A" roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.01, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.08, 8]} />
            <meshStandardMaterial color="#F59E0B" metalness={0.85} roughness={0.2} />
          </mesh>
        </group>
      ))}
    </group>
  );
};
