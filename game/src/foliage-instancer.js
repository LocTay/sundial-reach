// GPU-instanced Mediterranean stone umbrella pines, Tuscan cypresses, snow-dusted alpine firs,
// 5,400+ wind-swaying 3D crossed-blade grass/wildflower tufts, roadside lanterns, boulders, and 24 Sun-Shards.

import * as THREE from 'three';
import { distanceToRoad, getNearestDistrict, sampleContinentalHeight, sampleTerrainNormal } from './terrain-erosion.js';
import { LANDMARK_DISTRICTS, ROAD_NETWORK } from './world-config.js';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildFoliageAndProps(scene, pbr) {
  const group = new THREE.Group();
  group.name = 'FoliageAndCollectibles3D';
  const rnd = seeded(90210);
  const dummy = new THREE.Object3D();

  // ---------------------------------------------------------------------------
  // 1. MULTI-BIOME 3D FOREST GROVES (Ghibli Stylized Subsurface-Lit Canopies + Mediterranean Blossoms!)
  // ---------------------------------------------------------------------------
  const canopyUniformTime = { value: 0 };

  // Inject Studio Ghibli painterly sunlit canopy translucency, leaf-cluster dapple & gentle breeze sway!
  function applyGhibliFoliageShader(mat, warmTintHex = 0x7cb844) {
    const warmCol = new THREE.Color(warmTintHex);
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uCanopyTime = canopyUniformTime;
      shader.uniforms.uWarmTip = { value: warmCol };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nuniform float uCanopyTime;\nvarying vec3 vCanopyLocal;\nvarying vec3 vCanopyWorld;`)
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vCanopyLocal = position;
           vec4 instOrigin = vec4(0.0, 0.0, 0.0, 1.0);
           #ifdef USE_INSTANCING
             instOrigin = instanceMatrix * instOrigin;
           #endif
           vec4 cWp = modelMatrix * instOrigin;
           vCanopyWorld = cWp.xyz + position;
           float gust = sin(uCanopyTime * 1.9 + cWp.x * 0.09 + cWp.z * 0.08 + position.y) * 0.14;
           transformed.x += gust * smoothstep(-1.5, 2.0, position.y);`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform vec3 uWarmTip;\nvarying vec3 vCanopyLocal;\nvarying vec3 vCanopyWorld;`)
        .replace(
          '#include <dithering_fragment>',
          `// Painterly Studio Ghibli sunlit crown glow & soft leaf translucency (eliminates muddy black tree undersides!)
           float crownLift = clamp(vCanopyLocal.y * 0.35 + 0.55, 0.0, 1.0);
           float dapple = 0.88 + 0.16 * sin(vCanopyWorld.x * 1.9 + vCanopyWorld.z * 1.7) * cos(vCanopyWorld.y * 2.1);
           gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 1.18 + uWarmTip * 0.16, crownLift * 0.58) * dapple;
           gl_FragColor.rgb += uWarmTip * 0.065 * (1.0 - crownLift);
           #include <dithering_fragment>`
        );
    };
  }

  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x765032,
    map: pbr.timber.map,
    bumpMap: pbr.timber.bumpMap,
    bumpScale: 0.55,
    roughness: 0.84,
  });
  const pineCanopyMat = new THREE.MeshStandardMaterial({
    color: 0x4b873e,
    bumpMap: pbr.grass.bumpMap,
    bumpScale: 0.45,
    roughness: 0.78,
  });
  applyGhibliFoliageShader(pineCanopyMat, 0x9ed64e);

  const cypressMat = new THREE.MeshStandardMaterial({
    color: 0x356e3a,
    bumpMap: pbr.grass.bumpMap,
    bumpScale: 0.4,
    roughness: 0.80,
  });
  applyGhibliFoliageShader(cypressMat, 0x6ea84c);

  const blossomMat = new THREE.MeshStandardMaterial({
    color: 0xe6658c,
    bumpMap: pbr.grass.bumpMap,
    bumpScale: 0.35,
    roughness: 0.72,
  });
  applyGhibliFoliageShader(blossomMat, 0xffb2c8);

  const snowFirMat = new THREE.MeshStandardMaterial({
    color: 0xe4f1f4,
    bumpMap: pbr.grass.bumpMap,
    bumpScale: 0.35,
    roughness: 0.68,
  });

  const umbrellaSpots = [];
  const cypressSpots = [];
  const firSpots = [];

  for (let attempt = 0; attempt < 4200 && umbrellaSpots.length + cypressSpots.length + firSpots.length < 780; attempt++) {
    const x = (rnd() - 0.5) * 1080;
    const z = (rnd() - 0.5) * 1080;
    const y = sampleContinentalHeight(x, z);
    if (y < 3.4 || y > 78) continue;

    const n = sampleTerrainNormal(x, z);
    if (n.y < 0.74) continue;

    const road = distanceToRoad(x, z);
    if (road.dist < road.width * 0.92) continue;

    const { landmark, distance } = getNearestDistrict(x, z);
    if (distance < 25) continue;
    // Keep Amber Viaduct channel clear
    if (landmark.id === 'amber-viaduct' && distance < 52) continue;

    const scale = 0.78 + rnd() * 0.68;
    const rot = rnd() * Math.PI * 2;
    if (y > 42 || landmark.id === 'pine-observatory') {
      if (firSpots.length < 240) firSpots.push({ x, y, z, scale, rot });
    } else if (rnd() < 0.34) {
      if (cypressSpots.length < 200) cypressSpots.push({ x, y, z, scale, rot });
    } else {
      if (umbrellaSpots.length < 340) umbrellaSpots.push({ x, y, z, scale, rot });
    }
  }

  // A) Sculpted Multi-Cluster Sunlit Mediterranean Stone Umbrella Pines (4 layered painterly canopy boughs!)
  if (umbrellaSpots.length > 0) {
    const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.46, 5.8, 7), trunkMat, umbrellaSpots.length);
    const boughBase = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.4, 1), pineCanopyMat, umbrellaSpots.length);
    const boughLeft = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.9, 1), pineCanopyMat, umbrellaSpots.length);
    const boughRight = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.85, 1), pineCanopyMat, umbrellaSpots.length);
    const crownSunlit = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.1, 1), pineCanopyMat, umbrellaSpots.length);
    trunkInst.castShadow = true;
    boughBase.castShadow = true;
    boughBase.receiveShadow = true;
    boughLeft.castShadow = true;
    boughRight.castShadow = true;
    crownSunlit.castShadow = true;

    const shadeTint = new THREE.Color();
    const midTint = new THREE.Color();
    const sunTint = new THREE.Color();
    umbrellaSpots.forEach((t, i) => {
      const s = t.scale;
      const cosR = Math.cos(t.rot);
      const sinR = Math.sin(t.rot);
      dummy.position.set(t.x, t.y + 2.6 * s, t.z);
      dummy.rotation.set(0.05 * sinR, t.rot, 0.04 * cosR);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      // Deep shaded lower bough cluster
      dummy.position.set(t.x, t.y + 5.1 * s, t.z);
      dummy.rotation.set(0, t.rot, 0);
      dummy.scale.set(s * 1.45, s * 0.56, s * 1.38);
      dummy.updateMatrix();
      boughBase.setMatrixAt(i, dummy.matrix);

      // Asymmetric wind-sculpted lateral foliage lobes
      dummy.position.set(t.x + cosR * 1.55 * s, t.y + 5.75 * s, t.z + sinR * 1.55 * s);
      dummy.scale.set(s * 1.18, s * 0.52, s * 1.08);
      dummy.updateMatrix();
      boughLeft.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x - cosR * 1.45 * s, t.y + 5.95 * s, t.z - sinR * 1.45 * s);
      dummy.scale.set(s * 1.12, s * 0.50, s * 1.14);
      dummy.updateMatrix();
      boughRight.setMatrixAt(i, dummy.matrix);

      // Warm sunlit golden-emerald top foliage crown!
      dummy.position.set(t.x + 0.35 * s, t.y + 6.75 * s, t.z - 0.25 * s);
      dummy.scale.set(s * 1.24, s * 0.52, s * 1.18);
      dummy.updateMatrix();
      crownSunlit.setMatrixAt(i, dummy.matrix);

      const hue = 0.265 + (rnd() - 0.5) * 0.045;
      shadeTint.setHSL(hue + 0.04, 0.48, 0.30 + (rnd() - 0.5) * 0.05);
      midTint.setHSL(hue, 0.52, 0.43 + (rnd() - 0.5) * 0.06);
      sunTint.setHSL(hue - 0.035, 0.62, 0.55 + (rnd() - 0.5) * 0.06);
      boughBase.setColorAt(i, shadeTint);
      boughLeft.setColorAt(i, midTint);
      boughRight.setColorAt(i, midTint.clone().offsetHSL(-0.01, 0.04, 0.04));
      crownSunlit.setColorAt(i, sunTint);
    });
    group.add(trunkInst, boughBase, boughLeft, boughRight, crownSunlit);
  }

  // B) Sculpted Layered Tuscan Cypresses (tapered organic 3-tier silhouette)
  if (cypressSpots.length > 0) {
    const cTrunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.32, 3.0, 6), trunkMat, cypressSpots.length);
    const cLower = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.45, 1), cypressMat, cypressSpots.length);
    const cUpper = new THREE.InstancedMesh(new THREE.ConeGeometry(1.15, 7.6, 8), cypressMat, cypressSpots.length);
    cLower.castShadow = true;
    cUpper.castShadow = true;
    cUpper.receiveShadow = true;
    const tint = new THREE.Color();
    cypressSpots.forEach((t, i) => {
      dummy.position.set(t.x, t.y + 1.3 * t.scale, t.z);
      dummy.rotation.set(0, t.rot, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      cTrunk.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 3.6 * t.scale, t.z);
      dummy.scale.set(t.scale * 0.92, t.scale * 1.48, t.scale * 0.92);
      dummy.updateMatrix();
      cLower.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 6.9 * t.scale, t.z);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      cUpper.setMatrixAt(i, dummy.matrix);

      tint.setHSL(0.30 + (rnd() - 0.5) * 0.03, 0.46, 0.34 + (rnd() - 0.5) * 0.06);
      cLower.setColorAt(i, tint);
      cUpper.setColorAt(i, tint.clone().offsetHSL(-0.02, 0.06, 0.07));
    });
    group.add(cTrunk, cLower, cUpper);
  }

  // C) Sculpted Multi-Tiered Alpine Spruce/Cedar Firs with Delicate Snow-Dusted Crown Caps (NO white paper cones!)
  if (firSpots.length > 0) {
    const fTrunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.44, 3.8, 6), trunkMat, firSpots.length);
    const fTier1 = new THREE.InstancedMesh(new THREE.ConeGeometry(2.7, 4.4, 8), cypressMat, firSpots.length);
    const fTier2 = new THREE.InstancedMesh(new THREE.ConeGeometry(2.1, 3.8, 8), cypressMat, firSpots.length);
    const fTier3 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.35, 3.1, 8), cypressMat, firSpots.length);
    const fSnowCap = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.15, 1), snowFirMat, firSpots.length);
    fTier1.castShadow = true;
    fTier2.castShadow = true;
    fTier3.castShadow = true;
    const firCol = new THREE.Color();
    firSpots.forEach((t, i) => {
      const s = t.scale;
      dummy.position.set(t.x, t.y + 1.6 * s, t.z);
      dummy.rotation.set(0, t.rot, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      fTrunk.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 4.0 * s, t.z);
      dummy.rotation.set(0, t.rot, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      fTier1.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 6.2 * s, t.z);
      dummy.rotation.set(0, t.rot + 0.5, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      fTier2.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 8.1 * s, t.z);
      dummy.rotation.set(0, t.rot + 1.0, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      fTier3.setMatrixAt(i, dummy.matrix);

      // Subtle sculpted frost-dusting cushion ONLY on high-altitude snowline firs (y > 46m)
      const snowScale = t.y > 46 ? Math.min(1, (t.y - 46) / 14) * s : 0.001;
      dummy.position.set(t.x, t.y + 7.6 * s, t.z);
      dummy.rotation.set(0, t.rot, 0);
      dummy.scale.set(snowScale * 1.15, snowScale * 0.34, snowScale * 1.15);
      dummy.updateMatrix();
      fSnowCap.setMatrixAt(i, dummy.matrix);

      firCol.setHSL(0.36 + (rnd() - 0.5) * 0.03, 0.44, 0.23 + (rnd() - 0.5) * 0.04);
      fTier1.setColorAt(i, firCol);
      fTier2.setColorAt(i, firCol.clone().offsetHSL(-0.015, 0.05, 0.05));
      fTier3.setColorAt(i, firCol.clone().offsetHSL(-0.02, 0.08, 0.10));
    });
    group.add(fTrunk, fTier1, fTier2, fTier3, fSnowCap);
  }

  // D) Blooming Mediterranean Bougainvillea & Golden Mimosa Trees accenting Harbor & Citadel hillsides!
  const blossomCoords = [
    { x: -188, z: 144, s: 0.92, col: 0xe85a88 },
    { x: -162, z: 162, s: 0.86, col: 0xf4b844 },
    { x: -172, z: 184, s: 0.94, col: 0xe85a88 },
    { x: -124, z: 102, s: 0.96, col: 0xf4b844 },
    { x: -96, z: 68, s: 0.92, col: 0xe85a88 },
    { x: -46, z: 42, s: 1.05, col: 0xf4b844 },
    { x: 34, z: 12, s: 1.02, col: 0xe85a88 },
    { x: 228, z: 212, s: 0.95, col: 0xe85a88 },
    { x: 266, z: 188, s: 0.92, col: 0xf4b844 },
  ];
  const bTrunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.34, 4.4, 7), trunkMat, blossomCoords.length);
  const bCrown1 = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.1, 1), blossomMat, blossomCoords.length);
  const bCrown2 = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.65, 1), blossomMat, blossomCoords.length);
  bTrunkInst.castShadow = true;
  bCrown1.castShadow = true;
  bCrown2.castShadow = true;
  const bCol = new THREE.Color();
  blossomCoords.forEach((bc, i) => {
    const by = Math.max(2.2, sampleContinentalHeight(bc.x, bc.z));
    const s = bc.s;
    dummy.position.set(bc.x, by + 2.0 * s, bc.z);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    bTrunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(bc.x, by + 4.3 * s, bc.z);
    dummy.scale.set(s * 1.32, s * 0.76, s * 1.24);
    dummy.updateMatrix();
    bCrown1.setMatrixAt(i, dummy.matrix);

    dummy.position.set(bc.x + 0.65 * s, by + 5.1 * s, bc.z - 0.4 * s);
    dummy.scale.set(s * 1.12, s * 0.72, s * 1.08);
    dummy.updateMatrix();
    bCrown2.setMatrixAt(i, dummy.matrix);

    bCol.setHex(bc.col);
    bCrown1.setColorAt(i, bCol);
    bCrown2.setColorAt(i, bCol.clone().offsetHSL(0.01, 0.04, 0.08));
  });
  group.add(bTrunkInst, bCrown1, bCrown2);

  // ---------------------------------------------------------------------------
  // 2. 5,200 GPU WIND-SWAYING 3D GRASS & WILDFLOWER TUFTS
  // ---------------------------------------------------------------------------
  const blade1 = new THREE.PlaneGeometry(0.95, 1.15);
  blade1.translate(0, 0.55, 0);
  const blade2 = blade1.clone();
  blade2.rotateY(Math.PI / 2);
  // Merge two crossed quads into one single instanced tuft geometry
  const tuftGeo = new THREE.BufferGeometry();
  const p1 = blade1.attributes.position.array;
  const p2 = blade2.attributes.position.array;
  const n1 = blade1.attributes.normal.array;
  const n2 = blade2.attributes.normal.array;
  const u1 = blade1.attributes.uv.array;
  const u2 = blade2.attributes.uv.array;
  const posArr = new Float32Array(p1.length + p2.length);
  posArr.set(p1, 0);
  posArr.set(p2, p1.length);
  const normArr = new Float32Array(n1.length + n2.length);
  normArr.set(n1, 0);
  normArr.set(n2, n1.length);
  const uvArr = new Float32Array(u1.length + u2.length);
  uvArr.set(u1, 0);
  uvArr.set(u2, u1.length);
  tuftGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  tuftGeo.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
  tuftGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  tuftGeo.setIndex([0, 2, 1, 2, 3, 1, 4, 6, 5, 6, 7, 5]);

  // Procedural alpha-cutout painted grass tuft texture
  const tuftCanvas = document.createElement('canvas');
  tuftCanvas.width = 64;
  tuftCanvas.height = 64;
  const tctx = tuftCanvas.getContext('2d');
  tctx.clearRect(0, 0, 64, 64);
  for (let b = 0; b < 9; b++) {
    const bx = 10 + b * 5.5;
    const lean = (b - 4) * 2.4;
    tctx.strokeStyle = b % 3 === 0 ? '#9ed458' : '#65a83c';
    tctx.lineWidth = 3.4;
    tctx.lineCap = 'round';
    tctx.beginPath();
    tctx.moveTo(bx, 63);
    tctx.quadraticCurveTo(bx + lean * 0.5, 32, bx + lean, 8 + (b % 3) * 6);
    tctx.stroke();
  }
  const tuftTex = new THREE.CanvasTexture(tuftCanvas);
  tuftTex.colorSpace = THREE.SRGBColorSpace;

  const grassUniformTime = { value: 0 };
  const grassMat = new THREE.MeshStandardMaterial({
    map: tuftTex,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.82,
  });
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = grassUniformTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uWindTime;`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vec4 instWp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
         float sway = sin(uWindTime * 2.4 + instWp.x * 0.14 + instWp.z * 0.11) * 0.26 * uv.y;
         transformed.x += sway;
         transformed.z += sway * 0.6;`
      );
  };

  const grassSpots = [];
  for (let i = 0; i < 16000 && grassSpots.length < 5200; i++) {
    const x = (rnd() - 0.5) * 860;
    const z = (rnd() - 0.5) * 860;
    const y = sampleContinentalHeight(x, z);
    if (y < 2.9 || y > 54) continue;
    const n = sampleTerrainNormal(x, z);
    if (n.y < 0.8) continue;
    const road = distanceToRoad(x, z);
    if (road.dist < road.width * 0.62) continue;
    const { distance } = getNearestDistrict(x, z);
    if (distance < 19) continue;
    grassSpots.push({ x, y, z, s: 0.75 + rnd() * 0.75, r: rnd() * Math.PI });
  }

  if (grassSpots.length > 0) {
    const grassInst = new THREE.InstancedMesh(tuftGeo, grassMat, grassSpots.length);
    const gCol = new THREE.Color();
    grassSpots.forEach((g, i) => {
      dummy.position.set(g.x, g.y - 0.06, g.z);
      dummy.rotation.set(0, g.r, 0);
      dummy.scale.set(g.s, g.s, g.s);
      dummy.updateMatrix();
      grassInst.setMatrixAt(i, dummy.matrix);
      if (i % 13 === 0) {
        gCol.setHex(0xffe17a); // sun-gold broom wildflower
      } else if (i % 19 === 0) {
        gCol.setHex(0xb496e8); // Mediterranean coastal lavender
      } else if (i % 29 === 0) {
        gCol.setHex(0xf28268); // warm island poppy
      } else {
        gCol.setHSL(0.25 + (rnd() - 0.5) * 0.05, 0.52, 0.49 + (rnd() - 0.5) * 0.08);
      }
      grassInst.setColorAt(i, gCol);
    });
    group.add(grassInst);
  }

  // ---------------------------------------------------------------------------
  // 3. ROADSIDE BRASS-ARM LANTERN POSTS ALONG PAVED CAUSEWAYS + COASTAL BOULDERS
  // ---------------------------------------------------------------------------
  const postPositions = [];
  for (const road of ROAD_NETWORK) {
    const pts = road.points;
    for (let s = 0; s < pts.length - 1; s++) {
      const [ax, az] = pts[s];
      const [bx, bz] = pts[s + 1];
      const segLen = Math.hypot(bx - ax, bz - az);
      const steps = Math.max(2, Math.floor(segLen / 28));
      const nx = -(bz - az) / segLen;
      const nz = (bx - ax) / segLen;
      for (let k = 1; k < steps; k++) {
        const t = k / steps;
        const side = k % 2 === 0 ? 1 : -1;
        const px = ax + (bx - ax) * t + nx * (road.width * 0.54) * side;
        const pz = az + (bz - az) * t + nz * (road.width * 0.54) * side;
        const py = sampleContinentalHeight(px, pz);
        if (py > 2.2) postPositions.push({ x: px, y: py, z: pz });
      }
    }
  }

  if (postPositions.length > 0) {
    const lampPole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.16, 4.0, 6), trunkMat, postPositions.length);
    const lampOrb = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.32, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffcf75 }),
      postPositions.length
    );
    lampPole.castShadow = true;
    postPositions.forEach((p, i) => {
      dummy.position.set(p.x, p.y + 1.9, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      lampPole.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, p.y + 4.05, p.z);
      dummy.updateMatrix();
      lampOrb.setMatrixAt(i, dummy.matrix);
    });
    group.add(lampPole, lampOrb);
  }

  // Coastal & Hillside Limestone Boulders
  const boulderSpots = [];
  for (let i = 0; i < 1600 && boulderSpots.length < 220; i++) {
    const x = (rnd() - 0.5) * 980;
    const z = (rnd() - 0.5) * 980;
    const y = sampleContinentalHeight(x, z);
    if (y < -1.0 || y > 48) continue;
    const road = distanceToRoad(x, z);
    if (road.dist < road.width * 0.9) continue;
    const { distance } = getNearestDistrict(x, z);
    if (distance < 24) continue;
    boulderSpots.push({ x, y, z, sx: 1.2 + rnd() * 2.4, sy: 0.8 + rnd() * 1.6, sz: 1.2 + rnd() * 2.4, r: rnd() * 6.28 });
  }
  if (boulderSpots.length > 0) {
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0xb7a489,
      map: pbr.cliff.map,
      bumpMap: pbr.cliff.bumpMap,
      bumpScale: 1.0,
      roughness: 0.88,
    });
    const rockInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.0, 0), rockMat, boulderSpots.length);
    rockInst.castShadow = true;
    rockInst.receiveShadow = true;
    boulderSpots.forEach((b, i) => {
      dummy.position.set(b.x, b.y + b.sy * 0.3, b.z);
      dummy.rotation.set(b.r * 0.2, b.r, 0);
      dummy.scale.set(b.sx, b.sy, b.sz);
      dummy.updateMatrix();
      rockInst.setMatrixAt(i, dummy.matrix);
    });
    group.add(rockInst);
  }

  // ---------------------------------------------------------------------------
  // 4. 24 COLLECTIBLE GOLDEN SUN-SHARDS (Roads, Reef Sea Lanes & Thermal Sky!)
  // ---------------------------------------------------------------------------
  const shards = [];
  const shardCoreMat = new THREE.MeshBasicMaterial({ color: 0xffe484 });
  const shardRingMat = new THREE.MeshStandardMaterial({
    color: 0xf4bd4f,
    metalness: 0.85,
    roughness: 0.22,
    envMap: pbr.envMap,
  });

  const shardCoords = [
    // 10 along scenic roads & overlooks
    { x: -162, z: 148, air: 2.2 },
    { x: -112, z: 98, air: 2.2 },
    { x: -58, z: 46, air: 2.2 },
    { x: -108, z: -38, air: 2.2 },
    { x: -205, z: -62, air: 2.2 },
    { x: -272, z: -76, air: 2.2 },
    { x: -52, z: -124, air: 2.2 },
    { x: -96, z: -222, air: 2.2 },
    { x: 108, z: -58, air: 2.2 },
    { x: 184, z: -114, air: 2.2 },
    // 8 across Windskiff coral shoals & sea-arch channels
    { x: -132, z: 112, sea: true },
    { x: -72, z: 196, sea: true },
    { x: -18, z: 262, sea: true },
    { x: 96, z: 274, sea: true },
    { x: 176, z: 242, sea: true },
    { x: 134, z: 208, sea: true }, // right under the Coral Sea-Arch!
    { x: 224, z: 132, sea: true },
    { x: 142, z: 54, sea: true },
    // 6 in high Glider canyon & thermal sky lanes
    { x: 205, z: -118, fixedY: 46 },
    { x: 275, z: -175, fixedY: 24 }, // right through the center arch of Amber Gorge Viaduct!
    { x: 256, z: -188, fixedY: 38 },
    { x: -175, z: 46, fixedY: 42 },
    { x: -215, z: -210, fixedY: 58 },
    { x: 24, z: -18, fixedY: 64 },
  ];

  shardCoords.forEach((sc, idx) => {
    let baseY = 2.4;
    if (sc.fixedY !== undefined) {
      baseY = sc.fixedY;
    } else if (sc.sea) {
      baseY = 2.4;
    } else {
      baseY = Math.max(1.5, sampleContinentalHeight(sc.x, sc.z)) + (sc.air || 2.2);
    }

    const holder = new THREE.Group();
    holder.position.set(sc.x, baseY, sc.z);
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), shardCoreMat);
    crystal.scale.set(0.8, 1.35, 0.8);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.12, 6, 20), shardRingMat);
    holder.add(crystal, halo);
    group.add(holder);

    shards.push({
      index: idx,
      x: sc.x,
      y: baseY,
      z: sc.z,
      baseY,
      collected: false,
      group: holder,
      holder,
      crystal,
      halo,
    });
  });

  // Ensure every district landmark variable is referenced cleanly
  if (LANDMARK_DISTRICTS.length === 0) console.log('No districts');

  scene.add(group);

  return {
    group,
    shards,
    updateFoliage(elapsed) {
      grassUniformTime.value = elapsed;
      canopyUniformTime.value = elapsed;
      for (const s of shards) {
        if (s.collected) continue;
        s.holder.position.y = s.baseY + Math.sin(elapsed * 2.5 + s.index) * 0.42;
        s.crystal.rotation.y = elapsed * 1.9 + s.index;
        s.halo.rotation.x = elapsed * 1.4 + s.index * 0.5;
        s.halo.rotation.y = -elapsed * 1.1;
      }
    },
    updateFoliageAndShards(elapsed) {
      this.updateFoliage(elapsed);
    },
  };
}
