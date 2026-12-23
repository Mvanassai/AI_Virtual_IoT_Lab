import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SimulationRunState } from '../../services/SensorSimulationEngine';

interface UltrasonicWaveAnimationProps {
  worldDistance: number;
  echoTimeUs: number;
  inRange: boolean;
  runState: SimulationRunState;
}

export const UltrasonicWaveAnimation: React.FC<UltrasonicWaveAnimationProps> = ({
  worldDistance,
  echoTimeUs,
  inRange,
  runState,
}) => {
  const txRefs = [useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null)];
  const rxRefs = [useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null)];
  const elapsedRef = useRef(0);

  useFrame((_, delta) => {
    if (runState !== 'running') return;
    // Speed scales inversely with echoTimeUs so closer objects reflect sooner
    const cycleDurationSec = Math.max(0.55, Math.min(2.6, echoTimeUs / 3200));
    elapsedRef.current += delta / cycleDurationSec;

    const startZ = 0.3;
    const endZ = Math.max(startZ + 0.15, worldDistance);
    const span = endZ - startZ;

    // Forward transmitted waves (TX transducer at x = -0.36)
    txRefs.forEach((ref, i) => {
      if (!ref.current) return;
      const phase = (elapsedRef.current + i * 0.33) % 1;
      // First half of cycle travels forward; if out of range, fades out
      const z = startZ + phase * span;
      ref.current.position.set(-0.36 * (1 - phase * 0.7), 0.3, z);
      ref.current.scale.setScalar(0.55 + phase * 1.15);
      const mat = ref.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.8 * (1 - phase * 0.75);
    });

    // Reflected echo waves (returning to RX transducer at x = +0.36)
    rxRefs.forEach((ref, i) => {
      if (!ref.current) return;
      if (!inRange) {
        (ref.current.material as THREE.MeshBasicMaterial).opacity = 0;
        return;
      }
      const phase = (elapsedRef.current + i * 0.5) % 1;
      const z = endZ - phase * span;
      ref.current.position.set(0.36 * phase, 0.3, z);
      ref.current.scale.setScalar(1.25 - phase * 0.65);
      const mat = ref.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.85 * (1 - phase * 0.65);
    });
  });

  if (runState === 'idle' || runState === 'stopped') {
    return null;
  }

  return (
    <group>
      {txRefs.map((ref, idx) => (
        <mesh key={`tx-${idx}`} ref={ref} position={[-0.36, 0.3, 0.35]}>
          <ringGeometry args={[0.14, 0.18, 28]} />
          <meshBasicMaterial color="#38BDF8" transparent opacity={0.75} side={THREE.DoubleSide} />
        </mesh>
      ))}

      {rxRefs.map((ref, idx) => (
        <mesh key={`rx-${idx}`} ref={ref} position={[0.36, 0.3, 0.8]}>
          <ringGeometry args={[0.14, 0.18, 28]} />
          <meshBasicMaterial color="#16A34A" transparent opacity={0.75} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
};
