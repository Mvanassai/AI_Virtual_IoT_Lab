import React, { useState } from 'react';
import { AlertTriangle, Cpu, RefreshCw, Sliders, X } from 'lucide-react';
import type { HardwareCategory, HardwareSpec, PinDefinition } from '../../types/iot';
import {
  analyzeComponentImageRequest,
  buildHardwareSpecFromBlueprint,
} from '../../services/apiClient';

interface UploadComponentFallbackModalProps {
  imageDataUrl: string;
  imageBase64: string;
  mimeType: string;
  errorMessage: string;
  onClose: () => void;
  onSuccess: (spec: HardwareSpec) => void;
}

const CATEGORIES: HardwareCategory[] = [
  'Sensors',
  'Arduino Boards',
  'ESP Boards',
  'Raspberry Pi Boards',
  'Actuators',
  'Displays',
  'Communication Modules',
  'Power Modules',
];

const PCB_COLORS = [
  { label: 'Royal Blue', value: '#003D99' },
  { label: 'Teal', value: '#00878F' },
  { label: 'Matte Black', value: '#0F172A' },
  { label: 'Green', value: '#15803D' },
  { label: 'Red', value: '#DC2626' },
  { label: 'Purple', value: '#7C3AED' },
];

const MANUAL_PRESETS = [
  {
    label: 'ESP32 DevKit',
    name: 'ESP32 DevKit V1',
    category: 'ESP Boards' as HardwareCategory,
    shape: 'board' as const,
    color: '#0F172A',
    voltage: '3.3V (5V USB)',
    protocol: 'Wi-Fi, BLE, I2C, SPI',
    pins: '3V3, GND, GPIO2, GPIO4, GPIO34',
    usb: true,
    shield: true,
  },
  {
    label: 'Arduino Uno',
    name: 'Arduino Uno R3',
    category: 'Arduino Boards' as HardwareCategory,
    shape: 'board' as const,
    color: '#003D99',
    voltage: '5V DC',
    protocol: 'UART, I2C, SPI',
    pins: '5V, GND, D13, D9, D2, A0',
    usb: true,
    shield: false,
  },
  {
    label: 'HC-SR04',
    name: 'HC-SR04 Ultrasonic Sensor',
    category: 'Sensors' as HardwareCategory,
    shape: 'sensor' as const,
    color: '#003D99',
    voltage: '5V DC',
    protocol: 'Digital Trigger / Echo',
    pins: 'VCC, TRIG, ECHO, GND',
    usb: false,
    shield: false,
  },
  {
    label: 'DHT22',
    name: 'DHT22 Temp & Humidity',
    category: 'Sensors' as HardwareCategory,
    shape: 'sensor' as const,
    color: '#00878F',
    voltage: '3.3V – 5V DC',
    protocol: 'Single-Wire Digital',
    pins: 'VCC, DATA, NC, GND',
    usb: false,
    shield: false,
  },
];

