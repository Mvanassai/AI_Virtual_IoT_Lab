import type { BoardModel, HardwareCategory, HardwareSpec, PhysicalDevice, PinDefinition } from '../types/iot';
import { HARDWARE_METADATA } from '../data/hardwareMetadata';

export interface BackendStatus {
  supabaseConfigured: boolean;
  fastApiUrl: string | null;
  hardwareBridgeUrl: string;
}

const FASTAPI_URL = import.meta.env.VITE_FASTAPI_URL || '';
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const HARDWARE_BRIDGE_URL = import.meta.env.VITE_HARDWARE_BRIDGE_URL || 'http://localhost:8765';

export function getBackendStatus(): BackendStatus {
  return {
    supabaseConfigured: Boolean(SUPABASE_URL && SUPABASE_ANON_KEY),
    fastApiUrl: FASTAPI_URL || null,
    hardwareBridgeUrl: HARDWARE_BRIDGE_URL,
  };
}

export interface ServiceResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
  notConnected?: boolean;
}

export async function runSimulationRequest(payload: {
  components: unknown[];
  wires: unknown[];
  code?: string;
}): Promise<ServiceResult<{ status: string; telemetry?: Record<string, unknown> }>> {
  if (!FASTAPI_URL) {
    return {
      ok: false,
      notConnected: true,
      error:
        'Simulation engine is not connected. Configure VITE_FASTAPI_URL to connect your FastAPI simulation backend.',
    };
  }
  try {
    const res = await fetch(`${FASTAPI_URL}/api/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      return { ok: false, error: `Simulation API returned HTTP ${res.status}` };
    }
    const data = await res.json();
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      notConnected: true,
      error: err instanceof Error ? err.message : 'Unable to reach FastAPI simulation engine.',
    };
  }
}

export async function compileCodeRequest(payload: {
  board: BoardModel;
  code: string;
}): Promise<ServiceResult<{ logs: string; binarySize?: string }>> {
  if (!FASTAPI_URL) {
    return {
      ok: false,
      notConnected: true,
      error:
        'Compiler backend is not connected. Connect FastAPI + arduino-cli (VITE_FASTAPI_URL) to verify and compile sketches.',
    };
  }
  try {
    const res = await fetch(`${FASTAPI_URL}/api/compile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      return { ok: false, error: `Compiler returned HTTP ${res.status}` };
    }
    const data = await res.json();
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      notConnected: true,
      error: err instanceof Error ? err.message : 'Compiler service unreachable.',
    };
  }
}

export type AIProviderChoice = 'auto' | 'gemini' | 'openai' | 'opencode';

export interface AIChatResponse {
  reply: string;
  codeBlock?: { language: string; code: string };
  provider?: string;
  model?: string;
  contextSources?: string[];
}

export async function askAIAssistantRequest(payload: {
  prompt: string;
  provider?: AIProviderChoice;
  context?: Record<string, unknown>;
}): Promise<ServiceResult<AIChatResponse>> {
  const endpoint = FASTAPI_URL ? `${FASTAPI_URL}/api/ai/chat` : '/api/ai/chat';
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: payload.prompt,
        provider: payload.provider || 'auto',
        context: payload.context,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      return { ok: false, error: data?.error || data?.detail || `AI API returned HTTP ${res.status}` };
    }
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      notConnected: true,
      error: err instanceof Error ? err.message : 'AI backend unreachable.',
    };
  }
}

export interface VisionAnalyzeOptions {
  fileName?: string;
  provider?: AIProviderChoice | 'groq' | 'huggingface' | 'custom';
  customEndpoint?: string;
  customApiKey?: string;
  customModel?: string;
}

