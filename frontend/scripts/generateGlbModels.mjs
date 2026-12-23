import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

// Minimal FileReader polyfill for Node.js so GLTFExporter binary mode works cleanly
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class FileReader {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((buf) => {
        this.result = buf;
        if (this.onloadend) this.onloadend({ target: this });
        if (this.onload) this.onload({ target: this });
      });
    }
  };
}

const ROOT = path.resolve('public/models');
for (const dir of ['sensors', 'boards', 'components']) {
  fs.mkdirSync(path.join(ROOT, dir), { recursive: true });
}

const exporter = new GLTFExporter();

function exportGlb(group, outPath) {
  return new Promise((resolve, reject) => {
    exporter.parse(
      group,
      (result) => {
        if (result instanceof ArrayBuffer) {
          fs.writeFileSync(outPath, Buffer.from(result));
          resolve();
        } else {
          reject(new Error(`Expected ArrayBuffer for ${outPath}`));
        }
      },
      (err) => reject(err),
      { binary: true }
    );
  });
}

function box(w, h, d, color, metalness = 0.1, roughness = 0.5) {
  const mat = new THREE.MeshStandardMaterial({ color, metalness, roughness });
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
}

function cyl(rt, rb, h, color, metalness = 0.2, roughness = 0.4, seg = 20) {
  const mat = new THREE.MeshStandardMaterial({ color, metalness, roughness });
  return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
}

function addPins(group, count, startX, stepX, y, z, length = 0.18, color = 0xEAB308) {
  for (let i = 0; i < count; i++) {
    const pin = box(0.03, length, 0.03, color, 0.85, 0.2);
    pin.position.set(startX + i * stepX, y, z);
    group.add(pin);
  }
}

function addMountingHoles(group, positions, y, r = 0.045) {
  for (const [x, z] of positions) {
    const ring = cyl(r, r, 0.065, 0xF59E0B, 0.85, 0.25, 16);
    ring.position.set(x, y, z);
    group.add(ring);
  }
}

// ---------------- SENSORS ----------------
function buildHCSR04() {
  const g = new THREE.Group();
  const pcb = box(1.35, 0.06, 0.6, 0x1D4ED8, 0.15, 0.42);
  pcb.position.set(0, 0.3, 0);
  pcb.rotation.x = Math.PI / 2;
  g.add(pcb);

  for (const sx of [-0.36, 0.36]) {
    const can = cyl(0.22, 0.22, 0.26, 0xCBD5E1, 0.9, 0.22, 28);
    can.rotation.x = Math.PI / 2;
    can.position.set(sx, 0.3, 0.16);
    g.add(can);
    const meshCore = cyl(0.18, 0.18, 0.02, 0x0F172A, 0.2, 0.8, 24);
    meshCore.rotation.x = Math.PI / 2;
    meshCore.position.set(sx, 0.3, 0.295);
    g.add(meshCore);
    const cone = cyl(0.05, 0.12, 0.05, 0x94A3B8, 0.85, 0.25, 18);
    cone.rotation.x = Math.PI / 2;
    cone.position.set(sx, 0.3, 0.27);
    g.add(cone);
  }
  const crystal = box(0.24, 0.08, 0.07, 0xE2E8F0, 0.88, 0.2);
  crystal.position.set(0, 0.46, -0.05);
  g.add(crystal);
  for (const ix of [-0.35, 0, 0.35]) {
    const ic = box(0.18, 0.12, 0.04, 0x0F172A, 0.2, 0.4);
    ic.position.set(ix, 0.3, -0.05);
    g.add(ic);
  }
  addMountingHoles(g, [[-0.6, 0.52], [0.6, 0.52], [-0.6, 0.08], [0.6, 0.08]], 0.0);
  addPins(g, 4, -0.24, 0.16, 0.0, 0.06, 0.2, 0xF59E0B);
  return g;
}

function buildDHT(is22) {
  const g = new THREE.Group();
  const body = box(0.5, 0.62, 0.25, is22 ? 0xF8FAFC : 0x0284C7, 0.05, 0.45);
  body.position.set(0, 0.34, 0);
  g.add(body);
  const grille = box(0.36, 0.36, 0.02, is22 ? 0xCBD5E1 : 0x0369A1, 0.1, 0.7);
  grille.position.set(0, 0.38, 0.128);
  g.add(grille);
  if (is22) {
    const tab = box(0.24, 0.12, 0.06, 0xF8FAFC, 0.05, 0.5);
    tab.position.set(0, 0.7, -0.06);
    g.add(tab);
  }
  addPins(g, 4, -0.18, 0.12, 0.0, 0.04, 0.18, 0xCBD5E1);
  return g;
}

