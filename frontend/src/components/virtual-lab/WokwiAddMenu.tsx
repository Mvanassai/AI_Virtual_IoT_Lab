import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { PerspectiveCamera, View } from '@react-three/drei';
import { Plus, Search, X } from 'lucide-react';
import * as THREE from 'three';
import type { HardwareSpec } from '../../types/iot';
import { useLabStore } from '../../store/useLabStore';
import { GeneratedHardware3DModel } from './GeneratedHardware3DModel';
import { GLBModelLoader } from './GLBModelLoader';
import { HardwareModel3D } from './HardwareModel3D';

interface WokwiAddMenuProps {
  onAddComponent: (specId: string, name: string) => void;
  direction?: 'down' | 'up';
}

const CATEGORIES = [
  'All',
  'Arduino Boards',
  'ESP Boards',
  'Raspberry Pi Boards',
  'Sensors',
  'Actuators',
  'Displays',
  'Communication Modules',
  'Power Modules',
];

const AnimatedMenuPreviewMesh: React.FC<{
  item: HardwareSpec;
  hovered: boolean;
}> = ({ item, hovered }) => {
  const groupRef = useRef<THREE.Group>(null);
  const glowRef = useRef<THREE.Mesh>(null);

  const scale = useMemo(() => {
    if (
      item.category === 'Arduino Boards' ||
      item.category === 'Raspberry Pi Boards' ||
      item.id === 'lcd-1602-i2c'
    ) {
      return 0.65;
    }
    if (item.category === 'ESP Boards' || item.id === 'hc-sr04' || item.id === 'rfid-rc522') {
      return 0.85;
    }
    if (item.id === 'led-5mm' || item.id === 'led-rgb-disco' || item.id === 'pushbutton-6mm' || item.modelType === 'resistor' || item.id === 'lm35' || item.id === 'bmp280') {
      return 1.65;
    }
    return 1.15;
  }, [item]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * (hovered ? 1.8 : 0.45);
      const targetScale = scale * (hovered ? 1.12 : 1.0);
      groupRef.current.scale.lerp(
        new THREE.Vector3(targetScale, targetScale, targetScale),
        0.15
      );
      if (item.modelType === 'pushbutton' && hovered) {
        groupRef.current.position.y = -Math.abs(Math.sin(t * 6)) * 0.06;
      } else {
        groupRef.current.position.y = 0;
      }
    }

    if (glowRef.current) {
      const mat = glowRef.current.material as THREE.MeshStandardMaterial;
      if (item.id === 'led-rgb-disco') {
        const hue = (t * (hovered ? 0.9 : 0.35)) % 1;
        mat.color.setHSL(hue, 0.95, 0.55);
        mat.emissive.setHSL(hue, 0.95, 0.5);
        mat.emissiveIntensity = hovered ? 2.0 : 1.1;
      } else if (item.id === 'led-5mm') {
        mat.emissiveIntensity = hovered ? 1.9 : 0.7;
      }
    }
  });

  return (
    <group ref={groupRef} scale={scale} rotation={[0.25, -0.4, 0]}>
      {item.custom3DBlueprint ? (
        <GeneratedHardware3DModel spec={item} />
      ) : (
        <GLBModelLoader
          modelPath={item.modelPath}
          lowDetail
          fallback={<HardwareModel3D modelType={item.modelType as any} />}
        />
      )}
      {(item.id === 'led-5mm' || item.id === 'led-rgb-disco') && (
        <mesh ref={glowRef} position={[0, 0.28, 0]}>
          <sphereGeometry args={[0.125, 14, 14]} />
          <meshStandardMaterial
            color={item.id === 'led-rgb-disco' ? '#EC4899' : '#38BDF8'}
            emissive={item.id === 'led-rgb-disco' ? '#EC4899' : '#2563EB'}
            emissiveIntensity={1.0}
            transparent
            opacity={0.78}
          />
        </mesh>
      )}
    </group>
  );
};

