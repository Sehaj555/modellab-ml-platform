import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export const CuteLabDiorama = ({ onPlayTour }) => {
  const mountRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let width = mount.clientWidth || 1000;
    let height = mount.clientHeight || 650;

    // Scene
    const scene = new THREE.Scene();

    // Camera: Isometric perspective framed so the full ML diorama fits comfortably inside the viewport
    const camera = new THREE.PerspectiveCamera(26, width / height, 0.1, 1000);
    camera.position.set(13, 13.5, 21);
    camera.lookAt(1.2, 1.8, 0);

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    mount.appendChild(renderer.domElement);

    // --- Cool Scientific Studio Lighting (Blue / Indigo / Cyan) ---
    const ambientLight = new THREE.AmbientLight(0xf0f5ff, 1.9);
    scene.add(ambientLight);

    // Main Crisp Sunlight
    const keyLight = new THREE.DirectionalLight(0xfffbf5, 2.8);
    keyLight.position.set(19, 26, 15);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 60;
    keyLight.shadow.camera.left = -15;
    keyLight.shadow.camera.right = 15;
    keyLight.shadow.camera.top = 15;
    keyLight.shadow.camera.bottom = -15;
    keyLight.shadow.bias = -0.0008;
    scene.add(keyLight);

    // Blue Fill Light
    const blueFill = new THREE.DirectionalLight(0xc7d2fe, 1.3);
    blueFill.position.set(-12, 12, -10);
    scene.add(blueFill);

    // Cyan Neon Accent Light from Telemetry Strips
    const cyanLight = new THREE.PointLight(0x06b6d4, 3.8, 10);
    cyanLight.position.set(6.0, 3.2, 2.8);
    scene.add(cyanLight);

    // Emerald Green Point Light for "Growing / Better Results"
    const resultsLight = new THREE.PointLight(0x10b981, 3.0, 9);
    resultsLight.position.set(9.0, 3.5, 1.5);
    scene.add(resultsLight);

    // --- Materials (Cute Clay + Scientific Gloss Finish) ---
    const whiteClayMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.22,
      metalness: 0.02,
    });

    const softFloorMat = new THREE.ShadowMaterial({
      opacity: 0.12,
    });

    const indigoMat = new THREE.MeshStandardMaterial({
      color: 0x4f46e5,
      roughness: 0.25,
    });

    const purpleMat = new THREE.MeshStandardMaterial({
      color: 0x7c3aed,
      roughness: 0.25,
    });

    const cyanNeonMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x0891b2,
      emissiveIntensity: 0.85,
      roughness: 0.1,
    });

    const emeraldMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.75,
      roughness: 0.15,
    });

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.55,
      roughness: 0.2,
    });

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 0.88,
      opacity: 1,
      transparent: true,
      roughness: 0.12,
      ior: 1.5,
      thickness: 0.8,
    });

    const serverRackMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.18,
      metalness: 0.04,
    });

    // Floor Shadow Receiver Plane
    const floorGeo = new THREE.PlaneGeometry(60, 60);
    const floorMesh = new THREE.Mesh(floorGeo, softFloorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Main Diorama World Group (Sized and positioned to fill the space cleanly without clipping)
    const dioramaGroup = new THREE.Group();
    dioramaGroup.position.set(3.8, 0.05, -0.4);
    dioramaGroup.scale.setScalar(0.94);
    scene.add(dioramaGroup);

    // =========================================================================
    // 1. CUTE WHITE ML SERVER BOX (WITH MODELLAB LOGO ON TOP & TELEMETRY STRIPS)
    // =========================================================================
    const serverGroup = new THREE.Group();
    serverGroup.position.set(1.2, 2.5, 0);

    const createRoundedBox = (w, h, d, r) => {
      const shape = new THREE.Shape();
      const x = -w / 2;
      const y = -h / 2;
      shape.moveTo(x + r, y);
      shape.lineTo(x + w - r, y);
      shape.quadraticCurveTo(x + w, y, x + w, y + r);
      shape.lineTo(x + w, y + h - r);
      shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      shape.lineTo(x + r, y + h);
      shape.quadraticCurveTo(x, y + h, x, y + h - r);
      shape.lineTo(x, y + r);
      shape.quadraticCurveTo(x, y, x + r, y);

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: d,
        bevelEnabled: true,
        bevelSegments: 6,
        bevelSize: 0.22,
        bevelThickness: 0.22,
      });
      geo.center();
      return geo;
    };

    // Main rounded server block
    const serverGeo = createRoundedBox(4.2, 5.0, 3.6, 1.1);
    const serverMesh = new THREE.Mesh(serverGeo, serverRackMat);
    serverMesh.castShadow = true;
    serverMesh.receiveShadow = true;
    serverGroup.add(serverMesh);

    // --- MODELLAB LOGO MOUNTED ON THE SERVER BOX ---
    const logoCanvas = document.createElement('canvas');
    logoCanvas.width = 512;
    logoCanvas.height = 160;
    const lCtx = logoCanvas.getContext('2d');

    // Logo Plaque Background
    lCtx.fillStyle = '#FFFFFF';
    lCtx.beginPath();
    lCtx.roundRect(10, 10, 492, 140, 32);
    lCtx.fill();

    // Indigo Border
    lCtx.lineWidth = 6;
    lCtx.strokeStyle = '#4F46E5';
    lCtx.stroke();

    // Logo Icon Square
    const grad = lCtx.createLinearGradient(36, 36, 120, 120);
    grad.addColorStop(0, '#4F46E5');
    grad.addColorStop(1, '#2563EB');
    lCtx.fillStyle = grad;
    lCtx.beginPath();
    lCtx.roundRect(36, 36, 88, 88, 22);
    lCtx.fill();

    // Settling loss curve
    lCtx.beginPath();
    lCtx.strokeStyle = '#FFFFFF';
    lCtx.lineWidth = 7;
    lCtx.lineCap = 'round';
    lCtx.moveTo(52, 60);
    lCtx.bezierCurveTo(68, 60, 72, 96, 94, 96);
    lCtx.lineTo(110, 96);
    lCtx.stroke();

    // Cyan minimum dot
    lCtx.beginPath();
    lCtx.arc(94, 96, 8, 0, Math.PI * 2);
    lCtx.fillStyle = '#38BDF8';
    lCtx.fill();
    lCtx.lineWidth = 3;
    lCtx.strokeStyle = '#FFFFFF';
    lCtx.stroke();

    // Typography: "modellab"
    lCtx.font = 'bold 58px -apple-system, sans-serif';
    lCtx.fillStyle = '#1E1B4B';
    lCtx.fillText('modellab', 148, 98);

    const logoTexture = new THREE.CanvasTexture(logoCanvas);
    const logoSignMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 0.75),
      new THREE.MeshBasicMaterial({ map: logoTexture, transparent: true })
    );
    logoSignMesh.position.set(0, 1.6, 2.05);
    serverGroup.add(logoSignMesh);

    // Glowing LED Telemetry Strip Panels on front
    for (let l = 0; l < 4; l++) {
      const ledStripe = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.16, 0.12),
        l % 2 === 0 ? cyanNeonMat : indigoMat
      );
      ledStripe.position.set(-0.2, 0.5 - l * 0.7, 2.04);
      serverGroup.add(ledStripe);

      // Mini activity blinker
      const blinker = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), cyanNeonMat);
      blinker.position.set(1.4, 0.5 - l * 0.7, 2.05);
      serverGroup.add(blinker);
    }

    // Cooling Fan on the side (Purple rim with rotating white blades)
    const fanRim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.12, 16, 32), purpleMat);
    fanRim.position.set(2.35, 0.3, 0);
    fanRim.rotation.y = Math.PI / 2;
    serverGroup.add(fanRim);

    const fanBladesGroup = new THREE.Group();
    fanBladesGroup.position.set(2.35, 0.3, 0);
    fanBladesGroup.rotation.y = Math.PI / 2;
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.18, 0.04), whiteClayMat);
      blade.rotation.z = (b * Math.PI) / 2;
      fanBladesGroup.add(blade);
    }
    serverGroup.add(fanBladesGroup);

    dioramaGroup.add(serverGroup);

    // =========================================================================
    // 2. 3D NEURAL NETWORK ARCHITECTURE (Input, Hidden, Output nodes)
    // =========================================================================
    const neuralGroup = new THREE.Group();
    neuralGroup.position.set(-2.8, 2.7, 1.4);

    const layerCols = [
      { count: 3, x: -1.6, color: 0x38bdf8 }, // Input (Cyan)
      { count: 4, x: 0.0, color: 0x6366f1 },  // Hidden (Indigo)
      { count: 2, x: 1.6, color: 0x8b5cf6 },  // Output (Purple)
    ];

    const nodeMeshes = [];
    layerCols.forEach((col) => {
      for (let n = 0; n < col.count; n++) {
        const ny = (n - (col.count - 1) / 2) * 1.25;
        const nodeMat = new THREE.MeshStandardMaterial({
          color: col.color,
          emissive: col.color,
          emissiveIntensity: 0.6,
          roughness: 0.15,
        });
        const node = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 20), nodeMat);
        node.position.set(col.x, ny, 0);
        node.castShadow = true;
        neuralGroup.add(node);
        nodeMeshes.push({ mesh: node, baseY: ny, speed: 1.5 + n * 0.4 });
      }
    });

    // Synapses between layers
    for (let i = 0; i < 3; i++) {
      const y1 = (i - 1) * 1.25;
      for (let j = 0; j < 4; j++) {
        const y2 = (j - 1.5) * 1.25;
        const synGeo = new THREE.CylinderGeometry(0.022, 0.022, 1.65, 8);
        const synMat = new THREE.MeshStandardMaterial({
          color: 0xc7d2fe,
          transparent: true,
          opacity: 0.6,
          roughness: 0.2,
        });
        const syn = new THREE.Mesh(synGeo, synMat);
        syn.position.set(-0.8, (y1 + y2) / 2, 0);
        syn.rotation.z = Math.atan2(y2 - y1, 1.6);
        neuralGroup.add(syn);
      }
    }

    for (let j = 0; j < 4; j++) {
      const y1 = (j - 1.5) * 1.25;
      for (let k = 0; k < 2; k++) {
        const y2 = (k - 0.5) * 1.25;
        const synGeo = new THREE.CylinderGeometry(0.022, 0.022, 1.65, 8);
        const synMat = new THREE.MeshStandardMaterial({
          color: 0xc7d2fe,
          transparent: true,
          opacity: 0.6,
          roughness: 0.2,
        });
        const syn = new THREE.Mesh(synGeo, synMat);
        syn.position.set(0.8, (y1 + y2) / 2, 0);
        syn.rotation.z = Math.atan2(y2 - y1, 1.6);
        neuralGroup.add(syn);
      }
    }
    dioramaGroup.add(neuralGroup);

    // =========================================================================
    // 3. "AFTER THE BOX": GROWING RESULTS & BETTER PERFORMANCE!
    // (Ascending Accuracy Benchmark Bars, 3D Growth Curve & Upgraded Trophy)
    // =========================================================================
    const resultsGroup = new THREE.Group();
    // Positioned immediately to the right / after the server box!
    resultsGroup.position.set(4.4, 0, 1.0);

    // A. Ascending Accuracy Benchmark Growth Bars
    const growthBars = [
      { height: 1.6, color: 0x93c5fd, label: 'Run #1' },
      { height: 2.6, color: 0x6366f1, label: 'Run #2' },
      { height: 3.8, color: 0x2563eb, label: 'Best Model' },
    ];

    const growthMeshes = [];
    growthBars.forEach((gb, idx) => {
      const pGroup = new THREE.Group();
      pGroup.position.set(idx * 1.15, 0, 0);

      const pillarGeo = new THREE.CylinderGeometry(0.42, 0.45, gb.height, 24);
      const pillarMat = new THREE.MeshStandardMaterial({
        color: gb.color,
        roughness: 0.2,
        metalness: 0.06,
      });
      const pillar = new THREE.Mesh(pillarGeo, pillarMat);
      pillar.position.y = gb.height / 2;
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      pGroup.add(pillar);

      // Glowing Cap on Top (Cyan for lower runs, Glowing Emerald Green for Best Model!)
      const capMat = idx === 2 ? emeraldMat : cyanNeonMat;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.1, 24), capMat);
      cap.position.y = gb.height + 0.05;
      pGroup.add(cap);

      resultsGroup.add(pGroup);
      growthMeshes.push({ group: pGroup, baseH: gb.height, speed: 2.2 + idx * 0.4 });
    });

    // B. Upward Trending 3D Growth Trajectory Curve & Arrow (↗ "Better Results")
    const curvePoints = [];
    for (let c = 0; c <= 20; c++) {
      const u = c / 20;
      const cx = u * 2.3;
      const cy = 1.6 + Math.pow(u, 1.5) * 2.4;
      const cz = 0.3 - u * 0.2;
      curvePoints.push(new THREE.Vector3(cx, cy, cz));
    }
    const growthCurve = new THREE.CatmullRomCurve3(curvePoints);
    const tubeGeo = new THREE.TubeGeometry(growthCurve, 24, 0.065, 12, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.75,
      roughness: 0.1,
    });
    const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
    resultsGroup.add(tubeMesh);

    // Glowing 3D Arrow Cone pointing upward at the peak
    const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.55, 16), emeraldMat);
    arrowHead.position.set(2.3, 4.0, 0.1);
    arrowHead.rotation.z = -Math.PI / 4;
    resultsGroup.add(arrowHead);

    // C. The Finished Upgraded Checkpoint Output (Golden Star Trophy + Verified Ring)
    const trophyGroup = new THREE.Group();
    trophyGroup.position.set(2.3, 4.8, 0.1);

    const starMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), goldMat);
    starMesh.castShadow = true;
    trophyGroup.add(starMesh);

    const verifiedRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.035, 16, 32), emeraldMat);
    verifiedRing.rotation.x = Math.PI / 2.8;
    trophyGroup.add(verifiedRing);

    resultsGroup.add(trophyGroup);

    dioramaGroup.add(resultsGroup);

    // =========================================================================
    // 4. DATASET CORPUS CYLINDERS & FLOATING MODEL CHECKPOINT ARTIFACT
    // =========================================================================
    const datasetGroup = new THREE.Group();
    datasetGroup.position.set(-0.8, 0, 3.4);

    for (let d = 0; d < 3; d++) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.36, 32), whiteClayMat);
      disc.position.y = 0.2 + d * 0.44;
      disc.castShadow = true;
      datasetGroup.add(disc);

      const dRing = new THREE.Mesh(new THREE.TorusGeometry(1.01, 0.025, 12, 32), cyanNeonMat);
      dRing.position.y = 0.2 + d * 0.44;
      dRing.rotation.x = Math.PI / 2;
      datasetGroup.add(dRing);
    }
    dioramaGroup.add(datasetGroup);

    // Floating Glass Checkpoint Cube with Inner Rotating Core
    const checkpointGroup = new THREE.Group();
    checkpointGroup.position.set(-0.2, 4.8, 2.0);

    const glassCube = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), glassMat);
    glassCube.castShadow = true;
    checkpointGroup.add(glassCube);

    const innerCoreMat = new THREE.MeshStandardMaterial({
      color: 0x4f46e5,
      emissive: 0x2563eb,
      emissiveIntensity: 0.9,
      wireframe: true,
    });
    const innerCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.52, 0), innerCoreMat);
    checkpointGroup.add(innerCore);

    const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.035, 16, 48), cyanNeonMat);
    orbitRing.rotation.x = Math.PI / 3;
    checkpointGroup.add(orbitRing);

    dioramaGroup.add(checkpointGroup);

    // Mouse movement parallax
    let targetRotY = 0;
    let targetRotX = 0;
    const handleMouseMove = (e) => {
      const mx = (e.clientX / window.innerWidth) * 2 - 1;
      const my = (e.clientY / window.innerHeight) * 2 - 1;
      targetRotY = mx * 0.12;
      targetRotX = my * 0.06;
    };
    window.addEventListener('mousemove', handleMouseMove);

    // Animation Loop
    let animId;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const time = clock.getElapsedTime();

      // Spin server cooling fan
      fanBladesGroup.rotation.z += delta * 6.0;

      // Pulse neural nodes
      nodeMeshes.forEach((n) => {
        n.mesh.position.y = n.baseY + Math.sin(time * n.speed) * 0.08;
      });

      // Growth Benchmark Bars gentle telemetry pulse
      growthMeshes.forEach((gm) => {
        const scaleY = 1 + Math.sin(time * gm.speed) * 0.04;
        gm.group.scale.y = scaleY;
      });

      // Floating Golden Star Trophy spinning & bobbing
      starMesh.rotation.y += delta * 1.5;
      starMesh.rotation.x += delta * 0.8;
      verifiedRing.rotation.z += delta * 1.8;
      trophyGroup.position.y = 4.8 + Math.sin(time * 2.4) * 0.15;

      // Rotate floating checkpoint core and orbit ring
      innerCore.rotation.x += delta * 0.8;
      innerCore.rotation.y += delta * 1.2;
      orbitRing.rotation.z += delta * 1.5;
      checkpointGroup.position.y = 4.8 + Math.sin(time * 2.0) * 0.2;

      // Cyan & Emerald light pulses
      cyanLight.intensity = 3.6 + Math.sin(time * 3.0) * 0.7;
      resultsLight.intensity = 2.8 + Math.cos(time * 2.6) * 0.6;

      // Smooth mouse parallax lerp
      dioramaGroup.rotation.y += (targetRotY - dioramaGroup.rotation.y) * 0.04;
      dioramaGroup.rotation.x += (targetRotX - dioramaGroup.rotation.x) * 0.04;

      renderer.render(scene, camera);
    };

    animate();

    // Dynamic Responsive Layout Handler
    const handleResize = () => {
      if (!mount) return;
      width = mount.clientWidth || window.innerWidth;
      height = mount.clientHeight || window.innerHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);

      // Responsive scaling and positioning: keeps it prominent and beautiful without overflowing screen borders
      const factor = Math.min(1.0, Math.max(0.70, width / 1520));
      dioramaGroup.scale.setScalar(0.94 * factor);
      dioramaGroup.position.set(3.8 * factor, 0.05, -0.4);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animId);
      if (mount && renderer.domElement) {
        mount.removeChild(renderer.domElement);
      }
      renderer.dispose();
      logoTexture.dispose();
    };
  }, []);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        pointerEvents: 'auto',
      }}
    >
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />

      {/* Floating 30s Platform Tour Pill button */}
      <button
        type="button"
        onClick={onPlayTour}
        style={{
          position: 'absolute',
          bottom: 28,
          right: 'clamp(20px, 6vw, 80px)',
          backgroundColor: '#FFFFFF',
          border: '1px solid rgba(199, 210, 254, 0.8)',
          boxShadow: '0 10px 30px rgba(37, 99, 235, 0.12)',
          borderRadius: '9999px',
          padding: '11px 22px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          cursor: 'pointer',
          fontSize: '0.86rem',
          fontWeight: 700,
          color: '#1E1B4B',
          transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
          zIndex: 10,
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'translateY(-2px) scale(1.02)';
          e.currentTarget.style.boxShadow = '0 14px 34px rgba(79, 70, 229, 0.25)';
          e.currentTarget.style.borderColor = '#6366F1';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'none';
          e.currentTarget.style.boxShadow = '0 10px 30px rgba(37, 99, 235, 0.12)';
          e.currentTarget.style.borderColor = 'rgba(199, 210, 254, 0.8)';
        }}
      >
        <span
          style={{
            width: 24,
            height: 24,
            borderRadius: '50%',
            backgroundColor: '#4F46E5',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '11px',
            boxShadow: '0 2px 8px rgba(79, 70, 229, 0.35)',
          }}
        >
          ▶
        </span>
        <span>Watch 30s Platform Tour</span>
      </button>
    </div>
  );
};