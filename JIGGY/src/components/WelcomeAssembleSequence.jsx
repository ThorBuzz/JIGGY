import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import PuzzlePiece from './PuzzlePiece';
import { generatePuzzleGrid } from '../puzzle/gridGenerator';

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function springLift(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const decay = Math.exp(-5.2 * t);
  return 1 - decay * Math.cos(11.5 * t);
}

export default function WelcomeAssembleSequence({
  texture,
  rows = 3,
  cols = 5,
  pieceSize = 0.85,
  scatterSpacing = 1.45,
  playing = true,
  onComplete,
}) {
  const pieceRefs = useRef([]);
  const plaqueRef = useRef();
  const textRef = useRef();
  const elapsedRef = useRef(0);
  const completedRef = useRef(false);

  const grid = useMemo(() => generatePuzzleGrid(rows, cols), [rows, cols]);

  useEffect(() => {
    elapsedRef.current = 0;
    completedRef.current = false;
  }, [playing, grid]);

  const items = useMemo(() => {
    const list = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const edges = grid[r][c];

        // Exact interlocking coordinates on the board
        const lockedPos = new THREE.Vector3(
          (c - (cols - 1) / 2) * pieceSize,
          0,
          (r - (rows - 1) / 2) * pieceSize
        );

        // Spread out on the table before assembling
        const tablePos = new THREE.Vector3(
          (c - (cols - 1) / 2) * scatterSpacing,
          0.08,
          (r - (rows - 1) / 2) * scatterSpacing
        );

        list.push({
          key: `${r}-${c}`,
          r,
          c,
          idx,
          edges,
          lockedPos,
          tablePos,
        });
      }
    }
    return list;
  }, [grid, rows, cols, pieceSize, scatterSpacing]);

  const tempPos = useMemo(() => new THREE.Vector3(), []);
  const tableEuler = useMemo(() => new THREE.Euler(-Math.PI / 2, 0, 0), []);
  const faceEuler = useMemo(() => new THREE.Euler(-0.35, 0, 0), []);
  const tableQuat = useMemo(() => new THREE.Quaternion().setFromEuler(tableEuler), [tableEuler]);
  const faceQuat = useMemo(() => new THREE.Quaternion().setFromEuler(faceEuler), [faceEuler]);
  const tempQuat = useMemo(() => new THREE.Quaternion(), []);

  useFrame((_, delta) => {
    if (!playing) return;

    elapsedRef.current += Math.min(delta, 0.05);
    const t = elapsedRef.current;
    const totalDuration = 1.9;

    items.forEach(({ idx, tablePos, lockedPos }, i) => {
      const group = pieceRefs.current[i];
      if (!group) return;

      const localT = Math.max(0, t - idx * 0.025);
      const liftP = springLift(clamp01(localT / 0.5));
      const lockP = easeOutCubic(clamp01((localT - 0.5) / 0.75));

      tempPos.copy(tablePos).lerp(lockedPos, lockP);
      const arc = Math.sin(Math.min(1, localT / 1.25) * Math.PI) * 0.75 * (1 - lockP * 0.7);
      tempPos.y =
        THREE.MathUtils.lerp(tablePos.y, lockedPos.y, lockP) +
        liftP * 0.35 * (1 - lockP) +
        arc * 0.35;

      group.position.copy(tempPos);

      const rotP = easeOutCubic(clamp01((localT - 0.35) / 0.8));
      tempQuat.copy(tableQuat).slerp(faceQuat, rotP);
      group.quaternion.copy(tempQuat);
    });

    const pullP = easeOutCubic(clamp01((t - 1.0) / 0.55));
    const hover = t > 1.55 ? Math.sin(t * 2.2) * 0.05 : 0;

    if (plaqueRef.current) {
      plaqueRef.current.position.set(
        0,
        THREE.MathUtils.lerp(0, 2.55, pullP) + hover,
        THREE.MathUtils.lerp(0, 2.2, pullP)
      );
      plaqueRef.current.rotation.set(-0.35 * pullP, 0, 0);
    }

    if (textRef.current) {
      const textP = easeOutCubic(clamp01((t - 1.35) / 0.4));
      textRef.current.visible = textP > 0.01;
      textRef.current.scale.setScalar(THREE.MathUtils.lerp(0.5, 1, springLift(textP)));
    }

    if (t >= totalDuration && !completedRef.current) {
      completedRef.current = true;
      onComplete?.();
    }
  });

  return (
    <group ref={plaqueRef}>
      {items.map(({ key, r, c, edges, tablePos }, i) => (
        <group
          key={key}
          ref={(el) => {
            pieceRefs.current[i] = el;
          }}
          position={[tablePos.x, tablePos.y, tablePos.z]}
        >
          <PuzzlePiece
            edges={edges}
            row={r}
            col={c}
            rows={rows}
            cols={cols}
            texture={texture}
            size={pieceSize}
            position={[0, 0, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          />
        </group>
      ))}

      {/* Welcome sits directly on the front face of the assembled plaque */}
      <Text
        ref={textRef}
        visible={false}
        position={[0, 0.14, 0.14]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.62}
        letterSpacing={0.08}
        color="#ffffff"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.04}
        outlineColor="#0f172a"
      >
        Welcome
      </Text>
    </group>
  );
}
