import * as THREE from 'three';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function finalizeTexture(canvas, { repeat = [1, 1], colorSpace = null, anisotropy = 8 }) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = anisotropy;
  if (colorSpace) tex.colorSpace = colorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createWoodPBRMaps(seed = 1042) {
  const rand = mulberry32(seed);
  const size = 1024;
  const planks = 6;
  const plankH = size / planks;

  const albedoCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  albedoCanvas.width = roughCanvas.width = bumpCanvas.width = size;
  albedoCanvas.height = roughCanvas.height = bumpCanvas.height = size;

  const aCtx = albedoCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');

  // Base roughness around 0.65-0.85 (encoded in grayscale)
  rCtx.fillStyle = 'rgb(185,185,185)';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, size, size);

  for (let p = 0; p < planks; p++) {
    const y0 = p * plankH;
    const toneShift = (rand() - 0.5) * 18;
    const rBase = Math.round(108 + toneShift);
    const gBase = Math.round(76 + toneShift * 0.72);
    const bBase = Math.round(52 + toneShift * 0.5);

    aCtx.fillStyle = `rgb(${rBase},${gBase},${bBase})`;
    aCtx.fillRect(0, y0, size, plankH);

    // Fine fibers & cathedral-like grain waves
    const wavePhase = rand() * Math.PI * 2;
    const waveFreq = 0.008 + rand() * 0.006;

    for (let i = 0; i < 420; i++) {
      const y = y0 + rand() * plankH;
      const dark = rand() > 0.42;
      const alpha = 0.03 + rand() * 0.09;

      aCtx.strokeStyle = dark
        ? `rgba(32, 18, 10, ${alpha})`
        : `rgba(176, 134, 96, ${alpha * 0.65})`;
      aCtx.lineWidth = 0.6 + rand() * 2.2;
      aCtx.beginPath();

      for (let x = 0; x <= size; x += 32) {
        const bend = Math.sin(x * waveFreq + wavePhase + y * 0.03) * 4.5;
        const py = y + bend;
        if (x === 0) aCtx.moveTo(x, py);
        else aCtx.lineTo(x, py);
      }
      aCtx.stroke();

      // Roughness & bump track grain inversely/directly
      const rVal = dark ? Math.round(165 + rand() * 55) : Math.round(135 + rand() * 45);
      rCtx.fillStyle = `rgba(${rVal},${rVal},${rVal},0.35)`;
      rCtx.fillRect(0, y, size, 1.5);

      const bVal = dark ? Math.round(92 + rand() * 24) : Math.round(142 + rand() * 34);
      bCtx.fillStyle = `rgba(${bVal},${bVal},${bVal},0.35)`;
      bCtx.fillRect(0, y, size, 1.5);
    }

    // Plank seam + staggered butt joint
    aCtx.fillStyle = 'rgba(20, 12, 7, 0.72)';
    aCtx.fillRect(0, y0, size, 2.2);
    bCtx.fillStyle = 'rgb(28,28,28)';
    bCtx.fillRect(0, y0, size, 3);
    rCtx.fillStyle = 'rgb(235,235,235)';
    rCtx.fillRect(0, y0, size, 3);

    const jointX = Math.floor(((p * 0.37 + 0.18 + rand() * 0.12) % 0.8 + 0.1) * size);
    aCtx.fillRect(jointX, y0, 2, plankH);
    bCtx.fillRect(jointX, y0, 2.5, plankH);
  }

  return {
    map: finalizeTexture(albedoCanvas, { repeat: [2, 2], colorSpace: THREE.SRGBColorSpace }),
    roughnessMap: finalizeTexture(roughCanvas, { repeat: [2, 2] }),
    bumpMap: finalizeTexture(bumpCanvas, { repeat: [2, 2] }),
  };
}

export function createCardboardPBRMaps(seed = 8821) {
  const rand = mulberry32(seed);
  const size = 256;

  const edgeCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  const paperBumpCanvas = document.createElement('canvas');
  edgeCanvas.width = bumpCanvas.width = paperBumpCanvas.width = size;
  edgeCanvas.height = bumpCanvas.height = paperBumpCanvas.height = size;

  const eCtx = edgeCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  const pCtx = paperBumpCanvas.getContext('2d');

  // Warm greyboard / chipboard core
  eCtx.fillStyle = '#c8b89d';
  eCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, size, size);

  // Laminated ply striations along the cut edge
  for (let y = 0; y < size; y += 2) {
    const ply = Math.sin(y * 0.28) * 14 + (rand() - 0.5) * 28;
    const r = Math.min(255, Math.max(0, 198 + ply));
    const g = Math.min(255, Math.max(0, 182 + ply * 0.9));
    const b = Math.min(255, Math.max(0, 155 + ply * 0.8));
    eCtx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
    eCtx.fillRect(0, y, size, 2);

    const h = Math.min(255, Math.max(0, 128 + ply * 2.2));
    bCtx.fillStyle = `rgb(${h | 0},${h | 0},${h | 0})`;
    bCtx.fillRect(0, y, size, 2);
  }

  // Fine art-paper stipple for the printed face
  const imgData = pCtx.createImageData(size, size);
  for (let i = 0; i < imgData.data.length; i += 4) {
    const v = 115 + Math.floor(rand() * 34);
    imgData.data[i] = v;
    imgData.data[i + 1] = v;
    imgData.data[i + 2] = v;
    imgData.data[i + 3] = 255;
  }
  pCtx.putImageData(imgData, 0, 0);

  return {
    edgeMap: finalizeTexture(edgeCanvas, { repeat: [2, 1], colorSpace: THREE.SRGBColorSpace }),
    edgeBumpMap: finalizeTexture(bumpCanvas, { repeat: [2, 1] }),
    paperBumpMap: finalizeTexture(paperBumpCanvas, { repeat: [3, 3] }),
  };
}