const TEMPLATE_ALIASES: { keywords: string[]; specId: string }[] = [
  { keywords: ['esp32'], specId: 'esp32-devkit' },
  { keywords: ['esp8266', 'nodemcu'], specId: 'esp8266-nodemcu' },
  { keywords: ['arduino mega', 'mega 2560', 'atmega2560'], specId: 'arduino-mega' },
  { keywords: ['arduino uno', 'uno r3', 'atmega328'], specId: 'arduino-uno' },
  { keywords: ['pico w'], specId: 'raspberry-pi-pico-w' },
  { keywords: ['pico', 'rp2040'], specId: 'raspberry-pi-pico' },
  { keywords: ['raspberry pi 5', 'rpi 5'], specId: 'raspberry-pi-5' },
  { keywords: ['raspberry pi 4', 'rpi 4', 'raspberry pi'], specId: 'raspberry-pi-4' },
  { keywords: ['hc-sr04', 'hcsr04', 'ultrasonic'], specId: 'hc-sr04' },
  { keywords: ['dht22', 'am2302'], specId: 'dht22' },
  { keywords: ['dht11'], specId: 'dht11' },
  { keywords: ['lm35'], specId: 'lm35' },
  { keywords: ['mpu6050', 'gy-521'], specId: 'mpu6050' },
  { keywords: ['mq-2', 'mq2'], specId: 'mq2' },
  { keywords: ['mq-135', 'mq135'], specId: 'mq135' },
  { keywords: ['pir', 'hc-sr501', 'sr501'], specId: 'pir-hc-sr501' },
  { keywords: ['ldr', 'photoresistor'], specId: 'ldr-module' },
  { keywords: ['ir obstacle', 'ir sensor'], specId: 'ir-sensor' },
  { keywords: ['soil moisture'], specId: 'soil-moisture' },
  { keywords: ['rain'], specId: 'rain-sensor' },
  { keywords: ['flame'], specId: 'flame-sensor' },
  { keywords: ['bmp280'], specId: 'bmp280' },
  { keywords: ['rfid', 'rc522'], specId: 'rfid-rc522' },
  { keywords: ['sound', 'microphone'], specId: 'sound-sensor' },
  { keywords: ['water level'], specId: 'water-level' },
  { keywords: ['oled', 'ssd1306'], specId: 'oled-ssd1306' },
  { keywords: ['1602', '16x2', 'lcd'], specId: 'lcd-1602-i2c' },
  { keywords: ['relay'], specId: 'relay-1ch' },
  { keywords: ['servo', 'sg90'], specId: 'sg90-servo' },
  { keywords: ['buzzer'], specId: 'piezo-buzzer' },
  { keywords: ['hc-05', 'hc05', 'bluetooth'], specId: 'hc-05-bt' },
  { keywords: ['rgb'], specId: 'led-rgb-disco' },
];

export function matchExactHardwareTemplate(name: string): HardwareSpec | null {
  const lower = name.trim().toLowerCase();
  if (!lower) return null;

  for (const entry of TEMPLATE_ALIASES) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      const found = HARDWARE_METADATA.find((h) => h.id === entry.specId);
      if (found) return found;
    }
  }
  return null;
}

export function buildHardwareSpecFromBlueprint(data: {
  name: string;
  category: HardwareCategory;
  shortDescription?: string;
  operatingVoltage?: string;
  currentDraw?: string;
  protocol?: string;
  widthMm?: number;
  heightMm?: number;
  depthMm?: number;
  pcbColor?: string;
  shapeType?: 'board' | 'sensor' | 'module';
  hasUsbPort?: boolean;
  hasShieldCan?: boolean;
  hasDualTransducers?: boolean;
  hasDome?: boolean;
  pins?: { label: string; type?: PinDefinition['type']; purpose?: string; voltage?: string }[];
  sourceLabel?: string;
}): HardwareSpec {
  // Exact template matching first (e.g. ESP32, Arduino Uno, HC-SR04 -> uses exact .glb model)
  const exactMatch = matchExactHardwareTemplate(data.name);
  if (exactMatch) {
    return {
      ...exactMatch,
      modelNote: `${exactMatch.modelNote} (Matched exact template via ${data.sourceLabel || 'Template Engine'})`,
    };
  }

  const rawPins = Array.isArray(data.pins) ? data.pins : [];
  const isBoard = data.shapeType === 'board';
  const boardWidth = isBoard ? 2.0 : 1.1;
  const boardDepth = isBoard ? 1.3 : 0.65;

  const pins: PinDefinition[] = rawPins.map((p, idx) => {
    const half = Math.ceil(rawPins.length / 2);
    const isTop = isBoard && idx < half;
    const colIdx = isBoard ? (isTop ? idx : idx - half) : idx;
    const rowCount = isBoard ? (isTop ? half : rawPins.length - half) : rawPins.length;
    const span = boardWidth - 0.35;
    const x = rowCount > 1 ? -span / 2 + (colIdx / (rowCount - 1)) * span : 0;
    const z = isBoard ? (isTop ? -boardDepth / 2 + 0.09 : boardDepth / 2 - 0.09) : boardDepth / 2 - 0.06;

    return {
      id: String(p.label || `pin_${idx}`).toLowerCase().replace(/[^a-z0-9]+/g, '_'),
      label: String(p.label || `P${idx + 1}`),
      type: p.type || 'digital',
      offset: [Number(x.toFixed(3)), isBoard ? 0.19 : 0.13, Number(z.toFixed(3))],
      purpose: String(p.purpose || 'General I/O pin'),
      voltage: String(p.voltage || data.operatingVoltage || '5V'),
      compatibleConnections: ['Microcontroller GPIO'],
    };
  });

  const slug = String(data.name || 'custom-component')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  return {
    id: `ai-${slug}-${Date.now()}`,
    name: String(data.name || 'Custom 3D Component'),
    category: data.category || 'Sensors',
    shortDescription: String(data.shortDescription || 'Structured 3D IoT hardware component.'),
    modelPath: '/models/boards/arduino-uno.glb',
    isApproximateModel: true,
    modelNote: data.sourceLabel || 'Generated 3D PCB model.',
    dimensions: {
      widthMm: Number(data.widthMm || 50),
      heightMm: Number(data.heightMm || 30),
      depthMm: Number(data.depthMm || 10),
      label: `${data.widthMm || 50} × ${data.heightMm || 30} × ${data.depthMm || 10} mm`,
    },
    operatingVoltage: String(data.operatingVoltage || '5V DC'),
    currentDraw: String(data.currentDraw || '25 mA'),
    protocol: String(data.protocol || 'Digital / I2C'),
    pinsCount: pins.length,
    compatibleBoards: ['Arduino Uno', 'Arduino Mega', 'ESP32', 'ESP8266'],
    specs: {
      Source: data.sourceLabel || 'AI Vision / Manual Config',
      PinsDetected: String(pins.length),
      Shape: String(data.shapeType || 'module'),
    },
    exampleProjects: ['Custom Circuit Prototype'],
    color: String(data.pcbColor || '#003D99'),
    modelType: 'custom-ai',
    pins,
    custom3DBlueprint: {
      pcbColor: String(data.pcbColor || '#003D99'),
      shapeType: data.shapeType || 'module',
      hasUsbPort: Boolean(data.hasUsbPort),
      hasShieldCan: Boolean(data.hasShieldCan),
      hasDualTransducers: Boolean(data.hasDualTransducers),
      hasDome: Boolean(data.hasDome),
    },
  };
}

