import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import TableScene from './components/TableScene';
import PuzzlePiece from './components/PuzzlePiece';
import { generatePuzzleGrid } from './puzzle/gridGenerator';
import { createCardboardPBRMaps } from './puzzle/pbrTextures';
import './App.css';

function createPictureCanvas(image) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  if (image) {
    // Centre-crop the photo to a square
    const side = Math.min(image.width, image.height);
    ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 1024, 1024);
    return canvas;
  }

  // Default picture: a sunset over hills, so every piece has some detail
  const sky = ctx.createLinearGradient(0, 0, 0, 1024);
  sky.addColorStop(0, '#1e3a8a');
  sky.addColorStop(0.55, '#f97316');
  sky.addColorStop(1, '#fde68a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 1024);
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(680, 420, 130, 0, Math.PI * 2);
  ctx.fill();
  ['#7c2d12', '#365314', '#14532d'].forEach((color, i) => {
    const base = 620 + i * 130;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, base);
    ctx.bezierCurveTo(250, base - 180 + i * 90, 600, base + 120 - i * 80, 1024, base - 60);
    ctx.lineTo(1024, 1024);
    ctx.lineTo(0, 1024);
    ctx.fill();
  });
  return canvas;
}

// Loose pieces sit left and right on wide screens, above and below on tall ones
function buildTray(n, portrait) {
  const total = n * n;
  const half = Math.ceil(total / 2);
  const lane = 5;
  const positions = [];

  for (let i = 0; i < total; i++) {
    const first = i < half;
    const slot = first ? i : i - half;
    const count = first ? half : total - half;
    const side = first ? -1 : 1;
    const depth = Math.floor(slot / lane);
    const across = slot % lane;
    const inLane = Math.min(lane, count);
    const y = 0.06 + (slot % 3) * 0.015;
    const out = side * (n / 2 + 1.2 + depth * 1.4);

    positions.push(
      portrait
        ? [(across - (inLane - 1) / 2) * 1.4, y, out]
        : [out, y, (across - (inLane - 1) / 2) * 1.55]
    );
  }

  // Shuffle so the pieces are not laid out in solving order
  for (let i = positions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }
  return positions;
}

// Moves the camera back far enough to keep every piece on screen
function FitCamera({ positions }) {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls);
  const { width, height } = useThree((s) => s.size);

  useEffect(() => {
    const halfW = Math.max(...positions.map((p) => Math.abs(p[0]))) + 0.9;
    const halfD = Math.max(...positions.map((p) => Math.abs(p[2]))) + 0.9;
    const tan = Math.tan(THREE.MathUtils.degToRad(21));
    const distance = Math.max(halfW / (tan * (width / height)), (halfD * 0.9) / tan) + 1;

    camera.position.set(0, distance * 0.857, distance * 0.515);
    camera.lookAt(0, 0, 0);
    controls?.target.set(0, 0, 0);
    controls?.update();
  }, [positions, width, height, camera, controls]);

  return null;
}

function playClick(audio) {
  if (!audio) return;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.frequency.setValueAtTime(520, audio.currentTime);
  osc.frequency.exponentialRampToValueAtTime(180, audio.currentTime + 0.08);
  gain.gain.setValueAtTime(0.18, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.1);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + 0.1);
}

const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const boardSnapThreshold = 0.45;
const connectionThreshold = 0.32;

function areCorrectNeighbors(first, second) {
  let firstEdge;
  let secondEdge;

  if (first.row === second.row && Math.abs(first.col - second.col) === 1) {
    [firstEdge, secondEdge] = first.col < second.col
      ? [first.edges.right, second.edges.left]
      : [first.edges.left, second.edges.right];
  } else if (first.col === second.col && Math.abs(first.row - second.row) === 1) {
    [firstEdge, secondEdge] = first.row < second.row
      ? [first.edges.bottom, second.edges.top]
      : [first.edges.top, second.edges.bottom];
  } else {
    return false;
  }

  return firstEdge !== 0 && firstEdge === -secondEdge;
}

function readBest(n) {
  try {
    return Number(localStorage.getItem(`jiggy-best-${n}`)) || null;
  } catch {
    return null;
  }
}

