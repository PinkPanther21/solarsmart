# SolarSmart — 3D Solar Panel Placement Optimizer

**Course:** Human-Computer Interaction & Computer Graphics (Assignment 02)  
**Tech Stack:** React 19, Three.js, React Three Fiber (`@react-three/fiber`), `@react-three/drei`, Lucide Icons, Vite

---

## Overview

**SolarSmart** is an interactive 3D product configurator and solar irradiance visualization tool. Users design a rooftop photovoltaic (PV) array by placing, translating, rotating, scaling, and customizing solar panels on a 3D architectural building while observing real-time shadow occlusion, sun-ray alignment, and estimated daily energy yield (`kWh/day`).

---

## Screenshots

### Overall view
![SolarSmart overall view](./public/screenshots/overview.jpg)

### PV cell chemistry selection
![Selecting polycrystalline PV cells](./public/screenshots/pv-cell-chemistry.jpg)

### Sun view and obstacle removal
![Sun view after removing an obstacle](./public/screenshots/sun-view-obstacle-removal.jpg)

---

## How to Run Locally

```bash
# 1. Navigate to the project folder
cd solarsmart

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

Open the local URL printed in the terminal (typically `http://localhost:5173`).

> **Note (Windows PowerShell):** If PowerShell execution policy blocks `npm`, run `npm.cmd install` and `npm.cmd run dev`.

To build for production:
```bash
npm run build
```

---

## Assignment Requirements Mapping

### Part 2: Computer Graphics Implementation
1. **Geometric Transformations (`src/components/SolarPanel3D.jsx`, `src/components/InspectorPanel.jsx`):**
   - **Translation:** Direct 3D raycasted dragging across the rooftop plane (with optional `0.25m` grid snap), X/Z sliders, and `W/A/S/D` or Arrow keys.
   - **Rotation:** Azimuth (`0°–360°`) and Tilt angle (`0°–60°`) with articulated telescopic mounting struts (`Q/E` and `Z/X` shortcuts).
   - **Scaling:** Independent Width (`0.7×–1.8×`) and Length (`0.7×–1.8×`) scaling (`+/-` uniform scale shortcuts) that dynamically updates rated `Wp`.
2. **Lighting & Shading (`src/components/EnvironmentScene.jsx`, `src/utils/textures.js`):**
   - **Four Light Sources:** Dynamic **Directional Sun Light** (2048×2048 `PCFSoftShadowMap`), **Hemisphere Light** (sky/ground bounce), **Ambient Light**, and warm architectural **Point Light** on the porch.
   - **PBR Materials:** Brushed aluminum frame (`metalness: 0.85, roughness: 0.25`), tempered glass (`MeshPhysicalMaterial` with `clearcoat: 0.92`), and procedural `CanvasTexture` PV cell patterns.
3. **Camera Control & Viewports (`src/components/CameraRig.jsx`, `src/components/CameraBar.jsx`):**
   - Smooth damped `OrbitControls` (orbit, pan, zoom) plus 4 animated camera presets (**Overview**, **Top-Down**, **Side Tilt**, **Sun View**).
4. **Interactive State Feedback:**
   - Hover rim highlights and cursor affordances (`grab` / `grabbing`).
   - Selection pulse halo and efficiency color coding (Green: Optimal, Amber: Moderate, Red: Shaded/Misaligned).
   - Material/texture swapping between **Monocrystalline**, **Polycrystalline**, and **Thin-Film CdTe** panels.
   - Real-time obstacle shadow detection (chimney, HVAC unit, oak tree) and hourly output bar chart.

---

## Project Structure

```text
src/
├── App.jsx                    # Application state, undo stack, keyboard shortcuts, Canvas setup
├── index.css                  # Base typography, accessible slider styling, theme variables
├── styles/
│   └── hud.css                # Translucent HUD layout & Gestalt card styling
├── utils/
│   ├── solarMath.js           # Sun vector math, panel normal alignment, shadow ray-casting, kWh integration
│   └── textures.js            # Procedural CanvasTexture generators for PV cell types & concrete roof
└── components/
    ├── EnvironmentScene.jsx   # Multi-light rig, sun arc, house, rooftop deck, compass, obstacles
    ├── SolarPanel3D.jsx       # Interactive 3D solar panel with struts, PBR glass, drag-to-move
    ├── CameraRig.jsx          # OrbitControls + smooth camera preset lerp transitions
    ├── TopBar.jsx             # Live kW / kWh / Efficiency KPI header + Undo / Reset / Help
    ├── EnvironmentPanel.jsx   # Time of day, timelapse, season selector, overlays, hourly chart
    ├── InspectorPanel.jsx     # Translation, rotation, scaling, PV chemistry swapper, auto-optimize
    ├── CameraBar.jsx          # Bottom floating camera preset dock
    └── HelpModal.jsx          # Keyboard shortcuts & direct manipulation guide
```
