import React, { useEffect, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CAMERA_PRESETS, ROOF_CONFIG, computeSunState } from '../utils/solarMath';

/**
 * Manages OrbitControls (orbit, zoom, pan) and smooth animated transitions
 * between preset camera viewpoints.
 */
export default function CameraRig({
  activePreset,
  presetVersion,
  timeOfDay,
  season,
  isDraggingPanel,
}) {
  const controlsRef = useRef();
  const { camera } = useThree();
  const animatingRef = useRef(false);
  const desiredPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.position));
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.target));

  useEffect(() => {
    if (!presetVersion) return;

    if (activePreset === 'sun') {
      const sun = computeSunState(timeOfDay, season);
      const sunCamPos = sun.direction.clone().multiplyScalar(16.5);
      sunCamPos.y = Math.max(4.8, sunCamPos.y + 1.5);
      desiredPos.current.copy(sunCamPos);
      desiredTarget.current.set(0, ROOF_CONFIG.elevation + 0.2, 0);
    } else {
      const preset = CAMERA_PRESETS[activePreset] || CAMERA_PRESETS.overview;
      desiredPos.current.set(...preset.position);
      desiredTarget.current.set(...preset.target);
    }
    animatingRef.current = true;
  }, [activePreset, presetVersion, timeOfDay, season]);

  useFrame((_, delta) => {
    if (!animatingRef.current || !controlsRef.current) return;

    const alpha = Math.min(1, delta * 5.5);
    camera.position.lerp(desiredPos.current, alpha);
    controlsRef.current.target.lerp(desiredTarget.current, alpha);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPos.current) < 0.06 &&
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.04
    ) {
      camera.position.copy(desiredPos.current);
      controlsRef.current.target.copy(desiredTarget.current);
      controlsRef.current.update();
      animatingRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!isDraggingPanel}
      enableDamping
      dampingFactor={0.08}
      minDistance={4.5}
      maxDistance={32}
      maxPolarAngle={Math.PI / 2 - 0.06}
      target={[0, ROOF_CONFIG.elevation + 0.3, 0]}
      onStart={() => {
        // Immediately yield camera control when user orbits manually
        animatingRef.current = false;
      }}
    />
  );
}
