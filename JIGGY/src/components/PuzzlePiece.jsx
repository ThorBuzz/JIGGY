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
  isSnapped = false,
  registerPiece,
  onDragChange,
  onGroupMove,
  onDragEnd,
}) {
  const groupRef = useRef();
  const dragOffset = useRef(new THREE.Vector3());
  const dragPlane = useRef(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.48));
  const hitPoint = useRef(new THREE.Vector3());
  const [dragging, setDragging] = useState(false);
  const { camera, raycaster } = useThree();
  const id = `${row}-${col}`;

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

  useEffect(() => {
    registerPiece?.(id, groupRef.current);
    return () => registerPiece?.(id, null);
  }, [id, registerPiece]);

  const handlePointerDown = (e) => {
    if (isSnapped) return;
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
    if (!dragging || isSnapped || !groupRef.current) return;
    e.stopPropagation();

    raycaster.setFromCamera(e.pointer, camera);
    if (raycaster.ray.intersectPlane(dragPlane.current, hitPoint.current)) {
      const nextX = hitPoint.current.x + dragOffset.current.x;
      const nextZ = hitPoint.current.z + dragOffset.current.z;
      const delta = {
        x: nextX - groupRef.current.position.x,
        z: nextZ - groupRef.current.position.z,
      };
      groupRef.current.position.x = nextX;
      groupRef.current.position.z = nextZ;
      groupRef.current.position.y = 0.48;
      onGroupMove?.(id, delta);
    }
  };

  const finishDrag = (e) => {
    if (!dragging || !groupRef.current) return;
    e.stopPropagation();
    setDragging(false);
    onDragChange?.(false);
    groupRef.current.position.y = initialPosition[1];
    onDragEnd?.(id);
  };

  const activeTilt = isSnapped ? 0 : dragging ? 0.04 : warpTilt;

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
          clearcoat={isSnapped ? 0.28 : 0.22}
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
