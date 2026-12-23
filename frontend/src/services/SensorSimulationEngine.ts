import { HARDWARE_METADATA } from '../data/hardwareMetadata';
import type { PlacedComponent, WireConnection } from '../types/iot';

export type SimulationRunState = 'idle' | 'running' | 'paused' | 'stopped';

export interface UltrasonicTelemetry {
  sensorName: string;
  targetDistanceCm: number;
  echoTimeUs: number;
  measuredDistanceCm: number;
  inRange: boolean;
  detectionStatus: 'Object Detected' | 'Out of Range' | 'Too Close (< 2 cm)';
}

export const SPEED_OF_SOUND_CM_PER_US = 0.0343;
export const HC_SR04_MIN_CM = 2;
export const HC_SR04_MAX_CM = 400;

/**
 * Deterministic HC-SR04 Ultrasonic Distance Model.
 * Uses: Distance (cm) = (Echo time in microseconds * 0.0343) / 2
 */
export function computeUltrasonicTelemetry(targetDistanceCm: number): UltrasonicTelemetry {
  const clampedTarget = Math.max(0.5, Math.min(450, targetDistanceCm));
  const echoTimeUs = Math.round((clampedTarget * 2) / SPEED_OF_SOUND_CM_PER_US);
  const measuredDistanceCm = Number(((echoTimeUs * SPEED_OF_SOUND_CM_PER_US) / 2).toFixed(1));

  let detectionStatus: UltrasonicTelemetry['detectionStatus'] = 'Object Detected';
  let inRange = true;

  if (clampedTarget < HC_SR04_MIN_CM) {
    detectionStatus = 'Too Close (< 2 cm)';
    inRange = false;
  } else if (clampedTarget > HC_SR04_MAX_CM) {
    detectionStatus = 'Out of Range';
    inRange = false;
  }

  return {
    sensorName: 'HC-SR04 Ultrasonic Sensor',
    targetDistanceCm: clampedTarget,
    echoTimeUs,
    measuredDistanceCm,
    inRange,
    detectionStatus,
  };
}

export interface SketchBehavior {
  hasBlinkLoop: boolean;
  blinkIntervalMs: number;
  ledAlwaysOn: boolean;
  ledAlwaysOff: boolean;
  usesUltrasonic: boolean;
  usesSerial: boolean;
  serialBaud: number;
}

/**
 * Deterministic static/runtime behavior extractor for Arduino C++ sketches
 * so 3D hardware (LEDs, HC-SR04, Serial Monitor) reflects the user's code.
 */
export function parseArduinoSketchBehavior(code: string): SketchBehavior {
  const normalized = code.replace(/\/\/.*$/gm, '');
  const highMatches = (normalized.match(/digitalWrite\s*\([^,]+,\s*HIGH\s*\)/g) || []).length;
  const lowMatches = (normalized.match(/digitalWrite\s*\([^,]+,\s*LOW\s*\)/g) || []).length;
  const delayMatch = normalized.match(/delay\s*\(\s*(\d+)\s*\)/);
  const baudMatch = normalized.match(/Serial\.begin\s*\(\s*(\d+)\s*\)/);

  const hasBlinkLoop = highMatches > 0 && lowMatches > 0;
  const blinkIntervalMs = delayMatch ? Math.max(100, Math.min(5000, parseInt(delayMatch[1], 10))) : 1000;
  const usesUltrasonic =
    /TRIG|ECHO|pulseIn|HC-SR04|distance/i.test(normalized);

  return {
    hasBlinkLoop,
    blinkIntervalMs,
    ledAlwaysOn: highMatches > 0 && lowMatches === 0,
    ledAlwaysOff: lowMatches > 0 && highMatches === 0,
    usesUltrasonic,
    usesSerial: /Serial\.(begin|print|println)/.test(normalized),
    serialBaud: baudMatch ? parseInt(baudMatch[1], 10) : 9600,
  };
}

export interface CircuitValidationResult {
  valid: boolean;
  errors: string[];
  verifiedCount: number;
}

