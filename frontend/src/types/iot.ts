export type BoardModel =
  | 'Arduino Uno'
  | 'Arduino Mega'
  | 'ESP32'
  | 'ESP8266'
  | 'Raspberry Pi'
  | 'Raspberry Pi Pico';

export type HardwareCategory =
  | 'Arduino Boards'
  | 'ESP Boards'
  | 'Raspberry Pi Boards'
  | 'Sensors'
  | 'Actuators'
  | 'Displays'
  | 'Communication Modules'
  | 'Power Modules'
  | 'Wires';

export type LabTool =
  | 'select'
  | 'move'
  | 'rotate'
  | 'wire'
  | 'delete';

export type WireType = 'power' | 'ground' | 'signal' | 'data' | 'aux';

export interface PinDefinition {
  id: string;
  label: string;
  type: 'power' | 'ground' | 'digital' | 'analog' | 'pwm' | 'i2c' | 'spi' | 'uart' | 'nc';
  offset: [number, number, number];
  purpose: string;
  voltage: string;
  compatibleConnections: string[];
}

export interface PhysicalDimensions {
  widthMm: number;
  heightMm: number;
  depthMm: number;
  label: string;
}

export interface Custom3DBlueprint {
  pcbColor: string;
  shapeType: 'board' | 'sensor' | 'module';
  hasUsbPort?: boolean;
  hasShieldCan?: boolean;
  hasDualTransducers?: boolean;
  hasDome?: boolean;
}

export interface HardwareSpec {
  id: string;
  name: string;
  category: HardwareCategory;
  shortDescription: string;
  modelPath: string;
  isApproximateModel: boolean;
  modelNote: string;
  dimensions: PhysicalDimensions;
  operatingVoltage: string;
  currentDraw: string;
  protocol: string;
  pinsCount: number;
  compatibleBoards: BoardModel[];
  specs: Record<string, string>;
  exampleProjects: string[];
  color: string;
  modelType: string;
  pins: PinDefinition[];
  custom3DBlueprint?: Custom3DBlueprint;
}

export interface PlacedComponent {
  instanceId: string;
  specId: string;
  name: string;
  position: [number, number, number];
  rotationY: number;
  ledState?: boolean;
  ledColor?: string;
  customConfig?: Record<string, string>;
}

export interface WireConnection {
  id: string;
  fromInstanceId: string;
  fromPinId: string;
  toInstanceId: string;
  toPinId: string;
  wireType: WireType;
  color: string;
}

export interface IoTProject {
  id: string;
  name: string;
  description: string;
  board: BoardModel;
  status: 'Draft' | 'Ready' | 'Needs Hardware' | 'Archived';
  lastModified: string;
  componentsCount: number;
  code: string;
}

export interface ExperimentItem {
  id: string;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  duration: string;
  board: BoardModel;
  objective: string;
  requiredComponents: string[];
  wiringInstructions: string[];
  sourceCode: string;
  expectedOutput: string;
  explanation: string;
  category: string;
}

export interface SensorEnvironment {
  temperatureC: number;
  humidityPct: number;
  distanceCm: number;
  motionDetected: boolean;
  lightLux: number;
  gasPpm: number;
  soilMoisturePct: number;
}

export interface SensorHistoryPoint {
  timestamp: string;
  value: number;
}

export type PhysicalConnectionStatus =
  | 'Disconnected'
  | 'Connecting'
  | 'Connected'
  | 'Uploading';

export interface PhysicalDevice {
  id: string;
  name: string;
  port: string;
  board: BoardModel;
  firmwareStatus: string;
  connectionType: 'USB' | 'Network';
}

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  codeBlock?: {
    language: string;
    code: string;
  };
  provider?: string;
  model?: string;
  contextSources?: string[];
  timestamp: string;
  isError?: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  institution?: string;
  isOfflineDemo: boolean;
}
