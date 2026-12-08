import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MiloCharacter } from './MiloCharacter';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';
import { useIsInViewport } from '../../hooks/useIsInViewport';

/**
 * Generates a luminous procedural cosmic nebula & aurora surface texture
 * for the slowly spinning central planet (deep space violet + electric lime + cyan streams).
 */
function createCosmicPlanetTextures() {
  const width = 1024;
  const height = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const ctx = colorCanvas.getContext('2d');

  // Deep space indigo/violet ocean base
  const baseGrad = ctx.createLinearGradient(0, 0, width, height);
  baseGrad.addColorStop(0, '#120D28');
  baseGrad.addColorStop(0.35, '#251754');
  baseGrad.addColorStop(0.7, '#161133');
  baseGrad.addColorStop(1, '#120D28');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  // Soft swirling nebula clouds
  const clouds = [
    { x: 180, y: 170, r: 210, c: 'rgba(167, 139, 250, 0.42)' },
    { x: 460, y: 270, r: 240, c: 'rgba(124, 92, 252, 0.45)' },
    { x: 760, y: 190, r: 220, c: 'rgba(167, 139, 250, 0.38)' },
    { x: 640, y: 360, r: 190, c: 'rgba(110, 231, 224, 0.25)' },
    { x: 260, y: 360, r: 180, c: 'rgba(110, 231, 224, 0.22)' },
    { x: 920, y: 290, r: 170, c: 'rgba(183, 255, 74, 0.2)' },
  ];

  clouds.forEach(({ x, y, r, c }) => {
    const g = ctx.createRadialGradient(x, y, 8, x, y, r);
    g.addColorStop(0, c);
    g.addColorStop(1, 'rgba(10, 11, 18, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });

  // Emissive canvas for glowing lime & violet aurora filaments
  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = width;
  emissiveCanvas.height = height;
  const ectx = emissiveCanvas.getContext('2d');
  ectx.fillStyle = '#070614';
  ectx.fillRect(0, 0, width, height);

  const drawAuroraRibbon = (targetCtx, yBase, amp, freq, phase, color, lineW, blur) => {
    targetCtx.save();
    targetCtx.strokeStyle = color;
    targetCtx.lineWidth = lineW;
    targetCtx.shadowColor = color;
    targetCtx.shadowBlur = blur;
    targetCtx.lineCap = 'round';
    targetCtx.beginPath();
    for (let x = 0; x <= width; x += 10) {
      const t = (x / width) * Math.PI * 2;
      const y =
        yBase +
        Math.sin(t * freq + phase) * amp +
        Math.cos(t * (freq * 2) - phase * 0.7) * (amp * 0.42);
      if (x === 0) targetCtx.moveTo(x, y);
      else targetCtx.lineTo(x, y);
    }
    targetCtx.stroke();
    targetCtx.restore();
  };

  // Draw electric lime, cyan, and violet energy streams on both color and emissive maps
  const ribbons = [
    [165, 42, 2, 0.4, 'rgba(183, 255, 74, 0.88)', 14, 26],
    [205, 55, 1, 1.8, 'rgba(167, 139, 250, 0.78)', 22, 34],
    [275, 48, 2, 2.9, 'rgba(110, 231, 224, 0.65)', 12, 24],
    [335, 38, 3, 1.1, 'rgba(183, 255, 74, 0.7)', 10, 22],
    [120, 30, 3, 3.8, 'rgba(196, 181, 253, 0.55)', 12, 24],
  ];

  ribbons.forEach((args) => {
    drawAuroraRibbon(ctx, ...args);
    drawAuroraRibbon(ectx, ...args);
  });

  // Subtle luminous spark clusters on planet surface
  for (let i = 0; i < 65; i++) {
    const sx = (Math.sin(i * 78.233) * 0.5 + 0.5) * width;
    const sy = 55 + (Math.cos(i * 45.164) * 0.5 + 0.5) * (height - 110);
    const sr = 1.5 + (i % 4) * 1.4;
    const col = i % 3 === 0 ? '#B7FF4A' : i % 3 === 1 ? '#6EE7E0' : '#C4B5FD';
    [ctx, ectx].forEach((c) => {
      c.fillStyle = col;
      c.beginPath();
      c.arc(sx, sy, sr, 0, Math.PI * 2);
      c.fill();
    });
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.ClampToEdgeWrapping;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  return { map, emissiveMap };
}

function SpinningCosmicPlanet({ reducedMotion }) {
  const planetRef = useRef();
  const ring1Ref = useRef();
  const ring2Ref = useRef();
  const sat1Ref = useRef();
  const sat2Ref = useRef();
  const sat3Ref = useRef();

  const { map, emissiveMap } = useMemo(() => createCosmicPlanetTextures(), []);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;

    // Slow, hypnotic axial planet rotation
    if (planetRef.current) {
      planetRef.current.rotation.y += delta * 0.14;
      planetRef.current.rotation.x = 0.18 + Math.sin(t * 0.25) * 0.04;
    }

    if (ring1Ref.current) {
      ring1Ref.current.rotation.z = t * 0.08;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z = -t * 0.06;
    }

    // Orbiting telemetry moons along orbital rings
    if (sat1Ref.current) {
      const a = t * 0.34;
      sat1Ref.current.position.set(Math.cos(a) * 2.25, Math.sin(a) * 0.72, Math.sin(a) * 1.5);
    }
    if (sat2Ref.current) {
      const a = t * 0.24 + 2.2;
      sat2Ref.current.position.set(Math.cos(a) * 2.55, -Math.sin(a) * 0.85, Math.sin(a) * 1.65);
    }
    if (sat3Ref.current) {
      const a = -t * 0.29 + 4.1;
      sat3Ref.current.position.set(Math.cos(a) * 2.0, Math.sin(a) * 1.05, Math.sin(a) * 1.2);
    }
  });

  return (
    <group position={[-0.25, 0.15, -0.35]}>
      {/* Main Slowly Spinning Cosmic Planet */}
      <mesh ref={planetRef}>
        <sphereGeometry args={[1.52, 64, 64]} />
        <meshStandardMaterial
          map={map}
          emissiveMap={emissiveMap}
          emissive="#FFFFFF"
          emissiveIntensity={0.95}
          roughness={0.42}
          metalness={0.18}
        />
      </mesh>

      {/* Atmospheric Outer Halo Glow */}
      <mesh scale={1.08}>
        <sphereGeometry args={[1.52, 48, 48]} />
        <meshBasicMaterial
          color="#A78BFA"
          transparent
          opacity={0.14}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Inner Lime Rim Haze */}
      <mesh scale={1.03}>
        <sphereGeometry args={[1.52, 48, 48]} />
        <meshBasicMaterial
          color="#B7FF4A"
          transparent
          opacity={0.07}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Inclined Orbital Ring 1 */}
      <group rotation={[1.22, 0.32, 0.25]}>
        <mesh ref={ring1Ref}>
          <torusGeometry args={[2.22, 0.011, 16, 128]} />
          <meshBasicMaterial color="#A78BFA" transparent opacity={0.42} />
        </mesh>
      </group>

      {/* Inclined Orbital Ring 2 */}
      <group rotation={[1.48, -0.45, -0.32]}>
        <mesh ref={ring2Ref}>
          <torusGeometry args={[2.52, 0.009, 16, 128]} />
          <meshBasicMaterial color="#6EE7E0" transparent opacity={0.28} />
        </mesh>
      </group>

      {/* Orbiting Glowing Micro-Moons */}
      <mesh ref={sat1Ref} position={[2.25, 0.2, 0.6]}>
        <sphereGeometry args={[0.075, 20, 20]} />
        <meshStandardMaterial color="#B7FF4A" emissive="#B7FF4A" emissiveIntensity={1.6} />
      </mesh>

      <mesh ref={sat2Ref} position={[-2.1, -0.5, 0.9]}>
        <sphereGeometry args={[0.06, 20, 20]} />
        <meshStandardMaterial color="#6EE7E0" emissive="#6EE7E0" emissiveIntensity={1.5} />
      </mesh>

      <mesh ref={sat3Ref} position={[1.3, 0.9, -1.1]}>
        <sphereGeometry args={[0.055, 20, 20]} />
        <meshStandardMaterial color="#C4B5FD" emissive="#A78BFA" emissiveIntensity={1.4} />
      </mesh>
    </group>
  );
}

