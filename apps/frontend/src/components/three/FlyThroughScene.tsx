'use client';

import { Canvas, useFrame } from '@react-three/fiber';
import { Image as DreiImage, Sparkles } from '@react-three/drei';
import { Suspense, useMemo, type RefObject } from 'react';
import * as THREE from 'three';
import { useTheme } from '../theme/useTheme';

export interface FlyPhoto { src: string; ratio: number }

export const GAP = 3.4; // depth between photos

const PALETTE = {
  dark: { fog: '#0a0a0b', spark: '#eed89c' },
  light: { fog: '#fbf8f1', spark: '#b39152' },
} as const;

/** Camera dolly driven by the section's scroll progress (0 → 1). */
function Rig({ progress, depth }: { progress: RefObject<number>; depth: number }) {
  useFrame(({ camera, pointer }, delta) => {
    const target = 5 - (progress.current ?? 0) * depth;
    camera.position.z = THREE.MathUtils.damp(camera.position.z, target, 5, delta);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, pointer.x * 0.6, 3, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, pointer.y * 0.4, 3, delta);
    camera.lookAt(camera.position.x * 0.3, camera.position.y * 0.3, camera.position.z - 6);
  });
  return null;
}

function Photos({ photos }: { photos: FlyPhoto[] }) {
  const placed = useMemo(
    () =>
      photos.map((p, i) => {
        const side = i % 2 === 0 ? -1 : 1;
        const x = side * (1.55 + (i % 3) * 0.45);
        const y = (((i * 37) % 5) - 2) * 0.38;
        const h = p.ratio < 1 ? 2.3 : 1.7;
        return { ...p, position: [x, y, -i * GAP] as [number, number, number], rotationY: -side * 0.32, scale: [h * p.ratio, h] as [number, number] };
      }),
    [photos],
  );
  return (
    <>
      {placed.map((p, i) => (
        <Suspense key={`${p.src}-${i}`} fallback={null}><DreiImage url={p.src} position={p.position} rotation={[0, p.rotationY, 0]} scale={p.scale} radius={0.04} toneMapped={false} side={THREE.DoubleSide} /></Suspense>
      ))}
    </>
  );
}

export default function FlyThroughScene({ photos, progress, active }: { photos: FlyPhoto[]; progress: RefObject<number>; active: boolean }) {
  const { theme } = useTheme();
  const c = PALETTE[theme];
  const depth = photos.length * GAP;
  return (
    <Canvas frameloop={active ? 'always' : 'never'} dpr={[1, 1.6]} camera={{ position: [0, 0, 5], fov: 55 }} gl={{ antialias: true, alpha: true }}>
      <fog attach="fog" args={[c.fog, 2.5, 13]} />
      <Rig progress={progress} depth={depth} />
      <Suspense fallback={null}>
        <Photos photos={photos} />
      </Suspense>
      <Sparkles count={260} scale={[10, 6, depth + 10]} position={[0, 0, -depth / 2]} size={2.2} speed={0.25} opacity={0.7} color={c.spark} />
    </Canvas>
  );
}