function buildLM35() {
  const g = new THREE.Group();
  const body = cyl(0.14, 0.14, 0.24, 0x0F172A, 0.1, 0.5, 16);
  body.position.set(0, 0.28, 0);
  g.add(body);
  const flat = box(0.24, 0.24, 0.08, 0x1E293B, 0.1, 0.5);
  flat.position.set(0, 0.28, 0.09);
  g.add(flat);
  addPins(g, 3, -0.1, 0.1, 0.08, 0.0, 0.24, 0xCBD5E1);
  return g;
}

function buildMPU6050() {
  const g = new THREE.Group();
  const pcb = box(0.65, 0.05, 0.5, 0x1D4ED8, 0.15, 0.45);
  pcb.position.set(0, 0.04, 0);
  g.add(pcb);
  const ic = box(0.16, 0.04, 0.16, 0x0F172A, 0.2, 0.4);
  ic.position.set(0, 0.08, 0);
  g.add(ic);
  addMountingHoles(g, [[-0.25, -0.18], [0.25, -0.18]], 0.04);
  addPins(g, 8, -0.28, 0.08, 0.0, 0.2, 0.16, 0xF59E0B);
  return g;
}

function buildMQ(is135) {
  const g = new THREE.Group();
  const pcb = box(0.95, 0.06, 0.6, is135 ? 0x1D4ED8 : 0xDC2626, 0.15, 0.45);
  pcb.position.set(0, 0.04, 0);
  g.add(pcb);
  const base = cyl(0.23, 0.23, 0.06, 0x0F172A, 0.1, 0.6, 24);
  base.position.set(-0.14, 0.09, 0);
  g.add(base);
  const mesh = cyl(0.2, 0.2, 0.34, 0x94A3B8, 0.85, 0.35, 24);
  mesh.position.set(-0.14, 0.28, 0);
  g.add(mesh);
  const pot = box(0.16, 0.11, 0.16, 0x2563EB, 0.1, 0.5);
  pot.position.set(0.28, 0.11, 0);
  g.add(pot);
  addPins(g, 4, 0.28, 0.0, 0.0, 0.24, 0.16, 0xF59E0B);
  addPins(g, 4, -0.18, 0.12, 0.0, 0.25, 0.16, 0xF59E0B);
  return g;
}

function buildPIR() {
  const g = new THREE.Group();
  const pcb = box(0.9, 0.06, 0.68, 0x16A34A, 0.15, 0.45);
  pcb.position.set(0, 0.04, 0);
  g.add(pcb);
  const domeMat = new THREE.MeshStandardMaterial({
    color: 0xFFFFFF,
    roughness: 0.28,
    metalness: 0.05,
    transparent: true,
    opacity: 0.92,
  });
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    domeMat
  );
  dome.position.set(0, 0.07, 0);
  g.add(dome);
  addMountingHoles(g, [[-0.38, 0], [0.38, 0]], 0.04);
  addPins(g, 3, -0.1, 0.1, 0.0, 0.28, 0.16, 0xF59E0B);
  return g;
}