function CosmicStarfield({ reducedMotion }) {
  const pointsRef = useRef();

  const { positions, colors } = useMemo(() => {
    const count = 260;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#F5F7FF'),
      new THREE.Color('#C4B5FD'),
      new THREE.Color('#6EE7E0'),
      new THREE.Color('#B7FF4A'),
    ];

    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random distribution
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const s3 = Math.sin(i * 39.425) * 43758.5453;
      const rx = (s1 - Math.floor(s1) - 0.5) * 14;
      const ry = (s2 - Math.floor(s2) - 0.5) * 9;
      const rz = -1.5 - (s3 - Math.floor(s3)) * 8;
      pos[i * 3] = rx;
      pos[i * 3 + 1] = ry;
      pos[i * 3 + 2] = rz;

      const c = palette[i % palette.length];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }

    return { positions: pos, colors: col };
  }, []);

  useFrame((_, delta) => {
    if (reducedMotion || !pointsRef.current) return;
    pointsRef.current.rotation.y += delta * 0.015;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={positions.length / 3} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-color" count={colors.length / 3} array={colors} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        size={0.048}
        vertexColors
        transparent
        opacity={0.78}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

const StaticCosmicFallback = () => (
  <div
    style={{
      width: '100%',
      height: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
    }}
  >
    <div
      style={{
        width: 280,
        height: 280,
        borderRadius: '50%',
        background:
          'radial-gradient(circle at 35% 30%, #B7FF4A 0%, #6EE7E0 20%, #7C5CFC 52%, #11131E 86%)',
        boxShadow: '0 0 90px -10px rgba(167, 139, 250, 0.55)',
      }}
    />
  </div>
);

export function HeroCosmicScene({ reducedMotion = false }) {
  const { ref, isActive } = useIsInViewport();

  return (
    <div ref={ref} style={{ width: '100%', height: '100%' }}>
      <WebGLErrorBoundary fallback={<StaticCosmicFallback />}>
        <Canvas
          frameloop={isActive ? 'always' : 'never'}
          dpr={[1, 1.5]}
          camera={{ position: [0, 0.15, 6.2], fov: 40 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          style={{ width: '100%', height: '100%' }}
        >
          {/* Studio Cosmic Lighting */}
          <ambientLight intensity={0.85} color="#DDD6FE" />
          <directionalLight position={[5, 6, 6]} intensity={1.85} color="#F5F7FF" />
          <pointLight position={[-4, 2, 3]} intensity={1.9} color="#A78BFA" distance={14} />
          <pointLight position={[3.2, -1.2, 3.8]} intensity={1.4} color="#6EE7E0" distance={10} />
          <pointLight position={[1.6, 2.2, 2.5]} intensity={1.2} color="#B7FF4A" distance={9} />

          <CosmicStarfield reducedMotion={reducedMotion} />
          <SpinningCosmicPlanet reducedMotion={reducedMotion} />

          {/* Waving & Smiling 3D Milo Robot in lower-right foreground */}
          <MiloCharacter
            position={[1.52, -0.88, 1.35]}
            rotation={[0.04, -0.34, 0.03]}
            scale={0.78}
            mode="wave"
            reducedMotion={reducedMotion}
            followPointer
          />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}
