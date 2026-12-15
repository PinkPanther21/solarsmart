import React from 'react';
import { X, Keyboard, MousePointerClick } from 'lucide-react';

const SHORTCUTS = [
  { label: 'Move Selected Panel', keys: 'W A S D / Arrows' },
  { label: 'Rotate Azimuth (±5°)', keys: 'Q / E' },
  { label: 'Adjust Tilt Angle (±2°)', keys: 'Z / X' },
  { label: 'Uniform Scale (±0.05×)', keys: '+ / -' },
  { label: 'Undo Last Change', keys: 'Ctrl + Z' },
  { label: 'Delete Selected Panel', keys: 'Del / Backspace' },
];

/**
 * Accessible help modal documenting mouse, touch, and keyboard shortcuts
 * to support learnability and Nielsen's Heuristic #10 (Help & Documentation).
 */
export default function HelpModal({ onClose }) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="SolarSmart Controls and Shortcuts"
      onClick={onClose}
    >
      <div className="hud-panel modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="section-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Keyboard size={18} color="#f59e0b" />
            <strong style={{ fontSize: 16 }}>Controls &amp; Keyboard Shortcuts</strong>
          </div>
          <button type="button" className="btn" style={{ padding: 6 }} onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div
          style={{
            display: 'flex',
            gap: 10,
            padding: 12,
            borderRadius: 10,
            background: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
            fontSize: 12.5,
            color: 'var(--text-secondary)',
            lineHeight: 1.5,
          }}
        >
          <MousePointerClick size={20} color="#38bdf8" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>3D Direct Manipulation:</strong> Click any solar panel to select it, then
            drag directly across the rooftop to reposition it. Drag empty sky to orbit the
            camera, right-drag to pan, and scroll to zoom. Watch how chimney and tree shadows
            affect panel output as you scrub Time of Day!
          </div>
        </div>

        <div className="shortcut-grid">
          {SHORTCUTS.map((s) => (
            <div key={s.label} className="shortcut-item">
              <span style={{ color: 'var(--text-secondary)' }}>{s.label}</span>
              <kbd>{s.keys}</kbd>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