function buildModuleSensor(pcbColor, headType) {
  const g = new THREE.Group();
  const pcb = box(0.92, 0.05, 0.45, pcbColor, 0.15, 0.45);
  pcb.position.set(0, 0.04, 0);
  g.add(pcb);
  const pot = box(0.16, 0.1, 0.16, 0x2563EB, 0.1, 0.5);
  pot.position.set(0.05, 0.1, 0.06);
  g.add(pot);
  const ic = box(0.18, 0.04, 0.12, 0x0F172A, 0.2, 0.4);
  ic.position.set(0.05, 0.08, -0.1);
  g.add(ic);

  if (headType === 'ldr') {
    const disc = cyl(0.11, 0.11, 0.04, 0xF59E0B, 0.2, 0.4, 20);
    disc.rotation.z = Math.PI / 2;
    disc.position.set(-0.38, 0.12, 0);
    g.add(disc);
  } else if (headType === 'ir') {
    const led1 = cyl(0.06, 0.06, 0.18, 0x1E293B, 0.1, 0.3, 16);
    led1.rotation.z = Math.PI / 2;
    led1.position.set(-0.46, 0.08, -0.09);
    g.add(led1);
    const led2 = cyl(0.06, 0.06, 0.18, 0xE2E8F0, 0.1, 0.2, 16);
    led2.rotation.z = Math.PI / 2;
    led2.position.set(-0.46, 0.08, 0.09);
    g.add(led2);
  } else if (headType === 'flame') {
    const ir = cyl(0.07, 0.07, 0.2, 0x0F172A, 0.2, 0.2, 16);
    ir.rotation.z = Math.PI / 2;
    ir.position.set(-0.46, 0.09, 0);
    g.add(ir);
  } else if (headType === 'sound') {
    const mic = cyl(0.14, 0.14, 0.14, 0xCBD5E1, 0.85, 0.25, 20);
    mic.rotation.z = Math.PI / 2;
    mic.position.set(-0.44, 0.12, 0);
    g.add(mic);
  }
  addPins(g, 3, -0.1, 0.1, 0.0, 0.22, 0.14, 0xF59E0B);
  return g;
}

function buildSoilOrWater(isRain) {
  const g = new THREE.Group();
  const pcb = box(isRain ? 0.9 : 0.52, 0.05, isRain ? 1.1 : 1.35, isRain ? 0x1E293B : 0x0F172A, 0.15, 0.45);
  pcb.position.set(0, 0.04, 0.1);
  g.add(pcb);
  const traces = box(isRain ? 0.72 : 0.36, 0.01, isRain ? 0.78 : 0.82, 0xF59E0B, 0.7, 0.3);
  traces.position.set(0, 0.07, 0.25);
  g.add(traces);
  const header = box(0.24, 0.08, 0.12, 0xF8FAFC, 0.1, 0.5);
  header.position.set(0, 0.09, -0.45);
  g.add(header);
  addPins(g, 3, -0.1, 0.1, 0.0, -0.48, 0.14, 0xF59E0B);
  return g;
}

function buildBMP280() {
  const g = new THREE.Group();
  const pcb = box(0.42, 0.04, 0.48, 0x7C3AED, 0.15, 0.45);
  pcb.position.set(0, 0.04, 0);
  g.add(pcb);
  const sensorCan = box(0.11, 0.04, 0.11, 0xCBD5E1, 0.85, 0.25);
  sensorCan.position.set(0, 0.08, 0);
  g.add(sensorCan);
  addPins(g, 6, -0.15, 0.06, 0.0, 0.2, 0.14, 0xF59E0B);
  return g;
}

function buildRFID() {
  const g = new THREE.Group();
  const pcb = box(1.15, 0.05, 1.55, 0x1D4ED8, 0.15, 0.45);
  pcb.position.set(0, 0.04, 0);
  g.add(pcb);
  const coil = box(0.85, 0.015, 0.85, 0xF59E0B, 0.65, 0.35);
  coil.position.set(0, 0.07, -0.2);
  g.add(coil);
  const ic = box(0.22, 0.04, 0.22, 0x0F172A, 0.2, 0.4);
  ic.position.set(0, 0.08, 0.38);
  g.add(ic);
  addPins(g, 8, -0.35, 0.1, 0.0, 0.72, 0.16, 0xF59E0B);
  return g;
}

function addFemaleHeader(group, pinCount, startX, stepX, y, z) {
  const length = pinCount * stepX + 0.06;
  const housing = box(length, 0.13, 0.09, 0x111827, 0.1, 0.45);
  housing.position.set(startX + ((pinCount - 1) * stepX) / 2, y, z);
  group.add(housing);
  // Individual recessed socket holes with subtle metallic contact inside
  for (let i = 0; i < pinCount; i++) {
    const hole = box(0.036, 0.015, 0.036, 0x020617, 0.2, 0.7);
    hole.position.set(startX + i * stepX, y + 0.066, z);
    group.add(hole);
  }
}

function addDualRowMaleHeader(group, cols, startX, stepX, y, z, rowGap = 0.085) {
  const length = cols * stepX + 0.04;
  const spacer = box(length, 0.04, rowGap + 0.07, 0x111827, 0.1, 0.5);
  spacer.position.set(startX + ((cols - 1) * stepX) / 2, y, z);
  group.add(spacer);
  for (const rz of [-rowGap / 2, rowGap / 2]) {
    addPins(group, cols, startX, stepX, y + 0.04, z + rz, 0.15, 0xEAB308);
  }
}

