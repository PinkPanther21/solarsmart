import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  ROOF_CONFIG,
  clampToRoof,
  computeSunState,
  evaluatePanelOutput,
} from '../utils/solarMath';
import { getSolarPanelTexture } from '../utils/textures';

const STATUS_COLORS = {
  optimal: '#10b981',
  moderate: '#f59e0b',
  shaded: '#ef4444',
};

const ROOF_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), -ROOF_CONFIG.elevation);

/**
 * Interactive 3D Solar Panel assembly with articulated mounting struts,
 * PBR specular glass/aluminum materials, direct 3D roof-plane dragging,
 * hover/selection highlighting, and optional alignment vector arrows.
 */
export default function SolarPanel3D({
  panel,
  isSelected,
  timeOfDay,
  season,
  obstaclesEnabled,
  showVectors,
  showEfficiencyRings,
  snapToGrid,
  onSelect,
  onMove,
  onDragStateChange,
}) {
  const { camera, gl } = useThree();
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);

  const yawGroupRef = useRef();
  const tiltGroupRef = useRef();
  const panelBodyRef = useRef();
  const strutRef = useRef();
  const ringRef = useRef();
  const dragOffset = useRef(new THREE.Vector3());

  const cellTexture = useMemo(() => getSolarPanelTexture(panel.type), [panel.type]);
  const evaluation = useMemo(
    () => evaluatePanelOutput(panel, timeOfDay, season, obstaclesEnabled),
    [panel, timeOfDay, season, obstaclesEnabled]
  );
  const sun = useMemo(() => computeSunState(timeOfDay, season), [timeOfDay, season]);

  const width = ROOF_CONFIG.basePanelWidth * panel.scaleX;
  const length = ROOF_CONFIG.basePanelLength * panel.scaleZ;
  const statusColor = STATUS_COLORS[evaluation.status] || '#38bdf8';

  // Cursor affordance on hover / drag
  useEffect(() => {
    if (dragging) {
      document.body.style.cursor = 'grabbing';
    } else if (hovered) {
      document.body.style.cursor = 'grab';
    } else {
      document.body.style.cursor = 'auto';
    }
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered, dragging]);

  // Direct 3D roof-plane drag-and-drop using raycasting
  useEffect(() => {
    if (!dragging) return;

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const intersectPt = new THREE.Vector3();

    const handlePointerMove = (ev) => {
      const rect = gl.domElement.getBoundingClientRect();
      ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);

      if (raycaster.ray.intersectPlane(ROOF_PLANE, intersectPt)) {
        let nextX = intersectPt.x - dragOffset.current.x;
        let nextZ = intersectPt.z - dragOffset.current.z;
        if (snapToGrid) {
          nextX = Math.round(nextX * 4) / 4; // 0.25m snap
          nextZ = Math.round(nextZ * 4) / 4;
        }
        const clamped = clampToRoof(nextX, nextZ, panel.scaleX, panel.scaleZ);
        onMove(panel.id, clamped.x, clamped.z);
      }
    };

    const handlePointerUp = () => {
      setDragging(false);
      onDragStateChange(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [dragging, camera, gl, onMove, onDragStateChange, panel.id, panel.scaleX, panel.scaleZ, snapToGrid]);

  // Smooth 60fps animation for yaw, tilt, strut elevation, and selection pulse
  useFrame((state, delta) => {
    const t = Math.min(1, delta * 12);
    const targetYaw = Math.PI - (panel.azimuth * Math.PI) / 180;
    const targetTilt = (panel.tilt * Math.PI) / 180;

    if (yawGroupRef.current) {
      // Shortest angular interpolation for yaw
      let diff = targetYaw - yawGroupRef.current.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      yawGroupRef.current.rotation.y += diff * t;
    }

    if (tiltGroupRef.current) {
      tiltGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        tiltGroupRef.current.rotation.x,
        targetTilt,
        t
      );
      // Elevate pivot slightly so tilted edge clears roof deck cleanly
      const targetY = 0.14 + Math.sin(targetTilt) * (length * 0.45);
      tiltGroupRef.current.position.y = THREE.MathUtils.lerp(
        tiltGroupRef.current.position.y,
        targetY,
        t
      );
    }

    if (strutRef.current) {
      const strutH = Math.max(0.12, 0.14 + Math.sin(targetTilt) * (length * 0.72));
      strutRef.current.scale.y = THREE.MathUtils.lerp(strutRef.current.scale.y, strutH, t);
      strutRef.current.position.y = strutRef.current.scale.y / 2;
    }

    if (ringRef.current && isSelected) {
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 4) * 0.025;
      ringRef.current.scale.set(pulse, pulse, 1);
    }
  });

  // Sun arrow orientation for optional alignment vector visualization
  const sunQuat = useMemo(() => {
    const q = new THREE.Quaternion();
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), sun.direction.clone().normalize());
    return q;
  }, [sun.direction]);

  const handlePointerDown = (e) => {
    e.stopPropagation();
    onSelect(panel.id);

    // Compute grab offset on the roof plane so dragging doesn't jump
    const raycaster = new THREE.Raycaster();
    const rect = gl.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(ndc, camera);
    const hit = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(ROOF_PLANE, hit)) {
      dragOffset.current.set(hit.x - panel.x, 0, hit.z - panel.z);
    } else {
      dragOffset.current.set(0, 0, 0);
    }

    setDragging(true);
    onDragStateChange(true);
  };

  return (
    <group position={[panel.x, ROOF_CONFIG.elevation + 0.08, panel.z]}>
      {/* Efficiency & Selection Halo on Roof Deck */}
      {(showEfficiencyRings || isSelected || hovered) && (
        <mesh
          ref={ringRef}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.018, 0]}
        >
          <ringGeometry
            args={[
              Math.max(width, length) * 0.56,
              Math.max(width, length) * (isSelected ? 0.64 : 0.61),
              40,
            ]}
          />
          <meshBasicMaterial
            color={isSelected ? '#f59e0b' : hovered ? '#38bdf8' : statusColor}
            transparent
            opacity={isSelected ? 0.92 : hovered ? 0.78 : 0.58}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Yaw (Azimuth) Group */}
      <group ref={yawGroupRef}>
        {/* Ground Mounting Rail Base */}
        <mesh position={[-width * 0.32, 0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.07, 0.06, length * 0.85]} />
          <meshStandardMaterial color="#64748b" metalness={0.75} roughness={0.35} />
        </mesh>
        <mesh position={[width * 0.32, 0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.07, 0.06, length * 0.85]} />
          <meshStandardMaterial color="#64748b" metalness={0.75} roughness={0.35} />
        </mesh>

        {/* Telescopic Rear Support Strut */}
        <group ref={strutRef} position={[0, 0.25, -length * 0.28]}>
          <mesh position={[-width * 0.32, 0, 0]} castShadow>
            <cylinderGeometry args={[0.025, 0.03, 1, 10]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[width * 0.32, 0, 0]} castShadow>
            <cylinderGeometry args={[0.025, 0.03, 1, 10]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>

        {/* Tilt (Pitch) Group */}
        <group
          ref={tiltGroupRef}
          position={[0, 0.2, 0]}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            setHovered(false);
          }}
          onPointerDown={handlePointerDown}
        >
          {/* Brushed Aluminum Frame */}
          <mesh ref={panelBodyRef} castShadow receiveShadow>
            <boxGeometry args={[width, 0.055, length]} />
            <meshStandardMaterial
              color={isSelected ? '#fbbf24' : hovered ? '#38bdf8' : '#cbd5e1'}
              metalness={0.85}
              roughness={0.25}
              emissive={isSelected ? '#b45309' : hovered ? '#0284c7' : '#000000'}
              emissiveIntensity={isSelected ? 0.35 : hovered ? 0.25 : 0}
            />
          </mesh>

          {/* Tempered Glass + Photovoltaic Cell Layer (Specular Clearcoat) */}
          <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
            <boxGeometry args={[width - 0.07, 0.012, length - 0.07]} />
            <meshPhysicalMaterial
              map={cellTexture}
              roughness={0.18}
              metalness={0.15}
              clearcoat={0.92}
              clearcoatRoughness={0.08}
              reflectivity={0.85}
            />
          </mesh>

          {/* Efficiency Status LED Corner Indicator */}
          <mesh position={[width / 2 - 0.08, 0.036, length / 2 - 0.08]}>
            <sphereGeometry args={[0.032, 12, 12]} />
            <meshBasicMaterial color={statusColor} />
          </mesh>

          {/* Optional Panel Surface Normal Vector (Cyan Arrow) */}
          {showVectors && (
            <group position={[0, 0.06, 0]}>
              <mesh position={[0, 0.45, 0]}>
                <cylinderGeometry args={[0.018, 0.018, 0.9, 10]} />
                <meshBasicMaterial color="#38bdf8" />
              </mesh>
              <mesh position={[0, 0.95, 0]}>
                <coneGeometry args={[0.055, 0.16, 12]} />
                <meshBasicMaterial color="#38bdf8" />
              </mesh>
            </group>
          )}
        </group>
      </group>

      {/* Optional Incoming Sun Direction Vector (Amber Arrow) */}
      {showVectors && (
        <group position={[0, 0.35, 0]} quaternion={sunQuat}>
          <mesh position={[0, 0.55, 0]}>
            <cylinderGeometry args={[0.016, 0.016, 1.1, 10]} />
            <meshBasicMaterial color="#fbbf24" />
          </mesh>
          <mesh position={[0, 1.15, 0]}>
            <coneGeometry args={[0.05, 0.15, 12]} />
            <meshBasicMaterial color="#fbbf24" />
          </mesh>
        </group>
      )}
    </group>
  );
}
