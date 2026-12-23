import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Grid, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  computeUltrasonicTelemetry,
  parseArduinoSketchBehavior,
} from '../../services/SensorSimulationEngine';
import { useLabStore } from '../../store/useLabStore';
import { Arduino3DModel } from './Arduino3DModel';
import { Board3DModel } from './Board3DModel';
import { DistanceMeasurement } from './DistanceMeasurement';
import { GeneratedHardware3DModel } from './GeneratedHardware3DModel';
import { HC_SR04_3DModel } from './HC_SR04_3DModel';
import { JumperWire3D } from './JumperWire3D';
import { PinSelector3D } from './PinSelector3D';
import { Sensor3DModel } from './Sensor3DModel';
import { UltrasonicWaveAnimation } from './UltrasonicWaveAnimation';
import { VirtualTarget3D } from './VirtualTarget3D';

export type LabCameraView = 'default' | 'front' | 'top' | 'side';

const LAB_CAMERA_PRESETS: Record<LabCameraView, [number, number, number]> = {
  default: [0.3, 3.6, 5.2],
  front: [0.2, 1.3, 5.6],
  top: [0.2, 6.0, 0.01],
  side: [5.8, 1.9, 0.2],
};

interface VirtualLabCanvas3DProps {
  cameraView: LabCameraView;
  resetCameraSignal: number;
}

const ANTI_GRAVITY_ELEVATION = 0.26;

function hashInstancePhase(id: string): number {
  let sum = 0;
  for (let i = 0; i < id.length; i += 1) {
    sum += id.charCodeAt(i) * (i + 1);
  }
  return (sum % 360) * (Math.PI / 180);
}

