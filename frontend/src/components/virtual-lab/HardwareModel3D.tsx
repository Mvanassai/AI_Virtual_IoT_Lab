import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { HardwareSpec } from '../../types/iot';

interface HardwareModel3DProps {
  modelType: HardwareSpec['modelType'];
  selected?: boolean;
  ledActive?: boolean;
  showWifiPulse?: boolean;
}

export const HardwareModel3D: React.FC<HardwareModel3DProps> = ({
  modelType,
  selected = false,
  ledActive = true,
  showWifiPulse = false,
}) => {
  const wifiRing1 = useRef<THREE.Mesh>(null);
  const wifiRing2 = useRef<THREE.Mesh>(null);
  const ledMesh = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (showWifiPulse && wifiRing1.current && wifiRing2.current) {
      const s1 = 1 + ((t * 0.9) % 1) * 1.4;
      const s2 = 1 + (((t * 0.9 + 0.5) % 1)) * 1.4;
      wifiRing1.current.scale.set(s1, s1, 1);
      wifiRing2.current.scale.set(s2, s2, 1);
      (wifiRing1.current.material as THREE.MeshBasicMaterial).opacity =
        0.75 * (1 - ((t * 0.9) % 1));
      (wifiRing2.current.material as THREE.MeshBasicMaterial).opacity =
        0.75 * (1 - ((t * 0.9 + 0.5) % 1));
    }
    if (modelType === 'led' && ledMesh.current) {
      const blink = ledActive ? (Math.sin(t * 4) > 0 ? 1.8 : 0.25) : 0.05;
      (ledMesh.current.material as THREE.MeshStandardMaterial).emissiveIntensity = blink;
    }
  });

  const outlineRing = selected ? (
    <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[1.25, 1.38, 48]} />
      <meshBasicMaterial color="#38BDF8" transparent opacity={0.85} side={THREE.DoubleSide} />
    </mesh>
  ) : null;

  switch (modelType) {
    case 'board-uno':
    case 'board-mega': {
      const width = modelType === 'board-mega' ? 2.6 : 2.1;
      const color = modelType === 'board-mega' ? '#0284C7' : '#00979D';
      return (
        <group>
          {outlineRing}
          <mesh castShadow receiveShadow position={[0, 0.04, 0]}>
            <boxGeometry args={[width, 0.08, 1.35]} />
            <meshStandardMaterial color={color} roughness={0.45} metalness={0.15} />
          </mesh>
          {/* USB Type-B port */}
          <mesh castShadow position={[-width / 2 + 0.16, 0.18, -0.22]}>
            <boxGeometry args={[0.42, 0.24, 0.34]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.25} />
          </mesh>
          {/* DC Barrel Jack */}
          <mesh castShadow position={[-width / 2 + 0.18, 0.16, 0.38]}>
            <boxGeometry args={[0.42, 0.2, 0.26]} />
            <meshStandardMaterial color="#1E293B" roughness={0.5} />
          </mesh>
          {/* 16 MHz Crystal Oscillator */}
          <mesh position={[-0.38, 0.11, -0.05]}>
            <boxGeometry args={[0.22, 0.05, 0.1]} />
            <meshStandardMaterial color="#E2E8F0" metalness={0.85} roughness={0.2} />
          </mesh>
          {/* Reset tactile button */}
          <mesh position={[-width / 2 + 0.2, 0.11, -0.52]}>
            <cylinderGeometry args={[0.06, 0.06, 0.06, 16]} />
            <meshStandardMaterial color="#DC2626" />
          </mesh>
          {/* MCU Chip */}
          <mesh castShadow position={[0.18, 0.11, 0.05]}>
            <boxGeometry args={[0.85, 0.07, 0.28]} />
            <meshStandardMaterial color="#0F172A" roughness={0.4} />
          </mesh>
          {/* Pin Headers */}
          <mesh position={[0.1, 0.12, -0.58]}>
            <boxGeometry args={[width - 0.55, 0.12, 0.1]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
          <mesh position={[0.1, 0.12, 0.58]}>
            <boxGeometry args={[width - 0.55, 0.12, 0.1]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
          {/* ICSP 6-pin header */}
          <mesh position={[width / 2 - 0.18, 0.11, 0]}>
            <boxGeometry args={[0.14, 0.08, 0.22]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.7} />
          </mesh>
          {/* Power LED */}
          <mesh position={[0.6, 0.1, 0.1]}>
            <sphereGeometry args={[0.04, 12, 12]} />
            <meshStandardMaterial color="#16A34A" emissive="#16A34A" emissiveIntensity={1.2} />
          </mesh>
        </group>
      );
    }

    case 'board-esp32':
    case 'board-esp8266': {
      const isEsp32 = modelType === 'board-esp32';
      return (
        <group>
          {outlineRing}
          <mesh castShadow receiveShadow position={[0, 0.04, 0]}>
            <boxGeometry args={[1.7, 0.07, 0.95]} />
            <meshStandardMaterial color="#0F172A" roughness={0.5} />
          </mesh>
          {/* RF Shield Can */}
          <mesh castShadow position={[-0.35, 0.13, 0]}>
            <boxGeometry args={[0.65, 0.12, 0.62]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.22} />
          </mesh>
          {/* PCB Antenna trace */}
          <mesh position={[-0.76, 0.085, 0]}>
            <boxGeometry args={[0.18, 0.02, 0.55]} />
            <meshStandardMaterial color="#F59E0B" metalness={0.7} roughness={0.3} />
          </mesh>
          {/* Voltage regulator */}
          <mesh position={[0.32, 0.1, 0]}>
            <boxGeometry args={[0.16, 0.06, 0.2]} />
            <meshStandardMaterial color="#1E293B" />
          </mesh>
          {/* Micro USB */}
          <mesh position={[0.78, 0.1, 0]}>
            <boxGeometry args={[0.2, 0.09, 0.24]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.85} roughness={0.25} />
          </mesh>
          {/* EN & BOOT buttons */}
          <mesh position={[0.62, 0.09, -0.22]}>
            <boxGeometry args={[0.09, 0.05, 0.09]} />
            <meshStandardMaterial color="#E2E8F0" />
          </mesh>
          <mesh position={[0.62, 0.09, 0.22]}>
            <boxGeometry args={[0.09, 0.05, 0.09]} />
            <meshStandardMaterial color="#E2E8F0" />
          </mesh>
          {/* Pin Rows */}
          <mesh position={[0.05, 0.1, -0.4]}>
            <boxGeometry args={[1.35, 0.09, 0.08]} />
            <meshStandardMaterial color="#1E293B" />
          </mesh>
          <mesh position={[0.05, 0.1, 0.4]}>
            <boxGeometry args={[1.35, 0.09, 0.08]} />
            <meshStandardMaterial color="#1E293B" />
          </mesh>
          {(showWifiPulse || isEsp32) && (
            <group position={[-0.76, 0.35, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <mesh ref={wifiRing1}>
                <ringGeometry args={[0.22, 0.26, 32]} />
                <meshBasicMaterial color="#38BDF8" transparent opacity={0.55} side={THREE.DoubleSide} />
              </mesh>
              <mesh ref={wifiRing2}>
                <ringGeometry args={[0.22, 0.26, 32]} />
                <meshBasicMaterial color="#2563EB" transparent opacity={0.45} side={THREE.DoubleSide} />
              </mesh>
            </group>
          )}
        </group>
      );
    }

    case 'board-rpi':
    case 'board-pico': {
      const isPico = modelType === 'board-pico';
      return (
        <group>
          {outlineRing}
          <mesh castShadow receiveShadow position={[0, 0.04, 0]}>
            <boxGeometry args={[isPico ? 1.6 : 2.3, 0.07, isPico ? 0.72 : 1.48]} />
            <meshStandardMaterial color="#16A34A" roughness={0.45} />
          </mesh>
          <mesh castShadow position={[0, 0.11, 0]}>
            <boxGeometry args={[0.45, 0.06, 0.45]} />
            <meshStandardMaterial color="#1E293B" metalness={0.5} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.14, isPico ? -0.28 : -0.62]}>
            <boxGeometry args={[isPico ? 1.3 : 1.75, 0.14, 0.14]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
          {isPico ? (
            <>
              <mesh position={[0, 0.14, 0.28]}>
                <boxGeometry args={[1.3, 0.14, 0.08]} />
                <meshStandardMaterial color="#0F172A" />
              </mesh>
              <mesh position={[-0.72, 0.1, 0]}>
                <boxGeometry args={[0.18, 0.08, 0.22]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.85} />
              </mesh>
            </>
          ) : (
            <>
              {/* Dual USB-A stacks + Ethernet */}
              <mesh position={[0.98, 0.2, -0.35]}>
                <boxGeometry args={[0.35, 0.28, 0.42]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.2} />
              </mesh>
              <mesh position={[0.98, 0.2, 0.35]}>
                <boxGeometry args={[0.35, 0.28, 0.42]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.2} />
              </mesh>
              <mesh position={[-0.65, 0.14, 0.56]}>
                <boxGeometry args={[0.25, 0.12, 0.22]} />
                <meshStandardMaterial color="#94A3B8" metalness={0.8} />
              </mesh>
            </>
          )}
        </group>
      );
    }

    case 'breadboard':
      return (
        <group>
          {outlineRing}
          <mesh castShadow receiveShadow position={[0, 0.07, 0]}>
            <boxGeometry args={[2.2, 0.14, 1.3]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.142, 0]}>
            <boxGeometry args={[2.1, 0.01, 0.12]} />
            <meshStandardMaterial color="#CBD5E1" />
          </mesh>
          <mesh position={[0, 0.143, 0.56]}>
            <boxGeometry args={[2.0, 0.005, 0.03]} />
            <meshStandardMaterial color="#DC2626" />
          </mesh>
          <mesh position={[0, 0.143, -0.56]}>
            <boxGeometry args={[2.0, 0.005, 0.03]} />
            <meshStandardMaterial color="#2563EB" />
          </mesh>
        </group>
      );

    case 'led':
      return (
        <group>
          {outlineRing}
          <mesh position={[-0.06, 0.08, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.25, 8]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh position={[0.06, 0.08, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.22, 8]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh ref={ledMesh} position={[0, 0.28, 0]} castShadow>
            <capsuleGeometry args={[0.11, 0.12, 8, 16]} />
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#2563EB"
              emissiveIntensity={ledActive ? 1.5 : 0.1}
              transparent
              opacity={0.92}
              roughness={0.2}
            />
          </mesh>
        </group>
      );

    case 'ultrasonic':
      return (
        <group>
          {outlineRing}
          {/* Blue HC-SR04 PCB */}
          <mesh castShadow position={[0, 0.22, 0]}>
            <boxGeometry args={[1.15, 0.5, 0.07]} />
            <meshStandardMaterial color="#2563EB" roughness={0.45} />
          </mesh>
          {/* Left & Right Ultrasonic Transducers */}
          <mesh castShadow position={[-0.31, 0.22, 0.15]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.18, 0.18, 0.24, 24]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh position={[-0.31, 0.22, 0.275]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.14, 0.14, 0.02, 24]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
          <mesh castShadow position={[0.31, 0.22, 0.15]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.18, 0.18, 0.24, 24]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh position={[0.31, 0.22, 0.275]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.14, 0.14, 0.02, 24]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
          {/* 4-pin header */}
          <mesh position={[0, -0.04, 0.06]}>
            <boxGeometry args={[0.36, 0.06, 0.12]} />
            <meshStandardMaterial color="#F59E0B" metalness={0.7} />
          </mesh>
        </group>
      );

    case 'dht':
      return (
        <group>
          {outlineRing}
          {/* White DHT22 perforated housing */}
          <mesh castShadow position={[0, 0.26, 0]}>
            <boxGeometry args={[0.48, 0.56, 0.24]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.45} />
          </mesh>
          {/* Sensor grille */}
          <mesh position={[0, 0.3, 0.125]}>
            <boxGeometry args={[0.34, 0.34, 0.015]} />
            <meshStandardMaterial color="#CBD5E1" />
          </mesh>
          {/* Mounting tab */}
          <mesh position={[0, 0.58, -0.06]}>
            <boxGeometry args={[0.24, 0.1, 0.06]} />
            <meshStandardMaterial color="#F8FAFC" />
          </mesh>
          {/* Pins */}
          {[-0.12, 0, 0.12].map((x) => (
            <mesh key={x} position={[x, -0.04, 0]}>
              <boxGeometry args={[0.025, 0.14, 0.025]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.85} />
            </mesh>
          ))}
        </group>
      );

    case 'pir':
      return (
        <group>
          {outlineRing}
          {/* Green PIR PCB */}
          <mesh castShadow position={[0, 0.05, 0]}>
            <boxGeometry args={[0.85, 0.06, 0.65]} />
            <meshStandardMaterial color="#16A34A" roughness={0.5} />
          </mesh>
          {/* White Fresnel Lens Dome */}
          <mesh castShadow position={[0, 0.1, 0]}>
            <sphereGeometry args={[0.32, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.3} transparent opacity={0.92} />
          </mesh>
          {/* Potentiometers */}
          <mesh position={[-0.28, 0.01, 0.22]}>
            <boxGeometry args={[0.12, 0.06, 0.12]} />
            <meshStandardMaterial color="#F59E0B" />
          </mesh>
          <mesh position={[0.28, 0.01, 0.22]}>
            <boxGeometry args={[0.12, 0.06, 0.12]} />
            <meshStandardMaterial color="#F59E0B" />
          </mesh>
        </group>
      );

    case 'ldr':
      return (
        <group>
          {outlineRing}
          {/* Blue Sensor Module PCB */}
          <mesh castShadow position={[0, 0.04, 0]}>
            <boxGeometry args={[0.85, 0.05, 0.45]} />
            <meshStandardMaterial color="#1D4ED8" roughness={0.45} />
          </mesh>
          {/* CdS Photoresistor disc */}
          <mesh position={[-0.36, 0.12, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.11, 0.11, 0.05, 20]} />
            <meshStandardMaterial color="#F59E0B" roughness={0.35} />
          </mesh>
          {/* Blue trimmer potentiometer */}
          <mesh position={[0.05, 0.11, 0.06]}>
            <boxGeometry args={[0.18, 0.11, 0.18]} />
            <meshStandardMaterial color="#2563EB" />
          </mesh>
          {/* LM393 Comparator IC */}
          <mesh position={[0.05, 0.08, -0.1]}>
            <boxGeometry args={[0.18, 0.04, 0.12]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
        </group>
      );

    case 'mq2':
      return (
        <group>
          {outlineRing}
          {/* Red MQ-2 PCB */}
          <mesh castShadow position={[0, 0.04, 0]}>
            <boxGeometry args={[0.92, 0.06, 0.56]} />
            <meshStandardMaterial color="#DC2626" roughness={0.45} />
          </mesh>
          {/* Stainless steel mesh sensing cylinder */}
          <mesh castShadow position={[-0.12, 0.24, 0]}>
            <cylinderGeometry args={[0.21, 0.21, 0.34, 24]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.85} roughness={0.35} />
          </mesh>
          {/* Black base ring */}
          <mesh position={[-0.12, 0.09, 0]}>
            <cylinderGeometry args={[0.23, 0.23, 0.06, 24]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
          {/* Trimmer pot */}
          <mesh position={[0.28, 0.1, 0]}>
            <boxGeometry args={[0.16, 0.1, 0.16]} />
            <meshStandardMaterial color="#2563EB" />
          </mesh>
        </group>
      );

    case 'soil':
      return (
        <group>
          {outlineRing}
          {/* Black capacitive fork-blade PCB */}
          <mesh castShadow position={[0, 0.04, 0.15]}>
            <boxGeometry args={[0.52, 0.05, 1.35]} />
            <meshStandardMaterial color="#0F172A" roughness={0.5} />
          </mesh>
          {/* Gold capacitive sensing trace */}
          <mesh position={[0, 0.068, 0.35]}>
            <boxGeometry args={[0.36, 0.01, 0.78]} />
            <meshStandardMaterial color="#F59E0B" metalness={0.6} roughness={0.3} />
          </mesh>
          {/* Top electronics housing */}
          <mesh position={[0, 0.08, -0.35]}>
            <boxGeometry args={[0.42, 0.06, 0.24]} />
            <meshStandardMaterial color="#1E293B" />
          </mesh>
          {/* White JST 3-pin connector */}
          <mesh position={[0, 0.09, -0.5]}>
            <boxGeometry args={[0.24, 0.08, 0.12]} />
            <meshStandardMaterial color="#F8FAFC" />
          </mesh>
        </group>
      );

    case 'oled':
      return (
        <group>
          {outlineRing}
          <mesh castShadow position={[0, 0.06, 0]}>
            <boxGeometry args={[0.92, 0.06, 0.78]} />
            <meshStandardMaterial color="#1E40AF" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.11, 0]}>
            <boxGeometry args={[0.78, 0.04, 0.48]} />
            <meshStandardMaterial color="#020617" emissive="#38BDF8" emissiveIntensity={0.28} />
          </mesh>
        </group>
      );

    case 'lcd1602':
      return (
        <group>
          {outlineRing}
          {/* Green LCD PCB */}
          <mesh castShadow position={[0, 0.05, 0]}>
            <boxGeometry args={[1.95, 0.06, 0.92]} />
            <meshStandardMaterial color="#15803D" roughness={0.45} />
          </mesh>
          {/* Black metal bezel */}
          <mesh castShadow position={[0, 0.13, 0]}>
            <boxGeometry args={[1.75, 0.12, 0.68]} />
            <meshStandardMaterial color="#0F172A" roughness={0.4} />
          </mesh>
          {/* Blue backlit 16x2 screen */}
          <mesh position={[0, 0.195, 0]}>
            <boxGeometry args={[1.55, 0.015, 0.48]} />
            <meshStandardMaterial color="#2563EB" emissive="#38BDF8" emissiveIntensity={0.35} />
          </mesh>
        </group>
      );

    case 'servo':
      return (
        <group>
          {outlineRing}
          <mesh castShadow position={[0, 0.22, 0]}>
            <boxGeometry args={[0.68, 0.44, 0.34]} />
            <meshStandardMaterial color="#2563EB" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.28, 0]}>
            <boxGeometry args={[0.92, 0.05, 0.34]} />
            <meshStandardMaterial color="#1D4ED8" />
          </mesh>
          <mesh castShadow position={[0.15, 0.48, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 0.12, 16]} />
            <meshStandardMaterial color="#FFFFFF" />
          </mesh>
          <mesh position={[0.28, 0.53, 0]}>
            <boxGeometry args={[0.36, 0.04, 0.09]} />
            <meshStandardMaterial color="#FFFFFF" />
          </mesh>
        </group>
      );

    case 'relay':
      return (
        <group>
          {outlineRing}
          {/* Relay PCB */}
          <mesh castShadow position={[0, 0.04, 0]}>
            <boxGeometry args={[1.05, 0.06, 0.65]} />
            <meshStandardMaterial color="#1E40AF" roughness={0.45} />
          </mesh>
          {/* Blue Songle 5V Relay Cube */}
          <mesh castShadow position={[-0.1, 0.23, 0]}>
            <boxGeometry args={[0.52, 0.34, 0.42]} />
            <meshStandardMaterial color="#2563EB" roughness={0.35} />
          </mesh>
          {/* Green 3-pin Screw Terminal */}
          <mesh castShadow position={[0.36, 0.16, 0]}>
            <boxGeometry args={[0.22, 0.2, 0.48]} />
            <meshStandardMaterial color="#16A34A" />
          </mesh>
          {/* Status LED */}
          <mesh position={[-0.42, 0.09, 0.18]}>
            <sphereGeometry args={[0.035, 10, 10]} />
            <meshStandardMaterial color="#DC2626" emissive="#DC2626" emissiveIntensity={0.8} />
          </mesh>
        </group>
      );

    case 'power':
      return (
        <group>
          {outlineRing}
          {/* Black MB102 PCB */}
          <mesh castShadow position={[0, 0.04, 0]}>
            <boxGeometry args={[1.2, 0.06, 0.68]} />
            <meshStandardMaterial color="#1E293B" roughness={0.5} />
          </mesh>
          {/* DC Barrel Jack */}
          <mesh castShadow position={[-0.42, 0.16, -0.1]}>
            <boxGeometry args={[0.34, 0.2, 0.24]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
          {/* USB-A Output Port */}
          <mesh castShadow position={[0.36, 0.15, -0.05]}>
            <boxGeometry args={[0.34, 0.18, 0.32]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.85} />
          </mesh>
          {/* Power switch */}
          <mesh position={[-0.02, 0.12, 0.18]}>
            <boxGeometry args={[0.16, 0.12, 0.14]} />
            <meshStandardMaterial color="#F8FAFC" />
          </mesh>
        </group>
      );

    case 'hc05':
      return (
        <group>
          {outlineRing}
          {/* Blue HC-05 carrier PCB */}
          <mesh castShadow position={[0, 0.04, 0]}>
            <boxGeometry args={[0.95, 0.06, 0.52]} />
            <meshStandardMaterial color="#1D4ED8" roughness={0.45} />
          </mesh>
          {/* Green daughterboard with gold meander antenna */}
          <mesh position={[-0.08, 0.09, 0]}>
            <boxGeometry args={[0.68, 0.04, 0.36]} />
            <meshStandardMaterial color="#16A34A" />
          </mesh>
          <mesh position={[-0.36, 0.115, 0]}>
            <boxGeometry args={[0.12, 0.01, 0.28]} />
            <meshStandardMaterial color="#F59E0B" metalness={0.7} />
          </mesh>
        </group>
      );

    case 'buzzer':
      return (
        <group>
          {outlineRing}
          {/* Black cylindrical piezo housing */}
          <mesh castShadow position={[0, 0.16, 0]}>
            <cylinderGeometry args={[0.26, 0.26, 0.24, 24]} />
            <meshStandardMaterial color="#0F172A" roughness={0.4} />
          </mesh>
          {/* Sound hole */}
          <mesh position={[0, 0.285, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.01, 16]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.8} />
          </mesh>
        </group>
      );
  }
};
