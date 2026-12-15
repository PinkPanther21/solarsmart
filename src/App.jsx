import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';

import './styles/hud.css';
import {
  SEASONS,
  clampToRoof,
  evaluateArrayDailyYield,
  evaluatePanelOutput,
} from './utils/solarMath';
import EnvironmentScene from './components/EnvironmentScene';
import SolarPanel3D from './components/SolarPanel3D';
import CameraRig from './components/CameraRig';
import TopBar from './components/TopBar';
import EnvironmentPanel from './components/EnvironmentPanel';
import InspectorPanel from './components/InspectorPanel';
import CameraBar from './components/CameraBar';
import HelpModal from './components/HelpModal';

const INITIAL_PANELS = [
  {
    id: 'panel-1',
    x: -0.8,
    z: 0.9,
    azimuth: 180,
    tilt: 35,
    scaleX: 1.15,
    scaleZ: 1.1,
    type: 'mono',
  },
  {
    id: 'panel-2',
    x: -2.4,
    z: -0.9,
    azimuth: 145,
    tilt: 16,
    scaleX: 1.0,
    scaleZ: 1.0,
    type: 'poly',
  },
  {
    id: 'panel-3',
    x: 2.35,
    z: 1.35,
    azimuth: 220,
    tilt: 22,
    scaleX: 1.0,
    scaleZ: 1.0,
    type: 'mono',
  },
];

/**
 * SolarSmart — Interactive 3D Solar Panel Placement Optimizer.
 * Integrates React Three Fiber 3D graphics with an HCI-engineered HUD.
 */