// ---------------- BOARDS ----------------
function buildArduino(isMega) {
  const g = new THREE.Group();
  const w = isMega ? 2.65 : 2.15;
  const pcb = box(w, 0.075, 1.42, isMega ? 0x0284C7 : 0x003D99, 0.12, 0.35);
  pcb.position.set(0, 0.038, 0);
  g.add(pcb);

  const usb = box(0.46, 0.25, 0.36, 0xD1D5DB, 0.9, 0.2);
  usb.position.set(-w / 2 + 0.08, 0.19, -0.2);
  g.add(usb);

  const barrel = box(0.44, 0.22, 0.27, 0x111827, 0.1, 0.45);
  barrel.position.set(-w / 2 + 0.14, 0.17, 0.44);
  g.add(barrel);

  const rstBase = box(0.16, 0.05, 0.16, 0xE2E8F0, 0.4, 0.35);
  rstBase.position.set(-w / 2 + 0.22, 0.095, -0.56);
  g.add(rstBase);
  const rstCap = cyl(0.045, 0.045, 0.05, 0xDC2626, 0.1, 0.4, 16);
  rstCap.position.set(-w / 2 + 0.22, 0.125, -0.56);
  g.add(rstCap);

  const crystal = cyl(0.065, 0.065, 0.22, 0xE2E8F0, 0.9, 0.18, 16);
  crystal.rotation.z = Math.PI / 2;
  crystal.position.set(-0.56, 0.1, -0.34);
  g.add(crystal);

  const ch340 = box(0.28, 0.045, 0.14, 0x111827, 0.15, 0.45);
  ch340.position.set(-0.54, 0.095, -0.1);
  g.add(ch340);

  const regBody = box(0.14, 0.05, 0.18, 0x111827, 0.15, 0.45);
  regBody.position.set(-0.82, 0.095, 0.2);
  g.add(regBody);
  const regTab = box(0.08, 0.04, 0.12, 0xCBD5E1, 0.85, 0.22);
  regTab.position.set(-0.74, 0.09, 0.2);
  g.add(regTab);

  const lm358 = box(0.14, 0.04, 0.12, 0x111827, 0.15, 0.45);
  lm358.position.set(-0.32, 0.095, 0.18);
  g.add(lm358);

  for (const cx of [-0.56, -0.35]) {
    const capBase = box(0.17, 0.03, 0.17, 0x111827, 0.1, 0.5);
    capBase.position.set(cx, 0.09, 0.46);
    g.add(capBase);
    const capCan = cyl(0.075, 0.075, 0.15, 0xCBD5E1, 0.85, 0.22, 20);
    capCan.position.set(cx, 0.17, 0.46);
    g.add(capCan);
  }

  const mcu = box(isMega ? 0.55 : 0.24, 0.05, isMega ? 0.55 : 0.24, 0x111827, 0.2, 0.4);
  mcu.position.set(0.26, 0.098, -0.02);
  g.add(mcu);
  const mcuLeads = box(isMega ? 0.62 : 0.3, 0.02, isMega ? 0.62 : 0.3, 0xCBD5E1, 0.85, 0.22);
  mcuLeads.position.set(0.26, 0.082, -0.02);
  g.add(mcuLeads);

  // Individual female pin header sockets (10 + 8 top, 7 + 6 bottom)
  addFemaleHeader(g, 10, -0.58, 0.075, 0.14, -0.62);
  addFemaleHeader(g, 8, 0.28, 0.085, 0.14, -0.62);
  addFemaleHeader(g, 7, -0.22, 0.1, 0.14, 0.62);
  addFemaleHeader(g, 6, 0.53, 0.084, 0.14, 0.62);

  // 2x3 Gold ICSP header on far right
  addDualRowMaleHeader(g, 3, w / 2 - 0.24, 0.07, 0.1, -0.02, 0.07);

  addMountingHoles(
    g,
    [
      [-w / 2 + 0.42, -0.58],
      [w / 2 - 0.12, -0.5],
      [w / 2 - 0.12, 0.52],
      [-0.68, 0.58],
    ],
    0.045
  );
  return g;
}

