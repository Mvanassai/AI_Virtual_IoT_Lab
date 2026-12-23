import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { HardwareSpec } from '../../types/iot';
import { GLBModelLoader } from './GLBModelLoader';
import { HardwareModel3D } from './HardwareModel3D';

interface Arduino3DModelProps {
  spec: HardwareSpec;
  selected?: boolean;
  lowDetail?: boolean;
  pin13LedOn?: boolean;
}

export const Arduino3DModel: React.FC<Arduino3DModelProps> = ({
  spec,
  selected = false,
  lowDetail = false,
  pin13LedOn = false,
}) => {
  const isMega = spec.id === 'arduino-mega';

  const silkscreenTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 680;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Subtle copper trace lines under soldermask
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 12; i++) {
        ctx.beginPath();
        ctx.moveTo(430 + i * 36, 70);
        ctx.lineTo(540 + i * 12, 210);
        ctx.lineTo(615, 310);
        ctx.stroke();
      }

      // White PCB border
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 4;
      ctx.strokeRect(14, 14, 996, 652);

      // Bold UNO / MEGA logo
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 72px sans-serif';
      ctx.fillText(isMega ? 'MEGA' : 'UNO', 580, 210);

      // DIGITAL PWM (~)
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('DIGITAL PWM (~)', 560, 132);

      // Top pin labels (left & right blocks)
      const topLeftPins = ['SCL', 'SDA', 'AREF', 'GND', '13', '12', '~11', '~10', '~9', '8'];
      const topRightPins = ['7', '~6', '~5', '4', '~3', '2', 'TX→1', 'RX←0'];
      ctx.font = 'bold 17px monospace';
      topLeftPins.forEach((lbl, idx) => {
        ctx.save();
        ctx.translate(310 + idx * 32, 95);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(lbl, 0, 0);
        ctx.restore();
      });
      topRightPins.forEach((lbl, idx) => {
        ctx.save();
        ctx.translate(670 + idx * 36, 95);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(lbl, 0, 0);
        ctx.restore();
      });

      // Vertical LED & resistor column labels (ON, R17, RX, TX, L)
      ctx.font = 'bold 15px monospace';
      ['ON', 'R17', 'R6', 'RX', 'R9', 'TX', 'R8', 'L', 'R16'].forEach((lbl, i) => {
        ctx.fillText(lbl, 472, 145 + i * 32);
      });

      // POWER & ANALOG IN labels
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('POWER', 495, 515);
      ctx.fillText('ANALOG IN', 735, 515);

      const powerPins = ['5V', 'RES', '3.3V', '5V', 'GND', 'GND', 'VIN'];
      const analogPins = ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'];
      ctx.font = 'bold 17px monospace';
      powerPins.forEach((lbl, idx) => {
        ctx.save();
        ctx.translate(495 + idx * 34, 580);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(lbl, 0, 0);
        ctx.restore();
      });
      analogPins.forEach((lbl, idx) => {
        ctx.save();
        ctx.translate(760 + idx * 34, 580);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(lbl, 0, 0);
        ctx.restore();
      });

      // Extra header pad grid silkscreen (RX TX 5V GND / SCL SDA 5V GND / 3.3V 3.3V GND GND)
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2;
      ctx.strokeRect(820, 405, 165, 86);
      ctx.font = 'bold 14px monospace';
      ctx.fillText('RX  TX 5V GND', 710, 425);
      ctx.fillText('SCL SDA 5V GND', 705, 452);
      ctx.fillText('3.3V 3.3V GND', 705, 480);

      // ICSP label
      ctx.font = 'bold 16px monospace';
      ctx.fillText('ISCP', 935, 255);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [isMega]);

  useEffect(() => {
    return () => {
      silkscreenTexture.dispose();
    };
  }, [silkscreenTexture]);

  return (
    <group>
      {selected && (
        <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.38, 1.5, 48]} />
          <meshBasicMaterial color="#38BDF8" transparent opacity={0.85} side={THREE.DoubleSide} />
        </mesh>
      )}

      <GLBModelLoader
        modelPath={spec.modelPath}
        lowDetail={lowDetail}
        fallback={<HardwareModel3D modelType={spec.modelType as any} selected={selected} />}
      />

      {/* Crisp PCB Silkscreen Decal */}
      <mesh position={[0, 0.077, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[isMega ? 2.58 : 2.1, 1.38]} />
        <meshBasicMaterial map={silkscreenTexture} transparent />
      </mesh>

      {/* Glowing ON power LED */}
      <mesh position={[-0.14, 0.085, -0.42]}>
        <boxGeometry args={[0.04, 0.02, 0.025]} />
        <meshStandardMaterial color="#16A34A" emissive="#16A34A" emissiveIntensity={1.6} />
      </mesh>

      {/* Code-driven Pin 13 (L) LED */}
      <mesh position={[-0.14, 0.085, 0.08]}>
        <boxGeometry args={[0.04, 0.02, 0.025]} />
        <meshStandardMaterial
          color="#F59E0B"
          emissive="#F59E0B"
          emissiveIntensity={pin13LedOn ? 2.0 : 0.05}
        />
      </mesh>
    </group>
  );
};
