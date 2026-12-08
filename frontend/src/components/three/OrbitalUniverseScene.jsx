import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import gsap from 'gsap';
import * as THREE from 'three';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';
import { useIsInViewport } from '../../hooks/useIsInViewport';

const EXPERIMENT_PALETTES = [
  { base: '#210F48', mid: '#7C3AED', vein: '#E879F9', accent: '#C4B5FD', glow: '#A78BFA' }, // Violet-Orchid
  { base: '#122917', mid: '#4D9F20', vein: '#D9FF70', accent: '#B7FF4A', glow: '#B7FF4A' }, // Electric Lime
  { base: '#0B2438', mid: '#0EA5E9', vein: '#99F6E4', accent: '#6EE7E0', glow: '#6EE7E0' }, // Radiant Cyan
  { base: '#341142', mid: '#C026D3', vein: '#F5D0FE', accent: '#E879F9', glow: '#D946EF' }, // Nebula Magenta
  { base: '#2D1A2B', mid: '#E07A5F', vein: '#FFD6BA', accent: '#FFB4A2', glow: '#FFB4A2' }, // Solar Peach
];

function getRunStatusColor(status) {
  switch (String(status || '').toUpperCase()) {
    case 'COMPLETED':
      return '#B7FF4A';
    case 'RUNNING':
      return '#6EE7E0';
    case 'FAILED':
      return '#FB7185';
    default:
      return '#C4B5FD';
  }
}

/**
 * Custom GLSL Fresnel Atmosphere Corona Material so every planet radiates a
 * cinematic luminous outer rim glow just like the galactic reference art.
 */
function createFresnelMaterial(hexColor, intensity = 1.45, power = 2.6) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(hexColor) },
      uIntensity: { value: intensity },
      uPower: { value: power },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform float uPower;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float fresnel = pow(1.0 - max(dot(vNormal, vViewDir), 0.0), uPower);
        gl_FragColor = vec4(uColor * uIntensity, fresnel * 0.92);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
  });
}

/**
 * Generates high-contrast, luminous swirling cosmic plasma textures for planets.
 */
