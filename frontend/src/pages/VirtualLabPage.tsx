import React, { useEffect, useMemo, useRef, useState } from 'react';
import Editor from '@monaco-editor/react';
import {
  Activity,
  Cable,
  Code2,
  ImagePlus,
  Maximize2,
  Play,
  Redo2,
  Square,
  Terminal,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  computeUltrasonicTelemetry,
  detectShortCircuits,
  parseArduinoSketchBehavior,
  validateCircuitAgainstCode,
} from '../services/SensorSimulationEngine';
import { analyzeComponentImageRequest } from '../services/apiClient';
import { useLabStore } from '../store/useLabStore';
import type { BoardModel, HardwareSpec } from '../types/iot';
import { VirtualLabCanvas3D } from '../components/virtual-lab/VirtualLabCanvas3D';
import { WokwiAddMenu } from '../components/virtual-lab/WokwiAddMenu';
import { ComponentContextMenu } from '../components/virtual-lab/ComponentContextMenu';
import { ComponentDocsModal } from '../components/virtual-lab/ComponentDocsModal';
import { UploadComponentFallbackModal } from '../components/virtual-lab/UploadComponentFallbackModal';

const COLOR_PALETTE = [
  { name: 'Red', value: '#DC2626' },
  { name: 'Black', value: '#0F172A' },
  { name: 'Yellow', value: '#EAB308' },
  { name: 'Green', value: '#16A34A' },
  { name: 'Blue', value: '#2563EB' },
  { name: 'Cyan', value: '#06B6D4' },
  { name: 'Purple', value: '#8B5CF6' },
  { name: 'Orange', value: '#F97316' },
];

const LED_PALETTE = [
  { name: 'Blue', value: '#38BDF8' },
  { name: 'Red', value: '#EF4444' },
  { name: 'Green', value: '#22C55E' },
  { name: 'Yellow', value: '#FACC15' },
  { name: 'Purple', value: '#A855F7' },
  { name: 'White', value: '#F8FAFC' },
];

const QUICK_SKETCHES: { label: string; code: string }[] = [
  {
    label: 'LED Blink (D13)',
    code: `// Blink LED on Digital Pin 13
const int LED_PIN = 13;

void setup() {
  Serial.begin(9600);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  Serial.println("LED ON");
  delay(800);
  digitalWrite(LED_PIN, LOW);
  Serial.println("LED OFF");
  delay(800);
}`,
  },
  {
    label: 'HC-SR04 Ultrasonic',
    code: `// HC-SR04 Distance Measurement
const int TRIG_PIN = 9;
const int ECHO_PIN = 10;

void setup() {
  Serial.begin(9600);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
}

void loop() {
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  long duration = pulseIn(ECHO_PIN, HIGH);
  float distance = (duration * 0.0343) / 2.0;
  Serial.print("Distance: ");
  Serial.println(distance);
  delay(500);
}`,
  },
];

