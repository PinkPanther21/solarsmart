import * as THREE from 'three';

/**
 * Roof and obstacle geometry constants shared between 3D rendering
 * and physical shadow / irradiance calculations.
 */
export const ROOF_CONFIG = {
  width: 10.4, // X axis (West -5.2 to East +5.2)
  depth: 7.4,  // Z axis (North -3.7 to South +3.7)
  elevation: 3.2, // Roof deck Y height in world units (meters)
  basePanelWidth: 1.65,
  basePanelLength: 1.0,
};

export const CAMERA_PRESETS = {
  overview: {
    id: 'overview',
    label: 'Overview',
    position: [9.5, 10.2, 13.5],
    target: [0, ROOF_CONFIG.elevation + 0.3, 0],
  },
  top: {
    id: 'top',
    label: 'Top-Down',
    position: [0, 17.5, 0.01],
    target: [0, ROOF_CONFIG.elevation, 0],
  },
  side: {
    id: 'side',
    label: 'Side Tilt',
    position: [12.5, 4.7, 0.6],
    target: [0, ROOF_CONFIG.elevation + 0.4, 0],
  },
  sun: {
    id: 'sun',
    label: 'Sun View',
    position: [0, 11, 13],
    target: [0, ROOF_CONFIG.elevation + 0.2, 0],
  },
};

/**
 * Available photovoltaic panel technologies for material/texture swapping
 * and efficiency comparison.
 */
export const PANEL_TYPES = {
  mono: {
    id: 'mono',
    name: 'Monocrystalline',
    shortName: 'Mono-Si',
    efficiency: 0.22, // 22% STC conversion efficiency
    wattPerSqM: 220,
    colorHex: '#0f172a',
    accentHex: '#38bdf8',
    description: 'High-efficiency dark silicon cells; best for compact roofs.',
  },
  poly: {
    id: 'poly',
    name: 'Polycrystalline',
    shortName: 'Poly-Si',
    efficiency: 0.17, // 17% STC conversion efficiency
    wattPerSqM: 170,
    colorHex: '#1d4ed8',
    accentHex: '#60a5fa',
    description: 'Classic cobalt-blue multi-crystal cells; cost-effective.',
  },
  thin: {
    id: 'thin',
    name: 'Thin-Film CdTe',
    shortName: 'Thin-Film',
    efficiency: 0.135, // 13.5% STC conversion efficiency
    wattPerSqM: 135,
    colorHex: '#27272a',
    accentHex: '#a1a1aa',
    description: 'Sleek matte dark finish with softer diffuse-light dropoff.',
  },
};

/**
 * Seasonal solar altitude & optimal tilt parameters (mid-northern latitude ~35°N).
 */
export const SEASONS = {
  summer: {
    id: 'summer',
    label: 'Summer Solstice',
    peakAltitudeDeg: 76,
    optimalTiltDeg: 18,
    daylightHours: 14,
  },
  equinox: {
    id: 'equinox',
    label: 'Spring / Fall Equinox',
    peakAltitudeDeg: 55,
    optimalTiltDeg: 35,
    daylightHours: 12,
  },
  winter: {
    id: 'winter',
    label: 'Winter Solstice',
    peakAltitudeDeg: 33,
    optimalTiltDeg: 52,
    daylightHours: 10,
  },
};

/**
 * Obstacles matching the 3D scene meshes so shadow occlusion math
 * aligns directly with real-time WebGL shadows.
 */
export const OBSTACLES = [
  {
    id: 'chimney',
    label: 'Brick Chimney',
    min: new THREE.Vector3(-4.25, ROOF_CONFIG.elevation, -3.05),
    max: new THREE.Vector3(-3.05, ROOF_CONFIG.elevation + 1.85, -1.95),
  },
  {
    id: 'hvac',
    label: 'HVAC Unit',
    min: new THREE.Vector3(2.8, ROOF_CONFIG.elevation, -2.9),
    max: new THREE.Vector3(4.3, ROOF_CONFIG.elevation + 1.1, -1.7),
  },
  {
    id: 'tree',
    label: 'Oak Tree Canopy',
    // Elevated sphere approximation for the tree canopy on the East lawn
    center: new THREE.Vector3(7.6, 4.7, 1.4),
    radius: 1.95,
  },
];

const degToRad = (deg) => (deg * Math.PI) / 180;

