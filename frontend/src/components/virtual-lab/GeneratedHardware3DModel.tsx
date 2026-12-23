import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { HardwareSpec } from '../../types/iot';

interface GeneratedHardware3DModelProps {
  spec: HardwareSpec;
}

export const GeneratedHardware3DModel: React.FC<GeneratedHardware3DModelProps> = ({ spec }) => {
  const bp = spec.custom3DBlueprint ?? {
    pcbColor: spec.color || '#003D99',
    shapeType: 'module',
  };

  const isBoard = bp.shapeType === 'board';
  const w = isBoard ? 2.0 : 1.1;
  const d = isBoard ? 1.3 : 0.65;

  const silkscreenTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 4;
      ctx.strokeRect(12, 12, 744, 456);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(spec.name.slice(0, 26), 384, 245);

      ctx.font = 'bold 16px monospace';
      ctx.fillText(spec.protocol, 384, 280);

      // Print pin labels along headers
      ctx.font = 'bold 15px monospace';
      const half = Math.ceil(spec.pins.length / 2);
      spec.pins.forEach((p, idx) => {
        const isTop = isBoard && idx < half;
        const colIdx = isBoard ? (isTop ? idx : idx - half) : idx;
        const rowCount = isBoard ? (isTop ? half : spec.pins.length - half) : spec.pins.length;
        const x = rowCount > 1 ? 100 + (colIdx / (rowCount - 1)) * 568 : 384;
        const y = isTop ? 68 : 445;
        ctx.fillText(p.label.slice(0, 6), x, y);
      });
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [spec.name, spec.protocol, spec.pins, isBoard]);

  useEffect(() => {
    return () => {
      silkscreenTexture.dispose();
    };
  }, [silkscreenTexture]);

  return (
    <group>
      {/* Main PCB */}
      <mesh castShadow receiveShadow position={[0, 0.04, 0]}>
        <boxGeometry args={[w, 0.08, d]} />
        <meshStandardMaterial color={bp.pcbColor} roughness={0.4} metalness={0.14} />
      </mesh>

      {/* Silkscreen Decal */}
      <mesh position={[0, 0.082, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w - 0.06, d - 0.06]} />
        <meshBasicMaterial map={silkscreenTexture} transparent />
      </mesh>

      {/* Microcontroller / Sensor IC */}
      <mesh castShadow position={[0, 0.1, 0]}>
        <boxGeometry args={[isBoard ? 0.34 : 0.2, 0.05, isBoard ? 0.34 : 0.2]} />
        <meshStandardMaterial color="#111827" roughness={0.4} />
      </mesh>

      {/* Pin Header Housings */}
      {isBoard && (
        <mesh position={[0, 0.13, -d / 2 + 0.09]}>
          <boxGeometry args={[w - 0.28, 0.11, 0.09]} />
          <meshStandardMaterial color="#111827" roughness={0.5} />
        </mesh>
      )}
      <mesh position={[0, isBoard ? 0.13 : 0.1, d / 2 - 0.08]}>
        <boxGeometry args={[w - 0.28, isBoard ? 0.11 : 0.07, 0.09]} />
        <meshStandardMaterial color="#111827" roughness={0.5} />
      </mesh>

      {/* Optional USB Port */}
      {bp.hasUsbPort && (
        <mesh castShadow position={[-w / 2 + 0.1, 0.17, 0]}>
          <boxGeometry args={[0.36, 0.18, 0.3]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.2} />
        </mesh>
      )}

      {/* Optional RF Shield Can */}
      {bp.hasShieldCan && (
        <mesh castShadow position={[-w / 4, 0.13, 0]}>
          <boxGeometry args={[0.52, 0.11, 0.5]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.22} />
        </mesh>
      )}

      {/* Optional Dual Ultrasonic Transducers */}
      {bp.hasDualTransducers && (
        <>
          <mesh castShadow position={[-0.28, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.16, 0.16, 0.22, 24]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh castShadow position={[0.28, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.16, 0.16, 0.22, 24]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.22} />
          </mesh>
        </>
      )}

      {/* Optional PIR Fresnel Dome */}
      {bp.hasDome && (
        <mesh castShadow position={[0, 0.08, 0]}>
          <sphereGeometry args={[0.28, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.28} transparent opacity={0.92} />
        </mesh>
      )}

      {/* Corner Gold Mounting Holes */}
      {[
        [-w / 2 + 0.1, -d / 2 + 0.1],
        [w / 2 - 0.1, -d / 2 + 0.1],
        [-w / 2 + 0.1, d / 2 - 0.1],
        [w / 2 - 0.1, d / 2 - 0.1],
      ].map(([hx, hz], i) => (
        <mesh key={i} position={[hx, 0.042, hz]}>
          <cylinderGeometry args={[0.04, 0.04, 0.085, 14]} />
          <meshStandardMaterial color="#F59E0B" metalness={0.85} roughness={0.25} />
        </mesh>
      ))}
    </group>
  );
};