export const VirtualLabPage: React.FC = () => {
  const workspaceRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [docsOpen, setDocsOpen] = useState(false);
  const [analyzingImage, setAnalyzingImage] = useState(false);
  const [visionNotice, setVisionNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [fallbackUpload, setFallbackUpload] = useState<{
    dataUrl: string;
    base64: string;
    mimeType: string;
    error: string;
  } | null>(null);
  const [serialLines, setSerialLines] = useState<string[]>([
    '[Arduino IDE Terminal] Ready. Click "Start Simulation" to execute sketch logic on the 3D model.',
  ]);

  const {
    components,
    wires,
    hardwareLibrary,
    upsertHardwareSpec,
    selectedInstanceId,
    selectedWireId,
    selectComponent,
    selectWire,
    updateWireColor,
    updateComponentColor,
    rotateComponent,
    duplicateComponent,
    removeComponent,
    removeWire,
    pendingWireStart,
    cancelPendingWire,
    history,
    redoStack,
    simRunState,
    sensorEnv,
    selectedBoard,
    setSelectedBoard,
    activeCode,
    setActiveCode,
    theme,
    addComponentToLab,
    undoLab,
    redoLab,
    resetLab,
    startSimulation,
    stopSimulation,
    updateSensorEnv,
  } = useLabStore();

  const telemetry = useMemo(
    () => computeUltrasonicTelemetry(sensorEnv.distanceCm),
    [sensorEnv.distanceCm]
  );

  const sketchBehavior = useMemo(
    () => parseArduinoSketchBehavior(activeCode),
    [activeCode]
  );

  const lastShortSignatureRef = useRef<string>('');

  // Continuous short-circuit monitoring across all component pins & nets
  useEffect(() => {
    const report = detectShortCircuits(components, wires);
    if (!report.hasShortCircuit) {
      lastShortSignatureRef.current = '';
      return;
    }

    const sig = report.warnings.join('|');
    if (simRunState === 'running') {
      stopSimulation();
    }
    if (sig !== lastShortSignatureRef.current) {
      lastShortSignatureRef.current = sig;
      setSerialLines((prev) => [
        ...prev.slice(-16),
        ...report.warnings,
        '[HALTED] Simulation halted immediately due to Short Circuit Detected.',
      ]);
    }
  }, [components, wires, simRunState, stopSimulation]);

  useEffect(() => {
    if (simRunState !== 'running') return;
    const intervalMs = sketchBehavior.usesUltrasonic ? 650 : sketchBehavior.blinkIntervalMs;
    let toggle = true;
    const timer = setInterval(() => {
      if (sketchBehavior.usesUltrasonic) {
        const line = telemetry.inRange
          ? `[${sketchBehavior.serialBaud}] HC-SR04 -> Distance: ${telemetry.measuredDistanceCm} cm (Echo: ${telemetry.echoTimeUs} µs)`
          : `[${sketchBehavior.serialBaud}] HC-SR04 -> ${telemetry.detectionStatus}`;
        setSerialLines((prev) => [...prev.slice(-24), line]);
      } else if (sketchBehavior.hasBlinkLoop) {
        const stateText = toggle ? 'HIGH (LED ON)' : 'LOW (LED OFF)';
        toggle = !toggle;
        setSerialLines((prev) => [
          ...prev.slice(-24),
          `[${sketchBehavior.serialBaud}] digitalWrite(D13, ${stateText})`,
        ]);
      }
    }, intervalMs);
    return () => clearInterval(timer);
  }, [simRunState, sketchBehavior, telemetry]);

  const selectedComp = useMemo(
    () => components.find((c) => c.instanceId === selectedInstanceId) || null,
    [components, selectedInstanceId]
  );
  const selectedSpec = useMemo(
    () => (selectedComp ? hardwareLibrary.find((s) => s.id === selectedComp.specId) || null : null),
    [selectedComp, hardwareLibrary]
  );
  const selectedWire = useMemo(
    () => wires.find((w) => w.id === selectedWireId) || null,
    [wires, selectedWireId]
  );

  const showUltrasonicTelemetry =
    selectedSpec?.id === 'hc-sr04' || selectedSpec?.id === 'ultrasonic-water-level';
  const isSelectedLed = selectedSpec?.id === 'led-5mm';

  // Wire usage statistics grouped by color
  const wireStats = useMemo(() => {
    const counts = new Map<string, number>();
    wires.forEach((w) => {
      counts.set(w.color, (counts.get(w.color) || 0) + 1);
    });
    return Array.from(counts.entries());
  }, [wires]);

  const handleStartWithValidation = () => {
    const result = validateCircuitAgainstCode(activeCode, components, wires);
    if (!result.valid) {
      stopSimulation();
      setSerialLines((prev) => [
        ...prev.slice(-16),
        ...result.errors,
        `[HALTED] Simulation aborted (${result.errors.length} wiring error${
          result.errors.length > 1 ? 's' : ''
        }). Fix connections and try again.`,
      ]);
      return;
    }

    setSerialLines((prev) => [
      ...prev.slice(-18),
      `[OK] Circuit validation passed (${result.verifiedCount} wires verified). Simulation running...`,
    ]);
    startSimulation();
  };

  const applyAnalyzedComponent = (rawSpec: HardwareSpec) => {
    const { replaced, spec } = upsertHardwareSpec(rawSpec);
    if (!replaced) {
      addComponentToLab(spec.id, spec.name);
    }
    const msg = replaced
      ? `Replaced "${spec.name}" in library with 3D model (${spec.pins.length} pins).`
      : `Added "${spec.name}" (${spec.pins.length} pins) to 3D library & workbench.`;
    setVisionNotice({ ok: true, text: msg });
    setSerialLines((prev) => [...prev.slice(-18), `[OK] ${msg}`]);
    setFallbackUpload(null);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setAnalyzingImage(true);
    setVisionNotice(null);

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      const mimeType = file.type || 'image/jpeg';
      const res = await analyzeComponentImageRequest(base64, mimeType, {
        fileName: file.name,
      });
      setAnalyzingImage(false);

      if (!res.ok || !res.data) {
        const msg = res.error || 'Primary Vision model unavailable.';
        setFallbackUpload({
          dataUrl,
          base64,
          mimeType,
          error: msg,
        });
        setSerialLines((prev) => [
          ...prev.slice(-18),
          `[WIRING ERROR] Vision API failed (${msg}). Opened fallback configuration overlay.`,
        ]);
        return;
      }

      applyAnalyzedComponent(res.data);
    };
    reader.readAsDataURL(file);
  };

  const handleFullscreen = () => {
    if (!workspaceRef.current) return;
    if (!document.fullscreenElement) {
      workspaceRef.current.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  };

  return (
    <div ref={workspaceRef} className="d-flex flex-column gap-2">
      {/* Top Simulation Bar + '+' & Wire Statistics Directly Below Start Simulation */}
      <div className="iot-card p-2 d-flex flex-column gap-2">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <button
              type="button"
              disabled={simRunState === 'running'}
              onClick={handleStartWithValidation}
              className="btn btn-sm btn-iot-primary d-inline-flex align-items-center gap-1"
            >
              <Play size={14} /> Start Simulation
            </button>
            <button
              type="button"
              disabled={simRunState !== 'running'}
              onClick={stopSimulation}
              className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1"
            >
              <Square size={14} /> Stop Simulation
            </button>
          </div>

          <div className="d-flex align-items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="d-none"
              onChange={handleImageUpload}
            />
            <button
              type="button"
              disabled={analyzingImage}
              onClick={() => fileInputRef.current?.click()}
              className="btn btn-sm btn-iot-outline d-inline-flex align-items-center gap-1"
              title="Upload photo of a sensor or board to convert to 3D model"
            >
              <ImagePlus size={15} />
              <span>{analyzingImage ? 'Analyzing Photo...' : 'Upload 3D Photo'}</span>
            </button>

            <button
              type="button"
              onClick={handleFullscreen}
              className="btn btn-sm btn-iot-outline d-inline-flex align-items-center gap-1"
              title="Full Screen"
            >
              <Maximize2 size={15} />
            </button>
          </div>
        </div>

        {visionNotice && (
          <div
            className={`alert py-1 px-2 mb-0 small d-flex align-items-center justify-content-between ${
              visionNotice.ok ? 'alert-success' : 'alert-danger'
            }`}
          >
            <span>{visionNotice.text}</span>
            <button
              type="button"
              className="btn-close btn-sm"
              onClick={() => setVisionNotice(null)}
              aria-label="Close notice"
            />
          </div>
        )}

        {/* '+' Add Component & Wires (Left) + Undo / Redo / Reset Workspace (Right, below Full Screen) */}
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-1 border-top">
          <div className="d-flex flex-wrap align-items-center gap-3">
            <WokwiAddMenu onAddComponent={addComponentToLab} direction="down" />

            <div className="d-flex flex-wrap align-items-center gap-2 small">
              <span className="d-inline-flex align-items-center gap-1 fw-semibold text-secondary">
                <Cable size={15} className="text-primary" />
                Wires: <strong style={{ color: 'var(--iot-text)' }}>{wires.length}</strong>
              </span>
              {wireStats.map(([color, count]) => (
                <span
                  key={color}
                  className="d-inline-flex align-items-center gap-1 px-2 py-0 rounded-pill border"
                  style={{ background: 'var(--iot-bg)', fontSize: '0.74rem' }}
                >
                  <span
                    className="rounded-circle d-inline-block"
                    style={{ width: 9, height: 9, background: color }}
                  />
                  <span>{count}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="d-flex align-items-center gap-1">
            <button
              type="button"
              disabled={history.length === 0}
              onClick={undoLab}
              className="btn btn-sm btn-iot-outline d-inline-flex align-items-center gap-1"
            >
              <Undo2 size={15} /> Undo
            </button>
            <button
              type="button"
              disabled={redoStack.length === 0}
              onClick={redoLab}
              className="btn btn-sm btn-iot-outline d-inline-flex align-items-center gap-1"
            >
              <Redo2 size={15} /> Redo
            </button>
            <button
              type="button"
              onClick={resetLab}
              className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
            >
              Reset Workspace
            </button>
          </div>
        </div>
      </div>

      {/* Main 2-Column Workspace: 3D Lab (Left/Center) + Arduino IDE (Right) */}
      <div className="row g-2">
        <div className="col-lg-7 d-flex flex-column gap-2">
          {/* 3D Canvas */}
          <div
            className="iot-card overflow-hidden position-relative"
            style={{ height: 530, background: 'linear-gradient(180deg, #F8FAFC 0%, #EFF6FF 100%)' }}
          >
            {/* Wiring Status Pill */}
            {pendingWireStart && (
              <div
                className="position-absolute top-0 start-0 m-2 px-2 py-1 rounded-3 small iot-glass-panel d-flex align-items-center gap-2"
                style={{ zIndex: 20, fontSize: '0.74rem' }}
              >
                <span className="text-primary fw-semibold">
                  Wiring from {pendingWireStart.pinId} → Click destination pin
                </span>
                <button
                  type="button"
                  className="btn btn-sm btn-link text-danger p-0"
                  onClick={cancelPendingWire}
                >
                  Cancel
                </button>
              </div>
            )}

            {/* Wire Color Picker Palette (no numeric labels) */}
            {selectedWire && (
              <div
                className="position-absolute top-0 end-0 m-2 iot-glass-panel px-2 py-1 d-flex align-items-center gap-2 shadow"
                style={{ zIndex: 25 }}
              >
                <span className="small fw-semibold">Wire Color</span>
                <div className="d-flex align-items-center gap-1">
                  {COLOR_PALETTE.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => updateWireColor(selectedWire.id, c.value)}
                      className="rounded-circle border"
                      style={{
                        width: 18,
                        height: 18,
                        background: c.value,
                        outline:
                          selectedWire.color === c.value ? '2px solid #2563EB' : 'none',
                        outlineOffset: 1,
                      }}
                      title={c.name}
                      aria-label={`Set wire color ${c.name}`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-light border-0 p-1"
                  onClick={() => removeWire(selectedWire.id)}
                  title="Delete wire"
                >
                  <Trash2 size={14} className="text-danger" />
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-light border-0 p-1"
                  onClick={() => selectWire(null)}
                  title="Close"
                >
                  <X size={14} />
                </button>
              </div>
            )}

            {/* Object Selection Context Menu + LED Color Menu */}
            {selectedComp && (
              <div
                className="position-absolute top-0 end-0 m-2 d-flex flex-column align-items-end gap-1"
                style={{ zIndex: 25 }}
              >
                <ComponentContextMenu
                  component={selectedComp}
                  onRotate={() => rotateComponent(selectedComp.instanceId, Math.PI / 2)}
                  onDuplicate={() => duplicateComponent(selectedComp.instanceId)}
                  onInfo={() => setDocsOpen(true)}
                  onDelete={() => removeComponent(selectedComp.instanceId)}
                  onClose={() => selectComponent(null)}
                />

                {isSelectedLed && (
                  <div className="iot-glass-panel px-2 py-1 d-inline-flex align-items-center gap-2 shadow-sm">
                    <span className="small fw-semibold">LED Color</span>
                    <div className="d-flex align-items-center gap-1">
                      {LED_PALETTE.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          onClick={() => updateComponentColor(selectedComp.instanceId, c.value)}
                          className="rounded-circle border"
                          style={{
                            width: 18,
                            height: 18,
                            background: c.value,
                            outline:
                              (selectedComp.ledColor || '#38BDF8') === c.value
                                ? '2px solid #2563EB'
                                : 'none',
                            outlineOffset: 1,
                          }}
                          title={c.name}
                          aria-label={`Set LED color ${c.name}`}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <VirtualLabCanvas3D
              cameraView="default"
              resetCameraSignal={0}
            />
          </div>

          {/* HC-SR04 Telemetry (Hidden by default; shown ONLY when HC-SR04 is actively selected) */}
          {showUltrasonicTelemetry && (
            <div className="iot-card p-3">
              <div className="row g-2 align-items-center">
                <div className="col-md-5">
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <Activity size={15} className="text-primary" />
                    <span className="fw-bold small">{telemetry.sensorName}</span>
                  </div>
                  <label className="form-label small mb-0 d-flex justify-content-between">
                    <span>Target Distance:</span>
                    <strong>{sensorEnv.distanceCm} cm</strong>
                  </label>
                  <input
                    type="range"
                    className="form-range"
                    min={1}
                    max={420}
                    value={sensorEnv.distanceCm}
                    onChange={(e) => updateSensorEnv({ distanceCm: parseInt(e.target.value, 10) })}
                  />
                </div>

                <div className="col-md-7">
                  <div className="row g-2 text-center small">
                    <div className="col-4">
                      <div className="p-2 rounded border" style={{ background: 'var(--iot-bg)' }}>
                        <div className="text-secondary">Distance</div>
                        <div className="fw-bold text-primary">
                          {telemetry.inRange ? `${telemetry.measuredDistanceCm} cm` : '—'}
                        </div>
                      </div>
                    </div>
                    <div className="col-4">
                      <div className="p-2 rounded border" style={{ background: 'var(--iot-bg)' }}>
                        <div className="text-secondary">Echo Time</div>
                        <div className="fw-bold">{telemetry.echoTimeUs} µs</div>
                      </div>
                    </div>
                    <div className="col-4">
                      <div className="p-2 rounded border" style={{ background: 'var(--iot-bg)' }}>
                        <div className="text-secondary">Status</div>
                        <div
                          className={`fw-bold ${
                            telemetry.inRange ? 'text-success' : 'text-danger'
                          }`}
                        >
                          {telemetry.detectionStatus}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Panel: Integrated Arduino IDE + Arduino IDE Terminal */}
        <div className="col-lg-5">
          <div className="iot-card p-3 h-100 d-flex flex-column gap-2">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pb-2 border-bottom">
              <div className="d-flex align-items-center gap-2">
                <Code2 size={18} className="text-primary" />
                <span className="fw-bold small">Arduino IDE</span>
              </div>

              <div className="d-flex flex-wrap align-items-center gap-1">
                <select
                  className="form-select form-select-sm"
                  style={{ width: 135 }}
                  value={selectedBoard}
                  onChange={(e) => setSelectedBoard(e.target.value as BoardModel)}
                  aria-label="Board"
                >
                  <option value="Arduino Uno">Arduino Uno</option>
                  <option value="Arduino Mega">Arduino Mega</option>
                  <option value="ESP32">ESP32</option>
                  <option value="ESP8266">ESP8266</option>
                </select>

                <div className="dropdown">
                  <button
                    type="button"
                    className="btn btn-sm btn-iot-outline dropdown-toggle"
                    data-bs-toggle="dropdown"
                  >
                    Examples
                  </button>
                  <ul className="dropdown-menu dropdown-menu-end">
                    {QUICK_SKETCHES.map((sk) => (
                      <li key={sk.label}>
                        <button
                          type="button"
                          className="dropdown-item small"
                          onClick={() => setActiveCode(sk.code)}
                        >
                          {sk.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="border rounded overflow-hidden flex-grow-1" style={{ minHeight: 390 }}>
              <Editor
                height="100%"
                language="cpp"
                theme={theme === 'dark' ? 'vs-dark' : 'light'}
                value={activeCode}
                onChange={(val) => setActiveCode(val || '')}
                options={{
                  minimap: { enabled: false },
                  fontSize: 13,
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                }}
              />
            </div>

            {/* Arduino IDE Terminal */}
            <div>
              <div className="d-flex align-items-center justify-content-between mb-1">
                <span className="small fw-semibold d-flex align-items-center gap-1">
                  <Terminal size={14} className="text-primary" /> Arduino IDE Terminal (
                  {sketchBehavior.serialBaud} baud)
                </span>
                <button
                  type="button"
                  className="btn btn-sm btn-link p-0 small text-secondary"
                  onClick={() => setSerialLines([])}
                >
                  Clear
                </button>
              </div>
              <div
                className="p-2 rounded font-monospace small overflow-auto"
                style={{ height: 135, background: '#0F172A', color: '#E2E8F0', fontSize: '0.74rem' }}
              >
                {serialLines.length === 0 ? (
                  <div className="text-secondary">Terminal cleared.</div>
                ) : (
                  serialLines.map((line, i) => {
                    const isErr =
                      line.includes('[WIRING ERROR]') ||
                      line.includes('[HALTED]') ||
                      line.includes('Short Circuit Detected');
                    const isOk = line.includes('[OK]');
                    return (
                      <div
                        key={i}
                        style={{
                          color: isErr ? '#F87171' : isOk ? '#4ADE80' : '#E2E8F0',
                          fontWeight: isErr ? 600 : 400,
                        }}
                      >
                        {line}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Component Documentation Modal */}
      {docsOpen && selectedSpec && (
        <ComponentDocsModal
          spec={selectedSpec}
          onClose={() => setDocsOpen(false)}
          onLoadSnippet={(code) => setActiveCode(code)}
        />
      )}

      {/* Automatic Fallback & Manual 3D Configuration Overlay on Vision API Error */}
      {fallbackUpload && (
        <UploadComponentFallbackModal
          imageDataUrl={fallbackUpload.dataUrl}
          imageBase64={fallbackUpload.base64}
          mimeType={fallbackUpload.mimeType}
          errorMessage={fallbackUpload.error}
          onClose={() => setFallbackUpload(null)}
          onSuccess={applyAnalyzedComponent}
        />
      )}
    </div>
  );
};