export const UploadComponentFallbackModal: React.FC<UploadComponentFallbackModalProps> = ({
  imageDataUrl,
  imageBase64,
  mimeType,
  errorMessage,
  onClose,
  onSuccess,
}) => {
  const [tab, setTab] = useState<'manual' | 'secondary'>('manual');
  const [retryError, setRetryError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);

  // Secondary Vision API state
  const [secondaryProvider, setSecondaryProvider] = useState<'openai' | 'opencode' | 'custom'>('openai');
  const [customEndpoint, setCustomEndpoint] = useState('https://api.openai.com/v1/chat/completions');
  const [customApiKey, setCustomApiKey] = useState('');
  const [customModel, setCustomModel] = useState('gpt-4o-mini');

  // Manual 3D Builder state
  const [name, setName] = useState('Custom IoT Module');
  const [category, setCategory] = useState<HardwareCategory>('Sensors');
  const [shapeType, setShapeType] = useState<'board' | 'sensor' | 'module'>('sensor');
  const [pcbColor, setPcbColor] = useState('#003D99');
  const [voltage, setVoltage] = useState('5V DC');
  const [protocol, setProtocol] = useState('Digital / I2C');
  const [pinsInput, setPinsInput] = useState('VCC, GND, SDA, SCL');
  const [hasUsbPort, setHasUsbPort] = useState(false);
  const [hasShieldCan, setHasShieldCan] = useState(false);
  const [hasDualTransducers, setHasDualTransducers] = useState(false);
  const [hasDome, setHasDome] = useState(false);

  const inferPinType = (label: string): PinDefinition['type'] => {
    const u = label.trim().toUpperCase();
    if (u.includes('VCC') || u.includes('5V') || u.includes('3V3') || u.includes('VIN') || u === '+') return 'power';
    if (u.includes('GND') || u === '-') return 'ground';
    if (u.includes('SDA') || u.includes('SCL')) return 'i2c';
    if (u.includes('TX') || u.includes('RX')) return 'uart';
    if (u.includes('SCK') || u.includes('MOSI') || u.includes('MISO') || u === 'SS') return 'spi';
    if (u.startsWith('A') || u.includes('AO')) return 'analog';
    return 'digital';
  };

  const handleManualGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPins = pinsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((label) => ({
        label,
        type: inferPinType(label),
        purpose: `${label} terminal`,
        voltage,
      }));

    const spec = buildHardwareSpecFromBlueprint({
      name: name.trim() || 'Custom IoT Module',
      category,
      shortDescription: `User-configured 3D ${shapeType} (${parsedPins.length} pins).`,
      operatingVoltage: voltage,
      protocol,
      pcbColor,
      shapeType,
      hasUsbPort,
      hasShieldCan,
      hasDualTransducers,
      hasDome,
      pins: parsedPins,
      sourceLabel: 'Manual 3D Configuration',
    });

    onSuccess(spec);
  };

  const handleSecondaryRetry = async (e: React.FormEvent) => {
    e.preventDefault();
    setRetryError(null);
    setRetrying(true);
    const res = await analyzeComponentImageRequest(imageBase64, mimeType, {
      provider: secondaryProvider,
      customEndpoint: secondaryProvider === 'custom' ? customEndpoint : undefined,
      customApiKey: secondaryProvider === 'custom' ? customApiKey : undefined,
      customModel: secondaryProvider === 'custom' ? customModel : undefined,
    });
    setRetrying(false);

    if (!res.ok || !res.data) {
      setRetryError(res.error || 'Secondary Vision API also failed.');
      return;
    }
    onSuccess(res.data);
  };

  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
      style={{ zIndex: 1065, background: 'rgba(15, 23, 42, 0.6)' }}
      onClick={onClose}
    >
      <div
        className="iot-card p-4 w-100 overflow-auto"
        style={{ maxWidth: 760, maxHeight: '92vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="d-flex align-items-start justify-content-between gap-2 pb-2 mb-3 border-bottom">
          <div className="d-flex align-items-center gap-2">
            <AlertTriangle size={20} className="text-warning flex-shrink-0" />
            <div>
              <h2 className="h5 fw-bold mb-0">Vision Model Unavailable — Fallback Configuration</h2>
              <div className="small text-secondary">
                Primary vision analysis returned an error. Configure the 3D model manually or route
                via a secondary API endpoint.
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-light border"
            onClick={onClose}
            aria-label="Close fallback modal"
          >
            <X size={16} />
          </button>
        </div>

        <div className="alert alert-warning py-2 small mb-3">
          <strong>API Error:</strong> {errorMessage}
        </div>

        <div className="row g-3">
          {/* Uploaded Photo Preview */}
          <div className="col-md-4">
            <div className="p-2 rounded border text-center" style={{ background: 'var(--iot-bg)' }}>
              <img
                src={imageDataUrl}
                alt="Uploaded hardware"
                className="img-fluid rounded mb-2"
                style={{ maxHeight: 190, objectFit: 'contain' }}
              />
              <div className="small text-secondary">Uploaded Reference Photo</div>
            </div>
          </div>

          {/* Tabs: Manual Config vs Secondary API */}
          <div className="col-md-8">
            <div className="d-flex gap-2 mb-3">
              <button
                type="button"
                onClick={() => setTab('manual')}
                className={`btn btn-sm d-inline-flex align-items-center gap-1 ${
                  tab === 'manual' ? 'btn-iot-primary' : 'btn-iot-outline'
                }`}
              >
                <Sliders size={14} /> Manual 3D Config
              </button>
              <button
                type="button"
                onClick={() => setTab('secondary')}
                className={`btn btn-sm d-inline-flex align-items-center gap-1 ${
                  tab === 'secondary' ? 'btn-iot-primary' : 'btn-iot-outline'
                }`}
              >
                <RefreshCw size={14} /> Secondary Vision API
              </button>
            </div>

            {tab === 'manual' ? (
              <form onSubmit={handleManualGenerate} className="d-flex flex-column gap-2 small">
                <div>
                  <div className="fw-semibold mb-1">Quick Exact-Template Presets</div>
                  <div className="d-flex flex-wrap gap-1">
                    {MANUAL_PRESETS.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setName(p.name);
                          setCategory(p.category);
                          setShapeType(p.shape);
                          setPcbColor(p.color);
                          setVoltage(p.voltage);
                          setProtocol(p.protocol);
                          setPinsInput(p.pins);
                          setHasUsbPort(p.usb);
                          setHasShieldCan(p.shield);
                        }}
                        className="btn btn-sm btn-iot-outline py-0 px-2"
                        style={{ fontSize: '0.72rem' }}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="row g-2">
                  <div className="col-sm-7">
                    <label className="form-label fw-semibold mb-1">Component Name</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div className="col-sm-5">
                    <label className="form-label fw-semibold mb-1">Category</label>
                    <select
                      className="form-select form-select-sm"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as HardwareCategory)}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="row g-2">
                  <div className="col-sm-4">
                    <label className="form-label fw-semibold mb-1">3D Form Factor</label>
                    <select
                      className="form-select form-select-sm"
                      value={shapeType}
                      onChange={(e) => setShapeType(e.target.value as 'board' | 'sensor' | 'module')}
                    >
                      <option value="board">Microcontroller Board</option>
                      <option value="sensor">Sensor Module</option>
                      <option value="module">Breakout Module</option>
                    </select>
                  </div>
                  <div className="col-sm-4">
                    <label className="form-label fw-semibold mb-1">Voltage</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={voltage}
                      onChange={(e) => setVoltage(e.target.value)}
                    />
                  </div>
                  <div className="col-sm-4">
                    <label className="form-label fw-semibold mb-1">Protocol</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={protocol}
                      onChange={(e) => setProtocol(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="form-label fw-semibold mb-1">PCB Color</label>
                  <div className="d-flex flex-wrap gap-2">
                    {PCB_COLORS.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => setPcbColor(c.value)}
                        className="btn btn-sm border d-inline-flex align-items-center gap-1 py-0 px-2"
                        style={{
                          outline: pcbColor === c.value ? '2px solid #2563EB' : 'none',
                        }}
                      >
                        <span
                          className="rounded-circle d-inline-block"
                          style={{ width: 10, height: 10, background: c.value }}
                        />
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="form-label fw-semibold mb-1">
                    Pins (comma-separated)
                  </label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={pinsInput}
                    onChange={(e) => setPinsInput(e.target.value)}
                    placeholder="VCC, GND, TRIG, ECHO"
                  />
                </div>

                <div className="d-flex flex-wrap gap-3 pt-1">
                  <label className="form-check-label d-inline-flex align-items-center gap-1">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      checked={hasUsbPort}
                      onChange={(e) => setHasUsbPort(e.target.checked)}
                    />
                    USB Port
                  </label>
                  <label className="form-check-label d-inline-flex align-items-center gap-1">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      checked={hasShieldCan}
                      onChange={(e) => setHasShieldCan(e.target.checked)}
                    />
                    RF Shield
                  </label>
                  <label className="form-check-label d-inline-flex align-items-center gap-1">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      checked={hasDualTransducers}
                      onChange={(e) => setHasDualTransducers(e.target.checked)}
                    />
                    Dual Transducers
                  </label>
                  <label className="form-check-label d-inline-flex align-items-center gap-1">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      checked={hasDome}
                      onChange={(e) => setHasDome(e.target.checked)}
                    />
                    PIR Dome
                  </label>
                </div>

                <div className="pt-2">
                  <button type="submit" className="btn btn-sm btn-iot-primary d-inline-flex align-items-center gap-1">
                    <Cpu size={14} /> Generate 3D Model
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSecondaryRetry} className="d-flex flex-column gap-2 small">
                {retryError && (
                  <div className="alert alert-danger py-2 mb-1">{retryError}</div>
                )}

                <div>
                  <label className="form-label fw-semibold mb-1">Secondary Vision Endpoint</label>
                  <select
                    className="form-select form-select-sm"
                    value={secondaryProvider}
                    onChange={(e) =>
                      setSecondaryProvider(e.target.value as 'openai' | 'opencode' | 'custom')
                    }
                  >
                    <option value="openai">OpenAI Vision (Server Key)</option>
                    <option value="opencode">OpenCode Multimodal (Server Key)</option>
                    <option value="custom">Custom OpenAI-Compatible Endpoint</option>
                  </select>
                </div>

                {secondaryProvider === 'custom' && (
                  <>
                    <div>
                      <label className="form-label fw-semibold mb-1">Endpoint URL</label>
                      <input
                        type="url"
                        className="form-control form-control-sm"
                        required
                        value={customEndpoint}
                        onChange={(e) => setCustomEndpoint(e.target.value)}
                      />
                    </div>
                    <div className="row g-2">
                      <div className="col-sm-7">
                        <label className="form-label fw-semibold mb-1">API Key</label>
                        <input
                          type="password"
                          className="form-control form-control-sm"
                          required
                          value={customApiKey}
                          onChange={(e) => setCustomApiKey(e.target.value)}
                          placeholder="sk-..."
                        />
                      </div>
                      <div className="col-sm-5">
                        <label className="form-label fw-semibold mb-1">Model Name</label>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          value={customModel}
                          onChange={(e) => setCustomModel(e.target.value)}
                        />
                      </div>
                    </div>
                  </>
                )}

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={retrying}
                    className="btn btn-sm btn-iot-primary d-inline-flex align-items-center gap-1"
                  >
                    <RefreshCw size={14} />
                    {retrying ? 'Retrying Analysis...' : 'Retry via Secondary API'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