function Game({ size: n, picture, portrait, audio, onAgain }) {
  const [dragging, setDragging] = useState(false);
  const [snapped, setSnapped] = useState(() => new Set());
  const [started, setStarted] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [best, setBest] = useState(() => readBest(n));
  const pieceNodes = useRef(new Map());
  const pieceGroups = useRef(new Map());
  const snappedRef = useRef(new Set());

  const grid = useMemo(() => generatePuzzleGrid(n, n), [n]);
  const tray = useMemo(() => buildTray(n, portrait), [n, portrait]);
  const pieceInfo = useMemo(() => new Map(
    grid.flatMap((row, r) =>
      row.map((edges, c) => {
        const id = `${r}-${c}`;
        return [id, {
          row: r,
          col: c,
          edges,
          targetX: c - (n - 1) / 2,
          targetY: 0.06,
          targetZ: r - (n - 1) / 2,
        }];
      })
    )
  ), [grid, n]);
  const texture = useMemo(() => {
    const t = new THREE.CanvasTexture(picture);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [picture]);
  const cardboard = useMemo(() => createCardboardPBRMaps(8821), []);
  const solved = snapped.size === n * n;

  useEffect(() => () => texture.dispose(), [texture]);
  useEffect(() => () => Object.values(cardboard).forEach((m) => m.dispose?.()), [cardboard]);

  useEffect(() => {
    if (!started || solved) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [started, solved]);

  const registerPiece = useCallback((id, node) => {
    if (node) {
      pieceNodes.current.set(id, node);
      if (!pieceGroups.current.has(id)) pieceGroups.current.set(id, new Set([id]));
    } else {
      pieceNodes.current.delete(id);
    }
  }, []);

  const handleDrag = (active) => {
    setDragging(active);
    if (active) {
      setStarted(true);
      audio.current ??= new AudioContext();
    }
  };

  const handleGroupMove = useCallback((id, delta) => {
    const group = pieceGroups.current.get(id);
    if (!group) return;

    group.forEach((memberId) => {
      if (memberId === id) return;
      const node = pieceNodes.current.get(memberId);
      if (!node) return;
      node.position.x += delta.x;
      node.position.z += delta.z;
    });
  }, []);

  const handleSnap = useCallback((ids) => {
    const next = new Set(snappedRef.current);
    ids.forEach((id) => next.add(id));
    if (next.size === snappedRef.current.size) return;

    snappedRef.current = next;
    setSnapped(next);
    playClick(audio.current);
    if (next.size === n * n && (!best || seconds < best)) {
      const time = Math.max(seconds, 1);
      setBest(time);
      try {
        localStorage.setItem(`jiggy-best-${n}`, String(time));
      } catch {
        /* storage blocked: keep the time for this visit only */
      }
    }
  }, [audio, best, n, seconds]);

  const handleDragEnd = useCallback((id) => {
    let movingGroup = pieceGroups.current.get(id);
    if (!movingGroup) return;

    let connected;
    do {
      connected = false;
      const movingIds = [...movingGroup];

      for (const movingId of movingIds) {
        const movingInfo = pieceInfo.get(movingId);
        const movingNode = pieceNodes.current.get(movingId);
        if (!movingInfo || !movingNode) continue;

        for (const [candidateId, candidateInfo] of pieceInfo) {
          const candidateGroup = pieceGroups.current.get(candidateId);
          if (!candidateGroup || candidateGroup === movingGroup) continue;
          if (!areCorrectNeighbors(movingInfo, candidateInfo)) continue;

          const candidateNode = pieceNodes.current.get(candidateId);
          if (!candidateNode) continue;
          const relativeX = candidateInfo.targetX - movingInfo.targetX;
          const relativeZ = candidateInfo.targetZ - movingInfo.targetZ;
          const offsetX = candidateNode.position.x - movingNode.position.x - relativeX;
          const offsetZ = candidateNode.position.z - movingNode.position.z - relativeZ;
          if (Math.hypot(offsetX, offsetZ) > connectionThreshold) continue;

          movingGroup.forEach((memberId) => {
            const node = pieceNodes.current.get(memberId);
            if (!node) return;
            node.position.x += offsetX;
            node.position.z += offsetZ;
          });

          movingGroup = new Set([...movingGroup, ...candidateGroup]);
          movingGroup.forEach((memberId) => pieceGroups.current.set(memberId, movingGroup));
          connected = true;
          break;
        }
        if (connected) break;
      }
    } while (connected);

    const members = [...movingGroup];
    const groupOnBoard = members.every((memberId) => {
      const info = pieceInfo.get(memberId);
      const node = pieceNodes.current.get(memberId);
      return info && node &&
        Math.hypot(node.position.x - info.targetX, node.position.z - info.targetZ) <= boardSnapThreshold;
    });

    if (!groupOnBoard) return;
    members.forEach((memberId) => {
      const info = pieceInfo.get(memberId);
      const node = pieceNodes.current.get(memberId);
      node.position.set(info.targetX, info.targetY, info.targetZ);
    });
    handleSnap(members);
  }, [handleSnap, pieceInfo]);

  return (
    <>
      <div className="score" aria-live="polite">
        <strong>{formatTime(seconds)}</strong>
        <span>{snapped.size} of {n * n} placed</span>
        {best && <span>Best {formatTime(best)}</span>}
      </div>

      {solved && (
        <div className="finish" role="dialog" aria-label="Puzzle complete">
          <h2>Puzzle complete</h2>
          <p>You finished in {formatTime(Math.max(seconds, 1))}.</p>
          <button onClick={onAgain}>Play again</button>
        </div>
      )}

      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 12.5, 7.5], fov: 42 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.04 }}
      >
        <TableScene boardWidth={n} boardDepth={n} orbitEnabled={!dragging}>
          <FitCamera positions={tray} />
          {grid.map((row, r) =>
            row.map((edges, c) => (
              <PuzzlePiece
                key={`${r}-${c}-${portrait}`}
                edges={edges}
                row={r}
                col={c}
                rows={n}
                cols={n}
                texture={texture}
                cardboardMaps={cardboard}
                initialPosition={tray[r * n + c]}
                isSnapped={snapped.has(`${r}-${c}`)}
                registerPiece={registerPiece}
                onDragChange={handleDrag}
                onGroupMove={handleGroupMove}
                onDragEnd={handleDragEnd}
              />
            ))
          )}
        </TableScene>
      </Canvas>
    </>
  );
}

