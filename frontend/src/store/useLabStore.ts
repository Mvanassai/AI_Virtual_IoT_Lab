import { create } from 'zustand';
import type {
  BoardModel,
  HardwareSpec,
  IoTProject,
  LabTool,
  PlacedComponent,
  SensorEnvironment,
  UserProfile,
  WireConnection,
  WireType,
} from '../types/iot';
import { HARDWARE_METADATA } from '../data/hardwareMetadata';
import type { SimulationRunState } from '../services/SensorSimulationEngine';

interface LabHistorySnapshot {
  components: PlacedComponent[];
  wires: WireConnection[];
}

interface LabStoreState {
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;

  user: UserProfile | null;
  setUserSession: (user: UserProfile | null) => void;
  loginOfflinePreview: (name: string, email: string) => void;
  logout: () => void;

  projects: IoTProject[];
  addProject: (project: Omit<IoTProject, 'id' | 'lastModified'>) => void;
  updateProject: (id: string, patch: Partial<IoTProject>) => void;
  deleteProject: (id: string) => void;
  duplicateProject: (id: string) => void;

  // Virtual 3D Lab state
  components: PlacedComponent[];
  wires: WireConnection[];
  selectedInstanceId: string | null;
  selectedWireId: string | null;
  activeTool: LabTool;
  activeWireType: WireType;
  pendingWireStart: { instanceId: string; pinId: string } | null;
  history: LabHistorySnapshot[];
  redoStack: LabHistorySnapshot[];
  simulationStatus: 'idle' | 'connecting' | 'error';
  simulationMessage: string | null;
  ledPreviewOn: boolean;
  simRunState: SimulationRunState;
  startSimulation: () => void;
  pauseSimulation: () => void;
  resumeSimulation: () => void;
  stopSimulation: () => void;
  resetSimulation: () => void;

  setActiveTool: (tool: LabTool) => void;
  setActiveWireType: (type: WireType) => void;
  selectComponent: (instanceId: string | null) => void;
  selectWire: (wireId: string | null) => void;
  updateWireColor: (wireId: string, color: string) => void;
  updateComponentColor: (instanceId: string, color: string) => void;
  addComponentToLab: (specId: string, name: string, position?: [number, number, number]) => void;
  moveComponent: (instanceId: string, position: [number, number, number]) => void;
  rotateComponent: (instanceId: string, deltaY?: number) => void;
  setComponentTransform: (
    instanceId: string,
    position: [number, number, number],
    rotationY: number
  ) => void;
  removeComponent: (instanceId: string) => void;
  duplicateComponent: (instanceId: string) => void;
  startOrCompleteWire: (instanceId: string, pinId: string) => void;
  cancelPendingWire: () => void;
  removeWire: (wireId: string) => void;
  undoLab: () => void;
  redoLab: () => void;
  resetLab: () => void;
  toggleLedPreview: () => void;
  setSimulationFeedback: (status: 'idle' | 'connecting' | 'error', message: string | null) => void;

  // Dynamic Hardware Library (supports AI-analyzed custom/replaced 3D models)
  hardwareLibrary: HardwareSpec[];
  upsertHardwareSpec: (spec: HardwareSpec) => { replaced: boolean; spec: HardwareSpec };

  // Code Studio
  selectedBoard: BoardModel;
  setSelectedBoard: (board: BoardModel) => void;
  activeCode: string;
  setActiveCode: (code: string) => void;

  // Sensor deterministic environment
  sensorEnv: SensorEnvironment;
  updateSensorEnv: (patch: Partial<SensorEnvironment>) => void;
}

const DEFAULT_LAB_COMPONENTS: PlacedComponent[] = [
  {
    instanceId: 'comp-uno-1',
    specId: 'arduino-uno',
    name: 'Arduino Uno R3',
    position: [-1.5, 0.08, 0],
    rotationY: 0,
  },
  {
    instanceId: 'comp-led-1',
    specId: 'led-5mm',
    name: 'LED Bulb (5mm)',
    position: [0.25, 0.08, 0.45],
    rotationY: 0,
    ledState: true,
  },
  {
    instanceId: 'comp-us-1',
    specId: 'hc-sr04',
    name: 'HC-SR04 Ultrasonic Sensor',
    position: [1.55, 0.1, -0.45],
    rotationY: 0,
  },
];

