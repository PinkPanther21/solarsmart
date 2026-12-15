import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ROOF_CONFIG, computeSunState } from '../utils/solarMath';
import { getRoofTexture } from '../utils/textures';

/**
 * Generates an offline-safe CanvasTexture badge for compass markers (N, S, E, W)
 * so directionality is crystal clear without external font network calls.
 */
function createCompassBadgeTexture(letter, accent = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 128, 128);
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.fillStyle = accent ? '#f59e0b' : 'rgba(15, 23, 42, 0.85)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = accent ? '#fef3c7' : '#94a3b8';
  ctx.stroke();

  ctx.fillStyle = accent ? '#0f172a' : '#f8fafc';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 64, 67);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function CompassMarker({ label, position, accent = false }) {
  const texture = useMemo(() => createCompassBadgeTexture(label, accent), [label, accent]);
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[1.35, 1.35]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
}

/**
 * Renders the 3D environment: multi-source lighting (Sun DirectionalLight,
 * HemisphereLight, AmbientLight, Porch PointLight), dynamic sky/sun sphere,
 * architectural house & rooftop deck, compass markers, and shadow obstacles.
 */
export default function EnvironmentScene({
  timeOfDay,
  season,
  obstaclesEnabled,
  showGrid,
  onRoofClick,
}) {
  const sun = useMemo(() => computeSunState(timeOfDay, season), [timeOfDay, season]);
  const roofTexture = useMemo(() => getRoofTexture(), []);

  // Build solar arc preview points across 6:00 -> 18:00
  const sunArcGeometry = useMemo(() => {
    const pts = [];
    for (let t = 6; t <= 18; t += 0.4) {
      pts.push(computeSunState(t, season).position);
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, [season]);

  const roofY = ROOF_CONFIG.elevation;
  const porchLightIntensity = sun.noonFactor < 0.45 ? 3.2 : 0.7;

  return (
    <group>
      {/* Dynamic sky background color & gentle atmospheric fog */}
      <color attach="background" args={[sun.skyColor]} />
      <fog attach="fog" args={[sun.skyColor, 30, 72]} />

      {/* Light Source 1: Ambient base fill */}
      <ambientLight intensity={0.28} color="#e2e8f0" />

      {/* Light Source 2: Sky/Ground Hemisphere Light for natural diffuse bounce */}
      <hemisphereLight args={[sun.skyColor, '#334155', 0.65]} />

      {/* Light Source 3: Primary Directional Sun Light casting 2048x2048 shadows */}
      <directionalLight
        position={[sun.position.x, sun.position.y, sun.position.z]}
        intensity={sun.intensity}
        color={sun.sunColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={2}
        shadow-camera-far={48}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0005}
      />

      {/* Light Source 4: Warm Architectural Porch Point Light */}
      <pointLight
        position={[0, 2.2, 4.4]}
        intensity={porchLightIntensity}
        distance={10}
        color="#fbbf24"
      />

      {/* Visible Sun Sphere & Solar Trajectory Arc */}
      <mesh position={[sun.position.x, sun.position.y, sun.position.z]}>
        <sphereGeometry args={[0.85, 24, 24]} />
        <meshBasicMaterial color={sun.sunColor} />
      </mesh>
      <line geometry={sunArcGeometry}>
        <lineBasicMaterial color="#fde68a" transparent opacity={0.35} />
      </line>

      {/* Ground Lawn */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow onClick={onRoofClick}>
        <planeGeometry args={[64, 64]} />
        <meshStandardMaterial color="#3f6212" roughness={0.95} metalness={0.02} />
      </mesh>

      {/* Paved Garden Patio & Walkway */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 5.4]} receiveShadow>
        <planeGeometry args={[12.5, 3.6]} />
        <meshStandardMaterial color="#475569" roughness={0.85} />
      </mesh>

      {/* Compass Rose Ground Markers (South highlighted as primary solar direction) */}
      <CompassMarker label="N" position={[0, 0.03, -6.2]} />
      <CompassMarker label="S" position={[0, 0.03, 7.6]} accent />
      <CompassMarker label="E" position={[7.4, 0.03, 0]} />
      <CompassMarker label="W" position={[-7.4, 0.03, 0]} />

      {/* Main Architectural House Body */}
      <group>
        {/* Foundation plinth */}
        <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
          <boxGeometry args={[10.8, 0.3, 7.8]} />
          <meshStandardMaterial color="#334155" roughness={0.9} />
        </mesh>

        {/* Main Stucco Walls */}
        <mesh position={[0, roofY / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[10.4, roofY, 7.4]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.85} metalness={0.05} />
        </mesh>

        {/* Front Sliding Glass Windows (South Facade) */}
        <mesh position={[-2.2, 1.55, 3.72]}>
          <boxGeometry args={[2.8, 1.8, 0.06]} />
          <meshPhysicalMaterial
            color="#38bdf8"
            emissive="#fbbf24"
            emissiveIntensity={sun.noonFactor < 0.45 ? 0.55 : 0.08}
            roughness={0.1}
            metalness={0.2}
          />
        </mesh>
        <mesh position={[2.2, 1.55, 3.72]}>
          <boxGeometry args={[2.8, 1.8, 0.06]} />
          <meshPhysicalMaterial
            color="#38bdf8"
            emissive="#fbbf24"
            emissiveIntensity={sun.noonFactor < 0.45 ? 0.55 : 0.08}
            roughness={0.1}
            metalness={0.2}
          />
        </mesh>

        {/* Porch Awning Overhang */}
        <mesh position={[0, 2.55, 4.15]} castShadow receiveShadow>
          <boxGeometry args={[7.2, 0.14, 1.0]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.4} />
        </mesh>

        {/* Usable Rooftop Placement Deck */}
        <mesh
          position={[0, roofY + 0.04, 0]}
          receiveShadow
          castShadow
          onClick={(e) => {
            e.stopPropagation();
            onRoofClick?.();
          }}
        >
          <boxGeometry args={[ROOF_CONFIG.width, 0.08, ROOF_CONFIG.depth]} />
          <meshStandardMaterial map={roofTexture} roughness={0.88} metalness={0.06} />
        </mesh>

        {/* Rooftop Parapet Perimeter Trim */}
        <mesh position={[0, roofY + 0.16, -ROOF_CONFIG.depth / 2 + 0.08]} castShadow receiveShadow>
          <boxGeometry args={[ROOF_CONFIG.width, 0.24, 0.16]} />
          <meshStandardMaterial color="#334155" roughness={0.7} />
        </mesh>
        <mesh position={[0, roofY + 0.16, ROOF_CONFIG.depth / 2 - 0.08]} castShadow receiveShadow>
          <boxGeometry args={[ROOF_CONFIG.width, 0.24, 0.16]} />
          <meshStandardMaterial color="#334155" roughness={0.7} />
        </mesh>
        <mesh position={[-ROOF_CONFIG.width / 2 + 0.08, roofY + 0.16, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.16, 0.24, ROOF_CONFIG.depth]} />
          <meshStandardMaterial color="#334155" roughness={0.7} />
        </mesh>
        <mesh position={[ROOF_CONFIG.width / 2 - 0.08, roofY + 0.16, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.16, 0.24, ROOF_CONFIG.depth]} />
          <meshStandardMaterial color="#334155" roughness={0.7} />
        </mesh>

        {/* Placement Reference Grid on Roof (scaled to fit 10.0m x 7.0m deck) */}
        {showGrid && (
          <gridHelper
            args={[10, 20, '#38bdf8', '#94a3b8']}
            position={[0, roofY + 0.09, 0]}
            scale={[0.98, 1, 0.68]}
          />
        )}
      </group>

      {/* Obstacles Casting Real-Time Shadows */}
      {obstaclesEnabled && (
        <group>
          {/* Obstacle 1: Brick Chimney (North-West Roof) */}
          <group position={[-3.65, roofY, -2.5]}>
            <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.2, 1.8, 1.1]} />
              <meshStandardMaterial color="#9a3412" roughness={0.9} />
            </mesh>
            <mesh position={[0, 1.85, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.36, 0.12, 1.26]} />
              <meshStandardMaterial color="#475569" roughness={0.75} />
            </mesh>
          </group>

          {/* Obstacle 2: Rooftop HVAC Unit (North-East Roof) */}
          <group position={[3.55, roofY, -2.3]}>
            <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.5, 1.1, 1.2]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.45} metalness={0.55} />
            </mesh>
            <mesh position={[0, 1.12, 0]} castShadow>
              <cylinderGeometry args={[0.42, 0.42, 0.06, 20]} />
              <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.7} />
            </mesh>
          </group>

          {/* Obstacle 3: Oak Tree on East Lawn */}
          <group position={[7.6, 0, 1.4]}>
            <mesh position={[0, 1.6, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.24, 0.38, 3.2, 12]} />
              <meshStandardMaterial color="#5c3a21" roughness={0.95} />
            </mesh>
            <mesh position={[0, 4.7, 0]} castShadow receiveShadow>
              <dodecahedronGeometry args={[1.95, 1]} />
              <meshStandardMaterial color="#15803d" roughness={0.88} />
            </mesh>
            <mesh position={[-0.7, 4.1, -0.6]} castShadow receiveShadow>
              <dodecahedronGeometry args={[1.15, 1]} />
              <meshStandardMaterial color="#166534" roughness={0.88} />
            </mesh>
          </group>
        </group>
      )}
    </group>
  );
}
