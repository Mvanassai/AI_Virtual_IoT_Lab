import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { HardwareSpec, SensorEnvironment } from '../../types/iot';
import { GLBModelLoader } from './GLBModelLoader';
import { HardwareModel3D } from './HardwareModel3D';

interface Sensor3DModelProps {
  spec: HardwareSpec;
  selected?: boolean;
  simulationActive?: boolean;
  sensorEnv?: SensorEnvironment;
  ledActive?: boolean;
  ledColor?: string;
  lowDetail?: boolean;
}

export const Sensor3DModel: React.FC<Sensor3DModelProps> = ({
  spec,
  selected = false,
  simulationActive = false,
  sensorEnv,
  ledActive = false,
  ledColor = '#38BDF8',
  lowDetail = false,
}) => {
  const waveRef1 = useRef<THREE.Mesh>(null);
  const waveRef2 = useRef<THREE.Mesh>(null);
  const indicatorRef = useRef<THREE.Mesh>(null);
  const rgbLedRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    if (spec.id === 'led-rgb-disco' && rgbLedRef.current) {
      const mat = rgbLedRef.current.material as THREE.MeshStandardMaterial;
      if (simulationActive) {
        const hue = (t * 0.45) % 1;
        mat.color.setHSL(hue, 0.95, 0.55);
        mat.emissive.setHSL(hue, 0.95, 0.5);
        mat.emissiveIntensity = 1.8;
      } else {
        mat.color.set('#F8FAFC');
        mat.emissiveIntensity = 0.05;
      }
    }

    // HC-SR04 ultrasonic wave animation ONLY when simulationActive is true
    if (
      simulationActive &&
      (spec.id === 'hc-sr04' || spec.id === 'ultrasonic-water-level') &&
      waveRef1.current &&
      waveRef2.current
    ) {
      const distScale = Math.min(2.2, Math.max(0.5, (sensorEnv?.distanceCm ?? 42) / 60));
      const p1 = (t * 1.4) % 1;
      const p2 = (t * 1.4 + 0.5) % 1;
      waveRef1.current.position.z = 0.32 + p1 * distScale;
      waveRef1.current.scale.setScalar(0.5 + p1 * 0.9);
      (waveRef1.current.material as THREE.MeshBasicMaterial).opacity = 0.75 * (1 - p1);

      waveRef2.current.position.z = 0.32 + p2 * distScale;
      waveRef2.current.scale.setScalar(0.5 + p2 * 0.9);
      (waveRef2.current.material as THREE.MeshBasicMaterial).opacity = 0.75 * (1 - p2);
    }

    // Subtle status pulse for active simulation sensors
    if (simulationActive && indicatorRef.current) {
      const pulse = 0.8 + Math.sin(t * 5) * 0.4;
      (indicatorRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = pulse;
    }
  });

  const isUltrasonic = spec.id === 'hc-sr04' || spec.id === 'ultrasonic-water-level';
  const isPIR = spec.id === 'pir-hc-sr501';
  const isGas = spec.id === 'mq2' || spec.id === 'mq135';
  const isLDR = spec.id === 'ldr-module';
  const isDHT = spec.id === 'dht11' || spec.id === 'dht22';
  const isLED = spec.id === 'led-5mm';
  const isRgbLED = spec.id === 'led-rgb-disco';

  return (
    <group>
      {selected && (
        <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.9, 1.02, 40]} />
          <meshBasicMaterial color="#38BDF8" transparent opacity={0.85} side={THREE.DoubleSide} />
        </mesh>
      )}

      <GLBModelLoader
        modelPath={spec.modelPath}
        lowDetail={lowDetail}
        fallback={
          <HardwareModel3D
            modelType={spec.modelType as any}
            selected={selected}
            ledActive={simulationActive && ledActive}
          />
        }
      />

      {/* Simulation-State-Driven Animations */}
      {simulationActive && isUltrasonic && (
        <group>
          <mesh ref={waveRef1} position={[0, 0.3, 0.4]}>
            <ringGeometry args={[0.18, 0.22, 24]} />
            <meshBasicMaterial color="#38BDF8" transparent opacity={0.6} side={THREE.DoubleSide} />
          </mesh>
          <mesh ref={waveRef2} position={[0, 0.3, 0.4]}>
            <ringGeometry args={[0.18, 0.22, 24]} />
            <meshBasicMaterial color="#2563EB" transparent opacity={0.6} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}

      {simulationActive && isPIR && (
        <group>
          <mesh position={[0, 0.4, 0.55]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.65, 1.0, 24, 1, true]} />
            <meshBasicMaterial
              color={sensorEnv?.motionDetected ? '#DC2626' : '#16A34A'}
              transparent
              opacity={sensorEnv?.motionDetected ? 0.28 : 0.12}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh ref={indicatorRef} position={[0, 0.46, 0]}>
            <sphereGeometry args={[0.06, 12, 12]} />
            <meshStandardMaterial
              color={sensorEnv?.motionDetected ? '#DC2626' : '#16A34A'}
              emissive={sensorEnv?.motionDetected ? '#DC2626' : '#16A34A'}
              emissiveIntensity={1.2}
            />
          </mesh>
        </group>
      )}

      {simulationActive && isGas && (
        <mesh ref={indicatorRef} position={[-0.14, 0.48, 0]}>
          <sphereGeometry args={[0.07, 12, 12]} />
          <meshStandardMaterial
            color={(sensorEnv?.gasPpm ?? 320) > 800 ? '#DC2626' : '#16A34A'}
            emissive={(sensorEnv?.gasPpm ?? 320) > 800 ? '#DC2626' : '#16A34A'}
            emissiveIntensity={1.2}
          />
        </mesh>
      )}

      {simulationActive && isLDR && (
        <mesh position={[-0.38, 0.22, 0]}>
          <sphereGeometry args={[0.08, 12, 12]} />
          <meshStandardMaterial
            color="#F59E0B"
            emissive="#F59E0B"
            emissiveIntensity={Math.min(2, (sensorEnv?.lightLux ?? 450) / 400)}
          />
        </mesh>
      )}

      {simulationActive && isDHT && (
        <mesh ref={indicatorRef} position={[0, 0.52, 0.14]}>
          <sphereGeometry args={[0.04, 10, 10]} />
          <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={1.2} />
        </mesh>
      )}

      {isLED && (
        <mesh position={[0, 0.28, 0]}>
          <sphereGeometry args={[0.12, 16, 16]} />
          <meshStandardMaterial
            color={ledColor}
            emissive={ledColor}
            emissiveIntensity={simulationActive && ledActive ? 1.8 : 0.15}
            transparent
            opacity={0.78}
          />
        </mesh>
      )}

      {isRgbLED && (
        <mesh ref={rgbLedRef} position={[0, 0.28, 0]}>
          <sphereGeometry args={[0.12, 16, 16]} />
          <meshStandardMaterial
            color="#EC4899"
            emissive="#EC4899"
            emissiveIntensity={simulationActive ? 1.8 : 0.05}
            transparent
            opacity={0.82}
          />
        </mesh>
      )}
    </group>
  );
};
