import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Generates a crisp procedural texture for Milo's dark chest badge with glowing "M".
 */
function createChestBadgeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Deep obsidian rounded background
  ctx.fillStyle = '#0D1020';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle violet inner glow
  const radial = ctx.createRadialGradient(128, 128, 12, 128, 128, 120);
  radial.addColorStop(0, 'rgba(110, 231, 224, 0.24)');
  radial.addColorStop(0.55, 'rgba(167, 139, 250, 0.14)');
  radial.addColorStop(1, 'rgba(10, 11, 18, 0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, 256, 256);

  // Crisp glowing "M"
  ctx.font = '700 132px "Space Grotesk", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#6EE7E0';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#E6FFFA';
  ctx.fillText('M', 128, 136);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates Milo's expressive smiling face texture (cyan-mint happy crescent eyes + smile).
 */
function createFaceTexture(expression = 'smile') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  // Glossy dark visor backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, 320);
  bg.addColorStop(0, '#101428');
  bg.addColorStop(1, '#080A14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 320);

  // Subtle specular sheen across top of visor
  const sheen = ctx.createLinearGradient(0, 0, 512, 160);
  sheen.addColorStop(0, 'rgba(196, 181, 253, 0.12)');
  sheen.addColorStop(0.5, 'rgba(245, 247, 255, 0.04)');
  sheen.addColorStop(1, 'rgba(110, 231, 224, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 512, 140);

  // Soft cheek glow dots
  const drawCheek = (cx, cy) => {
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 34);
    g.addColorStop(0, 'rgba(255, 180, 162, 0.36)');
    g.addColorStop(1, 'rgba(255, 180, 162, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();
  };
  drawCheek(118, 212);
  drawCheek(394, 212);

  // Expressive glowing cyan-mint eyes
  ctx.strokeStyle = '#6EE7E0';
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.shadowColor = '#6EE7E0';
  ctx.shadowBlur = 24;

  if (expression === 'blink') {
    // Gentle closed happy lines
    ctx.beginPath();
    ctx.moveTo(132, 154);
    ctx.quadraticCurveTo(174, 142, 216, 154);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(296, 154);
    ctx.quadraticCurveTo(338, 142, 380, 154);
    ctx.stroke();
  } else if (expression === 'thinking') {
    // Curious wide eyes (one slightly tilted)
    ctx.fillStyle = '#6EE7E0';
    ctx.beginPath();
    ctx.ellipse(174, 148, 26, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(338, 140, 28, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Warm smiling crescent eyes (^ ^)
    ctx.beginPath();
    ctx.arc(174, 168, 42, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(338, 168, 42, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  }

  // Cheerful subtle smile below eyes
  ctx.lineWidth = 11;
  ctx.strokeStyle = '#B7FF4A';
  ctx.shadowColor = '#B7FF4A';
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(256, 196, 34, Math.PI * 0.18, Math.PI * 0.82);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Original 3D Milo Robot Character
 * White & lavender materials, electric lime accents, glowing cyan-mint smiling eyes,
 * smooth floating idle motion, and cheerful waving hand animation.
 */
export function MiloCharacter({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  mode = 'wave', // 'wave' | 'idle' | 'thinking'
  reducedMotion = false,
  followPointer = true,
}) {
  const rootRef = useRef();
  const headRef = useRef();
  const rightArmRef = useRef();
  const leftArmRef = useRef();
  const antennaRef = useRef();
  const visorMatRef = useRef();
  const blinkStateRef = useRef({ blinking: false, nextBlink: 3.2 });

  const textures = useMemo(() => {
    return {
      smile: createFaceTexture('smile'),
      blink: createFaceTexture('blink'),
      thinking: createFaceTexture('thinking'),
      badge: createChestBadgeTexture(),
    };
  }, []);

  useFrame((state, delta) => {
    if (!rootRef.current) return;
    const t = state.clock.elapsedTime;

    if (reducedMotion) {
      rootRef.current.position.y = position[1];
      if (rightArmRef.current && mode === 'wave') {
        rightArmRef.current.rotation.z = 2.15;
      }
      return;
    }

    // Smooth vertical hover float + gentle tilt
    rootRef.current.position.y = position[1] + Math.sin(t * 2.1) * 0.085;
    rootRef.current.rotation.z = rotation[2] + Math.sin(t * 1.3) * 0.035;

    // Gentle pointer-reactive head turn & curious tilt
    if (headRef.current) {
      const targetY = followPointer ? THREE.MathUtils.clamp(state.pointer.x * 0.32, -0.35, 0.35) : 0;
      const targetX = followPointer ? THREE.MathUtils.clamp(-state.pointer.y * 0.2, -0.22, 0.22) : 0;
      headRef.current.rotation.y = THREE.MathUtils.lerp(
        headRef.current.rotation.y,
        targetY + Math.sin(t * 0.9) * 0.06,
        Math.min(1, delta * 4)
      );
      headRef.current.rotation.x = THREE.MathUtils.lerp(
        headRef.current.rotation.x,
        targetX + Math.sin(t * 1.6) * 0.03,
        Math.min(1, delta * 4)
      );
    }

    // Cheerful waving right arm (viewer's left / Milo's right, or raised outward toward viewer)
    if (rightArmRef.current) {
      if (mode === 'wave') {
        // Raised up high and waving side-to-side warmly!
        rightArmRef.current.rotation.z = 2.25 + Math.sin(t * 6.4) * 0.36;
        rightArmRef.current.rotation.x = 0.28 + Math.cos(t * 6.4) * 0.12;
      } else if (mode === 'thinking') {
        rightArmRef.current.rotation.z = 0.9 + Math.sin(t * 2.2) * 0.08;
        rightArmRef.current.rotation.x = 0.5;
      } else {
        rightArmRef.current.rotation.z = 0.35 + Math.sin(t * 2.0) * 0.1;
        rightArmRef.current.rotation.x = 0.1;
      }
    }

    // Left arm gentle counterbalance sway
    if (leftArmRef.current) {
      leftArmRef.current.rotation.z = -0.34 + Math.sin(t * 2.1 + 1.1) * 0.09;
      leftArmRef.current.rotation.x = 0.1 + Math.cos(t * 1.7) * 0.06;
    }

    // Playful bobbing antenna
    if (antennaRef.current) {
      antennaRef.current.rotation.z = Math.sin(t * 3.4) * 0.14;
      antennaRef.current.rotation.x = Math.cos(t * 2.8) * 0.08;
    }

    // Occasional natural eye blink
    if (visorMatRef.current) {
      if (mode === 'thinking') {
        if (visorMatRef.current.map !== textures.thinking) {
          visorMatRef.current.map = textures.thinking;
          visorMatRef.current.needsUpdate = true;
        }
      } else {
        const bs = blinkStateRef.current;
        if (!bs.blinking && t >= bs.nextBlink) {
          bs.blinking = true;
          bs.endBlink = t + 0.14;
          visorMatRef.current.map = textures.blink;
          visorMatRef.current.needsUpdate = true;
        } else if (bs.blinking && t >= bs.endBlink) {
          bs.blinking = false;
          bs.nextBlink = t + 3.4 + (t % 2.1);
          visorMatRef.current.map = textures.smile;
          visorMatRef.current.needsUpdate = true;
        }
      }
    }
  });

  // Materials
  const shellMaterialProps = {
    color: '#F3F2FF',
    roughness: 0.24,
    metalness: 0.08,
    clearcoat: 0.65,
    clearcoatRoughness: 0.2,
  };

  const lavenderMaterialProps = {
    color: '#A78BFA',
    roughness: 0.32,
    metalness: 0.12,
    clearcoat: 0.4,
  };

  const limeGlowProps = {
    color: '#B7FF4A',
    emissive: '#B7FF4A',
    emissiveIntensity: 0.72,
    roughness: 0.2,
    metalness: 0.1,
  };

  return (
    <group ref={rootRef} position={position} rotation={rotation} scale={scale}>
      {/* ================= HEAD ================= */}
      <group ref={headRef} position={[0, 0.56, 0]}>
        {/* Outer Lavender Casing */}
        <RoundedBox args={[1.18, 0.88, 0.82]} radius={0.34} smoothness={6}>
          <meshPhysicalMaterial {...shellMaterialProps} />
        </RoundedBox>

        {/* Soft Lavender Headband Rim */}
        <mesh position={[0, 0, -0.04]} scale={[1.01, 1.01, 0.96]}>
          <RoundedBox args={[1.18, 0.88, 0.74]} radius={0.34} smoothness={5}>
            <meshPhysicalMaterial {...lavenderMaterialProps} />
          </RoundedBox>
        </mesh>

        {/* Dark Rounded Visor Frame */}
        <RoundedBox args={[0.94, 0.62, 0.14]} radius={0.22} smoothness={5} position={[0, 0.0, 0.37]}>
          <meshStandardMaterial color="#0A0D18" roughness={0.18} metalness={0.35} />
        </RoundedBox>

        {/* Glowing Face Screen with Smiling Crescent Eyes */}
        <mesh position={[0, 0.0, 0.445]}>
          <planeGeometry args={[0.82, 0.5]} />
          <meshBasicMaterial
            ref={visorMatRef}
            map={mode === 'thinking' ? textures.thinking : textures.smile}
            toneMapped={false}
          />
        </mesh>

        {/* Left & Right Ear Pods (Lavender + Electric Lime Caps) */}
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.61, 0.02, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.17, 0.19, 0.14, 24]} />
              <meshPhysicalMaterial {...lavenderMaterialProps} />
            </mesh>
            <mesh position={[side * 0.06, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.125, 0.135, 0.07, 24]} />
              <meshStandardMaterial {...limeGlowProps} />
            </mesh>
          </group>
        ))}

        {/* Bobbing Antenna with Glowing Electric Lime Bulb */}
        <group ref={antennaRef} position={[0, 0.43, -0.02]}>
          <mesh position={[0, 0.13, 0]}>
            <cylinderGeometry args={[0.026, 0.036, 0.24, 16]} />
            <meshPhysicalMaterial {...lavenderMaterialProps} />
          </mesh>
          <mesh position={[0, 0.28, 0]}>
            <sphereGeometry args={[0.078, 24, 24]} />
            <meshStandardMaterial
              color="#B7FF4A"
              emissive="#B7FF4A"
              emissiveIntensity={1.15}
              roughness={0.15}
            />
          </mesh>
        </group>
      </group>

      {/* ================= NECK ================= */}
      <mesh position={[0, 0.07, 0]}>
        <cylinderGeometry args={[0.16, 0.2, 0.16, 20]} />
        <meshStandardMaterial color="#252942" roughness={0.45} metalness={0.4} />
      </mesh>

      {/* ================= TORSO ================= */}
      <group position={[0, -0.34, 0]}>
        {/* Sculpted Capsule Torso */}
        <mesh scale={[1.04, 1.0, 0.88]}>
          <capsuleGeometry args={[0.36, 0.22, 16, 32]} />
          <meshPhysicalMaterial {...shellMaterialProps} />
        </mesh>

        {/* Lavender Lower Belt Trim */}
        <mesh position={[0, -0.18, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.05, 0.89, 1]}>
          <torusGeometry args={[0.32, 0.045, 16, 32]} />
          <meshPhysicalMaterial {...lavenderMaterialProps} />
        </mesh>

        {/* Chest Emblem Plate with Glowing "M" */}
        <RoundedBox args={[0.34, 0.3, 0.08]} radius={0.08} smoothness={4} position={[0, 0.04, 0.31]}>
          <meshStandardMaterial color="#121526" roughness={0.25} metalness={0.4} />
        </RoundedBox>
        <mesh position={[0, 0.04, 0.355]}>
          <planeGeometry args={[0.26, 0.24]} />
          <meshBasicMaterial map={textures.badge} toneMapped={false} />
        </mesh>

        {/* Hover Thruster Core Underneath */}
        <mesh position={[0, -0.44, 0]}>
          <cylinderGeometry args={[0.16, 0.11, 0.08, 24]} />
          <meshStandardMaterial color="#1A1D2B" roughness={0.3} metalness={0.5} />
        </mesh>
        <mesh position={[0, -0.49, 0]}>
          <sphereGeometry args={[0.11, 20, 16]} />
          <meshStandardMaterial
            color="#6EE7E0"
            emissive="#6EE7E0"
            emissiveIntensity={1.2}
            transparent
            opacity={0.78}
          />
        </mesh>
      </group>

      {/* ================= WAVING RIGHT ARM (Viewer Left Side, Raised Cheerfully) ================= */}
      <group ref={rightArmRef} position={[-0.47, -0.16, 0.04]} rotation={[0.25, 0, 2.25]}>
        {/* Shoulder Joint */}
        <mesh>
          <sphereGeometry args={[0.11, 18, 18]} />
          <meshPhysicalMaterial {...lavenderMaterialProps} />
        </mesh>
        {/* Forearm */}
        <mesh position={[0, -0.22, 0]}>
          <capsuleGeometry args={[0.095, 0.24, 12, 20]} />
          <meshPhysicalMaterial {...shellMaterialProps} />
        </mesh>
        {/* Mint-Cyan Wrist Ring */}
        <mesh position={[0, -0.34, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.092, 0.02, 12, 24]} />
          <meshStandardMaterial color="#6EE7E0" emissive="#6EE7E0" emissiveIntensity={0.8} />
        </mesh>
        {/* Cute Rounded Hand */}
        <mesh position={[0, -0.42, 0]}>
          <sphereGeometry args={[0.105, 18, 18]} />
          <meshPhysicalMaterial {...lavenderMaterialProps} />
        </mesh>
      </group>

      {/* ================= LEFT ARM (Gentle Idle Sway) ================= */}
      <group ref={leftArmRef} position={[0.47, -0.18, 0.04]} rotation={[0.1, 0, -0.35]}>
        <mesh>
          <sphereGeometry args={[0.105, 18, 18]} />
          <meshPhysicalMaterial {...lavenderMaterialProps} />
        </mesh>
        <mesh position={[0, -0.21, 0]}>
          <capsuleGeometry args={[0.09, 0.22, 12, 20]} />
          <meshPhysicalMaterial {...shellMaterialProps} />
        </mesh>
        <mesh position={[0, -0.38, 0]}>
          <sphereGeometry args={[0.098, 18, 18]} />
          <meshPhysicalMaterial {...lavenderMaterialProps} />
        </mesh>
      </group>
    </group>
  );
}