const DEFAULT_LAB_WIRES: WireConnection[] = [
  {
    id: 'wire-1',
    fromInstanceId: 'comp-uno-1',
    fromPinId: '5v',
    toInstanceId: 'comp-us-1',
    toPinId: 'vcc',
    wireType: 'power',
    color: '#DC2626',
  },
  {
    id: 'wire-2',
    fromInstanceId: 'comp-uno-1',
    fromPinId: 'gnd1',
    toInstanceId: 'comp-us-1',
    toPinId: 'gnd',
    wireType: 'ground',
    color: '#0F172A',
  },
  {
    id: 'wire-3',
    fromInstanceId: 'comp-uno-1',
    fromPinId: 'd9',
    toInstanceId: 'comp-us-1',
    toPinId: 'trig',
    wireType: 'signal',
    color: '#EAB308',
  },
  {
    id: 'wire-4',
    fromInstanceId: 'comp-uno-1',
    fromPinId: 'd10',
    toInstanceId: 'comp-us-1',
    toPinId: 'echo',
    wireType: 'data',
    color: '#16A34A',
  },
  {
    id: 'wire-5',
    fromInstanceId: 'comp-uno-1',
    fromPinId: 'd13',
    toInstanceId: 'comp-led-1',
    toPinId: 'anode',
    wireType: 'aux',
    color: '#2563EB',
  },
  {
    id: 'wire-6',
    fromInstanceId: 'comp-uno-1',
    fromPinId: 'gnd_top',
    toInstanceId: 'comp-led-1',
    toPinId: 'cathode',
    wireType: 'ground',
    color: '#0F172A',
  },
];

const INITIAL_PROJECTS: IoTProject[] = [
  {
    id: 'proj-1',
    name: 'Smart Classroom Temp & Humidity Node',
    description: 'ESP32 + DHT22 + SSD1306 OLED telemetry prototype.',
    board: 'ESP32',
    status: 'Ready',
    lastModified: '2026-12-19',
    componentsCount: 4,
    code: `// ESP32 DHT22 Telemetry\nvoid setup() {\n  Serial.begin(115200);\n}\nvoid loop() {\n  delay(2000);\n}`,
  },
  {
    id: 'proj-2',
    name: 'Ultrasonic Parking Distance Indicator',
    description: 'Arduino Uno HC-SR04 ranging with LED warning threshold.',
    board: 'Arduino Uno',
    status: 'Draft',
    lastModified: '2026-12-18',
    componentsCount: 5,
    code: `// HC-SR04 Ultrasonic Ranging\nconst int TRIG = 9;\nconst int ECHO = 10;\nvoid setup() {\n  Serial.begin(9600);\n  pinMode(TRIG, OUTPUT);\n  pinMode(ECHO, INPUT);\n}\nvoid loop() {\n  delay(250);\n}`,
  },
  {
    id: 'proj-3',
    name: 'Automated Soil Moisture Irrigation',
    description: 'ESP8266 capacitive soil sensor with 5V relay pump trigger.',
    board: 'ESP8266',
    status: 'Needs Hardware',
    lastModified: '2026-12-15',
    componentsCount: 3,
    code: `// Soil Moisture Monitor\nvoid setup() {\n  Serial.begin(115200);\n}\nvoid loop() {\n  delay(1000);\n}`,
  },
];

const WIRE_COLORS: Record<WireType, string> = {
  power: '#DC2626',
  ground: '#0F172A',
  signal: '#EAB308',
  data: '#16A34A',
  aux: '#2563EB',
};

