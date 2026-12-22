import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import TableScene from './components/TableScene';
import PuzzlePiece from './components/PuzzlePiece';
import { generatePuzzleGrid } from './puzzle/gridGenerator';
import { createCardboardPBRMaps } from './puzzle/pbrTextures';

function createTestTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#2563eb');
  grad.addColorStop(0.5, '#0ea5e9');
  grad.addColorStop(1, '#f59e0b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 4;
  for (let i = 1; i < 4; i++) {
    const p = (512 / 4) * i;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildTrayPositions(rows, cols, pieceSize) {
  const total = rows * cols;
  const halfCount = Math.ceil(total / 2);
  const positions = [];

  for (let i = 0; i < total; i++) {
    const isLeft = i < halfCount;
    const slot = isLeft ? i : i - halfCount;
    const sideCount = isLeft ? halfCount : total - halfCount;
    const side = isLeft ? -1 : 1;

    const colOffset = slot % 2 === 0 ? 0 : 1.45;
    const rowIndex = Math.floor(slot / 2);
    const rowsInCol = Math.ceil(sideCount / 2);

    const x = side * (cols * pieceSize * 0.5 + 1.55 + colOffset);
    const z = (rowIndex - (rowsInCol - 1) / 2) * 1.65;
    const y = 0.06 + (slot % 3) * 0.015;

    positions.push([x, y, z]);
  }

  return positions;
}

export default function App() {
  const rows = 4;
  const cols = 4;
  const pieceSize = 1;

  const [isDraggingPiece, setIsDraggingPiece] = useState(false);
  const [snappedIds, setSnappedIds] = useState(() => new Set());

  const grid = useMemo(() => generatePuzzleGrid(rows, cols), [rows, cols]);
  const testTexture = useMemo(() => createTestTexture(), []);
  const cardboardMaps = useMemo(() => createCardboardPBRMaps(8821), []);
  const trayPositions = useMemo(
    () => buildTrayPositions(rows, cols, pieceSize),
    [rows, cols, pieceSize]
  );

  useEffect(() => {
    return () => {
      testTexture.dispose();
    };
  }, [testTexture]);

  useEffect(() => {
    return () => {
      cardboardMaps.edgeMap.dispose();
      cardboardMaps.edgeBumpMap.dispose();
      cardboardMaps.paperBumpMap.dispose();
    };
  }, [cardboardMaps]);

  const handleSnap = (id) => {
    setSnappedIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden' }}>
      <div
        style={{
          position: 'fixed',
          top: 16,
          left: 16,
          zIndex: 10,
          padding: '8px 12px',
          borderRadius: 8,
          background: 'rgba(255, 255, 255, 0.92)',
          color: '#111827',
          fontSize: 13,
          fontWeight: 600,
          border: '1px solid #d1d5db',
        }}
      >
        Snapped: {snappedIds.size} / {rows * cols}
      </div>

      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 12.5, 7.5], fov: 42 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
      >
        <TableScene
          boardWidth={cols * pieceSize}
          boardDepth={rows * pieceSize}
          orbitEnabled={!isDraggingPiece}
        >
          {grid.map((rowArr, r) =>
            rowArr.map((edges, c) => {
              const idx = r * cols + c;
              const targetX = (c - (cols - 1) / 2) * pieceSize;
              const targetZ = (r - (rows - 1) / 2) * pieceSize;

              return (
                <PuzzlePiece
                  key={`${r}-${c}`}
                  edges={edges}
                  row={r}
                  col={c}
                  rows={rows}
                  cols={cols}
                  texture={testTexture}
                  cardboardMaps={cardboardMaps}
                  size={pieceSize}
                  initialPosition={trayPositions[idx]}
                  targetPosition={[targetX, 0.06, targetZ]}
                  onDragChange={setIsDraggingPiece}
                  onSnap={handleSnap}
                />
              );
            })
          )}
        </TableScene>
      </Canvas>
    </div>
  );
}