function buildESP(is32) {
  const g = new THREE.Group();
  const pcb = box(1.75, 0.07, 0.96, 0x0F172A, 0.15, 0.42);
  pcb.position.set(0, 0.035, 0);
  g.add(pcb);
  const shield = box(0.66, 0.12, 0.62, 0xCBD5E1, 0.88, 0.22);
  shield.position.set(-0.36, 0.13, 0);
  g.add(shield);
  const ant = box(0.2, 0.02, 0.56, 0xF59E0B, 0.75, 0.28);
  ant.position.set(-0.78, 0.082, 0);
  g.add(ant);
  // CP2102 USB-UART & AMS1117 regulator
  const uart = box(0.16, 0.04, 0.16, 0x111827, 0.2, 0.4);
  uart.position.set(0.45, 0.09, 0);
  g.add(uart);
  const reg = box(0.14, 0.05, 0.18, 0x111827, 0.2, 0.4);
  reg.position.set(0.22, 0.095, 0.12);
  g.add(reg);
  // EN & BOOT tactile buttons
  for (const bz of [-0.2, 0.2]) {
    const btn = box(0.11, 0.05, 0.09, 0xCBD5E1, 0.6, 0.3);
    btn.position.set(0.64, 0.095, bz);
    g.add(btn);
  }
  const usb = box(0.2, 0.09, 0.24, 0x94A3B8, 0.88, 0.22);
  usb.position.set(0.8, 0.1, 0);
  g.add(usb);

  // Dual 15-pin male headers with black spacers & gold pins
  const pinCount = is32 ? 15 : 15;
  for (const pz of [-0.41, 0.41]) {
    const spacer = box(1.38, 0.045, 0.08, 0x111827, 0.1, 0.5);
    spacer.position.set(0.06, 0.092, pz);
    g.add(spacer);
    addPins(g, pinCount, -0.58, 0.09, 0.02, pz, 0.2, 0xEAB308);
  }
  addMountingHoles(g, [[0.76, -0.4], [0.76, 0.4]], 0.035);
  return g;
}

function buildRPi(is5) {
  const g = new THREE.Group();
  const pcb = box(2.3, 0.07, 1.48, 0x15803D, 0.15, 0.42);
  pcb.position.set(0, 0.035, 0);
  g.add(pcb);
  const soc = box(0.45, 0.06, 0.45, is5 ? 0xCBD5E1 : 0x1E293B, 0.75, 0.28);
  soc.position.set(-0.08, 0.1, 0);
  g.add(soc);
  if (is5) {
    const rp1 = box(0.26, 0.04, 0.26, 0x0F172A, 0.2, 0.4);
    rp1.position.set(0.38, 0.09, 0.15);
    g.add(rp1);
  }
  // 40-pin (2x20) Gold GPIO Male Header
  addDualRowMaleHeader(g, 20, -0.82, 0.082, 0.095, -0.62, 0.08);
  // Dual USB-A stacks + Gigabit Ethernet RJ45
  for (const [z, col] of [[-0.4, 0xCBD5E1], [0.05, 0xCBD5E1], [0.46, 0x94A3B8]]) {
    const port = box(0.38, 0.28, 0.36, col, 0.88, 0.22);
    port.position.set(0.96, 0.21, z);
    g.add(port);
  }
  // USB-C power & dual micro-HDMI
  for (const hx of [-0.72, -0.44, -0.18]) {
    const hdmi = box(0.18, 0.09, 0.16, 0xCBD5E1, 0.85, 0.22);
    hdmi.position.set(hx, 0.11, 0.68);
    g.add(hdmi);
  }
  addMountingHoles(g, [[-0.95, -0.6], [0.68, -0.6], [-0.95, 0.6], [0.68, 0.6]], 0.04);
  return g;
}

function buildPico(hasWifi) {
  const g = new THREE.Group();
  const pcb = box(1.62, 0.06, 0.72, 0x15803D, 0.15, 0.42);
  pcb.position.set(0, 0.03, 0);
  g.add(pcb);
  const chip = box(0.26, 0.045, 0.26, 0x0F172A, 0.2, 0.4);
  chip.position.set(0, 0.082, 0);
  g.add(chip);
  const bootsel = box(0.13, 0.05, 0.11, 0xF8FAFC, 0.1, 0.4);
  bootsel.position.set(-0.34, 0.085, -0.1);
  g.add(bootsel);
  if (hasWifi) {
    const rf = box(0.36, 0.08, 0.34, 0xCBD5E1, 0.88, 0.22);
    rf.position.set(0.45, 0.1, 0);
    g.add(rf);
  }
  const usb = box(0.18, 0.08, 0.22, 0xCBD5E1, 0.88, 0.2);
  usb.position.set(-0.74, 0.085, 0);
  g.add(usb);
  for (const pz of [-0.29, 0.29]) {
    const spacer = box(1.42, 0.04, 0.07, 0x111827, 0.1, 0.5);
    spacer.position.set(0.04, 0.08, pz);
    g.add(spacer);
    addPins(g, 20, -0.68, 0.075, 0.02, pz, 0.18, 0xEAB308);
  }
  return g;
}