export const useLabStore = create<LabStoreState>((set, get) => ({
  theme: 'light',
  setTheme: (theme) => {
    document.documentElement.setAttribute('data-theme', theme);
    set({ theme });
  },
  toggleTheme: () => {
    const next = get().theme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    set({ theme: next });
  },

  user: null,
  setUserSession: (user) => set({ user }),
  loginOfflinePreview: (name, email) =>
    set({
      user: {
        id: 'offline-preview',
        name: name || 'Student Explorer',
        email: email || 'student@iotlab.local',
        role: 'IoT Student (Offline UI Preview)',
        institution: 'AI Virtual IoT Lab',
        isOfflineDemo: true,
      },
    }),
  logout: () => set({ user: null }),

  projects: INITIAL_PROJECTS,
  addProject: (project) =>
    set((state) => ({
      projects: [
        {
          ...project,
          id: `proj-${Date.now()}`,
          lastModified: new Date().toISOString().slice(0, 10),
        },
        ...state.projects,
      ],
    })),
  updateProject: (id, patch) =>
    set((state) => ({
      projects: state.projects.map((p) =>
        p.id === id
          ? { ...p, ...patch, lastModified: new Date().toISOString().slice(0, 10) }
          : p
      ),
    })),
  deleteProject: (id) =>
    set((state) => ({
      projects: state.projects.filter((p) => p.id !== id),
    })),
  duplicateProject: (id) =>
    set((state) => {
      const target = state.projects.find((p) => p.id === id);
      if (!target) return state;
      return {
        projects: [
          {
            ...target,
            id: `proj-${Date.now()}`,
            name: `${target.name} (Copy)`,
            lastModified: new Date().toISOString().slice(0, 10),
          },
          ...state.projects,
        ],
      };
    }),

  components: DEFAULT_LAB_COMPONENTS,
  wires: DEFAULT_LAB_WIRES,
  selectedInstanceId: null,
  selectedWireId: null,
  activeTool: 'select',
  activeWireType: 'signal',
  pendingWireStart: null,
  history: [],
  redoStack: [],
  simulationStatus: 'idle',
  simulationMessage: null,
  ledPreviewOn: true,
  simRunState: 'idle',

  startSimulation: () => set({ simRunState: 'running' }),
  pauseSimulation: () => set({ simRunState: 'paused' }),
  resumeSimulation: () => set({ simRunState: 'running' }),
  stopSimulation: () => set({ simRunState: 'stopped' }),
  resetSimulation: () =>
    set((state) => ({
      simRunState: 'idle',
      sensorEnv: { ...state.sensorEnv, distanceCm: 42 },
    })),

  setActiveTool: (tool) => set({ activeTool: tool, pendingWireStart: null }),
  setActiveWireType: (type) => set({ activeWireType: type }),
  selectComponent: (instanceId) =>
    set({ selectedInstanceId: instanceId, selectedWireId: null }),
  selectWire: (wireId) =>
    set({ selectedWireId: wireId, selectedInstanceId: null }),
  updateWireColor: (wireId, color) =>
    set((state) => ({
      wires: state.wires.map((w) => (w.id === wireId ? { ...w, color } : w)),
    })),
  updateComponentColor: (instanceId, color) =>
    set((state) => ({
      components: state.components.map((c) =>
        c.instanceId === instanceId ? { ...c, ledColor: color } : c
      ),
    })),

  addComponentToLab: (specId, name, position) =>
    set((state) => {
      const offset = (state.components.length % 5) * 0.65 - 1.2;
      const newComp: PlacedComponent = {
        instanceId: `comp-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        specId,
        name,
        position: position ?? [offset, 0.15, (state.components.length % 3) * 0.7 - 0.5],
        rotationY: 0,
        ledState: true,
      };
      return {
        history: [...state.history, { components: state.components, wires: state.wires }],
        redoStack: [],
        components: [...state.components, newComp],
        selectedInstanceId: newComp.instanceId,
      };
    }),

  moveComponent: (instanceId, position) =>
    set((state) => ({
      history: [...state.history, { components: state.components, wires: state.wires }],
      redoStack: [],
      components: state.components.map((c) =>
        c.instanceId === instanceId ? { ...c, position } : c
      ),
    })),

  rotateComponent: (instanceId, deltaY = Math.PI / 4) =>
    set((state) => ({
      history: [...state.history, { components: state.components, wires: state.wires }],
      redoStack: [],
      components: state.components.map((c) =>
        c.instanceId === instanceId ? { ...c, rotationY: c.rotationY + deltaY } : c
      ),
    })),

  setComponentTransform: (instanceId, position, rotationY) =>
    set((state) => ({
      history: [...state.history, { components: state.components, wires: state.wires }],
      redoStack: [],
      components: state.components.map((c) =>
        c.instanceId === instanceId ? { ...c, position, rotationY } : c
      ),
    })),

  removeComponent: (instanceId) =>
    set((state) => ({
      history: [...state.history, { components: state.components, wires: state.wires }],
      redoStack: [],
      components: state.components.filter((c) => c.instanceId !== instanceId),
      wires: state.wires.filter(
        (w) => w.fromInstanceId !== instanceId && w.toInstanceId !== instanceId
      ),
      selectedInstanceId:
        state.selectedInstanceId === instanceId ? null : state.selectedInstanceId,
    })),

  duplicateComponent: (instanceId) =>
    set((state) => {
      const target = state.components.find((c) => c.instanceId === instanceId);
      if (!target) return state;
      const copy: PlacedComponent = {
        ...target,
        instanceId: `comp-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        position: [
          Number((target.position[0] + 0.55).toFixed(2)),
          target.position[1],
          Number((target.position[2] + 0.45).toFixed(2)),
        ],
      };
      return {
        history: [...state.history, { components: state.components, wires: state.wires }],
        redoStack: [],
        components: [...state.components, copy],
        selectedInstanceId: copy.instanceId,
      };
    }),

  startOrCompleteWire: (instanceId, pinId) =>
    set((state) => {
      if (!state.pendingWireStart) {
        return { pendingWireStart: { instanceId, pinId } };
      }
      if (
        state.pendingWireStart.instanceId === instanceId &&
        state.pendingWireStart.pinId === pinId
      ) {
        return { pendingWireStart: null };
      }
      const newWire: WireConnection = {
        id: `wire-${Date.now()}`,
        fromInstanceId: state.pendingWireStart.instanceId,
        fromPinId: state.pendingWireStart.pinId,
        toInstanceId: instanceId,
        toPinId: pinId,
        wireType: state.activeWireType,
        color: WIRE_COLORS[state.activeWireType],
      };
      return {
        history: [...state.history, { components: state.components, wires: state.wires }],
        redoStack: [],
        wires: [...state.wires, newWire],
        pendingWireStart: null,
      };
    }),

  cancelPendingWire: () => set({ pendingWireStart: null }),

  removeWire: (wireId) =>
    set((state) => ({
      history: [...state.history, { components: state.components, wires: state.wires }],
      redoStack: [],
      wires: state.wires.filter((w) => w.id !== wireId),
    })),

  undoLab: () =>
    set((state) => {
      if (state.history.length === 0) return state;
      const previous = state.history[state.history.length - 1];
      return {
        components: previous.components,
        wires: previous.wires,
        history: state.history.slice(0, -1),
        redoStack: [
          ...state.redoStack,
          { components: state.components, wires: state.wires },
        ],
      };
    }),

  redoLab: () =>
    set((state) => {
      if (state.redoStack.length === 0) return state;
      const next = state.redoStack[state.redoStack.length - 1];
      return {
        components: next.components,
        wires: next.wires,
        redoStack: state.redoStack.slice(0, -1),
        history: [
          ...state.history,
          { components: state.components, wires: state.wires },
        ],
      };
    }),

  resetLab: () =>
    set((state) => ({
      history: [...state.history, { components: state.components, wires: state.wires }],
      redoStack: [],
      components: DEFAULT_LAB_COMPONENTS,
      wires: DEFAULT_LAB_WIRES,
      selectedInstanceId: 'comp-uno-1',
      pendingWireStart: null,
      simulationStatus: 'idle',
      simulationMessage: null,
    })),

  toggleLedPreview: () => set((state) => ({ ledPreviewOn: !state.ledPreviewOn })),

  setSimulationFeedback: (status, message) =>
    set({ simulationStatus: status, simulationMessage: message }),

  hardwareLibrary: HARDWARE_METADATA,
  upsertHardwareSpec: (incoming) => {
    let replaced = false;
    let finalSpec = incoming;
    set((state) => {
      const normName = incoming.name.trim().toLowerCase();
      const idx = state.hardwareLibrary.findIndex(
        (h) =>
          h.id === incoming.id ||
          h.name.trim().toLowerCase() === normName ||
          h.name.trim().toLowerCase().includes(normName) ||
          normName.includes(h.name.trim().toLowerCase())
      );

      if (idx >= 0) {
        replaced = true;
        finalSpec = { ...incoming, id: state.hardwareLibrary[idx].id };
        const nextLib = [...state.hardwareLibrary];
        nextLib[idx] = finalSpec;
        return { hardwareLibrary: nextLib };
      }

      return { hardwareLibrary: [incoming, ...state.hardwareLibrary] };
    });
    return { replaced, spec: finalSpec };
  },

  selectedBoard: 'Arduino Uno',
  setSelectedBoard: (board) => set({ selectedBoard: board }),
  activeCode: `// AI Virtual IoT Lab – Arduino Sketch
const int LED_PIN = 13;

void setup() {
  Serial.begin(9600);
  pinMode(LED_PIN, OUTPUT);
  Serial.println("IoT Lab Sketch Initialized");
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  delay(1000);
  digitalWrite(LED_PIN, LOW);
  delay(1000);
}`,
  setActiveCode: (code) => set({ activeCode: code }),

  sensorEnv: {
    temperatureC: 24.5,
    humidityPct: 52,
    distanceCm: 42,
    motionDetected: false,
    lightLux: 450,
    gasPpm: 320,
    soilMoisturePct: 61,
  },
  updateSensorEnv: (patch) =>
    set((state) => ({
      sensorEnv: { ...state.sensorEnv, ...patch },
    })),
}));
