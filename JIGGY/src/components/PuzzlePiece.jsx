import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { createPieceGeometry, applyPuzzleUVs } from '../puzzle/pieceGeometry';

export default function PuzzlePiece({
  edges,
  row,
  col,
  rows,
  cols,
  texture,
  cardboardMaps,
  size = 1,
  initialPosition = [0, 0.06, 0],
  targetPosition = [0, 0.06, 0],
  snapThreshold = 0.45,
  onDragChange,
  onSnap,
}) {
  const groupRef = useRef();
  const dragOffset = useRef(new THREE.Vector3());
  const dragPlane = useRef(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.48));
  const hitPoint = useRef(new THREE.Vector3());
  const [dragging, setDragging] = useState(false);
  const [snapped, setSnapped] = useState(false);
  const { camera, raycaster } = useThree();

  const geometry = useMemo(() => {
    const geo = createPieceGeometry(edges, size, 0.09);
    applyPuzzleUVs(geo, row, col, rows, cols, size);
    return geo;
  }, [edges, row, col, rows, cols, size]);

  // Subtle deterministic micro-warp on un-snapped pieces (flattens once snapped)
  const warpTilt = useMemo(() => {
    const seed = Math.sin((row + 1) * 91.7 + (col + 1) * 37.3);
    return seed * 0.018;
  }, [row, col]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  const handlePointerDown = (e) => {
    if (snapped) return;
    e.stopPropagation();
    e.target.setPointerCapture?.(e.pointerId);

    dragPlane.current.set(new THREE.Vector3(0, 1, 0), -0.48);
    raycaster.setFromCamera(e.pointer, camera);
    if (raycaster.ray.intersectPlane(dragPlane.current, hitPoint.current) && groupRef.current) {
      dragOffset.current.subVectors(groupRef.current.position, hitPoint.current);
      groupRef.current.position.y = 0.48;
    }

    setDragging(true);
    onDragChange?.(true);
  };

  const handlePointerMove = (e) => {
    if (!dragging || snapped || !groupRef.current) return;
    e.stopPropagation();

    raycaster.setFromCamera(e.pointer, camera);
    if (raycaster.ray.intersectPlane(dragPlane.current, hitPoint.current)) {
      groupRef.current.position.x = hitPoint.current.x + dragOffset.current.x;
      groupRef.current.position.z = hitPoint.current.z + dragOffset.current.z;
      groupRef.current.position.y = 0.48;
    }
  };

  const finishDrag = (e) => {
    if (!dragging || !groupRef.current) return;
    e.stopPropagation();
    setDragging(false);
    onDragChange?.(false);

    const dx = groupRef.current.position.x - targetPosition[0];
    const dz = groupRef.current.position.z - targetPosition[2];
    const dist = Math.hypot(dx, dz);

    if (dist <= snapThreshold) {
      groupRef.current.position.set(targetPosition[0], targetPosition[1], targetPosition[2]);
      setSnapped(true);
      onSnap?.(`${row}-${col}`);
    } else {
      groupRef.current.position.y = initialPosition[1];
    }
  };

  const activeTilt = snapped ? 0 : dragging ? 0.04 : warpTilt;

  return (
    <group
      ref={groupRef}
      position={initialPosition}
      rotation={[-Math.PI / 2 + activeTilt, 0, warpTilt * 0.6]}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
    >
      <mesh geometry={geometry} castShadow receiveShadow>
        {/* Material 0: Satin UV-coated puzzle face */}
        <meshPhysicalMaterial
          attach="material-0"
          map={texture}
          bumpMap={cardboardMaps?.paperBumpMap}
          bumpScale={0.006}
          roughness={0.48}
          metalness={0.01}
          clearcoat={snapped ? 0.28 : 0.22}
          clearcoatRoughness={0.42}
          emissive={dragging ? '#e0f2fe' : '#000000'}
          emissiveIntensity={dragging ? 0.07 : 0}
        />
        {/* Material 1: Compressed greyboard edge & bevel */}
        <meshStandardMaterial
          attach="material-1"
          color="#9e8b70"
          map={cardboardMaps?.edgeMap}
          bumpMap={cardboardMaps?.edgeBumpMap}
          bumpScale={0.028}
          roughness={0.94}
          metalness={0}
        />
      </mesh>
    </group>
  );
}
