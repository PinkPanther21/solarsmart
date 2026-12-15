import React from 'react';
import {
  Plus,
  Sparkles,
  Move,
  RotateCw,
  Maximize2,
  Cpu,
  Copy,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import {
  PANEL_TYPES,
  ROOF_CONFIG,
  clampToRoof,
  evaluatePanelOutput,
} from '../utils/solarMath';

const STATUS_DOT_COLORS = {
  optimal: '#10b981',
  moderate: '#f59e0b',
  shaded: '#ef4444',
};

/**
 * Right-hand inspector dock organized by Gestalt Common Region:
 * 1) Array Inventory & Quick Actions (Add / Optimize All)
 * 2) Geometric Translation (X, Z)
 * 3) Geometric Rotation (Azimuth, Tilt)
 * 4) Geometric Scaling (Width, Length)
 * 5) Material / Texture Swapper (Mono, Poly, Thin-Film)
 */
export default function InspectorPanel({
  panels,
  selectedPanel,
  timeOfDay,
  season,
  obstaclesEnabled,
  onSelectPanel,
  onAddPanel,
  onUpdatePanel,
  onDuplicatePanel,
  onDeletePanel,
  onOptimizeSelected,
  onOptimizeAll,
}) {
  const evalMap = new Map(
    panels.map((p) => [p.id, evaluatePanelOutput(p, timeOfDay, season, obstaclesEnabled)])
  );
  const selectedEval = selectedPanel ? evalMap.get(selectedPanel.id) : null;

  const maxHalfX = ROOF_CONFIG.width / 2 - 1.0;
  const maxHalfZ = ROOF_CONFIG.depth / 2 - 0.8;

  const handleMoveSlider = (axis, value) => {
    if (!selectedPanel) return;
    const nextX = axis === 'x' ? value : selectedPanel.x;
    const nextZ = axis === 'z' ? value : selectedPanel.z;
    const clamped = clampToRoof(nextX, nextZ, selectedPanel.scaleX, selectedPanel.scaleZ);
    onUpdatePanel(selectedPanel.id, { x: clamped.x, z: clamped.z });
  };

  const handleScaleSlider = (axis, value) => {
    if (!selectedPanel) return;
    const nextScaleX = axis === 'scaleX' ? value : selectedPanel.scaleX;
    const nextScaleZ = axis === 'scaleZ' ? value : selectedPanel.scaleZ;
    const clamped = clampToRoof(selectedPanel.x, selectedPanel.z, nextScaleX, nextScaleZ);
    onUpdatePanel(selectedPanel.id, {
      scaleX: nextScaleX,
      scaleZ: nextScaleZ,
      x: clamped.x,
      z: clamped.z,
    });
  };

  return (
    <aside className="hud-panel right-dock hud-scroll" aria-label="Panel Transform Inspector">
      {/* Array Roster & Primary Actions */}
      <section className="section-card">
        <div className="section-header">
          <span className="section-title">Solar Array ({panels.length})</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn btn-primary"
              style={{ padding: '5px 10px', fontSize: 12 }}
              onClick={onAddPanel}
              disabled={panels.length >= 10}
              title="Add a new solar panel to the rooftop"
            >
              <Plus size={14} />
              Add Panel
            </button>
          </div>
        </div>

        <div className="panel-chips">
          {panels.map((p, idx) => {
            const ev = evalMap.get(p.id);
            const dotColor = STATUS_DOT_COLORS[ev?.status] || '#38bdf8';
            return (
              <button
                key={p.id}
                type="button"
                className={`panel-chip ${selectedPanel?.id === p.id ? 'selected' : ''}`}
                onClick={() => onSelectPanel(p.id)}
              >
                <span className="status-dot" style={{ background: dotColor }} />
                P{idx + 1} · {ev ? `${Math.round(ev.currentWatts)}W` : ''}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="btn btn-emerald"
          onClick={onOptimizeAll}
          disabled={panels.length === 0}
          title="Auto-align every panel's azimuth & tilt for the current season"
        >
          <Sparkles size={14} />
          Auto-Optimize Entire Array
        </button>
      </section>

      {!selectedPanel ? (
        <section className="section-card" style={{ textAlign: 'center', padding: '24px 14px' }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
            No Panel Selected
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>
            Click any solar panel on the 3D rooftop or select a chip above to translate,
            rotate, scale, or swap its cell material.
          </div>
        </section>
      ) : (
        <>
          {/* Selected Panel Live Diagnostics */}
          <section className="section-card">
            <div className="section-header">
              <span className="section-title">
                Selected Panel Telemetry
              </span>
              <span
                className="mono-readout"
                style={{ color: STATUS_DOT_COLORS[selectedEval.status] }}
              >
                {selectedEval.alignmentEfficiency}% Align
              </span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 8,
                fontSize: 12,
              }}
            >
              <div style={{ background: 'rgba(15,23,42,0.5)', padding: 8, borderRadius: 8 }}>
                <div style={{ color: 'var(--text-muted)', fontSize: 10.5 }}>Current Output</div>
                <div className="mono-readout" style={{ fontSize: 14, color: '#f8fafc' }}>
                  {Math.round(selectedEval.currentWatts)} W
                </div>
              </div>
              <div style={{ background: 'rgba(15,23,42,0.5)', padding: 8, borderRadius: 8 }}>
                <div style={{ color: 'var(--text-muted)', fontSize: 10.5 }}>Rated Peak</div>
                <div className="mono-readout" style={{ fontSize: 14, color: '#38bdf8' }}>
                  {Math.round(selectedEval.ratedWatts)} Wp
                </div>
              </div>
            </div>

            {selectedEval.shaded && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '7px 9px',
                  borderRadius: 8,
                  background: 'var(--accent-red-soft)',
                  border: '1px solid rgba(239,68,68,0.45)',
                  color: '#fecaca',
                  fontSize: 11.5,
                }}
              >
                <AlertCircle size={15} style={{ flexShrink: 0 }} />
                <span>
                  Shaded by <strong>{selectedEval.blockedBy}</strong> — drag panel to sunlit area.
                </span>
              </div>
            )}
          </section>

          {/* 1. Geometric Translation */}
          <section className="section-card">
            <div className="section-header">
              <span className="section-title">
                <Move size={14} color="#38bdf8" />
                Translation (Position)
              </span>
              <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>or drag in 3D</span>
            </div>

            <div className="control-row">
              <div className="control-label-row">
                <span>East / West (X)</span>
                <span className="mono-readout">{selectedPanel.x.toFixed(2)} m</span>
              </div>
              <input
                type="range"
                className="solar-slider"
                min={-maxHalfX}
                max={maxHalfX}
                step={0.05}
                value={selectedPanel.x}
                onChange={(e) => handleMoveSlider('x', parseFloat(e.target.value))}
                aria-label="Position X"
              />
            </div>

            <div className="control-row">
              <div className="control-label-row">
                <span>North / South (Z)</span>
                <span className="mono-readout">{selectedPanel.z.toFixed(2)} m</span>
              </div>
              <input
                type="range"
                className="solar-slider"
                min={-maxHalfZ}
                max={maxHalfZ}
                step={0.05}
                value={selectedPanel.z}
                onChange={(e) => handleMoveSlider('z', parseFloat(e.target.value))}
                aria-label="Position Z"
              />
            </div>
          </section>

          {/* 2. Geometric Rotation */}
          <section className="section-card">
            <div className="section-header">
              <span className="section-title">
                <RotateCw size={14} color="#f59e0b" />
                Rotation (Orientation)
              </span>
              <button
                type="button"
                className="btn"
                style={{ padding: '3px 8px', fontSize: 11 }}
                onClick={() => onOptimizeSelected(selectedPanel.id)}
                title="Match optimal azimuth & tilt for current season"
              >
                <Sparkles size={12} color="#f59e0b" />
                Align
              </button>
            </div>

            <div className="control-row">
              <div className="control-label-row">
                <span>Azimuth (180° = South)</span>
                <span className="mono-readout">{selectedPanel.azimuth}°</span>
              </div>
              <input
                type="range"
                className="solar-slider"
                min={0}
                max={360}
                step={1}
                value={selectedPanel.azimuth}
                onChange={(e) =>
                  onUpdatePanel(selectedPanel.id, { azimuth: parseInt(e.target.value, 10) })
                }
                aria-label="Azimuth Angle"
              />
            </div>

            <div className="control-row">
              <div className="control-label-row">
                <span>Tilt Angle (Pitch)</span>
                <span className="mono-readout">{selectedPanel.tilt}°</span>
              </div>
              <input
                type="range"
                className="solar-slider"
                min={0}
                max={60}
                step={1}
                value={selectedPanel.tilt}
                onChange={(e) =>
                  onUpdatePanel(selectedPanel.id, { tilt: parseInt(e.target.value, 10) })
                }
                aria-label="Tilt Angle"
              />
            </div>
          </section>

          {/* 3. Geometric Scaling */}
          <section className="section-card">
            <div className="section-header">
              <span className="section-title">
                <Maximize2 size={14} color="#10b981" />
                Scaling (Dimensions)
              </span>
              <span className="mono-readout">
                {selectedEval.widthM.toFixed(1)}×{selectedEval.lengthM.toFixed(1)}m
              </span>
            </div>

            <div className="control-row">
              <div className="control-label-row">
                <span>Width Scale</span>
                <span className="mono-readout">{selectedPanel.scaleX.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                className="solar-slider"
                min={0.7}
                max={1.8}
                step={0.05}
                value={selectedPanel.scaleX}
                onChange={(e) => handleScaleSlider('scaleX', parseFloat(e.target.value))}
                aria-label="Width Scale"
              />
            </div>

            <div className="control-row">
              <div className="control-label-row">
                <span>Length Scale</span>
                <span className="mono-readout">{selectedPanel.scaleZ.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                className="solar-slider"
                min={0.7}
                max={1.8}
                step={0.05}
                value={selectedPanel.scaleZ}
                onChange={(e) => handleScaleSlider('scaleZ', parseFloat(e.target.value))}
                aria-label="Length Scale"
              />
            </div>
          </section>

          {/* 4. Material / Texture Swapper */}
          <section className="section-card">
            <div className="section-header">
              <span className="section-title">
                <Cpu size={14} color="#a78bfa" />
                PV Cell Chemistry
              </span>
              <span className="mono-readout">
                {Math.round(PANEL_TYPES[selectedPanel.type].efficiency * 100)}% Eff
              </span>
            </div>

            <div className="segmented-group">
              {Object.values(PANEL_TYPES).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`seg-btn ${selectedPanel.type === t.id ? 'active' : ''}`}
                  onClick={() => onUpdatePanel(selectedPanel.id, { type: t.id })}
                >
                  {t.shortName}
                </button>
              ))}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.35 }}>
              {PANEL_TYPES[selectedPanel.type].description}
            </div>
          </section>

          {/* Duplicate & Delete Actions */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              type="button"
              className="btn"
              onClick={() => onDuplicatePanel(selectedPanel.id)}
              disabled={panels.length >= 10}
            >
              <Copy size={14} />
              Duplicate
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => onDeletePanel(selectedPanel.id)}
              disabled={panels.length <= 1}
              title={panels.length <= 1 ? 'Keep at least 1 panel on roof' : 'Delete selected panel'}
            >
              <Trash2 size={14} />
              Delete
            </button>
          </div>
        </>
      )}
    </aside>
  );
}
