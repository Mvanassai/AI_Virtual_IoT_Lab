import json
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Any, Literal, Optional

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

try:
    from backend.hardware_db import OFFICIAL_HARDWARE_DB, lookup_official_hardware
except ImportError:
    from hardware_db import OFFICIAL_HARDWARE_DB, lookup_official_hardware

# Load .env / .env.local from backend dir or workspace root (Render injects env vars directly)
_backend_dir = Path(__file__).resolve().parent
_root_dir = _backend_dir.parent
for _env_candidate in (_backend_dir / ".env.local", _backend_dir / ".env", _root_dir / ".env.local", _root_dir / ".env"):
    if _env_candidate.is_file():
        load_dotenv(dotenv_path=_env_candidate)

def _clean_env(name: str, default: str = "") -> str:
    return os.getenv(name, default).strip().strip('"').strip("'")


GEMINI_API_KEY = _clean_env("GEMINI_API_KEY")
GEMINI_MODEL = _clean_env("GEMINI_MODEL", "gemini-3.5-flash-lite")

OPENAI_API_KEY = _clean_env("OPENAI_API_KEY")
OPENAI_MODEL = _clean_env("OPENAI_MODEL", "gpt-4o-mini")
OPENAI_BASE_URL = _clean_env("OPENAI_BASE_URL", "https://api.openai.com/v1")

OPENCODE_API_KEY = _clean_env("OPENCODE_API_KEY")
OPENCODE_MODEL = _clean_env("OPENCODE_MODEL", "mimo-v2.6-flash-free")
OPENCODE_URL = "https://opencode.ai/inference/openai/v1/chat/completions"

GROQ_API_KEY = _clean_env("GROQ_API_KEY")
GROQ_VISION_MODEL = _clean_env("GROQ_VISION_MODEL", "llama-3.2-11b-vision-preview")
GROQ_CHAT_MODEL = _clean_env("GROQ_CHAT_MODEL", "openai/gpt-oss-20b")
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"

HF_TOKEN = _clean_env("HF_TOKEN")
HF_VISION_MODEL = _clean_env("HF_VISION_MODEL", "Qwen/Qwen2.5-VL-7B-Instruct")

