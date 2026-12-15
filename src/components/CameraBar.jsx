import React from 'react';
import { Camera, Compass, Eye, ArrowDownToLine, Sun } from 'lucide-react';
import { CAMERA_PRESETS } from '../utils/solarMath';

const PRESET_ICONS = {
  overview: Eye,
  top: ArrowDownToLine,
  side: Compass,
  sun: Sun,
};

/**
 * Bottom floating viewport dock with Fitts's-Law-friendly camera presets
 * and direct manipulation signifier hints.
 */
export default function CameraBar({ activePreset, onSelectPreset }) {
  return (
    <nav className="hud-panel camera-bar" aria-label="Camera Viewpoints">
      <Camera size={15} color="#94a3b8" style={{ marginLeft: 4 }} />
      {Object.values(CAMERA_PRESETS).map((preset) => {
        const Icon = PRESET_ICONS[preset.id] || Camera;
        return (
          <button
            key={preset.id}
            type="button"
            className={`cam-btn ${activePreset === preset.id ? 'active' : ''}`}
            onClick={() => onSelectPreset(preset.id)}
          >
            <Icon size={14} />
            {preset.label}
          </button>
        );
      })}
      <div className="cam-divider" />
      <span className="cam-hint">
        Drag panel to move • Drag sky to orbit • Scroll to zoom
      </span>
    </nav>
  );
}
