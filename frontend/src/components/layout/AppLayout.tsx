import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Bot, Moon, Sun } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { useLabStore } from '../../store/useLabStore';
import { AIAssistantDrawer } from '../ai-assistant/AIAssistantDrawer';

export const AppLayout: React.FC = () => {
  const { theme, toggleTheme } = useLabStore();
  const [aiOpen, setAiOpen] = useState(false);

  return (
    <div className="min-vh-100 d-flex flex-column" style={{ background: 'var(--iot-bg)' }}>
      {/* Minimal Distraction-Free Header */}
      <header
        className="px-3 py-2 border-bottom d-flex align-items-center justify-content-between"
        style={{ background: 'var(--iot-glass-bg)', backdropFilter: 'blur(12px)', zIndex: 1020 }}
      >
        <BrandLogo />

        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn btn-sm btn-iot-primary py-1 px-2 d-inline-flex align-items-center gap-1"
            onClick={() => setAiOpen(true)}
            title="Open AI Assistant"
            aria-label="Open AI Assistant"
          >
            <Bot size={15} />
            <span>AI Agent</span>
          </button>

          <button
            type="button"
            className="btn btn-sm btn-iot-outline py-1 px-2 d-inline-flex align-items-center gap-1"
            onClick={toggleTheme}
            title="Toggle Light / Dark theme"
          >
            {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
            <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
          </button>
        </div>
      </header>

      <main className="flex-grow-1 p-2 p-md-3 iot-bg-grid">
        <Outlet />
      </main>

      <AIAssistantDrawer open={aiOpen} onClose={() => setAiOpen(false)} />
    </div>
  );
};
