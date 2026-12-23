import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { HardwareSpec } from '../../types/iot';
import { GLBModelLoader } from './GLBModelLoader';
import { HardwareModel3D } from './HardwareModel3D';

interface HC_SR04_3DModelProps {
  spec: HardwareSpec;
  selected?: boolean;
  lowDetail?: boolean;
}

export const HC_SR04_3DModel: React.FC<HC_SR04_3DModelProps> = ({
  spec,
  selected = false,
  lowDetail = false,
}) => {
  const labelTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 228;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, 512, 228);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HC-SR04', 256, 190);

      ctx.font = 'bold 20px monospace';
      ctx.fillText('VCC   TRIG   ECHO   GND', 256, 218);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      labelTexture.dispose();
    };
  }, [labelTexture]);

  return (
    <group>
      {selected && (
        <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.92, 1.04, 40]} />
          <meshBasicMaterial color="#38BDF8" transparent opacity={0.85} side={THREE.DoubleSide} />
        </mesh>
      )}

      <GLBModelLoader
        modelPath={spec.modelPath}
        lowDetail={lowDetail}
        fallback={<HardwareModel3D modelType="ultrasonic" selected={selected} />}
      />

      {/* Front PCB Silkscreen Labels (HC-SR04, VCC TRIG ECHO GND) */}
      <mesh position={[0, 0.3, 0.032]}>
        <planeGeometry args={[1.32, 0.58]} />
        <meshBasicMaterial map={labelTexture} transparent />
      </mesh>
    </group>
  );
};
