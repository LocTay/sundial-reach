// Handcrafted 3D architectural monuments for all 7 districts, 5 interactive Solar Relays + Citadel beams, and 6 Lookout Cairns.

import * as THREE from 'three';
import { sampleContinentalHeight } from './terrain-erosion.js';
import { LANDMARK_DISTRICTS } from './world-config.js';

function enableShadows(root) {
  root.traverse((obj) => {
    if (obj.isMesh) {
      if (!obj.userData.noShadow) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    }
  });
}

export function buildAllMonumentDistricts(scene, pbr) {
  const worldGroup = new THREE.Group();
  worldGroup.name = 'MonumentDistricts3D';

  // Shared bump-mapped PBR architectural materials (sun-warmed Mediterranean limestone & Roman terracotta ochre)
  const matStone = new THREE.MeshStandardMaterial({
    color: 0xecdfc8,
    map: pbr.masonry.map,
    bumpMap: pbr.masonry.bumpMap,
    bumpScale: 0.55,
    roughness: 0.78,
    metalness: 0.04,
  });

  const matWarmPlaster = new THREE.MeshStandardMaterial({
    color: 0xf8efe0,
    bumpMap: pbr.masonry.bumpMap,
    bumpScale: 0.22,
    roughness: 0.82,
    metalness: 0.02,
  });

  const matRedSandstone = new THREE.MeshStandardMaterial({
    color: 0xd99e74,
    map: pbr.masonry.map,
    bumpMap: pbr.masonry.bumpMap,
    bumpScale: 0.65,
    roughness: 0.76,
    metalness: 0.04,
  });

  const matMarble = new THREE.MeshStandardMaterial({
    color: 0xf6f3ea,
    map: pbr.masonry.map,
    bumpMap: pbr.masonry.bumpMap,
    bumpScale: 0.35,
    roughness: 0.48,
    metalness: 0.08,
    envMap: pbr.envMap,
    envMapIntensity: 0.45,
  });

  const matTerracotta = new THREE.MeshStandardMaterial({
    color: 0xd86544,
    map: pbr.roof.map,
    bumpMap: pbr.roof.bumpMap,
    bumpScale: 1.05,
    roughness: 0.66,
    metalness: 0.05,
  });

  const matTimber = new THREE.MeshStandardMaterial({
    color: 0x7c5130,
    map: pbr.timber.map,
    bumpMap: pbr.timber.bumpMap,
    bumpScale: 0.75,
    roughness: 0.78,
    metalness: 0.04,
  });

  const matCopper = new THREE.MeshStandardMaterial({
    color: 0x4ca68d,
    roughness: 0.36,
    metalness: 0.72,
    envMap: pbr.envMap,
    envMapIntensity: 0.95,
  });

  const matGold = new THREE.MeshStandardMaterial({
    color: 0xf4be52,
    roughness: 0.24,
    metalness: 0.86,
    envMap: pbr.envMap,
    envMapIntensity: 1.25,
  });

  const matCrimson = new THREE.MeshStandardMaterial({
    color: 0xc93b2e,
    roughness: 0.62,
    metalness: 0.06,
  });

  const matSailCloth = new THREE.MeshStandardMaterial({
    color: 0xfbf2dc,
    map: pbr.sail.map,
    bumpMap: pbr.sail.bumpMap,
    bumpScale: 0.3,
    roughness: 0.74,
    side: THREE.DoubleSide,
  });

  const matWindowGlow = new THREE.MeshBasicMaterial({ color: 0xffd27d });
  const matFireGlow = new THREE.MeshBasicMaterial({ color: 0xffaa3b });
  const matCyanCrystal = new THREE.MeshBasicMaterial({ color: 0x66f7e2 });

  const animated = {
    armillaryRings: [],
    windmillRotors: [],
    lighthouseHead: null,
    citadelBeam: null,
    citadelPointer: null,
    observatoryDome: null,
    sanctumPrism: null,
    relayNodes: [],
    cairnNodes: [],
    lanternGarlands: [],
    waterfalls: [],
  };

  // Custom GLSL Flowing Animated Waterfall Shader + Billowing Soft Mist Cloud Texture (zero hard rectangular edges!)
  const waterfallUniforms = { uTime: { value: 0 } };
  const matWaterfall = new THREE.ShaderMaterial({
    uniforms: waterfallUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float flutter = sin(uv.y * 14.0 + uTime * 7.5 + uv.x * 6.0) * 0.24 * (1.0 - uv.y);
        p.z += flutter;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      void main() {
        // Multi-speed vertical cascading ribbons
        float s1 = n2(vec2(vUv.x * 9.0, vUv.y * 5.0 + uTime * 2.4));
        float s2 = n2(vec2(vUv.x * 19.0 + 3.1, vUv.y * 11.0 + uTime * 4.2));
        float streaks = s1 * 0.58 + s2 * 0.42;

        // Organic wispy horizontal & vertical silhouette taper (ZERO rigid paper-strip edges!)
        float centerDist = abs(vUv.x - 0.5) * 2.0;
        float edgeMask = 1.0 - smoothstep(0.28, 0.96, centerDist + (s2 - 0.5) * 0.28);
        float topLip = 1.0 - smoothstep(0.92, 1.0, vUv.y);
        float splashFade = smoothstep(0.0, 0.14, vUv.y);

        vec3 aquaCore = vec3(0.26, 0.84, 0.90);
        vec3 mistWhite = vec3(0.96, 1.0, 1.0);
        float foam = smoothstep(0.32, 0.78, streaks) + (1.0 - smoothstep(0.0, 0.25, vUv.y)) * 0.45 + smoothstep(0.84, 0.98, vUv.y) * 0.35;
        vec3 col = mix(aquaCore, mistWhite, clamp(foam, 0.0, 1.0));

        float alpha = edgeMask * topLip * (0.28 + 0.72 * splashFade) * (0.48 + 0.44 * clamp(foam, 0.0, 1.0));
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.88));
      }
    `,
  });

  // Soft billowing radial splash-mist cloud texture
  const mistCanvas = document.createElement('canvas');
  mistCanvas.width = 64;
  mistCanvas.height = 64;
  const mCtx = mistCanvas.getContext('2d');
  const mGrad = mCtx.createRadialGradient(32, 32, 4, 32, 32, 31);
  mGrad.addColorStop(0, 'rgba(246, 253, 255, 0.78)');
  mGrad.addColorStop(0.48, 'rgba(182, 245, 250, 0.36)');
  mGrad.addColorStop(1, 'rgba(160, 238, 246, 0.0)');
  mCtx.fillStyle = mGrad;
  mCtx.fillRect(0, 0, 64, 64);
  const softMistTex = new THREE.CanvasTexture(mistCanvas);
  const matMistSprite = new THREE.SpriteMaterial({
    map: softMistTex,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });

  // Procedural radial soft golden lantern halo & foamy sea-ring alpha textures (zero external files)
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 64;
  haloCanvas.height = 64;
  const hCtx = haloCanvas.getContext('2d');
  const hGrad = hCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  hGrad.addColorStop(0, 'rgba(255, 234, 160, 0.82)');
  hGrad.addColorStop(0.32, 'rgba(255, 186, 78, 0.34)');
  hGrad.addColorStop(1, 'rgba(255, 155, 40, 0.0)');
  hCtx.fillStyle = hGrad;
  hCtx.fillRect(0, 0, 64, 64);
  const lanternHaloTex = new THREE.CanvasTexture(haloCanvas);
  const matLanternHalo = new THREE.SpriteMaterial({
    map: lanternHaloTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const foamCanvas = document.createElement('canvas');
  foamCanvas.width = 128;
  foamCanvas.height = 128;
  const fCtx = foamCanvas.getContext('2d');
  const fGrad = fCtx.createRadialGradient(64, 64, 24, 64, 64, 62);
  fGrad.addColorStop(0, 'rgba(255, 255, 255, 0.0)');
  fGrad.addColorStop(0.42, 'rgba(240, 253, 255, 0.72)');
  fGrad.addColorStop(0.68, 'rgba(130, 242, 242, 0.40)');
  fGrad.addColorStop(1, 'rgba(120, 235, 240, 0.0)');
  fCtx.fillStyle = fGrad;
  fCtx.fillRect(0, 0, 128, 128);
  const softFoamTex = new THREE.CanvasTexture(foamCanvas);
  const matSoftSeaFoam = new THREE.MeshBasicMaterial({
    map: softFoamTex,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  function createCliffWaterfall(width, height) {
    const wf = new THREE.Group();
    const sheetGeo = new THREE.PlaneGeometry(width * 1.45, height, 8, 16);
    const sp = sheetGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const v = (sp.getY(i) + height * 0.5) / height; // 0 bottom, 1 top
      const xFrac = sp.getX(i) / (width * 0.725);
      // Graceful parabolic waterfall spill arcing outward + widening naturally near the river splash pool!
      const widen = 1.0 + (1.0 - v) * 0.36;
      sp.setX(i, sp.getX(i) * widen);
      const arcOut = Math.sin((1 - v) * Math.PI * 0.52) * 4.4 - xFrac * xFrac * 0.45;
      sp.setZ(i, arcOut);
    }
    sheetGeo.computeVertexNormals();
    const sheet = new THREE.Mesh(sheetGeo, matWaterfall);
    sheet.userData.noShadow = true;
    sheet.position.y = height * 0.5;
    wf.add(sheet);

    // Billowing multi-puff splash mist clouds hovering softly over the canyon plunge pool!
    const mistPuffs = [];
    for (let m = 0; m < 5; m++) {
      const spMist = new THREE.Sprite(matMistSprite);
      const bx = (m - 2) * (width * 0.44);
      const by = 1.8 + (m % 2) * 1.4;
      const bz = 4.2 + (m % 3) * 0.7;
      const sc = 4.8 + (m % 2) * 2.2;
      spMist.position.set(bx, by, bz);
      spMist.scale.set(sc, sc * 0.72, 1);
      wf.add(spMist);
      mistPuffs.push({ sprite: spMist, baseY: by, baseScale: sc, phase: m * 1.3 + width });
    }

    // Carved ancient stone aqueduct spillway culvert framing the waterfall's top lip!
    const spillway = new THREE.Mesh(new THREE.BoxGeometry(width + 2.4, 2.2, 4.6), matRedSandstone);
    spillway.position.set(0, height + 0.3, -1.6);
    const lipArch = new THREE.Mesh(new THREE.BoxGeometry(width + 3.2, 0.85, 5.2), matStone);
    lipArch.position.set(0, height + 1.5, -1.5);
    wf.add(spillway, lipArch);

    animated.waterfalls.push({ mistPuffs, phase: width + height });
    return wf;
  }

  // Helper: Handcrafted Mediterranean Half-Timbered Harbor Villa (framed mullioned windows, wooden shutters & bougainvillea flower-boxes!)
  const matBougainvillea = new THREE.MeshStandardMaterial({ color: 0xe34c7d, roughness: 0.72, emissive: new THREE.Color(0x3a0c1c), emissiveIntensity: 0.22 });
  const matVineLeaf = new THREE.MeshStandardMaterial({ color: 0x3f8034, roughness: 0.80 });

  function createHarborVilla(w, h, d, roofOverhang = 0.85, accentColor = 0xc93b2e) {
    const villa = new THREE.Group();
    const groundH = h * 0.44;
    const upperH = h * 0.56;

    const base = new THREE.Mesh(new THREE.BoxGeometry(w, groundH, d), matStone);
    base.position.y = groundH * 0.5;
    villa.add(base);

    // Overhanging upper sun-warmed plaster story with timber framing & diagonal half-timber braces
    const uw = w + 0.62;
    const ud = d + 0.62;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(uw, upperH, ud), matWarmPlaster);
    upper.position.y = groundH + upperH * 0.5;
    villa.add(upper);

    const belt = new THREE.Mesh(new THREE.BoxGeometry(uw + 0.22, 0.34, ud + 0.22), matTimber);
    belt.position.y = groundH + 0.06;
    const eaveTrim = new THREE.Mesh(new THREE.BoxGeometry(uw + 0.34, 0.28, ud + 0.34), matTimber);
    eaveTrim.position.y = h - 0.08;
    villa.add(belt, eaveTrim);

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, upperH, 0.32), matTimber);
        post.position.set(sx * (uw * 0.5 - 0.1), groundH + upperH * 0.5, sz * (ud * 0.5 - 0.1));
        villa.add(post);
      }
    }

    const shutterMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.68 });

    // Detailed Framed Mullioned Mediterranean Windows + Colorful Shutters + Overflowing Bougainvillea Flower-Boxes!
    const winCols = Math.max(2, Math.round(w / 2.6));
    for (let c = 0; c < winCols; c++) {
      const wx = -uw * 0.32 + (winCols > 1 ? (c / (winCols - 1)) * (uw * 0.64) : 0);
      for (const sz of [-1, 1]) {
        const faceZ = sz * (ud * 0.5 + 0.04);
        const wy = groundH + upperH * 0.52;

        // Recessed dark timber window frame + horizontal & vertical mullions
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.44, 0.12), matTimber);
        frame.position.set(wx, wy, faceZ);
        const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.24), matWindowGlow);
        glass.userData.noShadow = true;
        glass.position.set(wx, wy, faceZ + sz * 0.068);
        if (sz < 0) glass.rotation.y = Math.PI;
        const mulV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.26, 0.08), matTimber);
        mulV.position.set(wx, wy, faceZ + sz * 0.065);
        const mulH = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.08, 0.08), matTimber);
        mulH.position.set(wx, wy + 0.08, faceZ + sz * 0.065);

        // Twin painted Mediterranean wooden shutters flanking each window
        const shutL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.38, 0.09), shutterMat);
        shutL.position.set(wx - 0.72, wy, faceZ + sz * 0.03);
        const shutR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.38, 0.09), shutterMat);
        shutR.position.set(wx + 0.72, wy, faceZ + sz * 0.03);

        // Terracotta window box overflowing with emerald leaves & vibrant magenta bougainvillea blossoms!
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.24, 0.36), matTerracotta);
        box.position.set(wx, wy - 0.80, faceZ + sz * 0.16);
        const bloomL = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), matBougainvillea);
        bloomL.position.set(wx - 0.32, wy - 0.62, faceZ + sz * 0.24);
        const bloomC = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0), matVineLeaf);
        bloomC.position.set(wx, wy - 0.64, faceZ + sz * 0.22);
        const bloomR = new THREE.Mesh(new THREE.IcosahedronGeometry(0.20, 0), matBougainvillea);
        bloomR.position.set(wx + 0.34, wy - 0.62, faceZ + sz * 0.24);

        villa.add(frame, glass, mulV, mulH, shutL, shutR, box, bloomL, bloomC, bloomR);
      }
    }

    // Also add framed side-wall windows along +X / -X faces so villas viewed obliquely look richly detailed!
    for (const sx of [-1, 1]) {
      const faceX = sx * (uw * 0.5 + 0.04);
      const wy = groundH + upperH * 0.52;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.44, 1.12), matTimber);
      frame.position.set(faceX, wy, 0);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.24), matWindowGlow);
      glass.userData.noShadow = true;
      glass.position.set(faceX + sx * 0.068, wy, 0);
      glass.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      const shutA = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.36, 0.32), shutterMat);
      shutA.position.set(faceX + sx * 0.03, wy, -0.72);
      const shutB = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.36, 0.32), shutterMat);
      shutB.position.set(faceX + sx * 0.03, wy, 0.72);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 1.24), matTerracotta);
      box.position.set(faceX + sx * 0.16, wy - 0.80, 0);
      const bloom = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0), matBougainvillea);
      bloom.position.set(faceX + sx * 0.24, wy - 0.62, 0);
      villa.add(frame, glass, shutA, shutB, box, bloom);
    }

    // Pitched 4-sided terracotta hip roof + stone chimney
    const roofH = Math.min(w, d) * 0.44 + 1.15;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.hypot(uw + roofOverhang, ud + roofOverhang) * 0.52, roofH, 4),
      matTerracotta
    );
    roof.rotation.y = Math.PI / 4;
    roof.scale.set((uw + roofOverhang) / Math.max(uw, ud), 1, (ud + roofOverhang) / Math.max(uw, ud));
    roof.position.y = h + roofH * 0.48;
    villa.add(roof);

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.78, roofH * 0.85, 0.78), matStone);
    chimney.position.set(w * 0.24, h + roofH * 0.55, -d * 0.18);
    villa.add(chimney);

    // Timber doorway + striped Mediterranean awning
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.35, groundH * 0.70, 0.24), matTimber);
    door.position.set(0, groundH * 0.35, d * 0.5 + 0.04);
    villa.add(door);

    for (let s = 0; s < 5; s++) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.14, 1.35),
        s % 2 === 0 ? shutterMat : matWarmPlaster
      );
      strip.position.set(-1.12 + s * 0.56, groundH * 0.78, d * 0.5 + 0.60);
      strip.rotation.x = 0.28;
      villa.add(strip);
    }

    return villa;
  }

  // Helper: Colorful Striped Market Stall
  function createMarketStall(stripeHex) {
    const stall = new THREE.Group();
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.05, 1.7), matTimber);
    counter.position.y = 0.52;
    stall.add(counter);

    for (const sx of [-1.5, 1.5]) {
      for (const sz of [-0.7, 0.7]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.7, 6), matTimber);
        pole.position.set(sx, 1.35, sz);
        stall.add(pole);
      }
    }

    const canopy = new THREE.Group();
    canopy.position.y = 2.72;
    canopy.rotation.x = 0.18;
    const stripeMat = new THREE.MeshStandardMaterial({ color: stripeHex, roughness: 0.68 });
    for (let i = 0; i < 5; i++) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.74, 0.12, 2.35),
        i % 2 === 0 ? stripeMat : matWarmPlaster
      );
      strip.position.x = -1.48 + i * 0.74;
      canopy.add(strip);
    }
    stall.add(canopy);

    // Spice bowls & crates
    for (let b = -1; b <= 1; b++) {
      const basket = new THREE.Mesh(
        new THREE.CylinderGeometry(0.34, 0.26, 0.35, 8),
        b === 0 ? matGold : stripeMat
      );
      basket.position.set(b * 0.95, 1.22, 0.1);
      stall.add(basket);
    }
    return stall;
  }

  // ---------------------------------------------------------------------------
  // 1. GREAT SUNDIAL CITADEL (0, -15) — Central Golden Acropolis & Armillary Spire
  // ---------------------------------------------------------------------------
  {
    const cx = 0;
    const cz = -15;
    const cy = sampleContinentalHeight(cx, cz);
    const citadel = new THREE.Group();
    citadel.position.set(cx, cy - 0.5, cz);

    // 3-tier octagonal acropolis plinth
    const tiers = [
      { r: 24.5, h: 3.4, y: 1.7, mat: matStone },
      { r: 19.0, h: 3.0, y: 4.9, mat: matMarble },
      { r: 13.5, h: 2.8, y: 7.8, mat: matStone },
    ];
    for (const t of tiers) {
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(t.r * 0.96, t.r, t.h, 8), t.mat);
      plinth.position.y = t.y;
      citadel.add(plinth);

      const trim = new THREE.Mesh(new THREE.CylinderGeometry(t.r * 0.98, t.r * 0.98, 0.36, 8), matGold);
      trim.position.y = t.y + t.h * 0.5;
      citadel.add(trim);
    }

    // Grand southern ceremonial staircase + burning bronze braziers
    for (let s = 0; s < 10; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.95, 2.2), matMarble);
      step.position.set(0, 0.5 + s * 0.88, 24.5 - s * 1.15);
      citadel.add(step);
    }
    for (const sx of [-5.2, 5.2]) {
      for (const [sy, sz] of [[3.5, 21.5], [9.4, 13.5]]) {
        const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 1.8, 8), matStone);
        pedestal.position.set(sx, sy + 0.9, sz);
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.45, 0.65, 10), matGold);
        bowl.position.set(sx, sy + 2.0, sz);
        const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 1), matFireGlow);
        flame.userData.noShadow = true;
        flame.position.set(sx, sy + 2.55, sz);
        citadel.add(pedestal, bowl, flame);
      }
    }

    // Outer ring of 12 classical fluted marble columns & 4 corner domed pavilions
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      if (Math.abs(Math.sin(ang) - 1) < 0.08 && Math.abs(Math.cos(ang)) < 0.25) continue; // leave south stairs clear
      const px = Math.cos(ang) * 16.4;
      const pz = Math.sin(ang) * 16.4;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.74, 7.6, 10), matMarble);
      col.position.set(px, 6.4 + 3.8, pz);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.55, 1.75), matGold);
      cap.position.set(px, 6.4 + 7.75, pz);
      citadel.add(col, cap);
    }

    for (let k = 0; k < 4; k++) {
      const ang = Math.PI * 0.25 + k * (Math.PI * 0.5);
      const px = Math.cos(ang) * 17.5;
      const pz = Math.sin(ang) * 17.5;
      const pav = new THREE.Group();
      pav.position.set(px, 6.4, pz);
      for (const ox of [-1.5, 1.5]) {
        for (const oz of [-1.5, 1.5]) {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 4.8, 8), matStone);
          p.position.set(ox, 2.4, oz);
          pav.add(p);
        }
      }
      const dome = new THREE.Mesh(new THREE.SphereGeometry(2.55, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), matTerracotta);
      dome.position.y = 4.8;
      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.3, 6), matGold);
      finial.position.y = 7.65;
      pav.add(dome, finial);
      citadel.add(pav);
    }

    // Soaring central Sundial Gnomon Spire + 4 flying buttresses + golden ribs
    const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 5.8, 9.5, 8), matMarble);
    spireBase.position.y = 13.8;
    citadel.add(spireBase);

    const spireShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 4.1, 29.0, 8), matMarble);
    spireShaft.position.y = 32.5;
    citadel.add(spireShaft);

    for (let b = 0; b < 4; b++) {
      const ang = (b * Math.PI) / 2;
      const buttress = new THREE.Mesh(new THREE.BoxGeometry(1.25, 14.5, 5.5), matStone);
      buttress.position.set(Math.cos(ang) * 6.4, 15.2, Math.sin(ang) * 6.4);
      buttress.rotation.y = -ang + Math.PI * 0.5;
      buttress.rotation.x = 0.36;
      citadel.add(buttress);

      const goldRib = new THREE.Mesh(new THREE.BoxGeometry(0.38, 28.5, 0.85), matGold);
      goldRib.position.set(Math.cos(ang) * 2.55, 32.2, Math.sin(ang) * 2.55);
      goldRib.rotation.y = -ang + Math.PI * 0.5;
      citadel.add(goldRib);
    }

    const spireTip = new THREE.Mesh(new THREE.ConeGeometry(1.85, 6.5, 8), matGold);
    spireTip.position.y = 50.0;
    citadel.add(spireTip);

    // 3 Giant Rotating Gilded Armillary Rings + Sun Core + Radiant Golden Volumetric Solar Corona!
    const armillaryPivot = new THREE.Vector3(0, 42.5, 0);
    const sunCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(2.4, 1),
      new THREE.MeshBasicMaterial({ color: 0xfff0b2 })
    );
    sunCore.userData.noShadow = true;
    sunCore.position.copy(armillaryPivot);
    const solarCorona = new THREE.Sprite(matLanternHalo);
    solarCorona.position.copy(armillaryPivot);
    solarCorona.scale.set(34, 34, 1);
    citadel.add(sunCore, solarCorona);

    const ringRadii = [10.8, 8.3, 5.9];
    ringRadii.forEach((rad, idx) => {
      const ringGroup = new THREE.Group();
      ringGroup.position.copy(armillaryPivot);
      const torus = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.38 - idx * 0.05, 10, 44), matGold);
      ringGroup.add(torus);
      for (let n = 0; n < 4; n++) {
        const na = (n * Math.PI) / 2;
        const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), matFireGlow);
        jewel.userData.noShadow = true;
        jewel.position.set(Math.cos(na) * rad, Math.sin(na) * rad, 0);
        ringGroup.add(jewel);
      }
      citadel.add(ringGroup);
      animated.armillaryRings.push(ringGroup);
    });

    // Vertical Golden Citadel Awakening Beam
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xffe38e,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const citadelBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 2.2, 130, 12, 1, true), beamMat);
    citadelBeam.userData.noShadow = true;
    citadelBeam.position.set(0, 106, 0);
    citadel.add(citadelBeam);
    animated.citadelBeam = citadelBeam;

    // Monumental Rotating Gilded Sundial Gnomon Shadow-Pointer Fin (rotates live with Shadow-Tide angle!)
    const pointerGroup = new THREE.Group();
    pointerGroup.position.set(0, 10.6, 0);
    const dialRing = new THREE.Mesh(new THREE.TorusGeometry(14.8, 0.35, 8, 40), matGold);
    dialRing.rotation.x = Math.PI / 2;
    const gnomonBlade = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.2, 18.5), matGold);
    gnomonBlade.position.set(0, 0.8, 12.5);
    const tipCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.45, 0), matCyanCrystal);
    tipCrystal.userData.noShadow = true;
    tipCrystal.position.set(0, 1.2, 22.4);
    pointerGroup.add(dialRing, gnomonBlade, tipCrystal);
    citadel.add(pointerGroup);
    animated.citadelPointer = pointerGroup;

    worldGroup.add(citadel);
  }

  // ---------------------------------------------------------------------------
  // 2. LANTERN HARBOR MARKET (-215, 195) & COASTAL WINDSKIFF QUAY (-168, 148)
  // ---------------------------------------------------------------------------
  {
    const hx = -215;
    const hz = 195;
    const hy = sampleContinentalHeight(hx, hz);
    const harbor = new THREE.Group();
    harbor.position.set(hx, hy - 0.3, hz);

    // Circular cobblestone market plaza + fountain obelisk
    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(20.5, 21.8, 1.2, 24),
      new THREE.MeshStandardMaterial({
        color: 0xd9ccb4,
        map: pbr.cobble.map,
        bumpMap: pbr.cobble.bumpMap,
        bumpScale: 0.9,
        roughness: 0.8,
      })
    );
    plaza.position.y = 0.4;
    harbor.add(plaza);

    // Central Cartographer Compass Fountain
    const fBase = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 1.1, 12), matStone);
    fBase.position.y = 1.3;
    const fWater = new THREE.Mesh(
      new THREE.CylinderGeometry(2.9, 2.9, 0.3, 12),
      new THREE.MeshBasicMaterial({ color: 0x3ad8c8 })
    );
    fWater.userData.noShadow = true;
    fWater.position.y = 1.78;
    const fSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.72, 4.4, 8), matMarble);
    fSpire.position.y = 3.6;
    const fAstrolabe = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.14, 8, 20), matGold);
    fAstrolabe.position.y = 6.2;
    harbor.add(fBase, fWater, fSpire, fAstrolabe);

    // 6 Multi-story Mediterranean harbor villas curving around the western & southern town rim
    // (Leaves the NE vista from (-186, 168) toward the Quay & Great Sundial Citadel completely open & framed!)
    const villaSpecs = [
      { x: -15.5, z: 7.5, w: 7.6, h: 8.6, d: 6.2, rot: 1.18, acc: 0xc93b2e },
      { x: -16.8, z: -4.8, w: 6.8, h: 9.8, d: 6.0, rot: 1.72, acc: 0x2c6eb8 },
      { x: -9.5, z: -14.8, w: 8.2, h: 7.8, d: 5.8, rot: 2.52, acc: 0xd98a2b },
      { x: -6.8, z: 15.2, w: 7.4, h: 8.2, d: 5.8, rot: 0.42, acc: 0x2f8f6d },
      { x: 6.5, z: 16.0, w: 6.6, h: 7.5, d: 5.5, rot: -0.24, acc: 0xc93b2e },
      { x: 15.4, z: 8.8, w: 6.2, h: 8.8, d: 5.6, rot: -0.88, acc: 0xd98a2b },
    ];
    for (const vs of villaSpecs) {
      const v = createHarborVilla(vs.w, vs.h, vs.d, 0.75, vs.acc);
      const localGround = sampleContinentalHeight(hx + vs.x, hz + vs.z) - hy;
      v.position.set(vs.x, Math.max(-1.2, localGround), vs.z);
      v.rotation.y = vs.rot;
      harbor.add(v);
    }

    // Guild Belltower rising behind the western villas for classic coastal town skyline
    const bellTower = new THREE.Group();
    bellTower.position.set(-19.5, 0, 1.5);
    const btShaft = new THREE.Mesh(new THREE.BoxGeometry(4.4, 15.5, 4.4), matStone);
    btShaft.position.y = 7.75;
    const btBelfry = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.4, 3.8), matWarmPlaster);
    btBelfry.position.y = 17.0;
    const btRoof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 4.6, 4), matTerracotta);
    btRoof.rotation.y = Math.PI / 4;
    btRoof.position.y = 20.9;
    const btLantern = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 8), matFireGlow);
    btLantern.userData.noShadow = true;
    btLantern.position.y = 17.0;
    bellTower.add(btShaft, btBelfry, btRoof, btLantern);
    harbor.add(bellTower);

    // 4 Colorful Market Stalls flanking the NE promenade
    const stallSpecs = [
      { x: -8.2, z: 5.8, rot: 0.75, col: 0xc93b2e },
      { x: 4.5, z: 8.6, rot: -0.55, col: 0x2b72b8 },
      { x: -4.2, z: -8.0, rot: 2.35, col: 0x2d946e },
      { x: 10.2, z: -1.5, rot: -1.35, col: 0xe09428 },
    ];
    for (const st of stallSpecs) {
      const stall = createMarketStall(st.col);
      stall.position.set(st.x, 0.95, st.z);
      stall.rotation.y = st.rot;
      harbor.add(stall);
    }

    // Overhead Swaying Harbor Lantern Garland Archway leading NE toward the Causeway & Quay!
    const archGroup = new THREE.Group();
    archGroup.position.set(12.5, 0.6, -12.5);
    archGroup.rotation.y = Math.PI * 0.75;
    for (const sx of [-5.2, 5.2]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 6.8, 0.95), matTimber);
      pillar.position.set(sx, 3.4, 0);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.45, 1.35), matGold);
      cap.position.set(sx, 6.9, 0);
      archGroup.add(pillar, cap);
    }
    const garlands = [];
    for (let l = 0; l < 7; l++) {
      const t = l / 6;
      const lx = -4.6 + t * 9.2;
      const sag = Math.sin(t * Math.PI) * 1.15;
      const lantern = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 8, 8),
        l % 2 === 0 ? matFireGlow : matWindowGlow
      );
      lantern.userData.noShadow = true;
      lantern.position.set(lx, 6.4 - sag, 0);
      archGroup.add(lantern);
      garlands.push({ mesh: lantern, baseY: 6.4 - sag, phase: l * 0.8 });
    }
    animated.lanternGarlands.push(...garlands);
    harbor.add(archGroup);

    const harborLight = new THREE.PointLight(0xffb454, 2.2, 42, 1.6);
    harborLight.position.set(10, 6.5, -10);
    harbor.add(harborLight);

    worldGroup.add(harbor);

    // Timber Windskiff Quay & Boathouse at water's edge (-170, 150 -> -160, 140)
    const quay = new THREE.Group();
    quay.position.set(-171, WORLD_CONFIG_SEA(), 151);
    quay.rotation.y = Math.PI * 0.74;

    const deck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.55, 18.5), matTimber);
    deck.position.set(0, 1.35, 3.0);
    quay.add(deck);

    for (const px of [-2.9, 2.9]) {
      for (let pz = -5; pz <= 11; pz += 4) {
        const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.30, 5.2, 8), matTimber);
        piling.position.set(px, 0.1, pz);
        quay.add(piling);
      }
    }

    // Boathouse canopy & glowing dock beacon
    const shedRoof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 2.4, 4), matTerracotta);
    shedRoof.rotation.y = Math.PI / 4;
    shedRoof.position.set(-2.2, 4.9, -3.2);
    quay.add(shedRoof);
    for (const ox of [-3.8, -0.6]) {
      for (const oz of [-4.8, -1.6]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.6, 0.25), matTimber);
        p.position.set(ox, 2.6, oz);
        quay.add(p);
      }
    }

    // Dock cargo crates & lantern post at tip of pier
    const crate1 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.2, 1.3), matTimber);
    crate1.position.set(-1.8, 2.2, 6.5);
    const crate2 = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 1.0), matTimber);
    crate2.position.set(-0.6, 2.1, 7.1);
    const pierPost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3.6, 6), matTimber);
    pierPost.position.set(2.8, 3.3, 11.2);
    const pierOrb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), matFireGlow);
    pierOrb.userData.noShadow = true;
    pierOrb.position.set(2.8, 5.25, 11.2);
    quay.add(crate1, crate2, pierPost, pierOrb);

    worldGroup.add(quay);

    // Bustling Harbor Waterfront Gatehouses, Colorful Market Stalls & High Lantern Garland framing the NE Causeway Vista!
    const promenade = new THREE.Group();
    promenade.name = 'HarborWaterfrontPromenade';

    const leftVilla = createHarborVilla(7.8, 8.2, 6.2, 0.75, 0xc93b2e);
    const lvY = Math.max(2.0, sampleContinentalHeight(-189, 152));
    leftVilla.position.set(-189, lvY - 0.6, 152);
    leftVilla.rotation.y = 0.72;
    promenade.add(leftVilla);

    const rightTower = createHarborVilla(6.8, 9.4, 5.8, 0.75, 0x2c6eb8);
    const rtY = Math.max(2.0, sampleContinentalHeight(-166, 174));
    rightTower.position.set(-166, rtY - 0.6, 174);
    rightTower.rotation.y = -2.35;
    promenade.add(rightTower);

    const frontStallL = createMarketStall(0xc93b2e);
    frontStallL.position.set(-182.5, sampleContinentalHeight(-182.5, 159) - 0.1, 159);
    frontStallL.rotation.y = 0.78;
    promenade.add(frontStallL);

    const frontStallR = createMarketStall(0x2d946e);
    frontStallR.position.set(-171.5, sampleContinentalHeight(-171.5, 169) - 0.1, 169);
    frontStallR.rotation.y = -2.35;
    promenade.add(frontStallR);

    // Ornate Sculpted Mediterranean Limestone Harbor Gate Pylons + Bougainvillea Vines + Festive Lantern & Pennant Garland!
    const portal = new THREE.Group();
    const pY = sampleContinentalHeight(-176, 163);
    portal.position.set(-176, pY - 0.2, 163);
    portal.rotation.y = Math.PI * 0.75;
    for (const sx of [-7.8, 7.8]) {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.5, 1.7), matStone);
      plinth.position.set(sx, 0.75, 0);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.66, 7.5, 12), matStone);
      col.position.set(sx, 5.2, 0);
      const bandLow = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.09, 6, 16), matGold);
      bandLow.rotation.x = Math.PI / 2;
      bandLow.position.set(sx, 2.2, 0);
      const bandMid = new THREE.Mesh(new THREE.TorusGeometry(0.60, 0.10, 6, 16), matGold);
      bandMid.rotation.x = Math.PI / 2;
      bandMid.position.set(sx, 5.4, 0);
      const capital = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.58, 1.58), matStone);
      capital.position.set(sx, 9.15, 0);
      const roofCap = new THREE.Mesh(new THREE.ConeGeometry(1.24, 1.35, 4), matTerracotta);
      roofCap.rotation.y = Math.PI / 4;
      roofCap.position.set(sx, 10.1, 0);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), matGold);
      finial.position.set(sx, 10.88, 0);
      portal.add(plinth, col, bandLow, bandMid, capital, roofCap, finial);

      // Climbing Mediterranean bougainvillea blossoms & emerald vine tufts wrapping each harbor pillar!
      for (let b = 0; b < 5; b++) {
        const ang = b * 1.15 + (sx > 0 ? 0.5 : 2.1);
        const by = 2.0 + b * 1.35;
        const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 0), b % 2 === 0 ? matBougainvillea : matVineLeaf);
        leaf.position.set(sx + Math.cos(ang) * 0.62, by, Math.sin(ang) * 0.62);
        portal.add(leaf);
      }
    }
    // Catenary bronze rope cable connecting both Harbor Portal pillars through ornate brass lanterns + festive pennants!
    const pennantColors = [0xc93b2e, 0xe8a838, 0x2c7ea8, 0xd85c78];
    const ropePts = [];
    for (let g = 0; g < 9; g++) {
      const t = g / 8;
      const lx = -7.1 + t * 14.2;
      const sag = Math.sin(t * Math.PI) * 1.15;
      ropePts.push(new THREE.Vector3(lx, 9.1 - sag, 0));

      const lanternHolder = new THREE.Group();
      lanternHolder.position.set(lx, 8.72 - sag, 0);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 6), matGold);
      cap.position.y = 0.24;
      const orb = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.14, 0.38, 8),
        g % 2 === 0 ? matFireGlow : matWindowGlow
      );
      orb.userData.noShadow = true;
      const halo = new THREE.Sprite(matLanternHalo);
      halo.scale.set(1.25, 1.25, 1);
      lanternHolder.add(cap, orb, halo);
      portal.add(lanternHolder);
      animated.lanternGarlands.push({ mesh: lanternHolder, baseY: 8.72 - sag, phase: g * 0.65 });

      // Festive triangular harbor bunting pennant halfway between lanterns
      if (g < 8) {
        const mt = (g + 0.5) / 8;
        const mx = -7.1 + mt * 14.2;
        const msag = Math.sin(mt * Math.PI) * 1.15;
        const flagMat = new THREE.MeshStandardMaterial({
          color: pennantColors[g % pennantColors.length],
          roughness: 0.65,
          side: THREE.DoubleSide,
        });
        const flag = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.72, 3), flagMat);
        flag.rotation.x = Math.PI;
        flag.scale.set(1.0, 1.0, 0.12);
        flag.position.set(mx, 8.76 - msag, 0);
        portal.add(flag);
      }
    }
    const ropeCurve = new THREE.CatmullRomCurve3(ropePts);
    const ropeMesh = new THREE.Mesh(
      new THREE.TubeGeometry(ropeCurve, 20, 0.055, 6, false),
      matTimber
    );
    portal.add(ropeMesh);
    promenade.add(portal);
    worldGroup.add(promenade);
  }

  // ---------------------------------------------------------------------------
  // 3. AMBER GORGE VIADUCT (275, -175) — 7-Arch Roman Stone Aqueduct over River
  // ---------------------------------------------------------------------------
  {
    const vx = 275;
    const vz = -175;
    const viaduct = new THREE.Group();
    // Exact alignment with carved river gorge in terrain-erosion.js:
    // Local X spans across the gorge from SW bank (-62) to NE bank (+62); river flows through arches along Local Z!
    viaduct.position.set(vx, 0, vz);
    viaduct.rotation.y = 0.58;

    const deckY = 34.5;
    const archCount = 7;
    const spanStep = 14.8;
    const startX = -((archCount - 1) * 0.5) * spanStep; // -44.4 .. +44.4

    // 8 Tall tapered Roman masonry piers with triangular river cutwaters descending to -4.5m!
    for (let p = 0; p <= archCount; p++) {
      const px = startX - spanStep * 0.5 + p * spanStep;
      const pierH = deckY + 4.5;
      const pier = new THREE.Mesh(new THREE.BoxGeometry(3.8, pierH, 6.6), matRedSandstone);
      pier.position.set(px, deckY - pierH * 0.5, 0);
      viaduct.add(pier);

      // Stone cutwater bases in the river channel
      if (Math.abs(px) < 42) {
        const cutwater = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.2, 8.5, 4), matStone);
        cutwater.position.set(px, 1.5, 0);
        cutwater.scale.set(0.85, 1, 1.65);
        viaduct.add(cutwater);
      }
    }

    // 7 True Open Semi-Circular Roman Stone Arches (glider can fly right under or over!)
    const archRadius = (spanStep - 3.8) * 0.5; // 5.5m radius -> 11.0m clear opening!
    const springY = deckY - archRadius - 2.4;
    for (let a = 0; a < archCount; a++) {
      const ax = startX + a * spanStep;
      const segs = 9;
      for (let s = 0; s < segs; s++) {
        const t0 = (s / segs) * Math.PI;
        const t1 = ((s + 1) / segs) * Math.PI;
        const tm = (t0 + t1) * 0.5;
        const arcLen = archRadius * (t1 - t0) + 0.45;
        const voussoir = new THREE.Mesh(
          new THREE.BoxGeometry(arcLen, 2.35, 6.4),
          s === 4 ? matGold : matRedSandstone
        );
        voussoir.position.set(
          ax - Math.cos(tm) * (archRadius + 0.9),
          springY + Math.sin(tm) * (archRadius + 0.9),
          0
        );
        voussoir.rotation.z = tm - Math.PI * 0.5;
        viaduct.add(voussoir);
      }

      // Crimson heraldic banner hanging from alternate piers
      if (a % 2 === 1) {
        const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 6.8), matCrimson);
        banner.material.side = THREE.DoubleSide;
        banner.position.set(ax - spanStep * 0.5, deckY - 6.2, 3.45);
        viaduct.add(banner);
        const bannerBack = banner.clone();
        bannerBack.position.z = -3.45;
        viaduct.add(bannerBack);
      }
    }

    // Continuous upper stone roadway + aqueduct water channel + parapets
    const totalLen = 128;
    const roadDeck = new THREE.Mesh(new THREE.BoxGeometry(totalLen, 2.4, 7.6), matStone);
    roadDeck.position.set(0, deckY - 0.8, 0);
    viaduct.add(roadDeck);

    for (const sz of [-3.35, 3.35]) {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(totalLen, 1.35, 0.75), matRedSandstone);
      parapet.position.set(0, deckY + 1.0, sz);
      viaduct.add(parapet);
    }

    // Flowing turquoise aqueduct water trough along center crown
    const waterStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(totalLen - 4, 1.8),
      new THREE.MeshBasicMaterial({ color: 0x3be6d4 })
    );
    waterStrip.userData.noShadow = true;
    waterStrip.rotation.x = -Math.PI / 2;
    waterStrip.position.set(0, deckY + 0.45, 0);
    viaduct.add(waterStrip);

    // Twin Roman Gatehouse Watchtowers at SW (-54) & NE (+54) bridgeheads
    for (const bx of [-54, 54]) {
      for (const bz of [-4.4, 4.4]) {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(4.2, 11.5, 4.2), matRedSandstone);
        tower.position.set(bx, deckY + 4.8, bz);
        const tRoof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 3.6, 4), matTerracotta);
        tRoof.rotation.y = Math.PI / 4;
        tRoof.position.set(bx, deckY + 12.3, bz);
        const brazier = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 8), matFireGlow);
        brazier.userData.noShadow = true;
        brazier.position.set(bx, deckY + 8.5, bz > 0 ? bz + 2.2 : bz - 2.2);
        viaduct.add(tower, tRoof, brazier);
      }
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.2, 12.8), matStone);
      lintel.position.set(bx, deckY + 8.4, 0);
      viaduct.add(lintel);
    }

    // Dramatic Cascading Roman Aqueduct Overflow Waterfalls pouring directly beneath the outer Viaduct arches into the turquoise river!
    const wfLeft = createCliffWaterfall(3.8, 30.5);
    wfLeft.position.set(-22.2, 0.0, 2.2);
    viaduct.add(wfLeft);

    const wfRight = createCliffWaterfall(3.8, 30.5);
    wfRight.position.set(22.2, 0.0, 2.2);
    viaduct.add(wfRight);

    // Sculpted Sandstone Cornice Band & Gilded Spandrel Medallions + Terraced Red-Rock Riverbank Boulders!
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(totalLen + 1.2, 0.72, 8.3), matStone);
    cornice.position.set(0, deckY + 0.15, 0);
    viaduct.add(cornice);

    for (let v = -3; v <= 3; v++) {
      const vxPos = v * 14.8;
      // Gilded bronze sun-medallion set cleanly into each Roman bridge spandrel
      const medallion = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.14, 6, 16), matGold);
      medallion.position.set(vxPos - 7.4, deckY - 3.0, 3.45);
      viaduct.add(medallion);
    }

    // Rugged Terraced Red-Rock Canyon Riverbank Boulders breaking up the river shoreline naturally!
    const canyonBoulderMat = new THREE.MeshStandardMaterial({
      color: 0xb86642,
      map: pbr.cliff.map,
      bumpMap: pbr.cliff.bumpMap,
      bumpScale: 0.9,
      roughness: 0.84,
    });
    const bankSpots = [
      [-34, 1.8, 12, 5.2, 3.2, 4.4],
      [-28, 1.2, 24, 4.4, 2.4, 3.8],
      [-30, 1.4, -14, 4.8, 2.8, 4.0],
      [34, 1.8, 13, 5.4, 3.3, 4.2],
      [29, 1.2, 25, 4.2, 2.3, 3.6],
      [31, 1.4, -13, 4.8, 2.9, 4.2],
    ];
    for (const [bx, by, bz, sx, sy, sz] of bankSpots) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 0), canyonBoulderMat);
      rock.position.set(bx, by, bz);
      rock.scale.set(sx, sy, sz);
      rock.rotation.set(0.2, bx * 0.3, 0.1);
      viaduct.add(rock);
    }

    // Lush Organic Hanging Botanical Vine Cascades & Sculpted Roman Bronze Fire Braziers along Viaduct Parapets!
    const ivyDark = new THREE.MeshStandardMaterial({ color: 0x2f682e, roughness: 0.85 });
    const ivySun = new THREE.MeshStandardMaterial({ color: 0x5c963b, roughness: 0.80 });
    for (let v = -3; v <= 3; v++) {
      const vxPos = v * 14.8;
      // Asymmetric hanging leaf-cluster cascade (eliminates rigid pizza-slice green triangles!)
      const leafDrops = 4 + (Math.abs(v) % 3);
      for (let d = 0; d < leafDrops; d++) {
        const leaf = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.72 - d * 0.08, 0),
          d % 2 === 0 ? ivyDark : ivySun
        );
        leaf.position.set(
          vxPos + 2.8 + Math.sin(v * 2.1 + d * 1.5) * 0.65,
          deckY - 0.5 - d * 0.95,
          3.95 + (d % 2) * 0.14
        );
        leaf.scale.set(1.15, 0.72, 0.48);
        viaduct.add(leaf);
      }

      // Ornate Roman Stone Pilaster + Bronze Fire Brazier + Flickering Ember Flame (replaces white ping-pong spheres!)
      const bx = vxPos - 7.4;
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.9, 1.15), matStone);
      pilaster.position.set(bx, deckY + 1.35, 3.45);
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.34, 0.42, 8), matGold);
      bowl.position.set(bx, deckY + 2.48, 3.45);
      const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), matFireGlow);
      ember.userData.noShadow = true;
      ember.scale.set(0.85, 1.35, 0.85);
      ember.position.set(bx, deckY + 2.88, 3.45);
      const torchOrb = new THREE.Sprite(matLanternHalo);
      torchOrb.scale.set(1.35, 1.35, 1);
      torchOrb.position.set(bx, deckY + 2.95, 3.45);
      viaduct.add(pilaster, bowl, ember, torchOrb);
    }

    // Soft Feathered Golden Volumetric God-Ray Shafts pouring beneath the central hollowed Roman arches!
    const rayCanvas = document.createElement('canvas');
    rayCanvas.width = 64;
    rayCanvas.height = 128;
    const rCtx = rayCanvas.getContext('2d');
    const rGradH = rCtx.createLinearGradient(0, 0, 64, 0);
    rGradH.addColorStop(0, 'rgba(255, 224, 150, 0)');
    rGradH.addColorStop(0.5, 'rgba(255, 224, 150, 0.72)');
    rGradH.addColorStop(1, 'rgba(255, 224, 150, 0)');
    rCtx.fillStyle = rGradH;
    rCtx.fillRect(0, 0, 64, 128);
    rCtx.globalCompositeOperation = 'destination-in';
    const rGradV = rCtx.createLinearGradient(0, 0, 0, 128);
    rGradV.addColorStop(0, 'rgba(255,255,255,0)');
    rGradV.addColorStop(0.2, 'rgba(255,255,255,1)');
    rGradV.addColorStop(0.8, 'rgba(255,255,255,0.65)');
    rGradV.addColorStop(1, 'rgba(255,255,255,0)');
    rCtx.fillStyle = rGradV;
    rCtx.fillRect(0, 0, 64, 128);
    const softRayTex = new THREE.CanvasTexture(rayCanvas);

    const godRayMat = new THREE.MeshBasicMaterial({
      map: softRayTex,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    for (const gx of [-14.8, 0, 14.8]) {
      const ray = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 38), godRayMat);
      ray.userData.noShadow = true;
      ray.position.set(gx, 16.5, -2.5);
      ray.rotation.z = -0.22;
      viaduct.add(ray);
    }

    worldGroup.add(viaduct);
  }

  // ---------------------------------------------------------------------------
  // 4. CEDARWATCH REEF LIGHTHOUSE (255, 205) & CORAL SEA-ARCH (206, 222)
  // ---------------------------------------------------------------------------
  {
    const lx = 255;
    const lz = 205;
    const ly = sampleContinentalHeight(lx, lz);
    const lh = new THREE.Group();
    lh.position.set(lx, ly - 0.3, lz);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 8.4, 2.8, 10), matStone);
    plinth.position.y = 1.4;
    lh.add(plinth);

    // 5 Alternating Whitewashed Marble & Crimson Lighthouse Tower Bands
    for (let b = 0; b < 5; b++) {
      const rBot = 4.3 - b * 0.34;
      const rTop = 4.3 - (b + 1) * 0.34;
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(rTop, rBot, 4.4, 12),
        b % 2 === 0 ? matMarble : matCrimson
      );
      band.position.y = 2.8 + b * 4.4 + 2.2;
      lh.add(band);
    }

    // Gallery Deck + Brass Railing + Glass Fresnel Lantern + Verdigris Copper Cupola
    const galleryY = 24.8;
    const gallery = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 2.9, 1.1, 12), matStone);
    gallery.position.y = galleryY;
    const rail = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.14, 6, 24), matGold);
    rail.rotation.x = Math.PI / 2;
    rail.position.y = galleryY + 1.05;
    lh.add(gallery, rail);

    const lanternCore = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.1, 3.4, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff0b4 })
    );
    lanternCore.userData.noShadow = true;
    lanternCore.position.y = galleryY + 2.2;
    const lhFlare = new THREE.Sprite(matLanternHalo);
    lhFlare.position.y = galleryY + 2.2;
    lhFlare.scale.set(14, 14, 1);
    lh.add(lanternCore, lhFlare);

    const cupola = new THREE.Mesh(new THREE.SphereGeometry(2.45, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), matCopper);
    cupola.position.y = galleryY + 3.8;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.35, 2.2, 8), matGold);
    spire.position.y = galleryY + 6.9;
    lh.add(cupola, spire);

    // Twin Rotating Volumetric Lighthouse Beams
    const beamHead = new THREE.Group();
    beamHead.position.y = galleryY + 2.2;
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xffe8a2,
      transparent: true,
      opacity: 0.19,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    for (const dir of [-1, 1]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(9.5, 68, 14, 1, true), coneMat);
      cone.userData.noShadow = true;
      cone.rotation.z = dir * (Math.PI / 2);
      cone.position.x = dir * 35;
      beamHead.add(cone);
    }
    lh.add(beamHead);
    animated.lighthouseHead = beamHead;

    // Keeper's Stone Cottage adjoining base
    const cottage = createHarborVilla(7.2, 6.2, 5.6, 0.7, 0xc93b2e);
    cottage.position.set(-9.5, 0.1, 3.5);
    cottage.rotation.y = -0.65;
    lh.add(cottage);

    worldGroup.add(lh);

    // Dramatic Continuous Sculpted Lofted Sun-Bleached Mediterranean Limestone Sea-Arch with Turquoise Lagoon Bounce-Light & Ghibli Coastal Pines (134, 208)!
    const archGroup = new THREE.Group();
    archGroup.position.set(134, -2.0, 208);
    archGroup.rotation.y = 1.55;
    const archCausticTime = { value: 0 };
    animated.archCausticTime = archCausticTime;
    const rockMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: pbr.cliff.map,
      bumpMap: pbr.cliff.bumpMap,
      bumpScale: 0.72,
      roughness: 0.76,
      emissive: new THREE.Color(0x5a4c36),
      emissiveIntensity: 0.34,
    });
    rockMat.onBeforeCompile = (shader) => {
      shader.uniforms.uArchTime = archCausticTime;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vArchWPos;\nvarying vec3 vArchWNorm;`)
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>\nvArchWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvArchWNorm = normalize(mat3(modelMatrix) * objectNormal);`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform float uArchTime;\nvarying vec3 vArchWPos;\nvarying vec3 vArchWNorm;`)
        .replace(
          '#include <dithering_fragment>',
          `// Shimmering turquoise lagoon caustic bounce lighting strictly under the limestone arch vault (keeps outer karst sunlit golden-cream!)
           float underMask = smoothstep(-0.05, 0.72, -vArchWNorm.y) * (1.0 - smoothstep(2.0, 19.0, vArchWPos.y));
           float caust = 0.55 + 0.45 * sin(vArchWPos.x * 0.55 + uArchTime * 2.2) * cos(vArchWPos.z * 0.62 - uArchTime * 1.9);
           gl_FragColor.rgb += vec3(0.06, 0.34, 0.38) * underMask * (0.45 + caust * 0.55);
           #include <dithering_fragment>`
        );
    };
    const reefRockMat = new THREE.MeshStandardMaterial({
      color: 0xecdec4,
      map: pbr.cliff.map,
      bumpMap: pbr.cliff.bumpMap,
      bumpScale: 0.78,
      roughness: 0.80,
      emissive: new THREE.Color(0x3a3224),
      emissiveIntensity: 0.24,
    });

    const uSegs = 28;
    const vSegs = 14;
    const archVerts = [];
    const archColors = [];
    const archUvs = [];
    const archIndices = [];
    const spanX = 19.5;
    const archH = 19.2;
    const cRock = new THREE.Color(0xf9eedb);
    const cWetBase = new THREE.Color(0xb8ab94);
    const cMoss = new THREE.Color(0x4e943c);
    const cTmp = new THREE.Color();

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const t = -0.14 + u * (Math.PI + 0.28); // plunge pillars deeply below waterline!
      const cx = Math.cos(t) * spanX;
      const cy = Math.sin(t) * archH;
      const cz = Math.sin(t * 2.0) * 1.4;

      const tx = -Math.sin(t) * spanX;
      const ty = Math.cos(t) * archH;
      const tLen = Math.hypot(tx, ty) || 1;
      const nx = -ty / tLen;
      const ny = tx / tLen;

      const apex = Math.max(0, Math.sin(Math.max(0, Math.min(Math.PI, t))));
      const radXY = 5.4 - apex * 2.55;
      const radZ = 6.2 - apex * 1.75;

      for (let iv = 0; iv <= vSegs; iv++) {
        const v = iv / vSegs;
        const phi = v * Math.PI * 2;
        const cP = Math.cos(phi);
        const sP = Math.sin(phi);

        const strata =
          Math.sin((cy + ny * cP * radXY) * 0.95) * 0.36 +
          Math.cos(u * 21.0 + phi * 3.0) * 0.34 +
          Math.sin(u * 11.0 - phi * 5.0) * 0.22;

        const rLocal = radXY + strata;
        const zLocal = radZ + strata * 1.15;
        const flatTop = apex > 0.55 && cP > 0.35 ? 0.76 : 1.0;

        const vx = cx + nx * cP * rLocal * flatTop;
        const vy = cy + ny * cP * rLocal * flatTop;
        const vz = cz + sP * zLocal;

        archVerts.push(vx, vy, vz);
        archUvs.push(u * 4.5, v * 2.5);

        // Luminous creamy Mediterranean karst limestone blending into wet tide-base below & emerald moss crown above!
        const wetBlend = 1.0 - Math.max(0, Math.min(1, (vy - 1.5) / 4.2));
        const upNormal = ny * cP;
        const mossBlend = Math.max(0, Math.min(1, (upNormal - 0.34) * 2.3)) * Math.max(0, Math.min(1, (vy - 11.5) / 5.2));
        cTmp.copy(cRock).lerp(cWetBase, wetBlend * 0.45).lerp(cMoss, mossBlend);
        archColors.push(cTmp.r, cTmp.g, cTmp.b);
      }
    }

    for (let iu = 0; iu < uSegs; iu++) {
      for (let iv = 0; iv < vSegs; iv++) {
        const a = iu * (vSegs + 1) + iv;
        const b = (iu + 1) * (vSegs + 1) + iv;
        const c = (iu + 1) * (vSegs + 1) + (iv + 1);
        const d = iu * (vSegs + 1) + (iv + 1);
        archIndices.push(a, b, d, b, c, d);
      }
    }
    const loftArchGeo = new THREE.BufferGeometry();
    loftArchGeo.setAttribute('position', new THREE.Float32BufferAttribute(archVerts, 3));
    loftArchGeo.setAttribute('color', new THREE.Float32BufferAttribute(archColors, 3));
    loftArchGeo.setAttribute('uv', new THREE.Float32BufferAttribute(archUvs, 2));
    loftArchGeo.setIndex(archIndices);
    loftArchGeo.computeVertexNormals();
    const archMesh = new THREE.Mesh(loftArchGeo, rockMat);
    archGroup.add(archMesh);

    // Windswept Layered Multi-Cluster Sunlit Mediterranean Coastal Pines atop the mossy limestone ridge!
    const archPineDark = new THREE.MeshStandardMaterial({
      color: 0x357432,
      emissive: new THREE.Color(0x163210),
      emissiveIntensity: 0.36,
      roughness: 0.80,
    });
    const archPineSun = new THREE.MeshStandardMaterial({
      color: 0x82c248,
      emissive: new THREE.Color(0x2e4a14),
      emissiveIntensity: 0.32,
      roughness: 0.74,
    });
    for (const [tx, ty, ts] of [[-7.2, archH + 0.1, 0.90], [1.4, archH + 1.3, 1.12], [7.9, archH - 0.3, 0.80]]) {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * ts, 0.32 * ts, 3.8 * ts, 6), matTimber);
      tr.position.set(tx, ty + 1.5 * ts, 0);
      const lowerCan = new THREE.Mesh(new THREE.IcosahedronGeometry(2.15 * ts, 1), archPineDark);
      lowerCan.scale.set(1.48, 0.56, 1.28);
      lowerCan.position.set(tx, ty + 3.2 * ts, 0);
      const upperCan = new THREE.Mesh(new THREE.IcosahedronGeometry(1.75 * ts, 1), archPineSun);
      upperCan.scale.set(1.32, 0.54, 1.18);
      upperCan.position.set(tx + 0.3 * ts, ty + 4.05 * ts, 0.15 * ts);
      archGroup.add(tr, lowerCan, upperCan);
    }

    // Rugged Natural Limestone Karst Reef Sea-Stacks & Soft Organic Sea-Spray Rings around both arch bases (ZERO brick dinner-plates!)
    for (const sx of [-spanX, spanX]) {
      for (let b = 0; b < 5; b++) {
        const ang = b * 1.28 + 0.35;
        const rad = 2.4 + (b % 3) * 1.25;
        const reefRock = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 0), reefRockMat);
        reefRock.position.set(sx + Math.cos(ang) * (4.1 + (b % 2) * 1.2), 1.3 + (b % 2) * 0.5, Math.sin(ang) * 3.9);
        reefRock.rotation.set(b * 0.5, b * 1.1, b * 0.3);
        reefRock.scale.set(1.15, 0.72 + (b % 2) * 0.35, 1.05);
        archGroup.add(reefRock);
      }
      const surf = new THREE.Mesh(new THREE.PlaneGeometry(24.0, 24.0), matSoftSeaFoam);
      surf.userData.noShadow = true;
      surf.rotation.x = -Math.PI / 2;
      surf.position.set(sx, 2.18, 0);
      archGroup.add(surf);
    }
    worldGroup.add(archGroup);
  }

  // ---------------------------------------------------------------------------
  // 5. SALTGLASS WINDMILL TERRACE (-325, -85) — 3 Lattice-Sail Windmills
  // ---------------------------------------------------------------------------
  {
    const wx = -325;
    const wz = -85;
    const wy = sampleContinentalHeight(wx, wz);
    const mills = new THREE.Group();
    mills.position.set(wx, wy - 0.3, wz);

    const millConfigs = [
      { x: 0, z: 0, s: 1.16, rot: 0.52 },
      { x: -19, z: 14, s: 0.88, rot: 0.68 },
      { x: 17, z: -15, s: 0.92, rot: 0.42 },
    ];
    for (const mc of millConfigs) {
      const m = new THREE.Group();
      const groundOffset = sampleContinentalHeight(wx + mc.x, wz + mc.z) - wy;
      m.position.set(mc.x, Math.max(-2.5, groundOffset), mc.z);
      m.rotation.y = mc.rot;
      m.scale.setScalar(mc.s);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.2, 4.2, 10), matStone);
      base.position.y = 2.1;
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 4.0, 11.5, 10), matWarmPlaster);
      tower.position.y = 9.8;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(3.4, 3.8, 10), matTerracotta);
      cap.position.y = 17.4;
      m.add(base, tower, cap);

      // Rotating 4-Blade Timber & Canvas Windmill Rotor
      const rotor = new THREE.Group();
      rotor.position.set(0, 14.5, 3.3);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.4, 8), matGold);
      hub.rotation.x = Math.PI / 2;
      rotor.add(hub);

      for (let b = 0; b < 4; b++) {
        const armGroup = new THREE.Group();
        armGroup.rotation.z = (b * Math.PI) / 2;
        const spar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 10.8, 0.28), matTimber);
        spar.position.y = 5.4;
        const sail = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 8.6), matSailCloth);
        sail.position.set(1.25, 6.2, 0.06);
        sail.rotation.y = 0.14;
        armGroup.add(spar, sail);
        rotor.add(armGroup);
      }
      m.add(rotor);
      animated.windmillRotors.push(rotor);
      mills.add(m);
    }

    // Miller's Granary Villa
    const granary = createHarborVilla(8.4, 6.8, 5.8, 0.75, 0xd98a2b);
    granary.position.set(12, 0, 12);
    granary.rotation.y = -0.85;
    mills.add(granary);

    worldGroup.add(mills);
  }

  // ---------------------------------------------------------------------------
  // 6. FROSTPEAK PINE OBSERVATORY (-145, -345) — Alpine Astrolabe Copper Dome
  // ---------------------------------------------------------------------------
  {
    const ox = -145;
    const oz = -345;
    const oy = sampleContinentalHeight(ox, oz);
    const obs = new THREE.Group();
    obs.position.set(ox, oy - 0.3, oz);

    const bastion = new THREE.Mesh(new THREE.CylinderGeometry(13.5, 15.2, 5.2, 12), matStone);
    bastion.position.y = 2.6;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 9.2, 6.4, 16), matMarble);
    drum.position.y = 8.4;
    obs.add(bastion, drum);

    // Rotating Verdigris Copper Observatory Dome + Brass Telescope
    const domeGroup = new THREE.Group();
    domeGroup.position.y = 11.6;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(8.7, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), matCopper);
    const crest = new THREE.Mesh(new THREE.TorusGeometry(8.8, 0.25, 8, 28), matGold);
    crest.rotation.y = Math.PI / 2;

    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.05, 10.5, 12), matGold);
    scope.rotation.x = -0.68;
    scope.position.set(0, 4.8, 5.8);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.2, 12), matCyanCrystal);
    lens.userData.noShadow = true;
    lens.rotation.x = -0.68;
    lens.position.set(0, 8.1, 9.8);
    domeGroup.add(dome, crest, scope, lens);
    obs.add(domeGroup);
    animated.observatoryDome = domeGroup;

    const scholarHall = createHarborVilla(7.8, 6.6, 5.8, 0.8, 0x2c6eb8);
    scholarHall.position.set(-13.5, -0.5, 8.5);
    scholarHall.rotation.y = 0.72;
    obs.add(scholarHall);

    worldGroup.add(obs);
  }

  // ---------------------------------------------------------------------------
  // 7. SUNKEN COLONNADE SANCTUM (35, 315) — Marble Peristyle & Lagoon Ruins
  // ---------------------------------------------------------------------------
  {
    const sx = 35;
    const sz = 315;
    const sy = sampleContinentalHeight(sx, sz);
    const sanctum = new THREE.Group();
    sanctum.position.set(sx, sy - 0.3, sz);

    const stylobate = new THREE.Mesh(new THREE.CylinderGeometry(14.5, 16.2, 2.2, 16), matMarble);
    stylobate.position.y = 1.1;
    const pool = new THREE.Mesh(
      new THREE.CylinderGeometry(9.6, 9.6, 0.35, 16),
      new THREE.MeshBasicMaterial({ color: 0x3ce8d8 })
    );
    pool.userData.noShadow = true;
    pool.position.y = 2.15;
    sanctum.add(stylobate, pool);

    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const broken = i === 3 || i === 8;
      const ch = broken ? 4.6 : 8.4;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.76, ch, 12), matMarble);
      col.position.set(Math.cos(ang) * 12.2, 2.2 + ch * 0.5, Math.sin(ang) * 12.2);
      sanctum.add(col);
      if (!broken) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.55, 1.9), matGold);
        cap.position.set(Math.cos(ang) * 12.2, 2.2 + ch + 0.25, Math.sin(ang) * 12.2);
        sanctum.add(cap);
      }
    }

    // Partial marble architrave ring
    const archRing = new THREE.Mesh(new THREE.TorusGeometry(12.2, 0.65, 6, 24, Math.PI * 1.45), matMarble);
    archRing.rotation.x = Math.PI / 2;
    archRing.position.y = 11.1;
    sanctum.add(archRing);

    // Levitating Sun-Prism Monolith
    const prism = new THREE.Mesh(new THREE.OctahedronGeometry(2.2, 0), matGold);
    prism.position.y = 6.5;
    sanctum.add(prism);
    animated.sanctumPrism = prism;

    worldGroup.add(sanctum);
  }

  // ---------------------------------------------------------------------------
  // 8. 5 INTERACTIVE SOLAR RELAYS (+ Citadel Light Conduit Beams) & 6 CAIRNS
  // ---------------------------------------------------------------------------
  const citadelApex = new THREE.Vector3(
    0,
    sampleContinentalHeight(0, -15) + 42.0,
    -15
  );

  for (const lm of LANDMARK_DISTRICTS) {
    // Lookout Cairn in 6 districts (all except Tidal Sanctum or first 6 districts)
    if (animated.cairnNodes.length < 6) {
      const cx = lm.x + lm.cairnOffset.x;
      const cz = lm.z + lm.cairnOffset.z;
      const cy = Math.max(1.8, sampleContinentalHeight(cx, cz));
      const cairn = new THREE.Group();
      cairn.position.set(cx, cy, cz);

      for (let s = 0; s < 4; s++) {
        const stone = new THREE.Mesh(
          new THREE.DodecahedronGeometry(1.15 - s * 0.2, 0),
          s === 3 ? matGold : matStone
        );
        stone.position.y = 0.5 + s * 0.72;
        stone.scale.y = 0.65;
        cairn.add(stone);
      }
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.8, 6), matTimber);
      pole.position.set(0.65, 1.9, 0);
      const pennant = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.6, 3), matCrimson);
      pennant.rotation.z = -Math.PI / 2;
      pennant.position.set(1.4, 3.4, 0);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), matCyanCrystal);
      gem.userData.noShadow = true;
      gem.position.y = 3.35;
      cairn.add(pole, pennant, gem);

      worldGroup.add(cairn);
      animated.cairnNodes.push({
        id: `cairn-${lm.id}`,
        districtId: lm.id,
        name: `${lm.shortName} Overlook`,
        x: cx,
        y: cy,
        z: cz,
        discovered: lm.id === 'lantern-harbor', // starting harbor cairn logged at start!
        gem,
        pennant,
      });
    }

    if (!lm.relay) continue;

    // Place Amber Viaduct's relay right on the SW Bridgehead Plaza (228, -144) where the road & viaduct meet!
    let rx = lm.x + 14;
    let rz = lm.z + 14;
    if (lm.id === 'amber-viaduct') {
      rx = 229;
      rz = -145;
    } else if (lm.id === 'cedarwatch-lighthouse') {
      rx = lm.x - 12;
      rz = lm.z - 12;
    } else if (lm.id === 'pine-observatory') {
      rx = lm.x + 15;
      rz = lm.z + 12;
    } else if (lm.id === 'saltglass-ridge') {
      rx = lm.x + 13;
      rz = lm.z + 11;
    } else if (lm.id === 'tidal-sanctum') {
      rx = lm.x;
      rz = lm.z + 16;
    }
    const ry = Math.max(1.8, sampleContinentalHeight(rx, rz));

    const relayGroup = new THREE.Group();
    relayGroup.position.set(rx, ry, rz);

    const altar = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 1.5, 8), matStone);
    altar.position.y = 0.75;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.05, 2.8, 8), matMarble);
    pillar.position.y = 2.6;

    const gyroOuter = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.16, 8, 24), matGold);
    gyroOuter.position.y = 4.9;
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffb84d });
    const coreOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 1), coreMat);
    coreOrb.userData.noShadow = true;
    coreOrb.position.y = 4.9;

    // Vertical beacon pillar so player spots unaligned relays from afar
    const beaconMat = new THREE.MeshBasicMaterial({
      color: 0xffca64,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const skyBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.95, 58, 8, 1, true), beaconMat);
    skyBeacon.userData.noShadow = true;
    skyBeacon.position.y = 32;

    relayGroup.add(altar, pillar, gyroOuter, coreOrb, skyBeacon);
    worldGroup.add(relayGroup);

    // Golden Solar Conduit Beam linking this Relay straight to the Great Sundial Citadel apex once aligned!
    const origin = new THREE.Vector3(rx, ry + 4.9, rz);
    const dist = origin.distanceTo(citadelApex);
    const mid = origin.clone().add(citadelApex).multiplyScalar(0.5);
    const linkMat = new THREE.MeshBasicMaterial({
      color: 0x68f7b8,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const linkBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, dist, 8, 1, true), linkMat);
    linkBeam.userData.noShadow = true;
    linkBeam.position.copy(mid);
    linkBeam.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      citadelApex.clone().sub(origin).normalize()
    );
    linkBeam.visible = false;
    worldGroup.add(linkBeam);

    animated.relayNodes.push({
      id: lm.id,
      districtId: lm.id,
      relayIndex: lm.relayIndex,
      name: lm.name,
      shortName: lm.shortName,
      x: rx,
      y: ry,
      z: rz,
      aligned: false,
      gyroOuter,
      coreOrb,
      coreMat,
      beaconMat,
      linkBeam,
    });
  }

  enableShadows(worldGroup);
  scene.add(worldGroup);

  return {
    group: worldGroup,
    relays: animated.relayNodes,
    cairns: animated.cairnNodes,
    setRelayAligned(relayOrId, aligned = true) {
      const targetId = typeof relayOrId === 'string' ? relayOrId : relayOrId?.id || relayOrId?.districtId;
      const node = animated.relayNodes.find((r) => r.id === targetId);
      if (!node) return null;
      node.aligned = aligned;
      node.coreMat.color.setHex(aligned ? 0x66f7b4 : 0xffb84d);
      node.beaconMat.color.setHex(aligned ? 0x66f7b4 : 0xffca64);
      node.beaconMat.opacity = aligned ? 0.34 : 0.24;
      node.linkBeam.visible = aligned;

      const litCount = animated.relayNodes.filter((r) => r.aligned).length;
      if (animated.citadelBeam) {
        animated.citadelBeam.material.opacity = 0.24 + litCount * 0.11;
        animated.citadelBeam.scale.set(1 + litCount * 0.22, 1, 1 + litCount * 0.22);
      }
      return node;
    },
    setRelayVisualAligned(relayOrId, aligned = true) {
      return this.setRelayAligned(relayOrId, aligned);
    },
    updateMonuments(dtOrElapsed, maybeElapsed, shadowAngle = -0.85) {
      const elapsed = maybeElapsed !== undefined ? maybeElapsed : dtOrElapsed;
      waterfallUniforms.uTime.value = elapsed;
      if (animated.archCausticTime) animated.archCausticTime.value = elapsed;
      for (const wf of animated.waterfalls) {
        if (wf.mistPuffs) {
          for (const mp of wf.mistPuffs) {
            const pulse = 0.88 + Math.sin(elapsed * 2.6 + mp.phase) * 0.18;
            mp.sprite.scale.set(mp.baseScale * pulse, mp.baseScale * 0.72 * pulse, 1);
            mp.sprite.position.y = mp.baseY + Math.sin(elapsed * 1.9 + mp.phase) * 0.45;
          }
        }
      }
      if (animated.citadelPointer) {
        animated.citadelPointer.rotation.y = shadowAngle;
      }
      animated.armillaryRings.forEach((ring, idx) => {
        ring.rotation.x = elapsed * (0.35 + idx * 0.14) + idx * 0.7;
        ring.rotation.y = elapsed * (0.46 - idx * 0.12);
        ring.rotation.z = Math.sin(elapsed * 0.4 + idx) * 0.5;
      });
      for (const rotor of animated.windmillRotors) {
        rotor.rotation.z = -elapsed * 0.95;
      }
      if (animated.lighthouseHead) {
        animated.lighthouseHead.rotation.y = elapsed * 0.55;
      }
      if (animated.observatoryDome) {
        animated.observatoryDome.rotation.y = Math.sin(elapsed * 0.18) * 0.65;
      }
      if (animated.sanctumPrism) {
        animated.sanctumPrism.position.y = 6.5 + Math.sin(elapsed * 1.8) * 0.55;
        animated.sanctumPrism.rotation.y = elapsed * 0.85;
      }
      for (const r of animated.relayNodes) {
        r.gyroOuter.rotation.y = elapsed * (r.aligned ? 2.1 : 0.85);
        r.gyroOuter.rotation.x = Math.sin(elapsed * 1.2 + r.relayIndex) * 0.45;
        r.coreOrb.rotation.y = -elapsed * 1.5;
        r.coreOrb.position.y = 4.9 + Math.sin(elapsed * 2.4 + r.relayIndex) * 0.22;
      }
      for (const c of animated.cairnNodes) {
        c.gem.rotation.y = elapsed * 1.8;
        c.pennant.rotation.y = Math.sin(elapsed * 3.5 + c.x) * 0.22;
      }
      for (const lg of animated.lanternGarlands) {
        lg.mesh.position.y = lg.baseY + Math.sin(elapsed * 2.2 + lg.phase) * 0.08;
      }
    },
  };
}

function WORLD_CONFIG_SEA() {
  return 0;
}