/**
 * Computes sun direction unit vector, world position for the DirectionalLight,
 * solar altitude angle, and realistic color temperature for a given time & season.
 */
export function computeSunState(timeOfDay, seasonId = 'equinox') {
  const season = SEASONS[seasonId] || SEASONS.equinox;
  // Normalize 6:00 -> -PI/2, 12:00 -> 0, 18:00 -> +PI/2
  const clampedTime = Math.max(6, Math.min(18, timeOfDay));
  const hourAngle = ((clampedTime - 12) / 6) * (Math.PI / 2);

  const peakAltRad = degToRad(season.peakAltitudeDeg);
  // Solar altitude drops smoothly to 5° at horizon (6am / 6pm)
  const sinAlt = Math.max(0.08, Math.cos(hourAngle) * Math.sin(peakAltRad));
  const altitudeRad = Math.asin(sinAlt);
  const altitudeDeg = (altitudeRad * 180) / Math.PI;

  // East (+X) in morning, South (+Z) at noon, West (-X) in afternoon
  const horiz = Math.cos(altitudeRad);
  const x = -Math.sin(hourAngle) * horiz;
  const y = Math.sin(altitudeRad);
  const z = Math.max(0.15, Math.cos(hourAngle) * Math.cos(peakAltRad) * 1.15);

  const direction = new THREE.Vector3(x, y, z).normalize();
  const distance = 24;
  const position = direction.clone().multiplyScalar(distance);

  // Sun color & intensity transition from warm amber near horizon to crisp daylight at noon
  const noonFactor = Math.pow(Math.max(0, Math.cos(hourAngle)), 0.7);
  const sunColor = new THREE.Color('#ff8c42').lerp(new THREE.Color('#fff9eb'), noonFactor);
  const intensity = 1.1 + noonFactor * 2.1;

  // Atmospheric sky tint (pleasant daylight blue at noon, warm amber at dawn/dusk)
  const skyColor = new THREE.Color('#273549')
    .lerp(new THREE.Color('#f59e0b'), Math.sin(Math.min(1, noonFactor * 1.4)) * 0.25)
    .lerp(new THREE.Color('#60a5fa'), noonFactor * 0.88);

  return {
    direction,
    position,
    altitudeDeg,
    noonFactor,
    sunColor: `#${sunColor.getHexString(THREE.SRGBColorSpace)}`,
    skyColor: `#${skyColor.getHexString(THREE.SRGBColorSpace)}`,
    intensity,
  };
}

/**
 * Computes the outward unit normal vector of a solar panel given its azimuth and tilt.
 * Azimuth: 0° = North (-Z), 90° = East (+X), 180° = South (+Z), 270° = West (-X).
 */
export function computePanelNormal(azimuthDeg, tiltDeg) {
  const az = degToRad(azimuthDeg);
  const tilt = degToRad(tiltDeg);
  return new THREE.Vector3(
    Math.sin(tilt) * Math.sin(az),
    Math.cos(tilt),
    Math.sin(tilt) * -Math.cos(az)
  ).normalize();
}

/**
 * Ray-AABB and Ray-Sphere intersection test to estimate whether an obstacle
 * casts a shadow over the panel center at the current sun angle.
 */
export function checkShadowOcclusion(panel, sunDir, obstaclesEnabled = true) {
  if (!obstaclesEnabled) return { shaded: false, blockedBy: null, shadeFactor: 1 };

  const panelCenterY =
    ROOF_CONFIG.elevation + 0.16 + Math.sin(degToRad(panel.tilt)) * (panel.scaleZ * 0.45);
  const origin = new THREE.Vector3(panel.x, panelCenterY, panel.z);
  const ray = new THREE.Ray(origin, sunDir);
  const hitPoint = new THREE.Vector3();

  for (const obs of OBSTACLES) {
    if (obs.min && obs.max) {
      const box = new THREE.Box3(obs.min, obs.max);
      if (ray.intersectBox(box, hitPoint)) {
        return { shaded: true, blockedBy: obs.label, shadeFactor: 0.28 };
      }
    } else if (obs.center && obs.radius) {
      const sphere = new THREE.Sphere(obs.center, obs.radius);
      if (ray.intersectSphere(sphere, hitPoint)) {
        return { shaded: true, blockedBy: obs.label, shadeFactor: 0.35 };
      }
    }
  }

  return { shaded: false, blockedBy: null, shadeFactor: 1 };
}

