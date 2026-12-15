import React from 'react';
import {
  Sun,
  Play,
  Pause,
  Calendar,
  Layers,
  BarChart3,
} from 'lucide-react';
import { SEASONS, computeSunState, formatTimeOfDay } from '../utils/solarMath';

function ToggleSwitch({ label, checked, onChange }) {
  return (
    <label className="toggle-row">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        className={`toggle-switch ${checked ? 'on' : ''}`}
        onClick={() => onChange(!checked)}
      >
        <span className="toggle-thumb" />
      </button>
    </label>
  );
}

/**
 * Left dock controlling solar lighting conditions (time of day, season, timelapse),
 * scene visualization overlays, and hourly generation profile chart.
 */
export default function EnvironmentPanel({
  timeOfDay,
  onTimeChange,
  isPlaying,
  onTogglePlay,
  season,
  onSeasonChange,
  obstaclesEnabled,
  onToggleObstacles,
  showGrid,
  onToggleGrid,
  snapToGrid,
  onToggleSnap,
  showVectors,
  onToggleVectors,
  showEfficiencyRings,
  onToggleEfficiencyRings,
  hourlyYield,
}) {
  const sun = computeSunState(timeOfDay, season);
  const maxKw = Math.max(0.5, ...hourlyYield.map((h) => h.kw));

  return (
    <aside className="hud-panel left-dock hud-scroll" aria-label="Sunlight and Environment Controls">
      {/* Solar Time & Timelapse */}
      <section className="section-card">
        <div className="section-header">
          <span className="section-title">
            <Sun size={14} color="#f59e0b" />
            Solar Position
          </span>
          <button
            type="button"
            className="btn"
            style={{ padding: '4px 9px', fontSize: 11.5 }}
            onClick={onTogglePlay}
          >
            {isPlaying ? <Pause size={13} /> : <Play size={13} />}
            {isPlaying ? 'Pause' : 'Simulate Day'}
          </button>
        </div>

        <div className="control-row">
          <div className="control-label-row">
            <span>Time of Day</span>
            <span className="mono-readout">{formatTimeOfDay(timeOfDay)}</span>
          </div>
          <input
            type="range"
            className="solar-slider"
            min={6}
            max={18}
            step={0.1}
            value={timeOfDay}
            onChange={(e) => onTimeChange(parseFloat(e.target.value))}
            aria-label="Time of Day"
          />
          <div className="control-label-row" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            <span>Sun Altitude: {sun.altitudeDeg.toFixed(0)}°</span>
            <span>{timeOfDay < 11.5 ? 'East AM' : timeOfDay > 12.5 ? 'West PM' : 'Solar Noon'}</span>
          </div>
        </div>

        <div className="segmented-group">
          <button
            type="button"
            className={`seg-btn ${Math.abs(timeOfDay - 8.5) < 0.3 ? 'active' : ''}`}
            onClick={() => onTimeChange(8.5)}
          >
            08:30 AM
          </button>
          <button
            type="button"
            className={`seg-btn ${Math.abs(timeOfDay - 12) < 0.3 ? 'active' : ''}`}
            onClick={() => onTimeChange(12)}
          >
            12:00 PM
          </button>
          <button
            type="button"
            className={`seg-btn ${Math.abs(timeOfDay - 16) < 0.3 ? 'active' : ''}`}
            onClick={() => onTimeChange(16)}
          >
            04:00 PM
          </button>
        </div>
      </section>

      {/* Season Selector */}
      <section className="section-card">
        <div className="section-header">
          <span className="section-title">
            <Calendar size={14} color="#38bdf8" />
            Season &amp; Optimal Tilt
          </span>
        </div>

        <div className="segmented-group">
          {Object.values(SEASONS).map((s) => (
            <button
              key={s.id}
              type="button"
              className={`seg-btn ${season === s.id ? 'active' : ''}`}
              onClick={() => onSeasonChange(s.id)}
            >
              {s.id === 'summer' ? 'Summer' : s.id === 'equinox' ? 'Equinox' : 'Winter'}
            </button>
          ))}
        </div>

        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.4 }}>
          {SEASONS[season].label}: Peak sun at{' '}
          <strong style={{ color: 'var(--text-primary)' }}>
            {SEASONS[season].peakAltitudeDeg}°
          </strong>{' '}
          — recommended panel tilt{' '}
          <strong style={{ color: 'var(--accent-amber)' }}>
            {SEASONS[season].optimalTiltDeg}° South
          </strong>.
        </div>
      </section>

      {/* Scene Overlays & Ergonomic Helpers */}
      <section className="section-card">
        <div className="section-header">
          <span className="section-title">
            <Layers size={14} color="#10b981" />
            Scene Overlays
          </span>
        </div>

        <ToggleSwitch
          label="Shade Obstacles (Tree/Chimney)"
          checked={obstaclesEnabled}
          onChange={onToggleObstacles}
        />
        <ToggleSwitch
          label="Efficiency Status Halos"
          checked={showEfficiencyRings}
          onChange={onToggleEfficiencyRings}
        />
        <ToggleSwitch
          label="Normal & Sun Ray Vectors"
          checked={showVectors}
          onChange={onToggleVectors}
        />
        <ToggleSwitch
          label="Rooftop Reference Grid"
          checked={showGrid}
          onChange={onToggleGrid}
        />
        <ToggleSwitch
          label="Snap Drag to 0.25m Grid"
          checked={snapToGrid}
          onChange={onToggleSnap}
        />
      </section>

      {/* Hourly Output Curve Visualization */}
      <section className="section-card">
        <div className="section-header">
          <span className="section-title">
            <BarChart3 size={14} color="#f59e0b" />
            Hourly Output (6 AM – 6 PM)
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            gap: 4,
            height: 70,
            paddingTop: 6,
          }}
        >
          {hourlyYield.map((pt) => {
            const pct = Math.max(6, (pt.kw / maxKw) * 100);
            const isCurrentHour = Math.abs(pt.hour - timeOfDay) < 0.6;
            return (
              <div
                key={pt.hour}
                title={`${pt.hour}:00 — ${pt.kw.toFixed(2)} kW`}
                onClick={() => onTimeChange(pt.hour)}
                style={{
                  flex: 1,
                  height: `${pct}%`,
                  borderRadius: '4px 4px 2px 2px',
                  background: isCurrentHour
                    ? 'linear-gradient(180deg, #fbbf24, #d97706)'
                    : 'rgba(56, 189, 248, 0.45)',
                  border: isCurrentHour ? '1px solid #fef3c7' : 'none',
                  cursor: 'pointer',
                  transition: 'height 0.2s ease, background-color 0.15s ease',
                }}
              />
            );
          })}
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 10.5,
            color: 'var(--text-muted)',
          }}
        >
          <span>6 AM</span>
          <span>12 PM</span>
          <span>6 PM</span>
        </div>
      </section>
    </aside>
  );
}
