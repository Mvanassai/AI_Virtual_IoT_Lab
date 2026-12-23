"""Official Hardware Database for Vision AI -> 3D Geometry & Pinout Linking."""

from typing import Any, Optional


def _pin(
    pid: str,
    label: str,
    ptype: str,
    offset: list[float],
    purpose: str,
    voltage: str,
    compatible: list[str],
) -> dict[str, Any]:
    return {
        "id": pid,
        "label": label,
        "type": ptype,
        "offset": offset,
        "purpose": purpose,
        "voltage": voltage,
        "compatibleConnections": compatible,
    }


OFFICIAL_HARDWARE_DB: list[dict[str, Any]] = [
    {
        "id": "arduino-uno",
        "name": "Arduino Uno R3",
        "category": "Arduino Boards",
        "modelPath": "/models/boards/arduino-uno.glb",
        "modelType": "board-uno",
        "operatingVoltage": "5V (7-12V Vin)",
        "currentDraw": "45 mA",
        "protocol": "UART, I2C, SPI",
        "dimensions": {"widthMm": 68.6, "heightMm": 53.4, "depthMm": 14, "label": "68.6 x 53.4 x 14 mm"},
        "aliases": ["arduino uno", "uno r3", "atmega328"],
        "pins": [
            _pin("scl", "SCL", "i2c", [-0.58, 0.21, -0.62], "I2C Clock", "5V", ["OLED SCL"]),
            _pin("sda", "SDA", "i2c", [-0.505, 0.21, -0.62], "I2C Data", "5V", ["OLED SDA"]),
            _pin("aref", "AREF", "analog", [-0.43, 0.21, -0.62], "Analog Reference", "0-5V", ["External VREF"]),
            _pin("gnd_top", "GND", "ground", [-0.355, 0.21, -0.62], "Digital Ground", "0V", ["Sensor GND"]),
            _pin("d13", "D13", "digital", [-0.28, 0.21, -0.62], "Digital I/O & LED", "5V TTL", ["LED Anode"]),
            _pin("d12", "D12", "digital", [-0.205, 0.21, -0.62], "Digital I/O / MISO", "5V TTL", ["SPI MISO"]),
            _pin("d11", "~D11", "pwm", [-0.13, 0.21, -0.62], "PWM & MOSI", "5V TTL", ["PWM Load"]),
            _pin("d10", "~D10", "pwm", [-0.055, 0.21, -0.62], "PWM & SPI SS", "5V TTL", ["HC-SR04 ECHO"]),
            _pin("d9", "~D9", "pwm", [0.02, 0.21, -0.62], "PWM Output", "5V TTL", ["HC-SR04 TRIG"]),
            _pin("d8", "D8", "digital", [0.095, 0.21, -0.62], "Digital I/O 8", "5V TTL", ["Buzzer"]),
            _pin("d7", "D7", "digital", [0.28, 0.21, -0.62], "Digital I/O 7", "5V TTL", ["Sensor Digital"]),
            _pin("d6", "~D6", "pwm", [0.365, 0.21, -0.62], "PWM 6", "5V TTL", ["PWM"]),
            _pin("d5", "~D5", "pwm", [0.45, 0.21, -0.62], "PWM 5", "5V TTL", ["PWM"]),
            _pin("d4", "D4", "digital", [0.535, 0.21, -0.62], "Digital I/O 4", "5V TTL", ["Relay IN"]),
            _pin("d3", "~D3", "pwm", [0.62, 0.21, -0.62], "PWM & INT1", "5V TTL", ["Interrupt"]),
            _pin("d2", "D2", "digital", [0.705, 0.21, -0.62], "Digital I/O & INT0", "5V TTL", ["DHT22 DATA"]),
            _pin("tx1", "TX->1", "uart", [0.79, 0.21, -0.62], "UART TX", "5V TTL", ["HC-05 RXD"]),
            _pin("rx0", "RX<-0", "uart", [0.875, 0.21, -0.62], "UART RX", "5V TTL", ["HC-05 TXD"]),
            _pin("ioref", "IOREF", "power", [-0.22, 0.21, 0.62], "I/O Voltage Ref", "5V DC", ["Shield"]),
            _pin("reset", "RESET", "digital", [-0.12, 0.21, 0.62], "Active-LOW Reset", "5V", ["Reset Button"]),
            _pin("3v3", "3.3V", "power", [-0.02, 0.21, 0.62], "3.3V Output", "3.3V DC", ["BMP280 VCC"]),
            _pin("5v", "5V", "power", [0.08, 0.21, 0.62], "5V Power Output", "5V DC", ["HC-SR04 VCC"]),
            _pin("gnd1", "GND", "ground", [0.18, 0.21, 0.62], "Ground 1", "0V", ["Sensor GND"]),
            _pin("gnd2", "GND2", "ground", [0.28, 0.21, 0.62], "Ground 2", "0V", ["Sensor GND"]),
            _pin("vin", "VIN", "power", [0.38, 0.21, 0.62], "External Power In", "7-12V DC", ["Battery +"]),
            _pin("a0", "A0", "analog", [0.53, 0.21, 0.62], "Analog In 0", "0-5V", ["LM35 / LDR"]),
            _pin("a1", "A1", "analog", [0.614, 0.21, 0.62], "Analog In 1", "0-5V", ["MQ-2 AOUT"]),
            _pin("a2", "A2", "analog", [0.698, 0.21, 0.62], "Analog In 2", "0-5V", ["Analog"]),
            _pin("a3", "A3", "analog", [0.782, 0.21, 0.62], "Analog In 3", "0-5V", ["Analog"]),
            _pin("a4", "A4", "i2c", [0.866, 0.21, 0.62], "Analog 4 / SDA", "0-5V", ["I2C SDA"]),
            _pin("a5", "A5", "i2c", [0.95, 0.21, 0.62], "Analog 5 / SCL", "0-5V", ["I2C SCL"]),
        ],
    },
    {
        "id": "esp32-devkit",
        "name": "ESP32 DevKit V1",
        "category": "ESP Boards",
        "modelPath": "/models/boards/esp32-devkit.glb",
        "modelType": "board-esp32",
        "operatingVoltage": "3.3V (5V USB)",
        "currentDraw": "80 mA",
        "protocol": "Wi-Fi, BLE, I2C, SPI, UART",
        "dimensions": {"widthMm": 54.4, "heightMm": 27.9, "depthMm": 12, "label": "54.4 x 27.9 x 12 mm"},
        "aliases": ["esp32", "esp-wroom-32", "devkit v1"],
        "pins": [
            # Top 15-pin header (3V3..VIN)
            _pin("3v3", "3V3", "power", [-0.58, 0.14, -0.41], "3.3V Regulated Power", "3.3V DC", ["Sensor VCC"]),
            _pin("en", "EN", "digital", [-0.49, 0.14, -0.41], "Chip Enable / Reset", "3.3V", ["Reset"]),
            _pin("vp", "GPIO36 (VP)", "analog", [-0.4, 0.14, -0.41], "ADC1_CH0 Input Only", "0-3.3V", ["Analog Sensor"]),
            _pin("vn", "GPIO39 (VN)", "analog", [-0.31, 0.14, -0.41], "ADC1_CH3 Input Only", "0-3.3V", ["Analog Sensor"]),
            _pin("gpio34", "GPIO34", "analog", [-0.22, 0.14, -0.41], "ADC1_CH6 Input Only", "0-3.3V", ["Soil / LDR"]),
            _pin("gpio35", "GPIO35", "analog", [-0.13, 0.14, -0.41], "ADC1_CH7 Input Only", "0-3.3V", ["Analog Sensor"]),
            _pin("gpio32", "GPIO32", "analog", [-0.04, 0.14, -0.41], "ADC1_CH4 / Touch9", "3.3V", ["Analog / Touch"]),
            _pin("gpio33", "GPIO33", "analog", [0.05, 0.14, -0.41], "ADC1_CH5 / Touch8", "3.3V", ["Analog / Touch"]),
            _pin("gpio25", "GPIO25", "analog", [0.14, 0.14, -0.41], "DAC1 / ADC2_CH8", "3.3V", ["DAC Out"]),
            _pin("gpio26", "GPIO26", "analog", [0.23, 0.14, -0.41], "DAC2 / ADC2_CH9", "3.3V", ["DAC Out"]),
            _pin("gpio27", "GPIO27", "digital", [0.32, 0.14, -0.41], "GPIO27 / Touch7", "3.3V", ["Digital I/O"]),
            _pin("gpio14", "GPIO14", "spi", [0.41, 0.14, -0.41], "HSPI CLK", "3.3V", ["SPI Clock"]),
            _pin("gpio12", "GPIO12", "spi", [0.5, 0.14, -0.41], "HSPI MISO", "3.3V", ["SPI MISO"]),
            _pin("gnd_top", "GND", "ground", [0.59, 0.14, -0.41], "Ground", "0V", ["Sensor GND"]),
            _pin("vin", "VIN", "power", [0.68, 0.14, -0.41], "5V USB Power Input", "5V DC", ["HC-SR04 VCC"]),

            # Bottom 15-pin header (D23..3V3)
            _pin("gpio23", "GPIO23", "spi", [-0.58, 0.14, 0.41], "VSPI MOSI", "3.3V", ["RFID MOSI"]),
            _pin("gpio22", "GPIO22", "i2c", [-0.49, 0.14, 0.41], "I2C SCL", "3.3V", ["OLED SCL"]),
            _pin("tx0", "TX0", "uart", [-0.4, 0.14, 0.41], "UART0 TX", "3.3V", ["Serial TX"]),
            _pin("rx0", "RX0", "uart", [-0.31, 0.14, 0.41], "UART0 RX", "3.3V", ["Serial RX"]),
            _pin("gpio21", "GPIO21", "i2c", [-0.22, 0.14, 0.41], "I2C SDA", "3.3V", ["OLED SDA"]),
            _pin("gpio19", "GPIO19", "spi", [-0.13, 0.14, 0.41], "VSPI MISO", "3.3V", ["RFID MISO"]),
            _pin("gpio18", "GPIO18", "spi", [-0.04, 0.14, 0.41], "VSPI SCK", "3.3V", ["HC-SR04 ECHO"]),
            _pin("gpio5", "GPIO5", "spi", [0.05, 0.14, 0.41], "VSPI SS / PWM", "3.3V", ["HC-SR04 TRIG"]),
            _pin("gpio17", "TX2", "uart", [0.14, 0.14, 0.41], "UART2 TX", "3.3V", ["Serial2 TX"]),
            _pin("gpio16", "RX2", "uart", [0.23, 0.14, 0.41], "UART2 RX", "3.3V", ["Serial2 RX"]),
            _pin("gpio4", "GPIO4", "digital", [0.32, 0.14, 0.41], "GPIO4 / ADC2_CH0", "3.3V", ["DHT22 DATA"]),
            _pin("gpio2", "GPIO2", "digital", [0.41, 0.14, 0.41], "GPIO2 & Onboard LED", "3.3V", ["LED"]),
            _pin("gpio15", "GPIO15", "digital", [0.5, 0.14, 0.41], "GPIO15 / PWM", "3.3V", ["DHT22 / Servo"]),
            _pin("gnd", "GND", "ground", [0.59, 0.14, 0.41], "Ground", "0V", ["Sensor GND"]),
            _pin("3v3_bot", "3V3", "power", [0.68, 0.14, 0.41], "3.3V Power Output", "3.3V DC", ["3.3V Sensors"]),
        ],
    },
    {
        "id": "hc-sr04",
        "name": "HC-SR04 Ultrasonic Sensor",
        "category": "Sensors",
        "modelPath": "/models/sensors/hc-sr04.glb",
        "modelType": "ultrasonic",
        "operatingVoltage": "5V DC",
        "currentDraw": "15 mA",
        "protocol": "Digital Trigger / Echo",
        "dimensions": {"widthMm": 45, "heightMm": 20, "depthMm": 15, "label": "45 x 20 x 15 mm"},
        "aliases": ["hc-sr04", "hcsr04", "ultrasonic"],
        "pins": [
            _pin("vcc", "VCC", "power", [-0.24, -0.08, 0.06], "5V DC Supply", "5V DC", ["Arduino 5V"]),
            _pin("trig", "TRIG", "digital", [-0.08, -0.08, 0.06], "10 us Trigger Input", "5V TTL", ["Arduino D9"]),
            _pin("echo", "ECHO", "digital", [0.08, -0.08, 0.06], "Echo Pulse Output", "5V TTL", ["Arduino D10"]),
            _pin("gnd", "GND", "ground", [0.24, -0.08, 0.06], "Ground", "0V", ["Arduino GND"]),
        ],
    },
    {
        "id": "dht22",
        "name": "DHT22 (AM2302) Temp & Humidity Sensor",
        "category": "Sensors",
        "modelPath": "/models/sensors/dht22.glb",
        "modelType": "dht22",
        "operatingVoltage": "3.3V - 5.5V DC",
        "currentDraw": "1.5 mA",
        "protocol": "Single-Wire Digital",
        "dimensions": {"widthMm": 25.1, "heightMm": 15.1, "depthMm": 7.7, "label": "25.1 x 15.1 x 7.7 mm"},
        "aliases": ["dht22", "am2302"],
        "pins": [
            _pin("vcc", "VCC", "power", [-0.18, -0.08, 0.04], "Power Input", "3.3-5.5V", ["Arduino 5V"]),
            _pin("data", "DATA", "digital", [-0.06, -0.08, 0.04], "Digital Data", "3.3/5V", ["Arduino D2"]),
            _pin("nc", "NC", "nc", [0.06, -0.08, 0.04], "Not Connected", "N/A", ["Unconnected"]),
            _pin("gnd", "GND", "ground", [0.18, -0.08, 0.04], "Ground", "0V", ["Arduino GND"]),
        ],
    },
    {
        "id": "dht11",
        "name": "DHT11 Temperature & Humidity Sensor",
        "category": "Sensors",
        "modelPath": "/models/sensors/dht11.glb",
        "modelType": "dht11",
        "operatingVoltage": "3.3V - 5V DC",
        "currentDraw": "2.5 mA",
        "protocol": "Single-Wire Digital",
        "dimensions": {"widthMm": 15.5, "heightMm": 12, "depthMm": 5.5, "label": "15.5 x 12 x 5.5 mm"},
        "aliases": ["dht11"],
        "pins": [
            _pin("vcc", "VCC", "power", [-0.18, -0.08, 0.04], "Power Input", "3.3-5V", ["Arduino 5V"]),
            _pin("data", "DATA", "digital", [-0.06, -0.08, 0.04], "Digital Data", "3.3/5V", ["Arduino D2"]),
            _pin("nc", "NC", "nc", [0.06, -0.08, 0.04], "Not Connected", "N/A", ["Unconnected"]),
            _pin("gnd", "GND", "ground", [0.18, -0.08, 0.04], "Ground", "0V", ["Arduino GND"]),
        ],
    },
    {
        "id": "pir-hc-sr501",
        "name": "HC-SR501 PIR Motion Sensor",
        "category": "Sensors",
        "modelPath": "/models/sensors/pir-hc-sr501.glb",
        "modelType": "pir",
        "operatingVoltage": "4.5V - 20V DC",
        "currentDraw": "65 mA",
        "protocol": "Digital High/Low",
        "dimensions": {"widthMm": 32, "heightMm": 24, "depthMm": 25, "label": "32 x 24 x 25 mm"},
        "aliases": ["pir", "hc-sr501", "sr501", "motion sensor"],
        "pins": [
            _pin("vcc", "VCC", "power", [-0.1, -0.06, 0.28], "Power Input", "5-12V DC", ["Arduino 5V"]),
            _pin("out", "OUT", "digital", [0.0, -0.06, 0.28], "Motion Output", "3.3V TTL", ["Arduino D2"]),
            _pin("gnd", "GND", "ground", [0.1, -0.06, 0.28], "Ground", "0V", ["Arduino GND"]),
        ],
    },
]


def lookup_official_hardware(name_or_id: str) -> Optional[dict[str, Any]]:
    query = name_or_id.strip().lower()
    if not query:
        return None
    for item in OFFICIAL_HARDWARE_DB:
        if item["id"] == query or item["name"].lower() == query:
            return item
        if any(alias in query for alias in item.get("aliases", [])):
            return item
    return None
