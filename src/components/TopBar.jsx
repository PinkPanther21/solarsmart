import React from 'react';
import {
  Sun,
  Zap,
  BatteryCharging,
  Gauge,
  AlertTriangle,
  RotateCcw,
  Undo2,
  HelpCircle,
} from 'lucide-react';

/**
 * Top telemetry HUD bar displaying live solar array KPIs, shade alerts,
 * undo/reset actions, and keyboard shortcut help trigger.
 */
export default function TopBar({
  totalWatts,
  dailyKwh,
  avgEfficiency,
  shadedCount,
  panelCount,
  canUndo,
  onUndo,
  onReset,
  onOpenHelp,
}) {
  return (
    <header className="hud-panel top-bar" aria-label="SolarSmart Telemetry Header">
      <div className="brand-group">
        <div className="brand-icon" aria-hidden="true">
          <Sun size={20} strokeWidth={2.4} />
        </div>
        <div>
          <div className="brand-title">SolarSmart 3D</div>
          <div className="brand-subtitle">Rooftop Placement &amp; Irradiance Optimizer</div>
        </div>
      </div>

      <div className="kpi-strip">
        <div className="kpi-pill" title="Instantaneous electrical power at current sun angle">
          <Zap size={16} color="#f59e0b" />
          <div>
            <div className="kpi-label">Live Output</div>
            <div className="kpi-value">{(totalWatts / 1000).toFixed(2)} kW</div>
          </div>
        </div>

        <div className="kpi-pill" title="Estimated daily energy generation (6 AM – 6 PM)">
          <BatteryCharging size={16} color="#38bdf8" />
          <div>
            <div className="kpi-label">Est. Daily Yield</div>
            <div className="kpi-value">{dailyKwh.toFixed(1)} kWh</div>
          </div>
        </div>

        <div
          className={`kpi-pill ${avgEfficiency >= 80 ? 'good' : ''}`}
          title="Average sun-alignment & unshaded efficiency across all panels"
        >
          <Gauge size={16} color="#10b981" />
          <div>
            <div className="kpi-label">Array Efficiency</div>
            <div className="kpi-value">
              {panelCount > 0 ? `${avgEfficiency}%` : '—'}
            </div>
          </div>
        </div>

        {shadedCount > 0 && (
          <div
            className="kpi-pill warn"
            role="status"
            title="One or more panels are shaded or poorly aligned"
          >
            <AlertTriangle size={16} color="#ef4444" />
            <div>
              <div className="kpi-label">Placement Alert</div>
              <div className="kpi-value">
                {shadedCount} {shadedCount === 1 ? 'Panel' : 'Panels'} Low/Shaded
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="top-actions">
        <button
          type="button"
          className="btn"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo last panel change (Ctrl+Z)"
        >
          <Undo2 size={15} />
          Undo
        </button>
        <button
          type="button"
          className="btn"
          onClick={onReset}
          title="Reset rooftop layout to starter configuration"
        >
          <RotateCcw size={15} />
          Reset
        </button>
        <button
          type="button"
          className="btn"
          onClick={onOpenHelp}
          title="Keyboard shortcuts & controls guide"
          aria-label="Open Help"
        >
          <HelpCircle size={16} />
        </button>
      </div>
    </header>
  );
}
