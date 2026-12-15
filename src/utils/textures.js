import * as THREE from 'three';

const textureCache = new Map();

/**
 * Generates and caches a realistic procedural photovoltaic cell CanvasTexture
 * for each panel chemistry (mono, poly, thin).
 */
export function getSolarPanelTexture(type = 'mono') {
  const key = `panel-${type}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (type === 'mono') {
    // Deep monocrystalline dark navy-black silicon base
    ctx.fillStyle = '#0a1020';
    ctx.fillRect(0, 0, 512, 512);

    const cols = 6;
    const rows = 10;
    const pad = 4;
    const cellW = (512 - pad * (cols + 1)) / cols;
    const cellH = (512 - pad * (rows + 1)) / rows;

    // White/silver backsheet grid visible between chamfered cells
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, 512, 512);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = pad + c * (cellW + pad);
        const y = pad + r * (cellH + pad);
        const cut = 5;

        // Chamfered octagon-style wafer
        ctx.fillStyle = '#090f1e';
        ctx.beginPath();
        ctx.moveTo(x + cut, y);
        ctx.lineTo(x + cellW - cut, y);
        ctx.lineTo(x + cellW, y + cut);
        ctx.lineTo(x + cellW, y + cellH - cut);
        ctx.lineTo(x + cellW - cut, y + cellH);
        ctx.lineTo(x + cut, y + cellH);
        ctx.lineTo(x, y + cellH - cut);
        ctx.lineTo(x, y + cut);
        ctx.closePath();
        ctx.fill();

        // Subtle silicon sheen gradient
        const grad = ctx.createLinearGradient(x, y, x + cellW, y + cellH);
        grad.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
        grad.addColorStop(0.5, 'rgba(15, 23, 42, 0.0)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0.06)');
        ctx.fillStyle = grad;
        ctx.fill();

        // Horizontal fine fingers
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = 0.8;
        for (let f = 1; f <= 4; f++) {
          const fy = y + (cellH * f) / 5;
          ctx.beginPath();
          ctx.moveTo(x + 2, fy);
          ctx.lineTo(x + cellW - 2, fy);
          ctx.stroke();
        }

        // 3 vertical silver busbars
        ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
        [0.25, 0.5, 0.75].forEach((b) => {
          ctx.fillRect(x + cellW * b - 0.75, y + 1, 1.5, cellH - 2);
        });
      }
    }
  } else if (type === 'poly') {
    // Classic bright polycrystalline cobalt blue backsheet
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 512, 512);

    const cols = 6;
    const rows = 10;
    const pad = 3.5;
    const cellW = (512 - pad * (cols + 1)) / cols;
    const cellH = (512 - pad * (rows + 1)) / rows;
    const blues = ['#1d4ed8', '#1e40af', '#2563eb', '#1e3a8a', '#1d4ed8'];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = pad + c * (cellW + pad);
        const y = pad + r * (cellH + pad);
        ctx.fillStyle = '#172554';
        ctx.fillRect(x, y, cellW, cellH);

        // Multi-crystal facets inside each cell
        for (let k = 0; k < 4; k++) {
          ctx.fillStyle = blues[(r * 3 + c * 5 + k) % blues.length];
          ctx.globalAlpha = 0.45;
          ctx.fillRect(
            x + ((k * 17 + c * 7) % Math.max(4, cellW - 14)),
            y + ((k * 11 + r * 5) % Math.max(4, cellH - 10)),
            cellW * 0.45,
            cellH * 0.5
          );
        }
        ctx.globalAlpha = 1;

        // Silver busbars
        ctx.fillStyle = 'rgba(241, 245, 249, 0.8)';
        ctx.fillRect(x + cellW * 0.3 - 1, y, 2, cellH);
        ctx.fillRect(x + cellW * 0.7 - 1, y, 2, cellH);
      }
    }
  } else {
    // Thin-film CdTe matte charcoal with laser-scribed vertical stripes
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, 512, 512);

    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#27272a');
    grad.addColorStop(0.5, '#18181b');
    grad.addColorStop(1, '#27272a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(113, 113, 122, 0.45)';
    ctx.lineWidth = 1.5;
    for (let x = 16; x < 512; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    // Outer junction border
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 506, 506);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  textureCache.set(key, texture);
  return texture;
}

/**
 * Generates a subtle architectural rooftop concrete tile texture.
 */
export function getRoofTexture() {
  const key = 'roof-concrete';
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#64748b';
  ctx.fillRect(0, 0, 512, 512);

  // Concrete grain speckles
  for (let i = 0; i < 3200; i++) {
    const x = (i * 73) % 512;
    const y = (i * 139) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Tile seams
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.32)';
  ctx.lineWidth = 2;
  const step = 64;
  for (let i = 0; i <= 512; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 3);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  textureCache.set(key, texture);
  return texture;
}