// ---------------- COMPONENTS ----------------
function buildBreadboard() {
  const g = new THREE.Group();
  const base = box(2.2, 0.14, 1.3, 0xF8FAFC, 0.05, 0.55);
  base.position.set(0, 0.07, 0);
  g.add(base);
  const channel = box(2.1, 0.012, 0.12, 0xE2E8F0, 0.05, 0.7);
  channel.position.set(0, 0.142, 0);
  g.add(channel);
  const posRail = box(2.0, 0.005, 0.03, 0xDC2626, 0.05, 0.5);
  posRail.position.set(0, 0.144, 0.56);
  g.add(posRail);
  const gndRail = box(2.0, 0.005, 0.03, 0x2563EB, 0.05, 0.5);
  gndRail.position.set(0, 0.144, -0.56);
  g.add(gndRail);
  return g;
}

function buildLED(isRgb = false) {
  const g = new THREE.Group();
  const legCount = isRgb ? 4 : 2;
  const startX = isRgb ? -0.09 : -0.06;
  const stepX = isRgb ? 0.06 : 0.12;
  for (let i = 0; i < legCount; i++) {
    const leg = cyl(0.014, 0.014, i === 1 ? 0.28 : 0.23, 0xCBD5E1, 0.85, 0.2, 10);
    leg.position.set(startX + i * stepX, 0.08, 0);
    g.add(leg);
  }
  const dome = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.11, 0.12, 8, 16),
    new THREE.MeshStandardMaterial({
      color: isRgb ? 0xF8FAFC : 0x38BDF8,
      roughness: 0.18,
      transparent: true,
      opacity: 0.9,
    })
  );
  dome.position.set(0, 0.28, 0);
  g.add(dome);
  return g;
}

function buildResistor() {
  const g = new THREE.Group();
  const body = cyl(0.06, 0.06, 0.28, 0xE7C697, 0.1, 0.5, 16);
  body.rotation.z = Math.PI / 2;
  body.position.set(0, 0.15, 0);
  g.add(body);
  const bands = [
    [-0.08, 0xDC2626],
    [-0.03, 0xDC2626],
    [0.02, 0x78350F],
    [0.08, 0xF59E0B],
  ];
  for (const [bx, col] of bands) {
    const band = cyl(0.062, 0.062, 0.022, col, 0.2, 0.4, 16);
    band.rotation.z = Math.PI / 2;
    band.position.set(bx, 0.15, 0);
    g.add(band);
  }
  const lead = cyl(0.012, 0.012, 0.72, 0xCBD5E1, 0.85, 0.2, 10);
  lead.rotation.z = Math.PI / 2;
  lead.position.set(0, 0.15, 0);
  g.add(lead);
  return g;
}

function buildCapacitor() {
  const g = new THREE.Group();
  const body = cyl(0.12, 0.12, 0.34, 0x1E40AF, 0.3, 0.35, 20);
  body.position.set(0, 0.24, 0);
  g.add(body);
  addPins(g, 2, -0.05, 0.1, 0.06, 0.0, 0.18, 0xCBD5E1);
  return g;
}

