import React from 'react';
import { BookOpen, Code2, Cpu, ShieldAlert, Wrench, X } from 'lucide-react';
import type { HardwareSpec } from '../../types/iot';
import { getComponentDocumentation } from '../../data/componentDocs';

interface ComponentDocsModalProps {
  spec: HardwareSpec;
  onClose: () => void;
  onLoadSnippet: (code: string) => void;
}

export const ComponentDocsModal: React.FC<ComponentDocsModalProps> = ({
  spec,
  onClose,
  onLoadSnippet,
}) => {
  const doc = getComponentDocumentation(spec);

  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
      style={{ zIndex: 1060, background: 'rgba(15, 23, 42, 0.58)' }}
      onClick={onClose}
    >
      <div
        className="iot-card p-4 w-100 overflow-auto"
        style={{ maxWidth: 820, maxHeight: '90vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="d-flex align-items-start justify-content-between gap-2 pb-3 mb-3 border-bottom">
          <div>
            <div className="d-flex flex-wrap gap-2 mb-1">
              <span className="iot-badge-soft">{spec.category}</span>
              <span className="badge bg-light text-dark border">{spec.dimensions.label}</span>
              <span className="badge bg-light text-dark border">{spec.operatingVoltage}</span>
            </div>
            <h2 className="h4 fw-bold font-display mb-0">{spec.name}</h2>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-light border"
            onClick={onClose}
            aria-label="Close documentation"
          >
            <X size={18} />
          </button>
        </div>

        <div className="d-flex flex-column gap-3 small">
          {/* Overview */}
          <div>
            <h3 className="h6 fw-bold d-flex align-items-center gap-2 mb-1">
              <BookOpen size={16} className="text-primary" /> Overview
            </h3>
            <p className="mb-0" style={{ color: 'var(--iot-text-secondary)' }}>
              {doc.overview}
            </p>
          </div>

          {/* Electrical & Technical Specs */}
          <div className="row g-2">
            <div className="col-sm-4">
              <div className="p-2 rounded border" style={{ background: 'var(--iot-bg)' }}>
                <div className="text-secondary">Operating Voltage</div>
                <div className="fw-bold">{spec.operatingVoltage}</div>
              </div>
            </div>
            <div className="col-sm-4">
              <div className="p-2 rounded border" style={{ background: 'var(--iot-bg)' }}>
                <div className="text-secondary">Current Draw</div>
                <div className="fw-bold">{spec.currentDraw}</div>
              </div>
            </div>
            <div className="col-sm-4">
              <div className="p-2 rounded border" style={{ background: 'var(--iot-bg)' }}>
                <div className="text-secondary">Protocol</div>
                <div className="fw-bold">{spec.protocol}</div>
              </div>
            </div>
          </div>

          <div>
            <h3 className="h6 fw-bold d-flex align-items-center gap-2 mb-2">
              <Cpu size={16} className="text-primary" /> Technical Specifications
            </h3>
            <div className="row g-2">
              {Object.entries(spec.specs).map(([k, v]) => (
                <div key={k} className="col-sm-6">
                  <div className="d-flex justify-content-between p-2 rounded border">
                    <span className="text-secondary">{k}</span>
                    <span className="fw-semibold">{v}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pinout Table */}
          <div>
            <h3 className="h6 fw-bold mb-2">Pinout Reference ({spec.pins.length} pins)</h3>
            <div className="table-responsive border rounded">
              <table className="table table-sm mb-0 align-middle">
                <thead className="table-light">
                  <tr>
                    <th>Pin</th>
                    <th>Type</th>
                    <th>Voltage</th>
                    <th>Purpose</th>
                    <th>Typical Connection</th>
                  </tr>
                </thead>
                <tbody>
                  {spec.pins.map((p) => (
                    <tr key={p.id}>
                      <td className="fw-bold text-primary">{p.label}</td>
                      <td>
                        <span className="badge bg-light text-dark border text-uppercase">
                          {p.type}
                        </span>
                      </td>
                      <td>{p.voltage}</td>
                      <td>{p.purpose}</td>
                      <td className="text-secondary">{p.compatibleConnections.join(', ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Operation Guide & Wiring Tips */}
          <div className="row g-3">
            <div className="col-md-7">
              <div className="p-3 rounded border h-100" style={{ background: 'var(--iot-bg)' }}>
                <h3 className="h6 fw-bold d-flex align-items-center gap-2 mb-2">
                  <Wrench size={15} className="text-primary" /> Operation Guide
                </h3>
                <ol className="mb-0 ps-3 d-flex flex-column gap-1">
                  {doc.operationGuide.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              </div>
            </div>
            <div className="col-md-5">
              <div className="p-3 rounded border h-100" style={{ background: 'var(--iot-bg)' }}>
                <h3 className="h6 fw-bold d-flex align-items-center gap-2 mb-2">
                  <ShieldAlert size={15} className="text-warning" /> Wiring & Safety
                </h3>
                <ul className="mb-2 ps-3">
                  {doc.wiringTips.map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
                <div className="p-2 rounded bg-warning-subtle text-warning-emphasis">
                  <strong>Note:</strong> {doc.safetyNotes}
                </div>
              </div>
            </div>
          </div>

          {/* Reference Code Snippet */}
          <div>
            <div className="d-flex align-items-center justify-content-between mb-1">
              <h3 className="h6 fw-bold d-flex align-items-center gap-2 mb-0">
                <Code2 size={16} className="text-primary" /> Reference Sketch
              </h3>
              <button
                type="button"
                className="btn btn-sm btn-iot-primary py-1 px-2"
                onClick={() => {
                  onLoadSnippet(doc.codeSnippet);
                  onClose();
                }}
              >
                Load into Arduino IDE
              </button>
            </div>
            <pre
              className="p-3 rounded mb-0 overflow-auto"
              style={{ background: '#0F172A', color: '#E2E8F0', fontSize: '0.78rem' }}
            >
              <code>{doc.codeSnippet}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