export async function analyzeComponentImageRequest(
  imageBase64: string,
  mimeType: string,
  options?: VisionAnalyzeOptions
): Promise<ServiceResult<HardwareSpec>> {
  const endpoint = FASTAPI_URL ? `${FASTAPI_URL}/api/ai/analyze-component` : '/api/ai/analyze-component';
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageBase64,
        mimeType,
        fileName: options?.fileName,
        provider: options?.provider || 'auto',
        customEndpoint: options?.customEndpoint,
        customApiKey: options?.customApiKey,
        customModel: options?.customModel,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      return { ok: false, error: data?.detail || data?.error || `Vision API returned HTTP ${res.status}` };
    }

    if (data.matchedDatabaseRecord) {
      const dbRec = data.matchedDatabaseRecord;
      const base = HARDWARE_METADATA.find((h) => h.id === dbRec.id);
      if (base) {
        return {
          ok: true,
          data: {
            ...base,
            pins: dbRec.pins || base.pins,
            modelNote: `${base.modelNote} (Linked to Backend Hardware DB via ${data.pipelineProvider})`,
          },
        };
      }
    }

    if (data.fallbackLocalMatch) {
      const localMatch = matchExactHardwareTemplate(String(data.name || ''));
      if (!localMatch) {
        return {
          ok: false,
          error:
            'All configured Vision APIs reached limits/failed and no exact 3D model matched the filename in the local database.',
        };
      }
      return {
        ok: true,
        data: {
          ...localMatch,
          modelNote: `${localMatch.modelNote} (Retrieved via ${data.pipelineProvider})`,
        },
      };
    }

    return {
      ok: true,
      data: buildHardwareSpecFromBlueprint({
        ...data,
        sourceLabel: data.pipelineProvider || 'AI Vision Photo Analysis',
      }),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Vision analysis failed.',
    };
  }
}

export async function detectPhysicalDevices(): Promise<ServiceResult<PhysicalDevice[]>> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`${HARDWARE_BRIDGE_URL}/devices`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) {
      return { ok: false, error: `Hardware Bridge returned HTTP ${res.status}` };
    }
    const data = (await res.json()) as PhysicalDevice[];
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      notConnected: true,
      error: `Windows Hardware Bridge not detected at ${HARDWARE_BRIDGE_URL}. Start the local bridge service to scan COM ports and network devices.`,
    };
  }
}