function buildMotor(type) {
  const g = new THREE.Group();
  if (type === 'servo') {
    const body = box(0.68, 0.44, 0.34, 0x2563EB, 0.1, 0.4);
    body.position.set(0, 0.22, 0);
    g.add(body);
    const gear = cyl(0.09, 0.09, 0.12, 0xFFFFFF, 0.1, 0.4, 16);
    gear.position.set(0.15, 0.48, 0);
    g.add(gear);
    const horn = box(0.36, 0.04, 0.09, 0xFFFFFF, 0.1, 0.4);
    horn.position.set(0.28, 0.53, 0);
    g.add(horn);
  } else if (type === 'dc') {
    const body = cyl(0.24, 0.24, 0.65, 0xCBD5E1, 0.8, 0.3, 24);
    body.rotation.z = Math.PI / 2;
    body.position.set(0, 0.24, 0);
    g.add(body);
    const shaft = cyl(0.04, 0.04, 0.26, 0x94A3B8, 0.9, 0.2, 14);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(0.42, 0.24, 0);
    g.add(shaft);
  } else {
    const body = cyl(0.38, 0.38, 0.35, 0x94A3B8, 0.8, 0.3, 24);
    body.position.set(0, 0.18, 0);
    g.add(body);
    const shaft = cyl(0.05, 0.05, 0.2, 0xF59E0B, 0.8, 0.25, 16);
    shaft.position.set(0, 0.44, 0);
    g.add(shaft);
  }
  return g;
}

function buildLCD1602() {
  const g = new THREE.Group();
  const pcb = box(1.95, 0.06, 0.92, 0x15803D, 0.15, 0.45);
  pcb.position.set(0, 0.05, 0);
  g.add(pcb);
  const bezel = box(1.75, 0.12, 0.68, 0x0F172A, 0.2, 0.4);
  bezel.position.set(0, 0.13, 0);
  g.add(bezel);
  const screen = box(1.55, 0.015, 0.48, 0x2563EB, 0.1, 0.2);
  screen.position.set(0, 0.195, 0);
  g.add(screen);
  return g;
}

function buildOLED() {
  const g = new THREE.Group();
  const pcb = box(0.92, 0.06, 0.78, 0x1E40AF, 0.15, 0.45);
  pcb.position.set(0, 0.06, 0);
  g.add(pcb);
  const screen = box(0.78, 0.04, 0.48, 0x020617, 0.1, 0.2);
  screen.position.set(0, 0.11, 0);
  g.add(screen);
  addPins(g, 4, -0.18, 0.12, 0.0, 0.34, 0.14, 0xF59E0B);
  return g;
}

function buildRelay() {
  const g = new THREE.Group();
  const pcb = box(1.05, 0.06, 0.65, 0x1E40AF, 0.15, 0.45);
  pcb.position.set(0, 0.04, 0);
  g.add(pcb);
  const cube = box(0.52, 0.34, 0.42, 0x2563EB, 0.1, 0.35);
  cube.position.set(-0.1, 0.23, 0);
  g.add(cube);
  const term = box(0.22, 0.2, 0.48, 0x16A34A, 0.1, 0.5);
  term.position.set(0.36, 0.16, 0);
  g.add(term);
  addPins(g, 3, -0.42, 0.0, 0.0, 0.26, 0.14, 0xF59E0B);
  return g;
}

function buildPowerSupply() {
  const g = new THREE.Group();
  const pcb = box(1.2, 0.06, 0.68, 0x1E293B, 0.15, 0.5);
  pcb.position.set(0, 0.04, 0);
  g.add(pcb);
  const jack = box(0.34, 0.2, 0.24, 0x0F172A, 0.1, 0.5);
  jack.position.set(-0.42, 0.16, -0.1);
  g.add(jack);
  const usb = box(0.34, 0.18, 0.32, 0xCBD5E1, 0.85, 0.2);
  usb.position.set(0.36, 0.15, -0.05);
  g.add(usb);
  return g;
}

function buildBuzzer() {
  const g = new THREE.Group();
  const body = cyl(0.26, 0.26, 0.24, 0x0F172A, 0.1, 0.4, 24);
  body.position.set(0, 0.16, 0);
  g.add(body);
  addPins(g, 2, -0.08, 0.16, 0.02, 0.0, 0.14, 0xCBD5E1);
  return g;
}

function buildPushButton(is6mm) {
  const g = new THREE.Group();
  const s = is6mm ? 0.65 : 1.0;
  // Tactile switch body
  const base = box(0.38 * s, 0.14 * s, 0.38 * s, 0x1E293B, 0.1, 0.5);
  base.position.set(0, 0.1 * s, 0);
  g.add(base);
  // Metallic top cover plate
  const plate = box(0.39 * s, 0.03 * s, 0.39 * s, 0xCBD5E1, 0.85, 0.25);
  plate.position.set(0, 0.18 * s, 0);
  g.add(plate);
  // Plunger cap (blue/red/black)
  const cap = cyl(0.11 * s, 0.11 * s, 0.14 * s, is6mm ? 0x2563EB : 0xDC2626, 0.1, 0.35, 20);
  cap.position.set(0, 0.25 * s, 0);
  g.add(cap);
  // 4 corner gull-wing pins
  for (const px of [-0.16 * s, 0.16 * s]) {
    for (const pz of [-0.18 * s, 0.18 * s]) {
      const p = box(0.035, 0.14 * s, 0.035, 0xCBD5E1, 0.85, 0.2);
      p.position.set(px, 0.04 * s, pz);
      g.add(p);
    }
  }
  return g;
}