export const WokwiAddMenu: React.FC<WokwiAddMenuProps> = ({
  onAddComponent,
  direction = 'down',
}) => {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);
  const { hardwareLibrary } = useLabStore();

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return hardwareLibrary.filter(
      (item) =>
        (category === 'All' || item.category === category) &&
        (item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q))
    );
  }, [hardwareLibrary, category, search]);

  return (
    <div className="position-relative" style={{ zIndex: 20 }}>
      {/* Wokwi-style Blue '+' Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="btn btn-iot-primary rounded-circle d-flex align-items-center justify-content-center shadow"
        style={{ width: 42, height: 42, padding: 0 }}
        title={open ? 'Close Add Component menu' : 'Add IoT Component'}
        aria-expanded={open}
        aria-label="Add IoT Component"
      >
        {open ? <X size={20} /> : <Plus size={22} />}
      </button>

      {/* Collapsible Vertical 3D Component Menu */}
      {open && (
        <div
          ref={menuContainerRef}
          className={`iot-glass-panel p-2 d-flex flex-column shadow-lg position-absolute start-0 ${
            direction === 'up' ? 'bottom-100 mb-2' : 'top-100 mt-2'
          }`}
          style={{ width: 325, maxHeight: 430, zIndex: 35 }}
        >
          {/* Single Shared WebGL Canvas for all 3D Menu Thumbnails */}
          <div
            className="position-absolute top-0 start-0 w-100 h-100"
            style={{ pointerEvents: 'none', zIndex: 2 }}
          >
            <Canvas
              eventSource={menuContainerRef as React.RefObject<HTMLElement>}
              dpr={[1, 1.5]}
              gl={{ alpha: true, antialias: true }}
            >
              <View.Port />
            </Canvas>
          </div>

          <div className="d-flex align-items-center justify-content-between mb-2 px-1" style={{ zIndex: 3 }}>
            <span className="fw-bold small">Add Component (3D)</span>
            <span className="badge bg-primary-subtle text-primary">{filtered.length}</span>
          </div>

          <div className="input-group input-group-sm mb-2" style={{ zIndex: 3 }}>
            <span className="input-group-text bg-white">
              <Search size={13} />
            </span>
            <input
              type="search"
              className="form-control"
              placeholder="Search LED, RGB disco, button, resistor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="form-select form-select-sm mb-2"
            style={{ zIndex: 3 }}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter component category"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div className="overflow-auto d-flex flex-column gap-1 pe-1" style={{ zIndex: 1 }}>
            {filtered.map((item) => {
              const isHovered = hoveredId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  draggable
                  onMouseEnter={() => setHoveredId(item.id)}
                  onMouseLeave={() => setHoveredId((prev) => (prev === item.id ? null : prev))}
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/iot-spec-id', item.id);
                    e.dataTransfer.setData('application/iot-spec-name', item.name);
                  }}
                  onClick={() => {
                    onAddComponent(item.id, item.name);
                    setOpen(false);
                  }}
                  className="btn btn-sm btn-light border text-start d-flex align-items-center justify-content-between gap-2 py-1 px-2"
                >
                  <div className="d-flex align-items-center gap-2 min-w-0">
                    {/* Interactive 3D Viewport Thumbnail */}
                    <div
                      className="rounded-2 border flex-shrink-0 overflow-hidden"
                      style={{
                        width: 54,
                        height: 44,
                        background: 'linear-gradient(135deg, #EFF6FF 0%, #FFFFFF 100%)',
                      }}
                    >
                      <View style={{ width: '100%', height: '100%' }}>
                        <PerspectiveCamera makeDefault position={[0, 1.0, 2.2]} fov={38} />
                        <ambientLight intensity={1.0} />
                        <directionalLight position={[3, 5, 4]} intensity={1.3} />
                        <AnimatedMenuPreviewMesh item={item} hovered={isHovered} />
                      </View>
                    </div>

                    <div className="min-w-0">
                      <div className="fw-semibold text-truncate small">{item.name}</div>
                      <div style={{ fontSize: '0.68rem', color: 'var(--iot-text-secondary)' }}>
                        {item.operatingVoltage} • {item.pins.length} pins
                      </div>
                    </div>
                  </div>
                  <Plus size={14} className="text-primary flex-shrink-0" />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
