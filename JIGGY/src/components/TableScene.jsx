import { useEffect, useMemo } from 'react';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { createWoodPBRMaps } from '../puzzle/pbrTextures';

export default function TableScene({
  boardWidth = 4,
  boardDepth = 4,
  orbitEnabled = true,
  children,
}) {
  const woodMaps = useMemo(() => createWoodPBRMaps(1042), []);

  useEffect(() => {
    return () => {
      woodMaps.map.dispose();
      woodMaps.roughnessMap.dispose();
      woodMaps.bumpMap.dispose();
    };
  }, [woodMaps]);

  const tableW = 18;
  const tableD = 18;
  const tableThickness = 0.42;
  const matW = boardWidth + 0.65;
  const matD = boardDepth + 0.65;

  return (
    <>
      <color attach="background" args={['#ffffff']} />
      <fog attach="fog" args={['#ffffff', 40, 80]} />

      <OrbitControls
        makeDefault
        enabled={orbitEnabled}
        target={[0, 0, 0]}
        enableRotate={false}
        minDistance={5}
        maxDistance={40}
        maxPolarAngle={Math.PI / 2.35}
      />

      {/* Balanced studio/desk lighting + soft grazing rim */}
      <hemisphereLight args={['#fff7ed', '#3b2b20', 0.55]} />
      <directionalLight
        position={[5.5, 11, 4.5]}
        intensity={1.85}
        color="#fff6e8"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.02}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
      />
      <directionalLight position={[-6, 5, -4]} intensity={0.45} color="#dbeafe" />

      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={1.6}
          position={[0, 9, 1]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[12, 7, 1]}
          color="#fffaf2"
        />
        <Lightformer
          form="ring"
          intensity={0.6}
          position={[6, 4, -5]}
          rotation={[0, -Math.PI / 4, 0]}
          scale={5}
          color="#e2e8f0"
        />
      </Environment>

      {/* Tabletop slab with paired PBR maps (top face at y = 0) */}
      <mesh position={[0, -tableThickness / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[tableW, tableThickness, tableD]} />
        <meshStandardMaterial
          map={woodMaps.map}
          roughnessMap={woodMaps.roughnessMap}
          bumpMap={woodMaps.bumpMap}
          bumpScale={0.025}
          roughness={1}
          metalness={0.04}
        />
      </mesh>

      {/* Subtle dark trim rail around the tabletop perimeter */}
      <mesh position={[0, -tableThickness * 0.55, tableD / 2 + 0.03]} receiveShadow>
        <boxGeometry args={[tableW + 0.06, tableThickness * 0.85, 0.06]} />
        <meshStandardMaterial color="#2a1d15" roughness={0.65} metalness={0.1} />
      </mesh>
      <mesh position={[0, -tableThickness * 0.55, -tableD / 2 - 0.03]} receiveShadow>
        <boxGeometry args={[tableW + 0.06, tableThickness * 0.85, 0.06]} />
        <meshStandardMaterial color="#2a1d15" roughness={0.65} metalness={0.1} />
      </mesh>

      {/* Felt mat border frame */}
      <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 4]} receiveShadow>
        <ringGeometry args={[matW * Math.SQRT1_2, (matW + 0.1) * Math.SQRT1_2, 4]} />
        <meshStandardMaterial color="#8c7a6b" roughness={0.95} />
      </mesh>

      {/* Recessed felt puzzle mat */}
      <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[matW, matD]} />
        <meshStandardMaterial
          color="#262321"
          roughness={0.96}
          metalness={0}
          transparent
          opacity={0.78}
        />
      </mesh>

      <group position={[0, 0.006, 0]}>
        {Array.from({ length: boardDepth + 1 }, (_, index) => (
          <mesh key={`row-${index}`} position={[0, 0, index - boardDepth / 2]}>
            <boxGeometry args={[boardWidth, 0.006, 0.012]} />
            <meshStandardMaterial color="#d6c8b6" transparent opacity={0.28} depthWrite={false} />
          </mesh>
        ))}
        {Array.from({ length: boardWidth + 1 }, (_, index) => (
          <mesh key={`col-${index}`} position={[index - boardWidth / 2, 0, 0]}>
            <boxGeometry args={[0.012, 0.006, boardDepth]} />
            <meshStandardMaterial color="#d6c8b6" transparent opacity={0.28} depthWrite={false} />
          </mesh>
        ))}
      </group>

      <ContactShadows
        position={[0, 0.006, 0]}
        opacity={0.5}
        scale={20}
        blur={1.6}
        far={2.2}
      />

      <group position={[0, 0.02, 0]}>{children}</group>
    </>
  );
}