function buildHC05() {
  const g = new THREE.Group();
  const pcb = box(0.95, 0.06, 0.52, 0x1D4ED8, 0.15, 0.45);
  pcb.position.set(0, 0.04, 0);
  g.add(pcb);
  const daughter = box(0.68, 0.04, 0.36, 0x16A34A, 0.15, 0.45);
  daughter.position.set(-0.08, 0.09, 0);
  g.add(daughter);
  addPins(g, 6, -0.25, 0.1, 0.0, 0.22, 0.14, 0xF59E0B);
  return g;
}

const TARGETS = [
  ['sensors/hc-sr04.glb', buildHCSR04],
  ['sensors/dht11.glb', () => buildDHT(false)],
  ['sensors/dht22.glb', () => buildDHT(true)],
  ['sensors/lm35.glb', buildLM35],
  ['sensors/mpu6050.glb', buildMPU6050],
  ['sensors/mq2.glb', () => buildMQ(false)],
  ['sensors/mq135.glb', () => buildMQ(true)],
  ['sensors/pir-hc-sr501.glb', buildPIR],
  ['sensors/ldr.glb', () => buildModuleSensor(0x1D4ED8, 'ldr')],
  ['sensors/ir-sensor.glb', () => buildModuleSensor(0x1D4ED8, 'ir')],
  ['sensors/soil-moisture.glb', () => buildSoilOrWater(false)],
  ['sensors/rain-sensor.glb', () => buildSoilOrWater(true)],
  ['sensors/flame-sensor.glb', () => buildModuleSensor(0xDC2626, 'flame')],
  ['sensors/bmp280.glb', buildBMP280],
  ['sensors/rfid-rc522.glb', buildRFID],
  ['sensors/sound-sensor.glb', () => buildModuleSensor(0xDC2626, 'sound')],
  ['sensors/water-level.glb', () => buildSoilOrWater(true)],
  ['sensors/ultrasonic-water-level.glb', buildHCSR04],
  ['boards/arduino-uno.glb', () => buildArduino(false)],
  ['boards/arduino-mega.glb', () => buildArduino(true)],
  ['boards/esp32-devkit.glb', () => buildESP(true)],
  ['boards/esp8266-nodemcu.glb', () => buildESP(false)],
  ['boards/raspberry-pi-4.glb', () => buildRPi(false)],
  ['boards/raspberry-pi-5.glb', () => buildRPi(true)],
  ['boards/raspberry-pi-pico.glb', () => buildPico(false)],
  ['boards/raspberry-pi-pico-w.glb', () => buildPico(true)],
  ['components/breadboard.glb', buildBreadboard],
  ['components/led.glb', () => buildLED(false)],
  ['components/led-rgb-disco.glb', () => buildLED(true)],
  ['components/resistor.glb', buildResistor],
  ['components/capacitor.glb', buildCapacitor],
  ['components/transistor.glb', buildLM35],
  ['components/diode.glb', buildResistor],
  ['components/relay.glb', buildRelay],
  ['components/servo-motor.glb', () => buildMotor('servo')],
  ['components/dc-motor.glb', () => buildMotor('dc')],
  ['components/stepper-motor.glb', () => buildMotor('stepper')],
  ['components/lcd-16x2.glb', buildLCD1602],
  ['components/oled-ssd1306.glb', buildOLED],
  ['components/power-supply.glb', buildPowerSupply],
  ['components/buzzer.glb', buildBuzzer],
  ['components/hc-05.glb', buildHC05],
  ['components/pushbutton-std.glb', () => buildPushButton(false)],
  ['components/pushbutton-6mm.glb', () => buildPushButton(true)],
];

async function main() {
  for (const [relPath, builder] of TARGETS) {
    const outPath = path.join(ROOT, relPath);
    await exportGlb(builder(), outPath);
  }
  console.log(`Generated ${TARGETS.length} GLB models in ${ROOT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