app = FastAPI(title="AI Virtual IoT Lab – Multi-Model FastAPI Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    prompt: str
    provider: Literal["auto", "gemini", "groq", "openai", "opencode"] = "auto"
    context: Optional[dict[str, Any]] = None


class SimulateRequest(BaseModel):
    components: list[dict[str, Any]] = []
    wires: list[dict[str, Any]] = []
    code: Optional[str] = None
    distanceCm: float = 42.0


class CompileRequest(BaseModel):
    board: str
    code: str


class AnalyzeImageRequest(BaseModel):
    imageBase64: str
    mimeType: str = "image/jpeg"
    fileName: Optional[str] = None
    provider: Literal["auto", "gemini", "groq", "huggingface", "openai", "opencode", "custom"] = "auto"
    customEndpoint: Optional[str] = None
    customApiKey: Optional[str] = None
    customModel: Optional[str] = None


@app.get("/health")
def health():
    return {
        "status": "ok",
        "providers": {
            "gemini": bool(GEMINI_API_KEY),
            "groq": bool(GROQ_API_KEY),
            "openai": bool(OPENAI_API_KEY),
            "opencode": bool(OPENCODE_API_KEY),
        },
        "arduino_cli_available": bool(shutil.which("arduino-cli")),
    }


@app.get("/api/hardware")
def get_hardware_database():
    return {"count": len(OFFICIAL_HARDWARE_DB), "items": OFFICIAL_HARDWARE_DB}


@app.get("/api/hardware/{spec_id}")
def get_hardware_item(spec_id: str):
    item = lookup_official_hardware(spec_id)
    if not item:
        raise HTTPException(status_code=404, detail=f"Hardware '{spec_id}' not found in official database.")
    return item


@app.get("/api/ai/providers")
def list_providers():
    return {
        "providers": [
            {"id": "gemini", "label": "Gemini", "model": GEMINI_MODEL, "configured": bool(GEMINI_API_KEY)},
            {"id": "groq", "label": "Groq", "model": GROQ_CHAT_MODEL, "configured": bool(GROQ_API_KEY)},
            {"id": "openai", "label": "OpenAI", "model": OPENAI_MODEL, "configured": bool(OPENAI_API_KEY)},
            {"id": "opencode", "label": "OpenCode", "model": OPENCODE_MODEL, "configured": bool(OPENCODE_API_KEY)},
        ]
    }


def _format_ai_response(content: str, provider: str, model: str, context_sources: list[str]):
    match = re.search(r"```(\w+)?\n([\s\S]*?)```", content)
    if match:
        lang = match.group(1) or "cpp"
        code = match.group(2).trim() if hasattr(match.group(2), "trim") else match.group(2).strip()
        reply = content.replace(match.group(0), "").strip() or "Generated code below:"
        return {
            "reply": reply,
            "codeBlock": {"language": lang, "code": code},
            "provider": provider,
            "model": model,
            "contextSources": context_sources,
        }
    return {
        "reply": content,
        "provider": provider,
        "model": model,
        "contextSources": context_sources,
    }


def _build_workspace_context_block(ctx: Optional[dict[str, Any]]) -> tuple[str, list[str]]:
    if not ctx:
        return "", []

    sources: list[str] = []
    sections: list[str] = []

    if ctx.get("board"):
        sections.append(f"Selected Board: {ctx['board']}")
    if ctx.get("components"):
        comps = [f"- {c.get('name')} (id={c.get('specId')})" for c in ctx["components"]]
        sections.append("Placed 3D Components:\n" + "\n".join(comps))
        sources.append("3D Components")
    if ctx.get("wires"):
        wires = [
            f"- {w.get('from')} -> {w.get('to')} ({w.get('wireType')})"
            for w in ctx["wires"]
        ]
        sections.append("Physical Wire Connections:\n" + "\n".join(wires))
        sources.append("Wire Netlist")
    if ctx.get("shortCircuitWarnings"):
        sections.append(
            "Active Short-Circuit Warnings:\n"
            + "\n".join(f"- {w}" for w in ctx["shortCircuitWarnings"])
        )
        sources.append("Short-Circuit Engine")
    if ctx.get("validationErrors"):
        sections.append(
            "Pre-Simulation Wiring Validation Errors:\n"
            + "\n".join(f"- {e}" for e in ctx["validationErrors"])
        )
        sources.append("Circuit Validator")
    if ctx.get("telemetry"):
        sections.append(f"Live Sensor Telemetry: {ctx['telemetry']}")
        sources.append("Sensor Telemetry")
    if ctx.get("currentCode"):
        sections.append(f"Current Arduino IDE Sketch:\n```cpp\n{ctx['currentCode']}\n```")
        sources.append("Arduino Sketch")

    return "\n\n".join(sections), sources


async def _call_gemini(system_instruction: str, user_content: str) -> str:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"
    async with httpx.AsyncClient(timeout=45.0) as client:
        resp = await client.post(
            url,
            headers={"x-goog-api-key": GEMINI_API_KEY, "Content-Type": "application/json"},
            json={
                "system_instruction": {"parts": [{"text": system_instruction}]},
                "contents": [{"role": "user", "parts": [{"text": user_content}]}],
            },
        )
    if resp.status_code >= 400:
        raise HTTPException(status_code=resp.status_code, detail=f"Gemini error: {resp.text}")
    data = resp.json()
    parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
    return "".join(p.get("text", "") for p in parts)


async def _call_openai(system_instruction: str, user_content: str) -> str:
    url = f"{OPENAI_BASE_URL.rstrip('/')}/chat/completions"
    async with httpx.AsyncClient(timeout=45.0) as client:
        resp = await client.post(
            url,
            headers={"Authorization": f"Bearer {OPENAI_API_KEY}", "Content-Type": "application/json"},
            json={
                "model": OPENAI_MODEL,
                "messages": [
                    {"role": "system", "content": system_instruction},
                    {"role": "user", "content": user_content},
                ],
            },
        )
    if resp.status_code >= 400:
        raise HTTPException(status_code=resp.status_code, detail=f"OpenAI error: {resp.text}")
    data = resp.json()
    return data.get("choices", [{}])[0].get("message", {}).get("content", "")


async def _call_groq(system_instruction: str, user_content: str) -> str:
    async with httpx.AsyncClient(timeout=45.0) as client:
        resp = await client.post(
            GROQ_URL,
            headers={"Authorization": f"Bearer {GROQ_API_KEY}", "Content-Type": "application/json"},
            json={
                "model": GROQ_CHAT_MODEL,
                "messages": [
                    {"role": "system", "content": system_instruction},
                    {"role": "user", "content": user_content},
                ],
            },
        )
    if resp.status_code >= 400:
        raise HTTPException(status_code=resp.status_code, detail=f"Groq error: {resp.text}")
    data = resp.json()
    return data.get("choices", [{}])[0].get("message", {}).get("content", "")


async def _call_opencode(system_instruction: str, user_content: str) -> str:
    async with httpx.AsyncClient(timeout=45.0) as client:
        resp = await client.post(
            OPENCODE_URL,
            headers={"Authorization": f"Bearer {OPENCODE_API_KEY}", "Content-Type": "application/json"},
            json={
                "model": OPENCODE_MODEL,
                "messages": [
                    {"role": "system", "content": system_instruction},
                    {"role": "user", "content": user_content},
                ],
            },
        )
    if resp.status_code >= 400:
        raise HTTPException(status_code=resp.status_code, detail=f"OpenCode error: {resp.text}")
    data = resp.json()
    return data.get("choices", [{}])[0].get("message", {}).get("content", "")


@app.post("/api/ai/chat")
async def ai_chat(req: ChatRequest):
    system_instruction = (
        "You are an expert IoT & Embedded Systems Lab Assistant for Arduino, ESP32, ESP8266, "
        "Raspberry Pi, and sensors. Use the provided live 3D workspace context (placed components, "
        "wire netlist, short-circuit diagnostics, and Arduino sketch) to give accurate, personalized "
        "circuit debugging and code guidance."
    )
    context_block, context_sources = _build_workspace_context_block(req.context)
    user_content = f"{req.prompt}\n\n--- LIVE WORKSPACE CONTEXT ---\n{context_block}" if context_block else req.prompt

    # Determine provider order
    if req.provider != "auto":
        order = [req.provider]
    else:
        order = []
        if GEMINI_API_KEY:
            order.append("gemini")
        if GROQ_API_KEY:
            order.append("groq")
        if OPENAI_API_KEY:
            order.append("openai")
        if OPENCODE_API_KEY:
            order.append("opencode")

    if not order:
        raise HTTPException(
            status_code=503,
            detail="No AI provider keys configured. Set GEMINI_API_KEY, GROQ_API_KEY, OPENAI_API_KEY, or OPENCODE_API_KEY.",
        )

    errors: list[str] = []
    for prov in order:
        try:
            if prov == "gemini":
                if not GEMINI_API_KEY:
                    raise HTTPException(status_code=400, detail="GEMINI_API_KEY is not configured.")
                text = await _call_gemini(system_instruction, user_content)
                return _format_ai_response(text, "Gemini", GEMINI_MODEL, context_sources)
            if prov == "groq":
                if not GROQ_API_KEY:
                    raise HTTPException(status_code=400, detail="GROQ_API_KEY is not configured.")
                text = await _call_groq(system_instruction, user_content)
                return _format_ai_response(text, "Groq", GROQ_CHAT_MODEL, context_sources)
            if prov == "openai":
                if not OPENAI_API_KEY:
                    raise HTTPException(status_code=400, detail="OPENAI_API_KEY is not configured.")
                text = await _call_openai(system_instruction, user_content)
                return _format_ai_response(text, "OpenAI", OPENAI_MODEL, context_sources)
            if prov == "opencode":
                if not OPENCODE_API_KEY:
                    raise HTTPException(status_code=400, detail="OPENCODE_API_KEY is not configured.")
                text = await _call_opencode(system_instruction, user_content)
                return _format_ai_response(text, "OpenCode", OPENCODE_MODEL, context_sources)
        except HTTPException as exc:
            errors.append(f"{prov}: {exc.detail}")
            if req.provider != "auto":
                raise exc

    raise HTTPException(status_code=502, detail=" | ".join(errors) if errors else "All configured AI providers failed.")


@app.post("/api/simulate")
def simulate_circuit(req: SimulateRequest):
    echo_us = round((req.distanceCm * 2.0) / 0.0343)
    measured_cm = round((echo_us * 0.0343) / 2.0, 1)
    return {
        "status": "ok",
        "telemetry": {
            "components_count": len(req.components),
            "wires_count": len(req.wires),
            "hc_sr04_distance_cm": measured_cm,
            "hc_sr04_echo_us": echo_us,
        },
    }


@app.post("/api/compile")
def compile_sketch(req: CompileRequest):
    arduino_cli = shutil.which("arduino-cli")
    if not arduino_cli:
        raise HTTPException(
            status_code=503,
            detail="arduino-cli is not installed on this host. Install arduino-cli to compile firmware.",
        )

    fqbn_map = {
        "Arduino Uno": "arduino:avr:uno",
        "Arduino Mega": "arduino:avr:mega",
        "ESP32": "esp32:esp32:esp32",
        "ESP8266": "esp8266:esp8266:nodemcuv2",
    }
    fqbn = fqbn_map.get(req.board)
    if not fqbn:
        raise HTTPException(status_code=400, detail=f"Unsupported board for arduino-cli: {req.board}")

    with tempfile.TemporaryDirectory() as tmpdir:
        sketch_dir = Path(tmpdir) / "sketch"
        sketch_dir.mkdir()
        (sketch_dir / "sketch.ino").write_text(req.code, encoding="utf-8")
        proc = subprocess.run(
            [arduino_cli, "compile", "--fqbn", fqbn, str(sketch_dir)],
            capture_output=True,
            text=True,
            timeout=60,
        )
        if proc.returncode != 0:
            raise HTTPException(status_code=400, detail=proc.stderr or proc.stdout)
        return {"logs": proc.stdout or "Compilation succeeded."}


@app.post("/api/ai/analyze-component")
async def analyze_component_image(req: AnalyzeImageRequest):
    vision_prompt = (
        "Analyze this photograph of an electronic IoT microcontroller board or sensor module. "
        "Return ONLY valid JSON (no markdown fences) with this exact schema:\n"
        "{\n"
        '  "name": "string (e.g. Arduino Uno R3, ESP32-CAM, HC-SR04 Ultrasonic Sensor)",\n'
        '  "category": "one of: Arduino Boards | ESP Boards | Raspberry Pi Boards | Sensors | Actuators | Displays | Communication Modules | Power Modules",\n'
        '  "shortDescription": "1 sentence description",\n'
        '  "operatingVoltage": "e.g. 5V DC or 3.3V DC",\n'
        '  "currentDraw": "e.g. 45 mA",\n'
        '  "protocol": "e.g. I2C, SPI, UART, Digital, Analog",\n'
        '  "widthMm": 50,\n'
        '  "heightMm": 30,\n'
        '  "depthMm": 10,\n'
        '  "pcbColor": "#003D99",\n'
        '  "shapeType": "board | sensor | module",\n'
        '  "hasUsbPort": true,\n'
        '  "hasShieldCan": false,\n'
        '  "hasDualTransducers": false,\n'
        '  "hasDome": false,\n'
        '  "pins": [\n'
        '    {"label": "VCC", "type": "power|ground|digital|analog|pwm|i2c|spi|uart", "purpose": "short purpose", "voltage": "5V"}\n'
        "  ]\n"
        "}\n"
        "Identify as many visible physical pins as possible (up to 18 key pins)."
    )

    async def _vision_gemini() -> str:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"
        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(
                url,
                headers={"x-goog-api-key": GEMINI_API_KEY, "Content-Type": "application/json"},
                json={
                    "contents": [
                        {
                            "role": "user",
                            "parts": [
                                {"text": vision_prompt},
                                {"inline_data": {"mime_type": req.mimeType, "data": req.imageBase64}},
                            ],
                        }
                    ],
                    "generationConfig": {"response_mime_type": "application/json"},
                },
            )
        if resp.status_code >= 400:
            raise HTTPException(status_code=resp.status_code, detail=f"Gemini Vision ({resp.status_code}): {resp.text}")
        data = resp.json()
        parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
        return "".join(p.get("text", "") for p in parts)

    async def _vision_openai_compat(endpoint_url: str, key: str, model_name: str, label: str) -> str:
        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(
                endpoint_url,
                headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
                json={
                    "model": model_name,
                    "messages": [
                        {
                            "role": "user",
                            "content": [
                                {"type": "text", "text": vision_prompt},
                                {
                                    "type": "image_url",
                                    "image_url": {"url": f"data:{req.mimeType};base64,{req.imageBase64}"},
                                },
                            ],
                        }
                    ],
                },
            )
        if resp.status_code >= 400:
            raise HTTPException(status_code=resp.status_code, detail=f"{label} ({resp.status_code}): {resp.text}")
        data = resp.json()
        return data.get("choices", [{}])[0].get("message", {}).get("content", "")

    if req.provider == "custom":
        if not req.customEndpoint or not req.customApiKey:
            raise HTTPException(status_code=400, detail="Custom endpoint URL and API key are required.")
        raw_text = await _vision_openai_compat(
            req.customEndpoint.strip(),
            req.customApiKey.strip(),
            (req.customModel or "gpt-4o-mini").strip(),
            "Custom Vision API",
        )
    else:
        order: list[str] = []
        if req.provider != "auto":
            order = [req.provider]
        else:
            if GEMINI_API_KEY:
                order.append("gemini")
            if GROQ_API_KEY:
                order.append("groq")
            if HF_TOKEN:
                order.append("huggingface")
            if OPENAI_API_KEY:
                order.append("openai")
            if OPENCODE_API_KEY:
                order.append("opencode")

        attempts: list[dict[str, str]] = []
        last_exc: Optional[HTTPException] = None
        raw_text = ""
        resolved_provider = ""

        for prov in order:
            try:
                if prov == "gemini":
                    if not GEMINI_API_KEY:
                        raise HTTPException(status_code=503, detail="GEMINI_API_KEY not configured.")
                    raw_text = await _vision_gemini()
                    resolved_provider = f"Gemini ({GEMINI_MODEL})"
                    break
                if prov == "groq":
                    if not GROQ_API_KEY:
                        raise HTTPException(status_code=503, detail="GROQ_API_KEY not configured.")
                    raw_text = await _vision_openai_compat(
                        GROQ_URL, GROQ_API_KEY, GROQ_VISION_MODEL, "Groq Vision"
                    )
                    resolved_provider = f"Groq ({GROQ_VISION_MODEL})"
                    break
                if prov == "huggingface":
                    if not HF_TOKEN:
                        raise HTTPException(status_code=503, detail="HF_TOKEN not configured.")
                    raw_text = await _vision_openai_compat(
                        f"https://router.huggingface.co/v1/chat/completions",
                        HF_TOKEN,
                        HF_VISION_MODEL,
                        "HuggingFace Vision",
                    )
                    resolved_provider = f"HuggingFace ({HF_VISION_MODEL})"
                    break
                if prov == "openai":
                    if not OPENAI_API_KEY:
                        raise HTTPException(status_code=503, detail="OPENAI_API_KEY not configured.")
                    raw_text = await _vision_openai_compat(
                        f"{OPENAI_BASE_URL.rstrip('/')}/chat/completions",
                        OPENAI_API_KEY,
                        OPENAI_MODEL,
                        "OpenAI Vision",
                    )
                    resolved_provider = f"OpenAI ({OPENAI_MODEL})"
                    break
                if prov == "opencode":
                    if not OPENCODE_API_KEY:
                        raise HTTPException(status_code=503, detail="OPENCODE_API_KEY not configured.")
                    raw_text = await _vision_openai_compat(
                        OPENCODE_URL,
                        OPENCODE_API_KEY,
                        OPENCODE_MODEL,
                        "OpenCode Vision",
                    )
                    resolved_provider = f"OpenCode ({OPENCODE_MODEL})"
                    break
            except HTTPException as exc:
                attempts.append({"provider": prov, "status": str(exc.status_code), "error": str(exc.detail)})
                last_exc = exc
                if req.provider != "auto":
                    raise exc

        if not raw_text:
            # Local database filename fallback when all remote Vision APIs hit limits/fail
            if req.fileName:
                candidate_name = Path(req.fileName).stem.replace("-", " ").replace("_", " ")
                official = lookup_official_hardware(candidate_name)
                return {
                    "fallbackLocalMatch": True,
                    "name": official["name"] if official else candidate_name,
                    "matchedDatabaseRecord": official,
                    "pipelineProvider": "Local Hardware DB Fallback",
                    "attempts": attempts,
                }
            if last_exc:
                raise last_exc
            raise HTTPException(
                status_code=503,
                detail="No Vision AI key configured and no local filename match found.",
            )

    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw_text.strip())
    try:
        parsed = json.loads(cleaned)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Invalid JSON from Vision AI: {exc}")

    official = lookup_official_hardware(str(parsed.get("name", "")))
    if official:
        parsed["matchedDatabaseRecord"] = official
    parsed["pipelineProvider"] = resolved_provider or "Custom Vision API"
    return parsed
