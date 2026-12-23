import React, { useState } from 'react';
import { Bot, Check, Code2, Copy, Cpu, Send, Sparkles, User, X } from 'lucide-react';
import type { AIMessage } from '../../types/iot';
import { type AIProviderChoice, askAIAssistantRequest } from '../../services/apiClient';
import {
  computeUltrasonicTelemetry,
  detectShortCircuits,
  validateCircuitAgainstCode,
} from '../../services/SensorSimulationEngine';
import { useLabStore } from '../../store/useLabStore';

interface AIAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
}

const SUGGESTED_PROMPTS = [
  'Check my current 3D wiring & code for any issues.',
  'How do I wire HC-SR04 to Arduino Uno?',
  'Generate Arduino code for my placed components.',
];

export const AIAssistantDrawer: React.FC<AIAssistantDrawerProps> = ({ open, onClose }) => {
  const [input, setInput] = useState('');
  const [provider, setProvider] = useState<AIProviderChoice>('auto');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const { selectedBoard, activeCode, setActiveCode, components, wires, sensorEnv } = useLabStore();

  const [messages, setMessages] = useState<AIMessage[]>([
    {
      id: 'ai-welcome',
      role: 'assistant',
      content:
        'Hi! I am your Multi-Model AI IoT Assistant (Gemini / OpenAI / OpenCode). I automatically inspect your live 3D components, wire netlist, short-circuit diagnostics, and Arduino IDE code when you ask a question.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  if (!open) return null;

  const buildWorkspaceContext = () => {
    const shortReport = detectShortCircuits(components, wires);
    const validation = validateCircuitAgainstCode(activeCode, components, wires);
    const telemetry = computeUltrasonicTelemetry(sensorEnv.distanceCm);

    const compById = new Map(components.map((c) => [c.instanceId, c.name]));

    return {
      board: selectedBoard,
      components: components.map((c) => ({
        name: c.name,
        specId: c.specId,
      })),
      wires: wires.map((w) => ({
        from: `${compById.get(w.fromInstanceId) || w.fromInstanceId}.${w.fromPinId}`,
        to: `${compById.get(w.toInstanceId) || w.toInstanceId}.${w.toPinId}`,
        wireType: w.wireType,
      })),
      shortCircuitWarnings: shortReport.warnings,
      validationErrors: validation.errors,
      telemetry,
      currentCode: activeCode,
    };
  };

  const sendMessage = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const userMsg: AIMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    const res = await askAIAssistantRequest({
      prompt: trimmed,
      provider,
      context: buildWorkspaceContext(),
    });

    if (!res.ok) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: res.error || 'Unable to reach AI backend.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isError: true,
        },
      ]);
    } else if (res.data) {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: res.data!.reply,
          codeBlock: res.data!.codeBlock,
          provider: res.data!.provider,
          model: res.data!.model,
          contextSources: res.data!.contextSources,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    }
    setLoading(false);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex justify-content-end"
      style={{ zIndex: 1060, background: 'rgba(15, 23, 42, 0.38)' }}
      onClick={onClose}
    >
      <aside
        className="h-100 d-flex flex-column p-3 shadow-lg border-start"
        style={{ width: '100%', maxWidth: 450, background: 'var(--iot-card)' }}
        onClick={(e) => e.stopPropagation()}
        aria-label="AI Assistant Side Panel"
      >
        {/* Header + Multi-Model Selector */}
        <div className="d-flex align-items-center justify-content-between pb-2 mb-2 border-bottom gap-2">
          <div className="d-flex align-items-center gap-2">
            <span
              className="rounded-3 d-flex align-items-center justify-content-center text-white"
              style={{
                width: 32,
                height: 32,
                background: 'var(--iot-gradient-primary)',
              }}
            >
              <Bot size={18} />
            </span>
            <div>
              <div className="fw-bold small lh-sm">AI IoT Assistant</div>
              <div style={{ fontSize: '0.68rem', color: 'var(--iot-text-secondary)' }}>
                Live Circuit + Code Context
              </div>
            </div>
          </div>

          <div className="d-flex align-items-center gap-1">
            <select
              className="form-select form-select-sm"
              style={{ width: 112, fontSize: '0.74rem' }}
              value={provider}
              onChange={(e) => setProvider(e.target.value as AIProviderChoice)}
              aria-label="Select AI Model Provider"
            >
              <option value="auto">Auto Route</option>
              <option value="gemini">Gemini</option>
              <option value="openai">OpenAI</option>
              <option value="opencode">OpenCode</option>
            </select>

            <button
              type="button"
              className="btn btn-sm btn-light border"
              onClick={onClose}
              aria-label="Close AI Assistant"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Live Context Pill */}
        <div
          className="px-2 py-1 rounded border mb-2 d-flex align-items-center justify-content-between"
          style={{ background: 'var(--iot-bg)', fontSize: '0.71rem', color: 'var(--iot-text-secondary)' }}
        >
          <span className="d-inline-flex align-items-center gap-1">
            <Cpu size={12} className="text-primary" />
            Synced: {components.length} parts • {wires.length} wires • {selectedBoard}
          </span>
        </div>

        {/* Suggested Prompts */}
        <div className="mb-2">
          <div className="small fw-semibold mb-1 d-flex align-items-center gap-1" style={{ fontSize: '0.74rem' }}>
            <Sparkles size={13} className="text-primary" /> Quick Prompts
          </div>
          <div className="d-flex flex-wrap gap-1">
            {SUGGESTED_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="btn btn-sm btn-iot-outline py-0 px-2"
                style={{ fontSize: '0.72rem' }}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Messages */}
        <div className="flex-grow-1 overflow-auto d-flex flex-column gap-2 pe-1 my-2">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`d-flex gap-2 ${isUser ? 'flex-row-reverse' : ''}`}
              >
                <div
                  className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0 text-white"
                  style={{
                    width: 28,
                    height: 28,
                    background: isUser ? '#1E40AF' : msg.isError ? '#F59E0B' : '#2563EB',
                  }}
                >
                  {isUser ? <User size={14} /> : <Bot size={14} />}
                </div>
                <div
                  className="p-2 rounded-3 small"
                  style={{
                    maxWidth: '84%',
                    background: isUser
                      ? 'var(--iot-gradient-primary)'
                      : msg.isError
                      ? 'rgba(245, 158, 11, 0.12)'
                      : 'var(--iot-bg)',
                    color: isUser ? '#FFFFFF' : 'var(--iot-text)',
                    border: isUser ? 'none' : '1px solid var(--iot-border)',
                  }}
                >
                  {!isUser && msg.provider && (
                    <div className="d-flex flex-wrap align-items-center gap-1 mb-1">
                      <span className="badge bg-primary-subtle text-primary" style={{ fontSize: '0.64rem' }}>
                        {msg.provider} • {msg.model}
                      </span>
                      {msg.contextSources?.slice(0, 3).map((src) => (
                        <span
                          key={src}
                          className="badge bg-light text-secondary border"
                          style={{ fontSize: '0.6rem' }}
                        >
                          {src}
                        </span>
                      ))}
                    </div>
                  )}

                  <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>
                  {msg.codeBlock && (
                    <div className="mt-2 rounded overflow-hidden border">
                      <div className="px-2 py-1 bg-dark text-white d-flex justify-content-between align-items-center">
                        <span style={{ fontSize: '0.72rem' }}>{msg.codeBlock.language}</span>
                        <div className="d-flex align-items-center gap-2">
                          <button
                            type="button"
                            className="btn btn-sm btn-link text-info p-0 text-decoration-none d-inline-flex align-items-center gap-1"
                            style={{ fontSize: '0.72rem' }}
                            onClick={() => setActiveCode(msg.codeBlock!.code)}
                          >
                            <Code2 size={12} /> Load to IDE
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-link text-white p-0"
                            onClick={() => handleCopy(msg.id, msg.codeBlock!.code)}
                            title="Copy code"
                          >
                            {copiedId === msg.id ? <Check size={13} /> : <Copy size={13} />}
                          </button>
                        </div>
                      </div>
                      <pre className="m-0 p-2 bg-dark text-light" style={{ fontSize: '0.74rem' }}>
                        <code>{msg.codeBlock.code}</code>
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="d-flex align-items-center gap-2 small text-secondary">
              <div className="spinner-border spinner-border-sm text-primary" role="status" />
              Analyzing circuit &amp; code...
            </div>
          )}
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="d-flex gap-2 pt-2 border-top"
        >
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="Ask AI Assistant..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="btn btn-sm btn-iot-primary d-inline-flex align-items-center gap-1"
          >
            <Send size={14} /> Send
          </button>
        </form>
      </aside>
    </div>
  );
};