function createGalacticPlanetTextures({ base, mid, vein, accent, isCentral = false }) {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Rich cosmic base gradient
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, base);
  grad.addColorStop(0.35, mid);
  grad.addColorStop(0.7, base);
  grad.addColorStop(1, mid);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Swirling storm clouds
  for (let i = 0; i < 16; i++) {
    const cx = ((i * 137 + 70) % w);
    const cy = 48 + ((i * 89) % (h - 96));
    const rad = 75 + (i % 4) * 48;
    const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    rg.addColorStop(0, i % 2 === 0 ? `${vein}99` : `${accent}80`);
    rg.addColorStop(0.55, `${mid}44`);
    rg.addColorStop(1, 'rgba(10,11,18,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Emissive map for blazing aurora energy rivers
  const emCanvas = document.createElement('canvas');
  emCanvas.width = w;
  emCanvas.height = h;
  const ectx = emCanvas.getContext('2d');
  ectx.fillStyle = '#0B081A';
  ectx.fillRect(0, 0, w, h);

  const drawPlasmaStream = (target, y0, amp, freq, phase, color, lw, blur) => {
    target.save();
    target.strokeStyle = color;
    target.shadowColor = color;
    target.shadowBlur = blur;
    target.lineWidth = lw;
    target.lineCap = 'round';
    target.beginPath();
    for (let x = 0; x <= w; x += 8) {
      const a = (x / w) * Math.PI * 2;
      const y =
        y0 +
        Math.sin(a * freq + phase) * amp +
        Math.cos(a * (freq * 2) - phase * 0.8) * (amp * 0.45);
      if (x === 0) target.moveTo(x, y);
      else target.lineTo(x, y);
    }
    target.stroke();
    target.restore();
  };

  const streams = isCentral
    ? [
        [150, 56, 2, 0.3, '#B7FF4A', 18, 34],
        [240, 62, 1, 1.7, '#C4B5FD', 26, 42],
        [335, 50, 2, 2.8, '#6EE7E0', 14, 30],
        [385, 36, 3, 0.9, '#B7FF4A', 12, 26],
      ]
    : [
        [170, 48, 2, 0.6, vein, 16, 28],
        [285, 52, 1, 2.2, accent, 20, 32],
        [360, 34, 3, 1.3, vein, 10, 22],
      ];

  streams.forEach((args) => {
    drawPlasmaStream(ctx, ...args);
    drawPlasmaStream(ectx, ...args);
  });

  // Luminous energy nodes on surface
  for (let i = 0; i < 45; i++) {
    const sx = ((i * 211 + 33) % w);
    const sy = 50 + ((i * 97) % (h - 100));
    const sr = 2 + (i % 3) * 1.6;
    const col = i % 2 === 0 ? vein : accent;
    [ctx, ectx].forEach((c) => {
      c.fillStyle = col;
      c.beginPath();
      c.arc(sx, sy, sr, 0, Math.PI * 2);
      c.fill();
    });
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const emissiveMap = new THREE.CanvasTexture(emCanvas);
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.ClampToEdgeWrapping;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  return { map, emissiveMap };
}

/**
 * Balanced cinematic framing of Experiment Planets around the Central Project Planet
 * so even 1-4 experiments fill the galaxy dramatically like Reference #3.
 */
function computeExperimentLayout(experiments) {
  const count = experiments.length;
  // Hand-tuned dramatic galactic angles for 1-4 experiments, evenly spaced for 5+
  const presetAngles = {
    1: [Math.PI * 0.88],
    2: [Math.PI * 0.92, -Math.PI * 0.14],
    3: [Math.PI * 0.88, -Math.PI * 0.18, Math.PI * 1.32],
    4: [Math.PI * 1.24, Math.PI * 0.92, -Math.PI * 0.24, Math.PI * 0.14],
  };

  return experiments.map((exp, idx) => {
    const angle =
      presetAngles[count]?.[idx] ??
      (idx / Math.max(1, count)) * Math.PI * 2 - Math.PI * 0.25;
    const radius = count <= 2 ? 4.35 : 4.25 + (idx % 2) * 0.78;
    const elevation =
      count === 2
        ? idx === 0
          ? -0.25
          : 0.45
        : Math.sin(angle * 1.7 + idx) * 0.72;
    return {
      exp,
      palette: EXPERIMENT_PALETTES[idx % EXPERIMENT_PALETTES.length],
      angle,
      radius,
      elevation,
      x: Math.cos(angle) * radius,
      y: elevation,
      z: Math.sin(angle) * radius * 0.62,
    };
  });
}

function CameraRig({ focusTarget, controlsRef, reducedMotion }) {
  const { camera } = useThree();

  useEffect(() => {
    const targetVec = focusTarget
      ? { x: focusTarget.x * 0.85, y: focusTarget.y * 0.75, z: focusTarget.z * 0.85 }
      : { x: 0, y: 0.1, z: 0 };

    const camGoal = focusTarget
      ? {
          x: focusTarget.x * 1.1 + (focusTarget.x >= 0 ? 1.4 : -1.4),
          y: focusTarget.y + 1.4,
          z: focusTarget.z + 5.2,
        }
      : { x: 0, y: 2.2, z: 9.8 };

    if (reducedMotion) {
      camera.position.set(camGoal.x, camGoal.y, camGoal.z);
      if (controlsRef.current) {
        controlsRef.current.target.set(targetVec.x, targetVec.y, targetVec.z);
        controlsRef.current.update();
      }
      return;
    }

    gsap.to(camera.position, {
      x: camGoal.x,
      y: camGoal.y,
      z: camGoal.z,
      duration: 1.0,
      ease: 'power3.out',
      overwrite: 'auto',
    });

    if (controlsRef.current) {
      gsap.to(controlsRef.current.target, {
        x: targetVec.x,
        y: targetVec.y,
        z: targetVec.z,
        duration: 1.0,
        ease: 'power3.out',
        overwrite: 'auto',
        onUpdate: () => controlsRef.current?.update(),
      });
    }
  }, [focusTarget, camera, controlsRef, reducedMotion]);

  return null;
}

function OrbitalStardustRing({ radius = 4.6, color = '#A78BFA', paused }) {
  const ref = useRef();
  const positions = useMemo(() => {
    const count = 180;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const jitterR = radius + (Math.sin(i * 19.7) * 0.28);
      arr[i * 3] = Math.cos(a) * jitterR;
      arr[i * 3 + 1] = Math.sin(i * 11.3) * 0.16;
      arr[i * 3 + 2] = Math.sin(a) * jitterR * 0.62;
    }
    return arr;
  }, [radius]);

  useFrame((_, delta) => {
    if (!paused && ref.current) {
      ref.current.rotation.y += delta * 0.04;
    }
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={positions.length / 3} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        size={0.075}
        color={color}
        transparent
        opacity={0.72}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}

function FloatingAsteroids({ paused }) {
  const groupRef = useRef();
  const rocks = useMemo(
    () => [
      { pos: [-5.6, -2.35, 1.4], scale: [0.55, 0.36, 0.42], rot: [0.4, 0.9, 0.2] },
      { pos: [-2.9, -2.55, 2.2], scale: [0.34, 0.24, 0.28], rot: [1.1, 0.3, 0.8] },
      { pos: [3.2, -2.6, 1.9], scale: [0.42, 0.28, 0.32], rot: [0.2, 1.3, 0.5] },
      { pos: [5.9, -2.2, 0.8], scale: [0.62, 0.38, 0.48], rot: [0.8, 0.4, 1.2] },
      { pos: [-0.8, -2.85, 2.6], scale: [0.26, 0.18, 0.22], rot: [0.5, 0.5, 0.1] },
    ],
    []
  );

  useFrame((state) => {
    if (paused || !groupRef.current) return;
    const t = state.clock.elapsedTime;
    groupRef.current.children.forEach((mesh, idx) => {
      mesh.rotation.y += 0.0025 * (idx % 2 === 0 ? 1 : -1);
      mesh.position.y = rocks[idx].pos[1] + Math.sin(t * 0.8 + idx * 1.4) * 0.08;
    });
  });

  return (
    <group ref={groupRef}>
      {rocks.map((r, i) => (
        <mesh key={i} position={r.pos} rotation={r.rot} scale={r.scale}>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial
            color="#20183A"
            emissive="#4C1D95"
            emissiveIntensity={0.32}
            roughness={0.85}
            metalness={0.18}
          />
        </mesh>
      ))}
    </group>
  );
}

function CentralProjectPlanet({ project, experimentCount, runCount, onResetFocus, paused }) {
  const meshRef = useRef();
  const [hovered, setHovered] = useState(false);

  const { map, emissiveMap } = useMemo(
    () =>
      createGalacticPlanetTextures({
        base: '#160B36',
        mid: '#6D28D9',
        vein: '#B7FF4A',
        accent: '#A78BFA',
        isCentral: true,
      }),
    []
  );

  const coronaMat = useMemo(() => createFresnelMaterial('#C084FC', 1.75, 2.3), []);
  const limeRimMat = useMemo(() => createFresnelMaterial('#B7FF4A', 1.1, 3.6), []);

  useFrame((_, delta) => {
    if (!paused && meshRef.current) {
      meshRef.current.rotation.y += delta * 0.15;
    }
  });

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  return (
    <group position={[0, 0.12, 0]}>
      {/* Blazing Central Project Planet */}
      <mesh
        ref={meshRef}
        onClick={(e) => {
          e.stopPropagation();
          onResetFocus();
        }}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <sphereGeometry args={[1.92, 64, 64]} />
        <meshStandardMaterial
          map={map}
          emissiveMap={emissiveMap}
          emissive="#FFFFFF"
          emissiveIntensity={hovered ? 1.35 : 1.15}
          roughness={0.34}
          metalness={0.14}
        />
      </mesh>

      {/* Luminous Fresnel Corona Layers */}
      <mesh scale={1.04} material={coronaMat}>
        <sphereGeometry args={[1.92, 48, 48]} />
      </mesh>
      <mesh scale={1.09} material={limeRimMat}>
        <sphereGeometry args={[1.92, 48, 48]} />
      </mesh>

      {/* Glowing Equatorial Energy Rings */}
      <mesh rotation={[Math.PI / 2.28, 0.12, 0]} scale={[1, 0.72, 1]}>
        <torusGeometry args={[2.72, 0.016, 16, 128]} />
        <meshBasicMaterial color="#B7FF4A" transparent opacity={0.48} />
      </mesh>
      <mesh rotation={[Math.PI / 2.1, -0.18, 0.06]} scale={[1, 0.68, 1]}>
        <torusGeometry args={[3.15, 0.012, 16, 128]} />
        <meshBasicMaterial color="#A78BFA" transparent opacity={0.42} />
      </mesh>

      {/* Crisp Centered Overlay Title matching Reference #3 */}
      <Html center position={[0, 0, 1.98]} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
        <div
          style={{
            textAlign: 'center',
            whiteSpace: 'nowrap',
            userSelect: 'none',
            padding: '10px 16px',
            borderRadius: '18px',
            background: 'radial-gradient(circle, rgba(10,11,22,0.78) 0%, rgba(10,11,22,0.32) 75%, transparent 100%)',
          }}
        >
          <div
            className="font-display"
            style={{
              fontSize: '1.15rem',
              fontWeight: 700,
              color: '#F5F7FF',
              letterSpacing: '-0.02em',
              textShadow: '0 2px 18px rgba(0, 0, 0, 0.95)',
              maxWidth: '210px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {project?.name || 'Project'}
          </div>
          <div
            className="font-mono"
            style={{
              marginTop: 6,
              fontSize: '0.68rem',
              fontWeight: 600,
              color: '#E9D5FF',
              background: 'rgba(13, 15, 28, 0.82)',
              border: '1px solid rgba(167, 139, 250, 0.42)',
              borderRadius: '999px',
              padding: '3px 11px',
              display: 'inline-block',
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.6)',
            }}
          >
            {experimentCount} Experiment{experimentCount === 1 ? '' : 's'} · {runCount} Run
            {runCount === 1 ? '' : 's'}
          </div>
        </div>
      </Html>
    </group>
  );
}

function RunMoon({
  run,
  index,
  total,
  experimentSelected,
  isSelected,
  onSelectRun,
  paused,
}) {
  const moonGroupRef = useRef();
  const moonMeshRef = useRef();
  const [hovered, setHovered] = useState(false);

  const color = getRunStatusColor(run.status);
  const baseRadius = experimentSelected ? 1.56 : 1.32;
  const angleOffset = (index / Math.max(1, total)) * Math.PI * 2 + 0.5;
  const orbitSpeed = 0.34 + (index % 3) * 0.08;
  const tiltY = Math.sin(angleOffset * 2) * 0.32;

  useFrame((state, delta) => {
    if (!moonGroupRef.current) return;
    const t = paused ? 0 : state.clock.elapsedTime;
    const a = angleOffset + t * orbitSpeed;
    moonGroupRef.current.position.set(
      Math.cos(a) * baseRadius,
      tiltY + Math.sin(a * 1.4) * 0.16,
      Math.sin(a) * baseRadius * 0.78
    );

    if (!paused && moonMeshRef.current) {
      moonMeshRef.current.rotation.y += delta * 0.8;
      if (run.status === 'RUNNING') {
        moonMeshRef.current.scale.setScalar(1 + Math.sin(t * 4.5) * 0.14);
      }
    }
  });

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  const moonSize = isSelected ? 0.24 : hovered ? 0.21 : 0.165;

  return (
    <group ref={moonGroupRef}>
      <mesh
        ref={moonMeshRef}
        onClick={(e) => {
          e.stopPropagation();
          onSelectRun(run);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        <sphereGeometry args={[moonSize, 24, 24]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isSelected ? 2.1 : hovered ? 1.7 : 1.15}
          roughness={0.2}
          metalness={0.12}
        />
      </mesh>

      {/* Soft Moon Halo */}
      <mesh scale={1.45}>
        <sphereGeometry args={[moonSize, 16, 16]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={isSelected ? 0.35 : 0.18}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Selection Ring */}
      {isSelected && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[moonSize + 0.12, 0.02, 12, 32]} />
          <meshBasicMaterial color="#B7FF4A" />
        </mesh>
      )}

      {(experimentSelected || hovered || isSelected) && (
        <Html
          center
          position={[0, moonSize + 0.28, 0]}
          zIndexRange={[20, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div
            className="font-mono"
            style={{
              fontSize: '0.66rem',
              fontWeight: 700,
              color: isSelected ? '#0A0B12' : '#F5F7FF',
              background: isSelected ? '#B7FF4A' : 'rgba(10, 11, 22, 0.88)',
              border: `1px solid ${isSelected ? '#B7FF4A' : color}`,
              padding: '2px 8px',
              borderRadius: '999px',
              whiteSpace: 'nowrap',
              boxShadow: '0 4px 16px rgba(0,0,0,0.7)',
            }}
          >
            Run #{run.id} {hovered || isSelected ? `· ${run.model_name}` : ''}
          </div>
        </Html>
      )}
    </group>
  );
}

function ExperimentPlanetNode({
  node,
  index,
  isSelected,
  selectedRunId,
  onSelectExperiment,
  onSelectRun,
  paused,
}) {
  const planetRef = useRef();
  const [hovered, setHovered] = useState(false);

  const { map, emissiveMap } = useMemo(() => createGalacticPlanetTextures(node.palette), [node.palette]);
  const coronaMat = useMemo(() => createFresnelMaterial(node.palette.glow, 1.8, 2.2), [node.palette.glow]);
  const runs = node.exp.runs || [];

  useFrame((_, delta) => {
    if (!paused && planetRef.current) {
      planetRef.current.rotation.y += delta * 0.26;
    }
  });

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  const planetScale = isSelected ? 1.18 : hovered ? 1.1 : 1;

  return (
    <group>
      {/* Glowing Elliptical Orbit Path */}
      <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.62, 1]}>
        <torusGeometry args={[node.radius, isSelected || hovered ? 0.02 : 0.011, 14, 128]} />
        <meshBasicMaterial
          color={isSelected || hovered ? node.palette.glow : '#A78BFA'}
          transparent
          opacity={isSelected ? 0.72 : hovered ? 0.52 : 0.28}
        />
      </mesh>

      <group position={[node.x, node.y, node.z]}>
        {/* Blazing Experiment Planet */}
        <mesh
          ref={planetRef}
          scale={planetScale}
          onClick={(e) => {
            e.stopPropagation();
            onSelectExperiment(node);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
          }}
          onPointerOut={() => setHovered(false)}
        >
          <sphereGeometry args={[0.92, 48, 48]} />
          <meshStandardMaterial
            map={map}
            emissiveMap={emissiveMap}
            emissive="#FFFFFF"
            emissiveIntensity={isSelected ? 1.35 : hovered ? 1.2 : 0.98}
            roughness={0.32}
            metalness={0.14}
          />
        </mesh>

        {/* Fresnel Atmospheric Corona */}
        <mesh scale={planetScale * 1.07} material={coronaMat}>
          <sphereGeometry args={[0.92, 36, 36]} />
        </mesh>

        {/* Local Moon Orbit Halo */}
        {runs.length > 0 && (
          <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.78, 1]}>
            <torusGeometry args={[isSelected ? 1.56 : 1.32, 0.012, 12, 64]} />
            <meshBasicMaterial
              color={node.palette.glow}
              transparent
              opacity={isSelected ? 0.65 : 0.34}
            />
          </mesh>
        )}

        {/* Centered Luminous Planet Label matching Reference #3 */}
        <Html
          center
          position={[0, 0, 1.05]}
          zIndexRange={[15, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div
            style={{
              textAlign: 'center',
              whiteSpace: 'nowrap',
              userSelect: 'none',
              padding: '5px 10px',
              borderRadius: '12px',
              background: 'rgba(9, 10, 20, 0.68)',
              border: `1px solid ${isSelected ? node.palette.glow : `${node.palette.glow}55`}`,
              boxShadow: '0 4px 18px rgba(0, 0, 0, 0.72)',
            }}
          >
            <div
              className="font-mono"
              style={{ fontSize: '0.62rem', fontWeight: 700, color: node.palette.glow, letterSpacing: '0.04em' }}
            >
              EXP-{String(index + 1).padStart(2, '0')}
            </div>
            <div
              className="font-display"
              style={{
                fontSize: '0.78rem',
                fontWeight: 700,
                color: '#F5F7FF',
                maxWidth: '140px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {node.exp.name}
            </div>
          </div>
        </Html>

        {/* Glowing Orbiting Run Moons */}
        {runs.map((run, rIdx) => (
          <RunMoon
            key={run.id}
            run={run}
            index={rIdx}
            total={runs.length}
            experimentSelected={isSelected}
            isSelected={selectedRunId === run.id}
            onSelectRun={onSelectRun}
            paused={paused}
          />
        ))}
      </group>
    </group>
  );
}

function GalacticStarfield({ paused }) {
  const ref = useRef();
  const { positions, colors } = useMemo(() => {
    const count = 520;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#F5F7FF'),
      new THREE.Color('#DDD6FE'),
      new THREE.Color('#A78BFA'),
      new THREE.Color('#6EE7E0'),
      new THREE.Color('#B7FF4A'),
    ];
    for (let i = 0; i < count; i++) {
      const a = Math.sin(i * 12.9898) * 43758.5453;
      const b = Math.sin(i * 78.233) * 43758.5453;
      const c = Math.sin(i * 39.425) * 43758.5453;
      pos[i * 3] = (a - Math.floor(a) - 0.5) * 34;
      pos[i * 3 + 1] = (b - Math.floor(b) - 0.5) * 18;
      pos[i * 3 + 2] = (c - Math.floor(c) - 0.5) * 26 - 4;
      const picked = palette[i % palette.length];
      col[i * 3] = picked.r;
      col[i * 3 + 1] = picked.g;
      col[i * 3 + 2] = picked.b;
    }
    return { positions: pos, colors: col };
  }, []);

  useFrame((_, delta) => {
    if (!paused && ref.current) {
      ref.current.rotation.y += delta * 0.016;
    }
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={positions.length / 3} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-color" count={colors.length / 3} array={colors} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        size={0.075}
        vertexColors
        transparent
        opacity={0.85}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

export function OrbitalUniverseScene({
  project,
  experiments = [],
  totalRuns = 0,
  selectedExperimentId,
  selectedRunId,
  onSelectExperiment,
  onSelectRun,
  onResetFocus,
  paused = false,
  reducedMotion = false,
  fallback,
}) {
  const controlsRef = useRef();
  const { ref: viewportRef, isActive } = useIsInViewport();
  const layoutNodes = useMemo(() => computeExperimentLayout(experiments), [experiments]);

  const focusNode = useMemo(
    () => layoutNodes.find((n) => n.exp.id === selectedExperimentId) || null,
    [layoutNodes, selectedExperimentId]
  );

  const motionPaused = paused || reducedMotion;

  return (
    <div ref={viewportRef} style={{ width: '100%', height: '100%' }}>
      <WebGLErrorBoundary fallback={fallback}>
        <Canvas
          frameloop={isActive ? 'always' : 'never'}
          dpr={[1, 1.5]}
          camera={{ position: [0, 2.2, 9.8], fov: 44 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          onPointerMissed={() => onResetFocus?.()}
          style={{ width: '100%', height: '100%' }}
        >
        <ambientLight intensity={0.85} color="#E9D5FF" />
        <directionalLight position={[8, 10, 8]} intensity={1.85} color="#F5F7FF" />
        <pointLight position={[0, 0.5, 2]} intensity={3.2} color="#A78BFA" distance={20} />
        <pointLight position={[-6, 3, 5]} intensity={1.8} color="#B7FF4A" distance={18} />
        <pointLight position={[6, 2, 5]} intensity={1.8} color="#6EE7E0" distance={18} />

        <GalacticStarfield paused={motionPaused} />
        <OrbitalStardustRing radius={4.55} color="#C4B5FD" paused={motionPaused} />
        <OrbitalStardustRing radius={5.35} color="#B7FF4A" paused={motionPaused} />
        <FloatingAsteroids paused={motionPaused} />

        <CentralProjectPlanet
          project={project}
          experimentCount={experiments.length}
          runCount={totalRuns}
          onResetFocus={onResetFocus}
          paused={motionPaused}
        />

        {layoutNodes.map((node, idx) => (
          <ExperimentPlanetNode
            key={node.exp.id}
            node={node}
            index={idx}
            isSelected={selectedExperimentId === node.exp.id}
            selectedRunId={selectedRunId}
            onSelectExperiment={(n) => onSelectExperiment?.(n.exp.id)}
            onSelectRun={(run) => onSelectRun?.(run)}
            paused={motionPaused}
          />
        ))}

        <OrbitControls
          ref={controlsRef}
          enablePan={false}
          enableDamping
          dampingFactor={0.07}
          minDistance={4.8}
          maxDistance={17}
          minPolarAngle={Math.PI * 0.22}
          maxPolarAngle={Math.PI * 0.68}
        />

        <CameraRig
          focusTarget={focusNode}
          controlsRef={controlsRef}
          reducedMotion={reducedMotion}
        />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}
