import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { HardwareSpec } from '../../types/iot';
import { GLBModelLoader } from './GLBModelLoader';
import { HardwareModel3D } from './HardwareModel3D';

interface Board3DModelProps {
  spec: HardwareSpec;
  selected?: boolean;
  simulationActive?: boolean;
  lowDetail?: boolean;
}

export const Board3DModel: React.FC<Board3DModelProps> = ({
  spec,
  selected = false,
  simulationActive = false,
  lowDetail = false,
}) => {
  const wifiRing = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (simulationActive && wifiRing.current) {
      const p = (clock.getElapsedTime() * 0.9) % 1;
      wifiRing.current.scale.setScalar(1 + p * 1.4);
      (wifiRing.current.material as THREE.MeshBasicMaterial).opacity = 0.7 * (1 - p);
    }
  });

  const isESP = spec.id === 'esp32-devkit' || spec.id === 'esp8266-nodemcu';
  const isRPi = spec.id === 'raspberry-pi-4' || spec.id === 'raspberry-pi-5';
  const isPico = spec.id === 'raspberry-pi-pico' || spec.id === 'raspberry-pi-pico-w';

  const hasWifi =
    spec.id === 'esp32-devkit' ||
    spec.id === 'esp8266-nodemcu' ||
    spec.id === 'raspberry-pi-pico-w' ||
    spec.id === 'raspberry-pi-4' ||
    spec.id === 'raspberry-pi-5';

  const silkscreenTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 420;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 3;
      ctx.strokeRect(10, 10, 748, 400);

      if (isESP) {
        ctx.font = 'bold 26px sans-serif';
        ctx.fillText(spec.id === 'esp32-devkit' ? 'ESP32 DEVKIT V1' : 'NodeMCU ESP8266', 320, 215);
        ctx.font = 'bold 16px monospace';
        ctx.fillText('EN', 625, 75);
        ctx.fillText('BOOT', 618, 355);

        const topLabels = ['3V3', 'EN', 'VP', 'VN', 'D34', 'D35', 'D32', 'D33', 'D25', 'D26', 'D27', 'D14', 'D12', 'GND', 'VIN'];
        const botLabels = ['D23', 'D22', 'TX0', 'RX0', 'D21', 'D19', 'D18', 'D5', 'TX2', 'RX2', 'D4', 'D2', 'D15', 'GND', '3V3'];
        ctx.font = 'bold 13px monospace';
        topLabels.forEach((l, i) => {
          ctx.save();
          ctx.translate(152 + i * 38, 65);
          ctx.rotate(-Math.PI / 2);
          ctx.fillText(l, 0, 0);
          ctx.restore();
        });
        botLabels.forEach((l, i) => {
          ctx.save();
          ctx.translate(152 + i * 38, 395);
          ctx.rotate(-Math.PI / 2);
          ctx.fillText(l, 0, 0);
          ctx.restore();
        });
      } else if (isRPi) {
        ctx.font = 'bold 28px sans-serif';
        ctx.fillText(spec.id === 'raspberry-pi-5' ? 'Raspberry Pi 5' : 'Raspberry Pi 4 Model B', 120, 215);
        ctx.font = 'bold 16px monospace';
        ctx.fillText('GPIO 40-PIN', 120, 95);
        ctx.fillText('USB-C   HDMI0   HDMI1', 120, 390);
      } else if (isPico) {
        ctx.font = 'bold 24px sans-serif';
        ctx.fillText(spec.id === 'raspberry-pi-pico-w' ? 'Raspberry Pi Pico W' : 'Raspberry Pi Pico', 220, 215);
        ctx.font = 'bold 15px monospace';
        ctx.fillText('BOOTSEL', 175, 115);
        ctx.fillText('GP0..GP15', 140, 52);
        ctx.fillText('VBUS VSYS GND GP16..GP28', 140, 388);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [spec.id, isESP, isRPi, isPico]);

  useEffect(() => {
    return () => {
      silkscreenTexture.dispose();
    };
  }, [silkscreenTexture]);

  const decalSize: [number, number] = isRPi
    ? [2.22, 1.42]
    : isPico
    ? [1.56, 0.68]
    : [1.7, 0.92];

  const decalY = isPico ? 0.062 : 0.072;

  return (
    <group>
      {selected && (
        <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.35, 1.48, 48]} />
          <meshBasicMaterial color="#38BDF8" transparent opacity={0.85} side={THREE.DoubleSide} />
        </mesh>
      )}

      <GLBModelLoader
        modelPath={spec.modelPath}
        lowDetail={lowDetail}
        fallback={<HardwareModel3D modelType={spec.modelType as any} selected={selected} />}
      />

      {/* True-to-life PCB Silkscreen Markings */}
      <mesh position={[0, decalY, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={decalSize} />
        <meshBasicMaterial map={silkscreenTexture} transparent />
      </mesh>

      {simulationActive && hasWifi && (
        <mesh ref={wifiRing} position={[-0.65, 0.35, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.2, 0.25, 28]} />
          <meshBasicMaterial color="#38BDF8" transparent opacity={0.5} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
};
