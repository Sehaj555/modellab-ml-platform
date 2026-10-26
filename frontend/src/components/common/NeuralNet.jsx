import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Harmonious Quantum Orbital Core.
 * A balanced blend of elegant fine stardust and crisp, clean solid orbital lines.
 * Features 3 solid, refined gyroscopic rings, a clean geometric core, and delicate,
 * luminous stardust in balanced shades of indigo, cobalt blue, and royal violet.
 */
export const NeuralNet = ({ height = 440 }) => {
  const ref = useRef(null);
  const fill = height === 'fill';

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const getH = () => (fill ? Math.max(el.clientHeight, 200) : height);

    // Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 100);
    camera.position.set(0, 0, 8.2);

    // Root world group for smooth mouse parallax
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    // Soft-edged glowing stardust texture
    const makeStardustTexture = () => {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      const ctx = c.getContext('2d');
      const gr = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255, 255, 255, 1)');
      gr.addColorStop(0.25, 'rgba(199, 210, 254, 0.95)');
      gr.addColorStop(0.55, 'rgba(129, 140, 248, 0.5)');
      gr.addColorStop(0.85, 'rgba(99, 102, 241, 0.15)');
      gr.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(32, 32, 31, 0, Math.PI * 2);
      ctx.fill();
      const tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    };
    const stardustTex = makeStardustTexture();

    // ----------------------------------------------------
    // 1. Clean, Elegant Geometric Core
    // ----------------------------------------------------
    const coreGroup = new THREE.Group();
    worldGroup.add(coreGroup);

    // Clean single icosahedron geodesic frame
    const cageGeo = new THREE.IcosahedronGeometry(1.25, 1);
    const cageWire = new THREE.WireframeGeometry(cageGeo);
    const cageMat = new THREE.LineBasicMaterial({
      color: 0x4F46E5, // Clean Indigo
      transparent: true,
      opacity: 0.65,
    });
    const cageMesh = new THREE.LineSegments(cageWire, cageMat);
    coreGroup.add(cageMesh);

    // Inner glowing sphere
    const sphereGeo = new THREE.SphereGeometry(0.44, 32, 32);
    const sphereMat = new THREE.MeshBasicMaterial({
      color: 0x38BDF8, // Soft radiant cyan/sky
      transparent: true,
      opacity: 0.82,
    });
    const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
    coreGroup.add(sphereMesh);

    // Inner soft core pulse
    const innerDotGeo = new THREE.SphereGeometry(0.2, 16, 16);
    const innerDotMat = new THREE.MeshBasicMaterial({
      color: 0x818CF8,
    });
    const innerDotMesh = new THREE.Mesh(innerDotGeo, innerDotMat);
    coreGroup.add(innerDotMesh);

    // ----------------------------------------------------
    // 2. Solid, Refined Gyroscopic Orbital Rings (Clean Lines)
    // ----------------------------------------------------
    const ringsGroup = new THREE.Group();
    worldGroup.add(ringsGroup);

    const ringDefinitions = [
      {
        radius: 2.1,
        tube: 0.02, // Crisp, solid line weight
        color: 0x4F46E5, // Royal Indigo
        nodeColor: 0x38BDF8,
        speed: 0.42,
        tiltX: 0.78,
        tiltY: 0.22,
      },
      {
        radius: 2.58,
        tube: 0.018,
        color: 0x2563EB, // Cobalt Blue
        nodeColor: 0x818CF8,
        speed: -0.34,
        tiltX: -0.68,
        tiltY: 0.88,
      },
      {
        radius: 3.02,
        tube: 0.016,
        color: 0x7C3AED, // Royal Violet
        nodeColor: 0x0EA5E9,
        speed: 0.28,
        tiltX: 1.12,
        tiltY: -0.42,
      },
    ];

    const rings = ringDefinitions.map((d) => {
      const g = new THREE.TorusGeometry(d.radius, d.tube, 16, 120);
      const m = new THREE.MeshBasicMaterial({
        color: d.color,
        transparent: true,
        opacity: 0.78, // Solid and clear, not washed out
      });
      const mesh = new THREE.Mesh(g, m);
      mesh.rotation.x = d.tiltX;
      mesh.rotation.y = d.tiltY;
      ringsGroup.add(mesh);

      // Smooth orbital beacon bead along the ring
      const beadGeo = new THREE.SphereGeometry(0.09, 16, 16);
      const beadMat = new THREE.MeshBasicMaterial({
        color: d.nodeColor,
      });
      const bead = new THREE.Mesh(beadGeo, beadMat);
      ringsGroup.add(bead);

      return {
        mesh,
        bead,
        radius: d.radius,
        speed: d.speed,
        angle: Math.random() * Math.PI * 2,
      };
    });

    // ----------------------------------------------------
    // 3. Delicate, Luminous Stardust Nebula (Refined & Airy)
    // ----------------------------------------------------
    const PARTICLE_COUNT = 650; // Clean, breathable density
    const posArray = new Float32Array(PARTICLE_COUNT * 3);
    const colArray = new Float32Array(PARTICLE_COUNT * 3);
    const particleData = [];

    // Refined scientific palette (deep enough to be clear, light enough to be luminous)
    const refinedPalette = [
      new THREE.Color('#38BDF8'), // Crisp Cyan
      new THREE.Color('#4F46E5'), // Indigo
      new THREE.Color('#2563EB'), // Cobalt Blue
      new THREE.Color('#7C3AED'), // Royal Violet
      new THREE.Color('#6366F1'), // Electric Indigo
      new THREE.Color('#818CF8'), // Soft Lavender-Blue
      new THREE.Color('#0EA5E9'), // Sky Blue
    ];

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const radius = 1.35 + Math.pow(Math.random(), 0.65) * 3.1;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);

      const x = radius * Math.sin(phi) * Math.cos(theta);
      const y = radius * Math.sin(phi) * Math.sin(theta) * 0.72;
      const z = radius * Math.cos(phi);

      posArray[i * 3] = x;
      posArray[i * 3 + 1] = y;
      posArray[i * 3 + 2] = z;

      const c = refinedPalette[Math.floor(Math.random() * refinedPalette.length)];
      colArray[i * 3] = c.r;
      colArray[i * 3 + 1] = c.g;
      colArray[i * 3 + 2] = c.b;

      particleData.push({
        radius,
        theta,
        phi,
        speed: (0.15 + Math.random() * 0.28) * (Math.random() > 0.5 ? 1 : -1),
        freq: 0.9 + Math.random() * 1.5,
        offset: Math.random() * Math.PI * 2,
      });
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(colArray, 3));

    const particleMat = new THREE.PointsMaterial({
      size: 0.21, // Delicate, elegant stardust size (NOT chunky blobs)
      map: stardustTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    worldGroup.add(particles);

    // ----------------------------------------------------
    // Resize & Mouse Tracking
    // ----------------------------------------------------
    const updateSize = () => {
      const w = el.clientWidth;
      const h = getH();
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    updateSize();
    window.addEventListener('resize', updateSize);

    const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
    const onPointerMove = (e) => {
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      mouse.targetX = (e.clientX - cx) / (window.innerWidth * 0.5);
      mouse.targetY = (e.clientY - cy) / (window.innerHeight * 0.5);
    };
    if (!reduce) window.addEventListener('pointermove', onPointerMove);

    // ----------------------------------------------------
    // Animation Loop
    // ----------------------------------------------------
    let raf;
    let time = 0;
    let lastTime = performance.now();

    const animate = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      time += dt;

      // Smooth mouse parallax
      mouse.x += (mouse.targetX - mouse.x) * 0.05;
      mouse.y += (mouse.targetY - mouse.y) * 0.05;

      worldGroup.rotation.y = mouse.x * 0.55 + Math.sin(time * 0.22) * 0.1;
      worldGroup.rotation.x = -mouse.y * 0.4 + Math.cos(time * 0.25) * 0.08;

      // 1. Rotate Clean Core
      cageMesh.rotation.x += dt * 0.28;
      cageMesh.rotation.y += dt * 0.38;

      const pulse = 1 + Math.sin(time * 2.2) * 0.06;
      sphereMesh.scale.set(pulse, pulse, pulse);
      innerDotMesh.scale.set(pulse * 1.1, pulse * 1.1, pulse * 1.1);

      // 2. Rotate Solid Rings and Move Traveling Beacons
      rings.forEach((r) => {
        r.angle += dt * r.speed;
        r.mesh.rotation.z += dt * (r.speed * 0.35);

        const cosA = Math.cos(r.angle);
        const sinA = Math.sin(r.angle);

        const v = new THREE.Vector3(r.radius * cosA, r.radius * sinA, 0);
        v.applyEuler(r.mesh.rotation);
        r.bead.position.copy(v);
      });

      // 3. Animate Delicate Stardust
      const positions = particleGeo.attributes.position.array;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const p = particleData[i];
        p.theta += dt * p.speed;

        const breathe = Math.sin(time * p.freq + p.offset) * 0.1;
        const curR = p.radius + breathe;

        positions[i * 3] = curR * Math.sin(p.phi) * Math.cos(p.theta);
        positions[i * 3 + 1] = curR * Math.sin(p.phi) * Math.sin(p.theta) * 0.74;
        positions[i * 3 + 2] = curR * Math.cos(p.phi);
      }
      particleGeo.attributes.position.needsUpdate = true;

      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };

    if (reduce) {
      renderer.render(scene, camera);
    } else {
      raf = requestAnimationFrame(animate);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', updateSize);
      window.removeEventListener('pointermove', onPointerMove);

      cageGeo.dispose();
      cageWire.dispose();
      cageMat.dispose();
      sphereGeo.dispose();
      sphereMat.dispose();
      innerDotGeo.dispose();
      innerDotMat.dispose();

      rings.forEach((r) => {
        r.mesh.geometry.dispose();
        r.mesh.material.dispose();
        r.bead.geometry.dispose();
        r.bead.material.dispose();
      });

      particleGeo.dispose();
      particleMat.dispose();
      stardustTex.dispose();

      renderer.dispose();
      if (renderer.domElement.parentNode === el) {
        el.removeChild(renderer.domElement);
      }
    };
  }, [height, fill]);

  return (
    <div
      ref={ref}
      style={{
        width: '100%',
        height: fill ? '100%' : height,
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
      aria-hidden="true"
    />
  );
};