const audioRef = { current: null };
const isPortrait = () => window.innerHeight > window.innerWidth;

export default function App() {
  const [size, setSize] = useState(4);
  const [picture, setPicture] = useState(() => createPictureCanvas());
  const [round, setRound] = useState(0);
  // Read once per game so rotating the phone never wipes progress
  const [portrait, setPortrait] = useState(isPortrait);
  const [showPicture, setShowPicture] = useState(true);
  const preview = useMemo(() => picture.toDataURL('image/jpeg', 0.8), [picture]);

  const newGame = () => {
    setPortrait(isPortrait());
    setRound((r) => r + 1);
  };

  const loadPhoto = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      setPicture(createPictureCanvas(image));
      newGame();
      URL.revokeObjectURL(url);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      alert('That file could not be opened. Try a JPG or PNG photo.');
    };
    image.src = url;
  };

  return (
    <div className="app">
      <Game key={`${round}-${size}`} size={size} picture={picture} portrait={portrait} audio={audioRef} onAgain={newGame} />

      {showPicture && <img className="preview" src={preview} alt="The finished picture" />}

      <nav className="toolbar">
        <select value={size} onChange={(e) => { setSize(Number(e.target.value)); setPortrait(isPortrait()); }} aria-label="Number of pieces">
          <option value={3}>9 pieces</option>
          <option value={4}>16 pieces</option>
          <option value={5}>25 pieces</option>
        </select>
        <label className="button">
          Use my photo
          <input type="file" accept="image/*" onChange={loadPhoto} />
        </label>
        <button onClick={() => setShowPicture((v) => !v)}>{showPicture ? 'Hide picture' : 'Show picture'}</button>
        <button onClick={newGame}>Shuffle</button>
      </nav>
    </div>
  );
}