export type ElectricalPotential = '5V' | '3.3V' | 'GND' | 'SIGNAL' | 'NC';

export interface ShortCircuitReport {
  hasShortCircuit: boolean;
  warnings: string[];
  pinPotentials: Record<string, ElectricalPotential>;
}

function getPinPotential(pinId: string, pinType: string, voltageStr: string): ElectricalPotential {
  if (pinType === 'nc') return 'NC';
  if (pinType === 'ground') return 'GND';
  if (pinType === 'power') {
    if (pinId === '3v3' || /^3\.3\s*v/i.test(voltageStr)) return '3.3V';
    return '5V';
  }
  return 'SIGNAL';
}

/**
 * Maps the electrical potential of every pin across all components and traverses
 * connected nets (via BFS) to detect direct or multi-hop conflicting potentials
 * (e.g. 5V <-> GND, 3.3V <-> GND, or 5V <-> 3.3V).
 */
export function detectShortCircuits(
  components: PlacedComponent[],
  wires: WireConnection[]
): ShortCircuitReport {
  const pinPotentials: Record<string, ElectricalPotential> = {};
  const pinLabels: Record<string, string> = {};
  const adj = new Map<string, string[]>();

  for (const comp of components) {
    const spec = HARDWARE_METADATA.find((s) => s.id === comp.specId);
    if (!spec) continue;
    for (const p of spec.pins) {
      const key = `${comp.instanceId}:${p.id}`;
      pinPotentials[key] = getPinPotential(p.id, p.type, p.voltage);
      pinLabels[key] = `${comp.name}.${p.label}`;
      adj.set(key, []);
    }
  }

  for (const w of wires) {
    const k1 = `${w.fromInstanceId}:${w.fromPinId}`;
    const k2 = `${w.toInstanceId}:${w.toPinId}`;
    if (adj.has(k1) && adj.has(k2)) {
      adj.get(k1)!.push(k2);
      adj.get(k2)!.push(k1);
    }
  }

  const visited = new Set<string>();
  const warnings: string[] = [];

  for (const startKey of adj.keys()) {
    if (visited.has(startKey)) continue;
    const queue = [startKey];
    const netNodes: string[] = [];
    visited.add(startKey);

    while (queue.length > 0) {
      const curr = queue.shift()!;
      netNodes.push(curr);
      for (const nxt of adj.get(curr) || []) {
        if (!visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }

    if (netNodes.length < 2) continue;

    const has5V = netNodes.filter((n) => pinPotentials[n] === '5V');
    const has3V3 = netNodes.filter((n) => pinPotentials[n] === '3.3V');
    const hasGND = netNodes.filter((n) => pinPotentials[n] === 'GND');

    if (has5V.length > 0 && hasGND.length > 0) {
      warnings.push(
        `Short Circuit Detected: 5V power (${pinLabels[has5V[0]]}) shorted to GND (${pinLabels[hasGND[0]]}).`
      );
    }
    if (has3V3.length > 0 && hasGND.length > 0) {
      warnings.push(
        `Short Circuit Detected: 3.3V power (${pinLabels[has3V3[0]]}) shorted to GND (${pinLabels[hasGND[0]]}).`
      );
    }
    if (has5V.length > 0 && has3V3.length > 0) {
      warnings.push(
        `Short Circuit Detected: Conflicting power rails 5V (${pinLabels[has5V[0]]}) and 3.3V (${pinLabels[has3V3[0]]}) connected together.`
      );
    }
  }

  return {
    hasShortCircuit: warnings.length > 0,
    warnings,
    pinPotentials,
  };
}

function normalizePinId(rawPin: string): string {
  const p = rawPin.trim().toUpperCase();
  if (/^A[0-9]+$/.test(p)) return p.toLowerCase();
  if (/^GPIO(\d+)$/.test(p)) return p.toLowerCase();
  if (/^GP(\d+)$/.test(p)) return p.toLowerCase();
  if (/^D(\d+)$/.test(p)) return p.toLowerCase();
  const num = parseInt(p, 10);
  if (!Number.isNaN(num)) {
    if (num === 0) return 'rx0';
    if (num === 1) return 'tx1';
    return `d${num}`;
  }
  return p.toLowerCase();
}

function getBoardPinAliases(pinId: string): string[] {
  const m = pinId.match(/^d(\d+)$/);
  if (m) {
    return [pinId, `gpio${m[1]}`, `gp${m[1]}`];
  }
  const gm = pinId.match(/^gpio(\d+)$/);
  if (gm) {
    return [pinId, `d${gm[1]}`, `gp${gm[1]}`];
  }
  return [pinId];
}

function extractPinConstants(code: string): Map<string, string> {
  const map = new Map<string, string>();
  const cleaned = code.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');

  // const int NAME = 9; or int NAME = A0;
  const varRegex = /\b(?:const\s+)?(?:int|byte|uint8_t)\s+([A-Za-z_]\w*)\s*=\s*(A?\d+)\s*;/g;
  let m: RegExpExecArray | null;
  while ((m = varRegex.exec(cleaned)) !== null) {
    map.set(m[1], normalizePinId(m[2]));
  }

  // #define NAME 9
  const defRegex = /#define\s+([A-Za-z_]\w*)\s+(A?\d+)/g;
  while ((m = defRegex.exec(cleaned)) !== null) {
    map.set(m[1], normalizePinId(m[2]));
  }

  return map;
}

function resolveArgPin(arg: string, constants: Map<string, string>): string | null {
  const trimmed = arg.trim();
  if (constants.has(trimmed)) return constants.get(trimmed)!;
  if (/^(A[0-5]|\d+)$/i.test(trimmed)) return normalizePinId(trimmed);
  return null;
}

/**
 * Validates physical 3D wiring against pins and modules referenced in the Arduino code.
 */
export function validateCircuitAgainstCode(
  code: string,
  components: PlacedComponent[],
  wires: WireConnection[]
): CircuitValidationResult {
  const errors: string[] = [];

  const board = components.find((c) => {
    const spec = HARDWARE_METADATA.find((s) => s.id === c.specId);
    return (
      spec?.category === 'Arduino Boards' ||
      spec?.category === 'ESP Boards' ||
      spec?.category === 'Raspberry Pi Boards'
    );
  });

  if (!board) {
    return {
      valid: false,
      errors: ['[WIRING ERROR] No microcontroller board is placed in the 3D workspace.'],
      verifiedCount: 0,
    };
  }

  // 1. Run full netlist short-circuit detection across all pins
  const shortReport = detectShortCircuits(components, wires);
  if (shortReport.hasShortCircuit) {
    shortReport.warnings.forEach((w) => errors.push(`[WIRING ERROR] ${w}`));
  }

  // Helper to find wires connected to a specific component pin
  const getConnectionsForPin = (instanceId: string, pinId: string) =>
    wires.filter(
      (w) =>
        (w.fromInstanceId === instanceId && w.fromPinId === pinId) ||
        (w.toInstanceId === instanceId && w.toPinId === pinId)
    );

  const isPinConnectedToBoardPin = (
    compId: string,
    compPinId: string,
    expectedBoardPinIds: string[]
  ): boolean => {
    const expanded = expectedBoardPinIds.flatMap(getBoardPinAliases);
    const conns = getConnectionsForPin(compId, compPinId);
    return conns.some((w) => {
      const otherCompId = w.fromInstanceId === compId ? w.toInstanceId : w.fromInstanceId;
      const otherPinId = w.fromInstanceId === compId ? w.toPinId : w.fromPinId;
      return otherCompId === board.instanceId && expanded.includes(otherPinId);
    });
  };

  const constants = extractPinConstants(code);
  const cleaned = code.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  const behavior = parseArduinoSketchBehavior(code);

  // 2. Validate HC-SR04 Ultrasonic wiring if referenced in code
  if (behavior.usesUltrasonic) {
    const hcsr04 = components.find(
      (c) => c.specId === 'hc-sr04' || c.specId === 'ultrasonic-water-level'
    );
    if (!hcsr04) {
      errors.push(
        '[WIRING ERROR] Code uses ultrasonic ranging (TRIG/ECHO/pulseIn), but no HC-SR04 sensor is placed.'
      );
    } else {
      if (!isPinConnectedToBoardPin(hcsr04.instanceId, 'vcc', ['5v', '3v3', 'vbus', 'vin'])) {
        errors.push('[WIRING ERROR] HC-SR04 VCC is not connected to board 5V power.');
      }
      if (!isPinConnectedToBoardPin(hcsr04.instanceId, 'gnd', ['gnd', 'gnd1', 'gnd2', 'gnd_top'])) {
        errors.push('[WIRING ERROR] HC-SR04 GND is not connected to board GND.');
      }

      // Resolve TRIG & ECHO pin numbers from code
      const trigPin =
        constants.get('TRIG_PIN') ||
        constants.get('TRIG') ||
        constants.get('trigPin') ||
        'd9';
      const echoPin =
        constants.get('ECHO_PIN') ||
        constants.get('ECHO') ||
        constants.get('echoPin') ||
        'd10';

      if (!isPinConnectedToBoardPin(hcsr04.instanceId, 'trig', [trigPin])) {
        errors.push(
          `[WIRING ERROR] Code expects TRIG on ${trigPin.toUpperCase()}, but HC-SR04 TRIG is not wired to ${trigPin.toUpperCase()}.`
        );
      }
      if (!isPinConnectedToBoardPin(hcsr04.instanceId, 'echo', [echoPin])) {
        errors.push(
          `[WIRING ERROR] Code expects ECHO on ${echoPin.toUpperCase()}, but HC-SR04 ECHO is not wired to ${echoPin.toUpperCase()}.`
        );
      }
    }
  }

  // 3. Validate digitalWrite / pinMode pins & LEDs
  const pinCalls = new Set<string>();
  const callRegex = /\b(?:pinMode|digitalWrite)\s*\(\s*([^,]+)\s*,/g;
  let cm: RegExpExecArray | null;
  while ((cm = callRegex.exec(cleaned)) !== null) {
    const resolved = resolveArgPin(cm[1], constants);
    if (resolved) pinCalls.add(resolved);
  }

  const ledComps = components.filter((c) => c.specId === 'led-5mm');
  for (const led of ledComps) {
    const anodeConns = getConnectionsForPin(led.instanceId, 'anode');
    const cathodeConns = getConnectionsForPin(led.instanceId, 'cathode');

    if (anodeConns.length === 0) {
      errors.push('[WIRING ERROR] LED Bulb Anode (+) is not wired to any microcontroller pin.');
    } else if (pinCalls.size > 0) {
      const wiredToCodePin = Array.from(pinCalls).some((pid) =>
        isPinConnectedToBoardPin(led.instanceId, 'anode', [pid])
      );
      if (!wiredToCodePin) {
        const expectedList = Array.from(pinCalls)
          .map((p) => p.toUpperCase())
          .join(', ');
        errors.push(
          `[WIRING ERROR] LED Bulb Anode (+) is not wired to the pin(s) used in code (${expectedList}).`
        );
      }
    }

    if (
      cathodeConns.length === 0 ||
      !isPinConnectedToBoardPin(led.instanceId, 'cathode', ['gnd', 'gnd1', 'gnd2', 'gnd_top'])
    ) {
      errors.push('[WIRING ERROR] LED Bulb Cathode (-) is not connected to board GND.');
    }
  }

  // If code writes to a non-onboard pin (not D13) and nothing is connected to that pin on the board
  for (const pid of pinCalls) {
    if (pid === 'd13') continue; // D13 has onboard LED on Arduino Uno
    const boardConns = getConnectionsForPin(board.instanceId, pid);
    if (boardConns.length === 0) {
      errors.push(
        `[WIRING ERROR] Code configures/drives pin ${pid.toUpperCase()}, but nothing is wired to ${pid.toUpperCase()} on ${board.name}.`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    verifiedCount: wires.length,
  };
}
