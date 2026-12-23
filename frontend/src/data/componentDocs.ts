import type { HardwareSpec } from '../types/iot';

export interface ComponentReferenceDoc {
  overview: string;
  operationGuide: string[];
  wiringTips: string[];
  safetyNotes: string;
  codeSnippet: string;
}

const DOCS_BY_ID: Record<string, ComponentReferenceDoc> = {
  'arduino-uno': {
    overview:
      'The Arduino Uno R3 is an ATmega328P-based 5V microcontroller board featuring 14 digital I/O pins (6 PWM), 6 10-bit analog inputs, hardware UART, I2C (A4/A5), and SPI (D10–D13).',
    operationGuide: [
      'Power the board via USB-B (5V) or the DC barrel jack (7–12V regulated down to 5V).',
      'Configure pins as INPUT or OUTPUT in setup() using pinMode(pin, mode).',
      'Use digitalWrite() / digitalRead() for 5V logic, analogRead(A0..A5) for 0–1023 ADC readings, and analogWrite() on ~PWM pins (3, 5, 6, 9, 10, 11).',
      'Use Serial.begin(9600) to stream telemetry back to the Serial Monitor.',
    ],
    wiringTips: [
      'Always connect a shared GND between the Arduino Uno and all external sensors/breadboards.',
      'Use 220Ω–330Ω current-limiting resistors when driving LEDs on digital pins.',
    ],
    safetyNotes: 'Do not exceed 20 mA per I/O pin (40 mA absolute max) or apply >5.5V to any GPIO.',
    codeSnippet: `void setup() {\n  Serial.begin(9600);\n  pinMode(13, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(13, HIGH);\n  delay(500);\n  digitalWrite(13, LOW);\n  delay(500);\n}`,
  },
  'esp32-devkit': {
    overview:
      'The ESP32 DevKit V1 is a 3.3V dual-core 240 MHz Wi-Fi + Bluetooth LE microcontroller with 12-bit ADCs, capacitive touch pins, and flexible peripheral multiplexing.',
    operationGuide: [
      'Power via Micro-USB (5V) which regulates down to 3.3V for the ESP32 core.',
      'GPIO2 controls the onboard blue status LED on most DevKit V1 boards.',
      'Use ADC1 pins (GPIO32–GPIO39) for analog readings when Wi-Fi is active.',
    ],
    wiringTips: [
      'ESP32 GPIOs are strictly 3.3V logic — use a voltage divider if reading 5V ECHO pins (e.g. HC-SR04).',
      'GPIO34–GPIO39 are input-only and lack internal pull-up resistors.',
    ],
    safetyNotes: 'Never apply 5V directly to 3.3V GPIO pins.',
    codeSnippet: `const int LED = 2;\nvoid setup() {\n  Serial.begin(115200);\n  pinMode(LED, OUTPUT);\n}\nvoid loop() {\n  digitalWrite(LED, !digitalRead(LED));\n  delay(500);\n}`,
  },
  'hc-sr04': {
    overview:
      'The HC-SR04 uses 40 kHz ultrasonic sound waves to measure non-contact distance from 2 cm to 400 cm with ~3 mm resolution.',
    operationGuide: [
      'Send a 10 µs HIGH pulse to the TRIG pin to emit an 8-cycle 40 kHz ultrasonic burst.',
      'Measure the duration (in microseconds) that the ECHO pin stays HIGH using pulseIn(ECHO, HIGH).',
      'Compute distance using: Distance (cm) = (EchoTime_us * 0.0343) / 2.',
    ],
    wiringTips: [
      'Connect VCC to 5V and GND to GND.',
      'If using a 3.3V board (ESP32/Pico), step down the 5V ECHO signal using a 1kΩ/2kΩ resistor divider.',
    ],
    safetyNotes: 'Avoid mounting directly behind solid obstacles within 2 cm (blind zone).',
    codeSnippet: `const int TRIG = 9, ECHO = 10;\nvoid setup() {\n  Serial.begin(9600);\n  pinMode(TRIG, OUTPUT);\n  pinMode(ECHO, INPUT);\n}\nvoid loop() {\n  digitalWrite(TRIG, LOW); delayMicroseconds(2);\n  digitalWrite(TRIG, HIGH); delayMicroseconds(10);\n  digitalWrite(TRIG, LOW);\n  long us = pulseIn(ECHO, HIGH);\n  Serial.println((us * 0.0343) / 2.0);\n  delay(250);\n}`,
  },
  'dht11': {
    overview:
      'The DHT11 is a calibrated digital temperature (0–50°C) and relative humidity (20–80% RH) sensor communicating over a single-wire protocol.',
    operationGuide: [
      'Connect VCC (3.3–5V), DATA (to digital GPIO), leave NC unconnected, and connect GND.',
      'Include a 10kΩ pull-up resistor between DATA and VCC for reliable signal edges.',
      'Poll no faster than once every 1–2 seconds.',
    ],
    wiringTips: ['Pin order left-to-right facing the blue grille: VCC, DATA, NC, GND.'],
    safetyNotes: 'Do not reverse VCC and GND; allow 1 second stabilization after power-on.',
    codeSnippet: `#include <DHT.h>\nDHT dht(2, DHT11);\nvoid setup() { Serial.begin(9600); dht.begin(); }\nvoid loop() {\n  Serial.println(dht.readTemperature());\n  delay(2000);\n}`,
  },
  'dht22': {
    overview:
      'The DHT22 (AM2302) provides higher accuracy (-40°C to +80°C, 0–100% RH) over a single-wire digital interface.',
    operationGuide: [
      'Wire VCC to 3.3–5V, DATA to a digital pin with 10kΩ pull-up, and GND to ground.',
      'Sample at 0.5 Hz (every 2 seconds) for accurate readings.',
    ],
    wiringTips: ['Use a 10kΩ pull-up resistor on DATA for cable runs over 20 cm.'],
    safetyNotes: 'Avoid condensation directly on the sensing element.',
    codeSnippet: `#include <DHT.h>\nDHT dht(2, DHT22);\nvoid setup() { Serial.begin(9600); dht.begin(); }\nvoid loop() {\n  Serial.println(dht.readHumidity());\n  delay(2000);\n}`,
  },
  'led-5mm': {
    overview:
      'A 5mm standard LED emits light when forward-biased above its threshold voltage (~2.0–3.2V depending on color).',
    operationGuide: [
      'Connect the longer Anode (+) leg through a 220Ω resistor to a digital/PWM pin.',
      'Connect the shorter Cathode (-) leg (flat edge) to GND.',
      'Drive HIGH/LOW for blinking or analogWrite(0..255) for PWM brightness control.',
    ],
    wiringTips: ['Always use a 220Ω–330Ω series resistor to limit current below 20 mA.'],
    safetyNotes: 'Connecting directly to 5V without a resistor can burn out the LED and GPIO pin.',
    codeSnippet: `void setup() { pinMode(13, OUTPUT); }\nvoid loop() {\n  digitalWrite(13, HIGH); delay(500);\n  digitalWrite(13, LOW); delay(500);\n}`,
  },
  'led-rgb-disco': {
    overview:
      'A 4-pin common-cathode RGB LED combines Red, Green, and Blue emitters in one 5mm package for full-spectrum PWM color mixing.',
    operationGuide: [
      'Connect the longest pin (Common Cathode) to GND.',
      'Connect R, G, and B anodes through separate 220Ω resistors to 3 PWM pins (e.g. D9, D10, D11).',
      'Use analogWrite() on each channel to mix colors or cycle disco patterns.',
    ],
    wiringTips: ['Use one resistor per color channel (3 resistors total) for balanced brightness.'],
    safetyNotes: 'Red LEDs have a lower forward voltage (~2.0V) than Blue/Green (~3.2V).',
    codeSnippet: `void setup() { pinMode(9, OUTPUT); pinMode(10, OUTPUT); pinMode(11, OUTPUT); }\nvoid loop() {\n  analogWrite(9, 255); analogWrite(10, 0); analogWrite(11, 128);\n  delay(300);\n}`,
  },
  'pushbutton-std': {
    overview:
      'A 12×12mm momentary SPST-NO tactile switch that bridges its left/right terminal pairs while pressed.',
    operationGuide: [
      'Connect one side (1.l) to a digital input pin configured with pinMode(pin, INPUT_PULLUP).',
      'Connect the opposite side (2.l) to GND.',
      'digitalRead(pin) returns LOW when pressed and HIGH when released.',
    ],
    wiringTips: ['Legs on the same side (1.l–1.r and 2.l–2.r) are internally connected.'],
    safetyNotes: 'Use software debouncing (20–50 ms) to filter mechanical contact bounce.',
    codeSnippet: `void setup() {\n  pinMode(2, INPUT_PULLUP);\n  pinMode(13, OUTPUT);\n}\nvoid loop() {\n  digitalWrite(13, digitalRead(2) == LOW);\n}`,
  },
  'pushbutton-6mm': {
    overview:
      'A compact 6×6mm breadboard-friendly momentary tactile push button switch.',
    operationGuide: [
      'Straddle the center channel of a breadboard so opposite legs sit in separate terminal rows.',
      'Use INPUT_PULLUP on the microcontroller pin and connect the other side to GND.',
    ],
    wiringTips: ['Ideal for reset buttons, mode selectors, and keypad matrices.'],
    safetyNotes: 'Avoid excessive soldering heat on PCB-mount pins.',
    codeSnippet: `void setup() { pinMode(3, INPUT_PULLUP); }\nvoid loop() {\n  if (digitalRead(3) == LOW) { /* pressed */ }\n}`,
  },
};

export function getComponentDocumentation(spec: HardwareSpec): ComponentReferenceDoc {
  if (DOCS_BY_ID[spec.id]) {
    return DOCS_BY_ID[spec.id];
  }

  return {
    overview: `${spec.name} (${spec.category}) — ${spec.shortDescription}`,
    operationGuide: [
      `Supply ${spec.operatingVoltage} to the power pin and connect GND to your controller's ground.`,
      `Interface via ${spec.protocol} using one of the compatible boards: ${spec.compatibleBoards.join(', ')}.`,
      `Inspect the pinout table below to match each terminal's voltage and function before powering on.`,
    ],
    wiringTips: [
      `Verify ${spec.operatingVoltage} compatibility before connecting to 3.3V vs 5V boards.`,
      'Double-check VCC and GND polarity to prevent short circuits.',
    ],
    safetyNotes: `Operating limits: ${spec.operatingVoltage}, typical draw ${spec.currentDraw}.`,
    codeSnippet: `// ${spec.name} (${spec.protocol})\nvoid setup() {\n  Serial.begin(9600);\n}\nvoid loop() {\n  delay(500);\n}`,
  };
}