/**
 * Evaluates instantaneous output (Watts), efficiency (0-100%), status badge,
 * and rated capacity for a single panel at a given time and season.
 */
export function evaluatePanelOutput(panel, timeOfDay, seasonId, obstaclesEnabled = true) {
  const sun = computeSunState(timeOfDay, seasonId);
  const normal = computePanelNormal(panel.azimuth, panel.tilt);
  const panelType = PANEL_TYPES[panel.type] || PANEL_TYPES.mono;

  const widthM = ROOF_CONFIG.basePanelWidth * panel.scaleX;
  const lengthM = ROOF_CONFIG.basePanelLength * panel.scaleZ;
  const areaSqM = widthM * lengthM;
  const ratedWatts = areaSqM * panelType.wattPerSqM;

  // Cosine incidence factor between panel normal and sun vector
  const cosIncidence = Math.max(0, normal.dot(sun.direction));

  // Atmospheric air-mass irradiance (max ~1000 W/m² at solar noon)
  const directIrradianceFactor = 0.22 + 0.78 * sun.noonFactor;
  const diffuseBase = panel.type === 'thin' ? 0.16 : 0.11;

  const shadow = checkShadowOcclusion(panel, sun.direction, obstaclesEnabled);
  const rawAlignment = diffuseBase + (1 - diffuseBase) * cosIncidence;
  const effectiveFactor = Math.min(1, rawAlignment * directIrradianceFactor * shadow.shadeFactor);

  // Instantaneous power output in Watts
  const currentWatts = ratedWatts * effectiveFactor;

  // Alignment score independent of time-of-day brightness (for placement quality feedback)
  const alignmentEfficiency = Math.round(
    Math.min(100, (diffuseBase + (1 - diffuseBase) * cosIncidence) * shadow.shadeFactor * 100)
  );

  let status = 'optimal';
  if (shadow.shaded || alignmentEfficiency < 55) {
    status = 'shaded';
  } else if (alignmentEfficiency < 82) {
    status = 'moderate';
  }

  return {
    areaSqM,
    widthM,
    lengthM,
    ratedWatts,
    currentWatts,
    alignmentEfficiency,
    cosIncidence,
    shaded: shadow.shaded,
    blockedBy: shadow.blockedBy,
    status,
  };
}

/**
 * Integrates estimated daily energy yield (kWh/day) and hourly curve (6h-18h)
 * across all panels in the array.
 */
export function evaluateArrayDailyYield(panels, seasonId, obstaclesEnabled = true) {
  const hourly = [];
  let totalKwh = 0;

  for (let hour = 6; hour <= 18; hour += 1) {
    let hourWatts = 0;
    for (const p of panels) {
      const res = evaluatePanelOutput(p, hour, seasonId, obstaclesEnabled);
      hourWatts += res.currentWatts;
    }
    const kw = hourWatts / 1000;
    hourly.push({ hour, kw });
    if (hour < 18) {
      totalKwh += kw; // 1-hour Riemann step
    }
  }

  return { totalKwh, hourly };
}

/**
 * Formats decimal hour (e.g., 13.5) as "01:30 PM".
 */
export function formatTimeOfDay(hourFloat) {
  const wholeHours = Math.floor(hourFloat);
  const mins = Math.round((hourFloat - wholeHours) * 60);
  const adjustedHours = mins === 60 ? wholeHours + 1 : wholeHours;
  const adjustedMins = mins === 60 ? 0 : mins;
  const period = adjustedHours >= 12 ? 'PM' : 'AM';
  const displayHour = adjustedHours % 12 === 0 ? 12 : adjustedHours % 12;
  return `${String(displayHour).padStart(2, '0')}:${String(adjustedMins).padStart(2, '0')} ${period}`;
}

/**
 * Clamps a panel position safely inside the usable rooftop deck area.
 */
export function clampToRoof(x, z, scaleX = 1, scaleZ = 1) {
  const halfW = (ROOF_CONFIG.basePanelWidth * scaleX) / 2 + 0.35;
  const halfL = (ROOF_CONFIG.basePanelLength * scaleZ) / 2 + 0.35;
  const maxX = ROOF_CONFIG.width / 2 - halfW;
  const maxZ = ROOF_CONFIG.depth / 2 - halfL;
  return {
    x: Number(Math.max(-maxX, Math.min(maxX, x)).toFixed(2)),
    z: Number(Math.max(-maxZ, Math.min(maxZ, z)).toFixed(2)),
  };
}
