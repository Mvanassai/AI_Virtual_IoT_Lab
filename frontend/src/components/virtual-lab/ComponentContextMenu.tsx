import React from 'react';
import { Copy, Info, RotateCw, Trash2, X } from 'lucide-react';
import type { PlacedComponent } from '../../types/iot';

interface ComponentContextMenuProps {
  component: PlacedComponent;
  onRotate: () => void;
  onDuplicate: () => void;
  onInfo: () => void;
  onDelete: () => void;
  onClose: () => void;
}

export const ComponentContextMenu: React.FC<ComponentContextMenuProps> = ({
  component,
  onRotate,
  onDuplicate,
  onInfo,
  onDelete,
  onClose,
}) => {
  return (
    <div
      className="iot-glass-panel px-2 py-1 d-inline-flex align-items-center gap-1 shadow"
      style={{ zIndex: 25 }}
      role="toolbar"
      aria-label={`Actions for ${component.name}`}
    >
      <span
        className="small fw-semibold px-2 text-truncate"
        style={{ maxWidth: 155, color: 'var(--iot-text)' }}
        title={component.name}
      >
        {component.name}
      </span>

      <div className="vr mx-1" />

      <button
        type="button"
        onClick={onRotate}
        className="btn btn-sm btn-light border-0 p-1 d-inline-flex align-items-center justify-content-center"
        title="Rotate 90°"
        aria-label="Rotate component"
      >
        <RotateCw size={15} className="text-primary" />
      </button>

      <button
        type="button"
        onClick={onDuplicate}
        className="btn btn-sm btn-light border-0 p-1 d-inline-flex align-items-center justify-content-center"
        title="Duplicate component"
        aria-label="Duplicate component"
      >
        <Copy size={15} className="text-primary" />
      </button>

      <button
        type="button"
        onClick={onInfo}
        className="btn btn-sm btn-light border-0 p-1 d-inline-flex align-items-center justify-content-center"
        title="Component Documentation & Pinout"
        aria-label="View component info"
      >
        <Info size={15} className="text-info" />
      </button>

      <button
        type="button"
        onClick={onDelete}
        className="btn btn-sm btn-light border-0 p-1 d-inline-flex align-items-center justify-content-center"
        title="Delete component"
        aria-label="Delete component"
      >
        <Trash2 size={15} className="text-danger" />
      </button>

      <button
        type="button"
        onClick={onClose}
        className="btn btn-sm btn-light border-0 p-1 d-inline-flex align-items-center justify-content-center"
        title="Deselect"
        aria-label="Close context menu"
      >
        <X size={14} className="text-secondary" />
      </button>
    </div>
  );
};