export default function App() {
  const [panels, setPanels] = useState(INITIAL_PANELS);
  const [history, setHistory] = useState([]);
  const [selectedId, setSelectedId] = useState('panel-1');

  // Environmental lighting & simulation controls
  const [timeOfDay, setTimeOfDay] = useState(11.5);
  const [isPlaying, setIsPlaying] = useState(false);
  const [season, setSeason] = useState('equinox');

  // Scene overlay toggles
  const [obstaclesEnabled, setObstaclesEnabled] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [showVectors, setShowVectors] = useState(true);
  const [showEfficiencyRings, setShowEfficiencyRings] = useState(true);

  // Camera & UI state
  const [activePreset, setActivePreset] = useState('overview');
  const [presetVersion, setPresetVersion] = useState(0);
  const [isDraggingPanel, setIsDraggingPanel] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const nextIdRef = useRef(4);
  const lastHistoryPushRef = useRef(0);

  const pushHistory = useCallback((currentPanels, force = false) => {
    const now = Date.now();
    if (!force && now - lastHistoryPushRef.current < 450) return;
    lastHistoryPushRef.current = now;
    setHistory((prev) => [...prev.slice(-19), currentPanels]);
  }, []);

  const handleUndo = useCallback(() => {
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const restored = prev[prev.length - 1];
      setPanels(restored);
      if (!restored.some((p) => p.id === selectedId)) {
        setSelectedId(restored[0]?.id || null);
      }
      return prev.slice(0, -1);
    });
  }, [selectedId]);

  const handleReset = useCallback(() => {
    pushHistory(panels, true);
    setPanels(INITIAL_PANELS);
    setSelectedId('panel-1');
    setTimeOfDay(11.5);
    setSeason('equinox');
    setIsPlaying(false);
    setActivePreset('overview');
    setPresetVersion((v) => v + 1);
  }, [panels, pushHistory]);

  // Daylight timelapse animation loop
  useEffect(() => {
    if (!isPlaying) return undefined;
    let rafId;
    let last = performance.now();

    const tick = (now) => {
      const dt = (now - last) / 1000;
      last = now;
      setTimeOfDay((prev) => {
        const next = prev + dt * 1.35;
        return next > 18 ? 6 : next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  const updatePanel = useCallback(
    (id, patch, recordHistory = true) => {
      setPanels((prev) => {
        if (recordHistory) pushHistory(prev, false);
        return prev.map((p) => (p.id === id ? { ...p, ...patch } : p));
      });
    },
    [pushHistory]
  );

  const handleMovePanel = useCallback(
    (id, x, z) => {
      setPanels((prev) => prev.map((p) => (p.id === id ? { ...p, x, z } : p)));
    },
    []
  );

  const handleDragStateChange = useCallback(
    (dragging) => {
      if (dragging) {
        pushHistory(panels, true);
      }
      setIsDraggingPanel(dragging);
    },
    [panels, pushHistory]
  );

  const handleAddPanel = useCallback(() => {
    if (panels.length >= 10) return;
    pushHistory(panels, true);
    const id = `panel-${nextIdRef.current++}`;
    // Stagger new panel into open sunny South-Center space
    const offset = ((panels.length % 5) - 2) * 1.45;
    const clamped = clampToRoof(offset, 0.2, 1, 1);
    const optimalTilt = SEASONS[season]?.optimalTiltDeg ?? 35;

    const created = {
      id,
      x: clamped.x,
      z: clamped.z,
      azimuth: 180,
      tilt: optimalTilt,
      scaleX: 1.0,
      scaleZ: 1.0,
      type: 'mono',
    };
    setPanels((prev) => [...prev, created]);
    setSelectedId(id);
  }, [panels, pushHistory, season]);

  const handleDuplicatePanel = useCallback(
    (id) => {
      if (panels.length >= 10) return;
      const src = panels.find((p) => p.id === id);
      if (!src) return;
      pushHistory(panels, true);
      const newId = `panel-${nextIdRef.current++}`;
      const clamped = clampToRoof(src.x + 1.2, src.z + 0.6, src.scaleX, src.scaleZ);
      setPanels((prev) => [...prev, { ...src, id: newId, x: clamped.x, z: clamped.z }]);
      setSelectedId(newId);
    },
    [panels, pushHistory]
  );

  const handleDeletePanel = useCallback(
    (id) => {
      if (panels.length <= 1) return;
      pushHistory(panels, true);
      setPanels((prev) => {
        const filtered = prev.filter((p) => p.id !== id);
        if (selectedId === id) {
          setSelectedId(filtered[0]?.id || null);
        }
        return filtered;
      });
    },
    [panels, pushHistory, selectedId]
  );

  const handleOptimizeSelected = useCallback(
    (id) => {
      pushHistory(panels, true);
      const optimalTilt = SEASONS[season]?.optimalTiltDeg ?? 35;
      setPanels((prev) =>
        prev.map((p) => (p.id === id ? { ...p, azimuth: 180, tilt: optimalTilt } : p))
      );
    },
    [panels, pushHistory, season]
  );

  const handleOptimizeAll = useCallback(() => {
    pushHistory(panels, true);
    const optimalTilt = SEASONS[season]?.optimalTiltDeg ?? 35;
    setPanels((prev) =>
      prev.map((p) => {
        // Nudge panels clear of chimney/HVAC shadow zones if needed
        const safeZ = p.z < -0.5 ? 0.35 : p.z;
        const safeX = p.x > 2.0 && p.z > 0.8 ? 1.4 : p.x;
        const clamped = clampToRoof(safeX, safeZ, p.scaleX, p.scaleZ);
        return {
          ...p,
          x: clamped.x,
          z: clamped.z,
          azimuth: 180,
          tilt: optimalTilt,
        };
      })
    );
  }, [panels, pushHistory, season]);

  const selectedPanel = useMemo(
    () => panels.find((p) => p.id === selectedId) || null,
    [panels, selectedId]
  );

  // Keyboard shortcuts for ergonomic manipulation
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' && e.target.type !== 'range') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
        return;
      }

      if (!selectedPanel) return;

      const stepMove = 0.25;
      const key = e.key.toLowerCase();

      if (key === 'w' || e.key === 'ArrowUp') {
        e.preventDefault();
        const c = clampToRoof(selectedPanel.x, selectedPanel.z - stepMove, selectedPanel.scaleX, selectedPanel.scaleZ);
        updatePanel(selectedPanel.id, c);
      } else if (key === 's' || e.key === 'ArrowDown') {
        e.preventDefault();
        const c = clampToRoof(selectedPanel.x, selectedPanel.z + stepMove, selectedPanel.scaleX, selectedPanel.scaleZ);
        updatePanel(selectedPanel.id, c);
      } else if (key === 'a' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const c = clampToRoof(selectedPanel.x - stepMove, selectedPanel.z, selectedPanel.scaleX, selectedPanel.scaleZ);
        updatePanel(selectedPanel.id, c);
      } else if (key === 'd' || e.key === 'ArrowRight') {
        e.preventDefault();
        const c = clampToRoof(selectedPanel.x + stepMove, selectedPanel.z, selectedPanel.scaleX, selectedPanel.scaleZ);
        updatePanel(selectedPanel.id, c);
      } else if (key === 'q') {
        updatePanel(selectedPanel.id, { azimuth: (selectedPanel.azimuth - 5 + 360) % 360 });
      } else if (key === 'e') {
        updatePanel(selectedPanel.id, { azimuth: (selectedPanel.azimuth + 5) % 360 });
      } else if (key === 'z') {
        updatePanel(selectedPanel.id, { tilt: Math.max(0, selectedPanel.tilt - 2) });
      } else if (key === 'x') {
        updatePanel(selectedPanel.id, { tilt: Math.min(60, selectedPanel.tilt + 2) });
      } else if (e.key === '+' || e.key === '=') {
        const nextScale = Math.min(1.8, Number((selectedPanel.scaleX + 0.05).toFixed(2)));
        const nextScaleZ = Math.min(1.8, Number((selectedPanel.scaleZ + 0.05).toFixed(2)));
        updatePanel(selectedPanel.id, { scaleX: nextScale, scaleZ: nextScaleZ });
      } else if (e.key === '-' || e.key === '_') {
        const nextScale = Math.max(0.7, Number((selectedPanel.scaleX - 0.05).toFixed(2)));
        const nextScaleZ = Math.max(0.7, Number((selectedPanel.scaleZ - 0.05).toFixed(2)));
        updatePanel(selectedPanel.id, { scaleX: nextScale, scaleZ: nextScaleZ });
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        handleDeletePanel(selectedPanel.id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPanel, handleUndo, updatePanel, handleDeletePanel]);

  // Aggregate real-time array metrics
  const telemetry = useMemo(() => {
    let totalWatts = 0;
    let effSum = 0;
    let shadedCount = 0;

    for (const p of panels) {
      const ev = evaluatePanelOutput(p, timeOfDay, season, obstaclesEnabled);
      totalWatts += ev.currentWatts;
      effSum += ev.alignmentEfficiency;
      if (ev.status === 'shaded') shadedCount += 1;
    }

    const daily = evaluateArrayDailyYield(panels, season, obstaclesEnabled);
    return {
      totalWatts,
      avgEfficiency: panels.length ? Math.round(effSum / panels.length) : 0,
      shadedCount,
      dailyKwh: daily.totalKwh,
      hourlyYield: daily.hourly,
    };
  }, [panels, timeOfDay, season, obstaclesEnabled]);

  return (
    <div className="app-shell">
      {/* 3D WebGL Viewport */}
      <div className="canvas-layer">
        <Canvas
          shadows={{ type: THREE.PCFSoftShadowMap }}
          dpr={[1, 2]}
          camera={{ position: [9.5, 10.2, 13.5], fov: 45, near: 0.1, far: 150 }}
        >
          <EnvironmentScene
            timeOfDay={timeOfDay}
            season={season}
            obstaclesEnabled={obstaclesEnabled}
            showGrid={showGrid}
            onRoofClick={() => setSelectedId(null)}
          />

          {panels.map((panel) => (
            <SolarPanel3D
              key={panel.id}
              panel={panel}
              isSelected={panel.id === selectedId}
              timeOfDay={timeOfDay}
              season={season}
              obstaclesEnabled={obstaclesEnabled}
              showVectors={showVectors}
              showEfficiencyRings={showEfficiencyRings}
              snapToGrid={snapToGrid}
              onSelect={setSelectedId}
              onMove={handleMovePanel}
              onDragStateChange={handleDragStateChange}
            />
          ))}

          <CameraRig
            activePreset={activePreset}
            presetVersion={presetVersion}
            timeOfDay={timeOfDay}
            season={season}
            isDraggingPanel={isDraggingPanel}
          />
        </Canvas>
      </div>

      {/* HCI Overlays */}
      <TopBar
        totalWatts={telemetry.totalWatts}
        dailyKwh={telemetry.dailyKwh}
        avgEfficiency={telemetry.avgEfficiency}
        shadedCount={telemetry.shadedCount}
        panelCount={panels.length}
        canUndo={history.length > 0}
        onUndo={handleUndo}
        onReset={handleReset}
        onOpenHelp={() => setHelpOpen(true)}
      />

      <EnvironmentPanel
        timeOfDay={timeOfDay}
        onTimeChange={(val) => {
          setIsPlaying(false);
          setTimeOfDay(val);
        }}
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying((p) => !p)}
        season={season}
        onSeasonChange={setSeason}
        obstaclesEnabled={obstaclesEnabled}
        onToggleObstacles={setObstaclesEnabled}
        showGrid={showGrid}
        onToggleGrid={setShowGrid}
        snapToGrid={snapToGrid}
        onToggleSnap={setSnapToGrid}
        showVectors={showVectors}
        onToggleVectors={setShowVectors}
        showEfficiencyRings={showEfficiencyRings}
        onToggleEfficiencyRings={setShowEfficiencyRings}
        hourlyYield={telemetry.hourlyYield}
      />

      <InspectorPanel
        panels={panels}
        selectedPanel={selectedPanel}
        timeOfDay={timeOfDay}
        season={season}
        obstaclesEnabled={obstaclesEnabled}
        onSelectPanel={setSelectedId}
        onAddPanel={handleAddPanel}
        onUpdatePanel={updatePanel}
        onDuplicatePanel={handleDuplicatePanel}
        onDeletePanel={handleDeletePanel}
        onOptimizeSelected={handleOptimizeSelected}
        onOptimizeAll={handleOptimizeAll}
      />

      <CameraBar
        activePreset={activePreset}
        onSelectPreset={(presetId) => {
          setActivePreset(presetId);
          setPresetVersion((v) => v + 1);
        }}
      />

      {helpOpen && <HelpModal onClose={() => setHelpOpen(false)} />}
    </div>
  );
}
