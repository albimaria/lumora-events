'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Image as DreiImage, Sparkles } from '@react-three/drei';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { PHOTOS } from '@/lib/media';
import { useTheme } from '../theme/useTheme';

/**
 * Hero 3D scene — a "helix gallery": photographs spiral around a vertical axis,
 * threaded on a gold ribbon. It turns slowly, leans towards the pointer and climbs
 * as the visitor scrolls. Rendering pauses whenever the hero is off-screen.
 */

const SET = [
  PHOTOS.bride, PHOTOS.floralArch, PHOTOS.champagne, PHOTOS.seaside, PHOTOS.mandap, PHOTOS.chandelier,
  PHOTOS.stringLights, PHOTOS.hands, PHOTOS.banquet, PHOTOS.chrysanthemum, PHOTOS.fireRitual, PHOTOS.rooftop,
  PHOTOS.headTable, PHOTOS.launch,
];

const RADIUS = 3.6;
const STEP_ANGLE = 0.78; // radians between photos
const STEP_Y = 0.62; // rise per photo

const PALETTE = {
  dark: { fog: '#0a0a0b', ribbon: '#e3c06b', glow: '#d4af37', spark: '#eed89c', spark2: '#d4af37', sparkOpacity: 0.8 },
  light: { fog: '#fbf8f1', ribbon: '#b39152', glow: '#977535', spark: '#b39152', spark2: '#977535', sparkOpacity: 0.55 },
} as const;

function helixPoint(i: number, radius = RADIUS) {
  const a = i * STEP_ANGLE;
  return new THREE.Vector3(Math.sin(a) * radius, (i - (SET.length - 1) / 2) * STEP_Y, Math.cos(a) * radius);
}

function Helix({ palette, compact }: { palette: (typeof PALETTE)[keyof typeof PALETTE]; compact: boolean }) {
  const group = useRef<THREE.Group>(null);
  const pointer = useThree((s) => s.pointer);

  const cards = useMemo(
    () =>
      SET.map((photo, i) => {
        const h = 1.55;
        return { photo, position: helixPoint(i).toArray() as [number, number, number], rotationY: i * STEP_ANGLE, scale: [h * photo.ratio, h] as [number, number] };
      }),
    [],
  );

  // Gold ribbon threading through the photos (slightly inside the photo radius).
  const ribbon = useMemo(() => {
    const pts = Array.from({ length: SET.length * 6 + 1 }, (_, k) => helixPoint(k / 6 - 0.5, RADIUS - 0.35));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 600, 0.012, 8, false);
  }, []);

  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    const scroll = Math.min(1.5, window.scrollY / window.innerHeight);
    g.rotation.y += delta * 0.12;
    // Climb with scroll, lean towards the pointer.
    g.position.y = THREE.MathUtils.damp(g.position.y, -0.4 - scroll * 2.4, 4, delta);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, 0.12 + pointer.y * 0.12, 3, delta);
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, -0.08 - pointer.x * 0.08, 3, delta);
    g.position.x = THREE.MathUtils.damp(g.position.x, (compact ? 0 : 3.1) + pointer.x * 0.4, 3, delta);
  });

  return (
    <group ref={group} position={[compact ? 0 : 3.1, -0.4, 0]} scale={compact ? 0.82 : 1}>
      {cards.map((c) => (
        // One boundary per photo: each appears as soon as its own texture is ready.
        <Suspense key={c.photo.src} fallback={null}>
          <DreiImage url={c.photo.src} position={c.position} rotation={[0, c.rotationY, 0]} scale={c.scale} radius={0.06} side={THREE.DoubleSide} toneMapped={false} />
        </Suspense>
      ))}
      <mesh geometry={ribbon}>
        <meshStandardMaterial color={palette.ribbon} emissive={palette.glow} emissiveIntensity={1.6} metalness={1} roughness={0.25} />
      </mesh>
    </group>
  );
}

export default function HeroScene() {
  const wrapper = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [compact, setCompact] = useState(false);
  const { theme } = useTheme();
  const c = PALETTE[theme];

  useEffect(() => {
    const el = wrapper.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0 });
    io.observe(el);
    const mq = window.matchMedia('(max-width: 1023px)');
    const onMq = () => setCompact(mq.matches);
    const raf = requestAnimationFrame(onMq);
    mq.addEventListener('change', onMq);
    return () => { cancelAnimationFrame(raf); io.disconnect(); mq.removeEventListener('change', onMq); };
  }, []);

  return (
    <div ref={wrapper} className="absolute inset-0 [mask-image:linear-gradient(to_bottom,transparent_0,#000_22%,#000_100%)]" aria-hidden="true">
      <Canvas
        frameloop={visible ? 'always' : 'never'}
        dpr={[1, 1.75]}
        camera={{ position: [0, 0, 10], fov: 40 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <fog attach="fog" args={[c.fog, 8, 15]} />
        <ambientLight intensity={0.7} />
        <pointLight position={[2, 3, 5]} intensity={40} color="#fff2cf" />
        <Suspense fallback={null}>
          <Helix palette={c} compact={compact} />
        </Suspense>
        <Sparkles count={160} scale={[18, 9, 10]} size={2.4} speed={0.3} opacity={c.sparkOpacity} color={c.spark} />
        <Sparkles count={36} scale={[12, 6, 6]} size={6} speed={0.18} opacity={0.4} color={c.spark2} />
      </Canvas>
    </div>
  );
}