const AntiGravityBody: React.FC<{
  instanceId: string;
  position: [number, number, number];
  rotationY: number;
  isDragging: boolean;
  onPointerDown: (e: any) => void;
  onClick: (e: any) => void;
  onDoubleClick: (e: any) => void;
  children: React.ReactNode;
}> = ({
  instanceId,
  position,
  rotationY,
  isDragging,
  onPointerDown,
  onClick,
  onDoubleClick,
  children,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const phase = useMemo(() => hashInstancePhase(instanceId), [instanceId]);

  useFrame(({ clock }, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const t = clock.getElapsedTime();
    const bob = isDragging ? 0.14 : Math.sin(t * 1.35 + phase) * 0.035;
    const targetY = position[1] + ANTI_GRAVITY_ELEVATION + bob;
    const targetTiltX = isDragging ? 0 : Math.sin(t * 0.9 + phase) * 0.014;
    const targetTiltZ = isDragging ? 0 : Math.cos(t * 1.1 + phase * 1.3) * 0.014;

    group.position.x = position[0];
    group.position.z = position[2];
    group.position.y = THREE.MathUtils.damp(group.position.y, targetY, 6, delta);
    group.rotation.x = THREE.MathUtils.damp(group.rotation.x, targetTiltX, 6, delta);
    group.rotation.y = rotationY;
    group.rotation.z = THREE.MathUtils.damp(group.rotation.z, targetTiltZ, 6, delta);
  });

  return (
    <group
      ref={groupRef}
      position={[position[0], position[1] + ANTI_GRAVITY_ELEVATION, position[2]]}
      rotation={[0, rotationY, 0]}
      onPointerDown={onPointerDown}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
    >
      {children}
    </group>
  );
};

function getWorldPinPosition(
  compPos: [number, number, number],
  rotationY: number,
  pinOffset: [number, number, number]
): [number, number, number] {
  const cos = Math.cos(rotationY);
  const sin = Math.sin(rotationY);
  const rx = pinOffset[0] * cos + pinOffset[2] * sin;
  const rz = -pinOffset[0] * sin + pinOffset[2] * cos;
  return [compPos[0] + rx, compPos[1] + pinOffset[1], compPos[2] + rz];
}

const CameraRig: React.FC<{
  cameraView: LabCameraView;
  resetCameraSignal: number;
  enabled: boolean;
}> = ({ cameraView, resetCameraSignal, enabled }) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  useEffect(() => {
    const pos = LAB_CAMERA_PRESETS[cameraView];
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.lookAt(0.2, 0.15, 0.1);
    controlsRef.current?.update();
  }, [cameraView, resetCameraSignal, camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={enabled}
      enableDamping
      dampingFactor={0.08}
      enableRotate
      enableZoom
      enablePan
      screenSpacePanning
      mouseButtons={{
        LEFT: THREE.MOUSE.PAN,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.ROTATE,
      }}
      zoomSpeed={1.15}
      minDistance={0.22}
      maxDistance={15}
      minPolarAngle={0}
      maxPolarAngle={Math.PI}
    />
  );
};

const LabSceneContent: React.FC<{
  cameraView: LabCameraView;
  resetCameraSignal: number;
}> = ({ cameraView, resetCameraSignal }) => {
  const {
    components,
    wires,
    hardwareLibrary,
    selectedWireId,
    pendingWireStart,
    cancelPendingWire,
    simRunState,
    activeCode,
    sensorEnv,
    updateSensorEnv,
    selectComponent,
    selectWire,
    moveComponent,
    removeComponent,
    removeWire,
    startOrCompleteWire,
  } = useLabStore();

  const [sketchLedOn, setSketchLedOn] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const dragOffset = useRef<THREE.Vector3>(new THREE.Vector3());

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        cancelPendingWire();
        setDraggingId(null);
      }
    };
    const onPointerUpGlobal = () => setDraggingId(null);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerup', onPointerUpGlobal);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerup', onPointerUpGlobal);
    };
  }, [cancelPendingWire]);

  const telemetry = useMemo(
    () => computeUltrasonicTelemetry(sensorEnv.distanceCm),
    [sensorEnv.distanceCm]
  );

  const sketchBehavior = useMemo(
    () => parseArduinoSketchBehavior(activeCode),
    [activeCode]
  );

  useEffect(() => {
    if (simRunState !== 'running') {
      if (simRunState === 'idle' || simRunState === 'stopped') {
        setSketchLedOn(false);
      }
      return;
    }

    if (sketchBehavior.ledAlwaysOn) {
      setSketchLedOn(true);
      return;
    }
    if (sketchBehavior.ledAlwaysOff) {
      setSketchLedOn(false);
      return;
    }
    if (sketchBehavior.hasBlinkLoop) {
      setSketchLedOn(true);
      const timer = setInterval(() => {
        setSketchLedOn((prev) => !prev);
      }, sketchBehavior.blinkIntervalMs);
      return () => clearInterval(timer);
    }
  }, [simRunState, sketchBehavior]);

  const worldDistance = Math.min(3.8, Math.max(0.45, sensorEnv.distanceCm / 42));

  const wireVisuals = useMemo(() => {
    return wires
      .map((wire) => {
        const fromComp = components.find((c) => c.instanceId === wire.fromInstanceId);
        const toComp = components.find((c) => c.instanceId === wire.toInstanceId);
        if (!fromComp || !toComp) return null;

        const fromSpec = hardwareLibrary.find((s) => s.id === fromComp.specId);
        const toSpec = hardwareLibrary.find((s) => s.id === toComp.specId);
        const fromPin = fromSpec?.pins.find((p) => p.id === wire.fromPinId);
        const toPin = toSpec?.pins.find((p) => p.id === wire.toPinId);

        const p1 = getWorldPinPosition(
          [fromComp.position[0], fromComp.position[1] + ANTI_GRAVITY_ELEVATION, fromComp.position[2]],
          fromComp.rotationY,
          fromPin?.offset ?? [0, 0.15, 0]
        );
        const p2 = getWorldPinPosition(
          [toComp.position[0], toComp.position[1] + ANTI_GRAVITY_ELEVATION, toComp.position[2]],
          toComp.rotationY,
          toPin?.offset ?? [0, 0.15, 0]
        );

        const isShort =
          (fromPin?.type === 'power' && toPin?.type === 'ground') ||
          (fromPin?.type === 'ground' && toPin?.type === 'power');

        return {
          id: wire.id,
          start: p1,
          end: p2,
          color: wire.color,
          isHighlighted: wire.id === selectedWireId,
          validated: !isShort,
        };
      })
      .filter(Boolean) as {
      id: string;
      start: [number, number, number];
      end: [number, number, number];
      color: string;
      isHighlighted: boolean;
      validated: boolean;
    }[];
  }, [wires, components, selectedWireId]);

  return (
    <>
      <ambientLight intensity={0.85} />
      <directionalLight position={[6, 10, 6]} intensity={1.3} castShadow={!isMobile} />
      <pointLight position={[-5, 4, -4]} intensity={0.45} color="#38BDF8" />

      {/* Drag-and-Drop XZ Workbench Plane (prevents accidental 3D rotation) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.01, 0]}
        receiveShadow
        onPointerMove={(e) => {
          if (!draggingId) return;
          e.stopPropagation();
          const current = components.find((c) => c.instanceId === draggingId);
          if (!current) return;
          const nextX = Math.round((e.point.x - dragOffset.current.x) * 4) / 4;
          const nextZ = Math.round((e.point.z - dragOffset.current.z) * 4) / 4;
          moveComponent(draggingId, [nextX, current.position[1], nextZ]);
        }}
        onPointerUp={() => setDraggingId(null)}
        onClick={(e) => {
          e.stopPropagation();
          selectComponent(null);
          selectWire(null);
        }}
      >
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#F8FAFC" transparent opacity={0.22} />
      </mesh>

      <Grid
        args={[20, 20]}
        cellSize={0.5}
        cellThickness={0.6}
        cellColor="#CBD5E1"
        sectionSize={2}
        sectionThickness={1}
        sectionColor="#93C5FD"
        fadeDistance={18}
        position={[0, 0, 0]}
      />

      {components.map((comp) => {
        const spec = hardwareLibrary.find((s) => s.id === comp.specId);
        if (!spec) return null;

        const isArduino = spec.id === 'arduino-uno' || spec.id === 'arduino-mega';
        const isHCSR04 = spec.id === 'hc-sr04' || spec.id === 'ultrasonic-water-level';
        const isBoard =
          spec.category === 'Arduino Boards' ||
          spec.category === 'ESP Boards' ||
          spec.category === 'Raspberry Pi Boards';

        return (
          <AntiGravityBody
            key={comp.instanceId}
            instanceId={comp.instanceId}
            position={comp.position}
            rotationY={comp.rotationY}
            isDragging={draggingId === comp.instanceId}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.stopPropagation();
              selectComponent(comp.instanceId);
              dragOffset.current.set(
                e.point.x - comp.position[0],
                0,
                e.point.z - comp.position[2]
              );
              setDraggingId(comp.instanceId);
            }}
            onClick={(e) => {
              e.stopPropagation();
              selectComponent(comp.instanceId);
            }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              removeComponent(comp.instanceId);
            }}
          >
            {spec.custom3DBlueprint ? (
              <GeneratedHardware3DModel spec={spec} />
            ) : isArduino ? (
              <Arduino3DModel
                spec={spec}
                selected={false}
                lowDetail={isMobile}
                pin13LedOn={sketchLedOn}
              />
            ) : isHCSR04 ? (
              <>
                <HC_SR04_3DModel spec={spec} selected={false} lowDetail={isMobile} />
                <UltrasonicWaveAnimation
                  worldDistance={worldDistance}
                  echoTimeUs={telemetry.echoTimeUs}
                  inRange={telemetry.inRange}
                  runState={simRunState}
                />
                <VirtualTarget3D
                  worldDistance={worldDistance}
                  distanceCm={telemetry.measuredDistanceCm}
                  inRange={telemetry.inRange}
                  onChangeDistanceCm={(nextCm) => updateSensorEnv({ distanceCm: nextCm })}
                />
                <DistanceMeasurement
                  worldDistance={worldDistance}
                  distanceCm={telemetry.measuredDistanceCm}
                  echoTimeUs={telemetry.echoTimeUs}
                  inRange={telemetry.inRange}
                />
              </>
            ) : isBoard ? (
              <Board3DModel
                spec={spec}
                selected={false}
                simulationActive={simRunState === 'running'}
                lowDetail={isMobile}
              />
            ) : (
              <Sensor3DModel
                spec={spec}
                selected={false}
                simulationActive={simRunState === 'running'}
                sensorEnv={sensorEnv}
                ledActive={sketchLedOn}
                ledColor={comp.ledColor}
                lowDetail={isMobile}
              />
            )}

            {/* Hover-only physical pins for manual pin-to-pin wiring */}
            <PinSelector3D
              pins={spec.pins}
              pendingPinId={
                pendingWireStart?.instanceId === comp.instanceId
                  ? pendingWireStart.pinId
                  : null
              }
              showLabels={false}
              onSelectPin={(pin) => {
                startOrCompleteWire(comp.instanceId, pin.id);
              }}
            />
          </AntiGravityBody>
        );
      })}

      {/* Realistic 3D TubeGeometry Jumper Wires */}
      {wireVisuals.map((wire) => (
        <JumperWire3D
          key={wire.id}
          start={wire.start}
          end={wire.end}
          color={wire.color}
          highlighted={wire.isHighlighted}
          validated={wire.validated}
          onSelect={() => selectWire(wire.id)}
          onDelete={() => removeWire(wire.id)}
        />
      ))}

      <ContactShadows position={[0, -0.005, 0]} opacity={0.25} scale={16} blur={2} />
      <CameraRig
        cameraView={cameraView}
        resetCameraSignal={resetCameraSignal}
        enabled={!draggingId}
      />
    </>
  );
};

export const VirtualLabCanvas3D: React.FC<VirtualLabCanvas3DProps> = ({
  cameraView,
  resetCameraSignal,
}) => {
  const { addComponentToLab } = useLabStore();
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const specId = e.dataTransfer.getData('application/iot-spec-id');
    const name = e.dataTransfer.getData('application/iot-spec-name');
    if (specId && name) {
      addComponentToLab(specId, name);
    }
  };

  return (
    <div
      className="w-100 h-100 position-relative"
      style={{ minHeight: 500 }}
      onContextMenu={(e) => e.preventDefault()}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
    >
      <Canvas
        shadows={!isMobile}
        dpr={isMobile ? [1, 1.5] : [1, 2]}
        gl={{ antialias: true }}
        camera={{ position: [0.3, 3.6, 5.2], fov: 44, near: 0.05 }}
      >
        <LabSceneContent cameraView={cameraView} resetCameraSignal={resetCameraSignal} />
      </Canvas>
    </div>
  );
};
