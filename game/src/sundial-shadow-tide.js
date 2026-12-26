// Original Core World-Altering Mechanic: The Great Sundial's Living Gnomon Shadow-Tide.
// Rotating the Great Sundial ([Q]/[R]) sweeps a 60-degree shadow sector across the 3D ocean:
//   - Inside the Shadow Sector: the sea physically parts, exposing walkable Sunken Marble Causeways & glowing Moon-Relics.
//   - Outside the Shadow Sector (Sunlit): Golden Thermal Updrafts ignite for gliding & Trade Winds accelerate the Windskiff.

import * as THREE from 'three';

export const CITADEL_PIVOT = { x: 0, z: -15 };
export const SHADOW_HALF_WIDTH = 0.46; // ~52.7 deg total shadow wedge

export const SOLAR_HOURS = [
  {
    id: 'harbor-ebb',
    roman: 'IV',
    name: 'Harbor Low-Tide',
    shadowAngle: -0.85, // SW — parts Lantern Harbor Cove!
    exposedId: 'harbor-shadow-bridge',
    summary: 'Shadow parts Harbor Bay · Sunken Bridge walkable',
  },
  {
    id: 'reef-parting',
    roman: 'VIII',
    name: 'Reef Parting',
    shadowAngle: 0.54, // SE — parts Coral Sea-Arch Reef!
    exposedId: 'reef-shadow-road',
    summary: 'Shadow parts Coral Reef · Sea-Arch road dry',
  },
  {
    id: 'canyon-zenith',
    roman: 'XII',
    name: 'Canyon Zenith',
    shadowAngle: 2.10, // NE — parts Amber Gorge Riverbed!
    exposedId: 'canyon-river-ford',
    summary: 'Shadow parts Gorge Floor · Reef & Harbor sunlit',
  },
  {
    id: 'frostpeak-eclipse',
    roman: 'XVI',
    name: 'Frostpeak Eclipse',
    shadowAngle: -2.31, // NW — parts Frostpeak Strait!
    exposedId: 'frostpeak-tidal-way',
    summary: 'Shadow parts Alpine Strait · Canyon thermals blazing',
  },
];

// 4 Ancient Sunken Marble Causeways resting just below normal sea level (exposed & walkable under the Gnomon Shadow!)
export const SUNKEN_CAUSEWAYS = [
  {
    id: 'harbor-shadow-bridge',
    name: 'Harbor Sunken Causeway',
    hourIndex: 0,
    azimuth: -0.85,
    width: 9.6,
    deckY: 0.35,
    points: [
      [-174, 132],
      [-146, 86],
      [-108, 44],
      [-64, 16],
    ],
    moonRelics: [
      { id: 'moon-harbor-1', name: 'Tidekeeper Pearl', x: -146, z: 86 },
      { id: 'moon-harbor-2', name: 'Lantern Shoal Prism', x: -108, z: 44 },
    ],
  },
  {
    id: 'reef-shadow-road',
    name: 'Coral Arch Shadow-Road',
    hourIndex: 1,
    azimuth: 0.54,
    width: 9.4,
    deckY: 0.35,
    points: [
      [82, 266],
      [114, 234],
      [148, 212],
      [186, 206],
    ],
    moonRelics: [
      { id: 'moon-reef-1', name: 'Sea-Arch Moon-Glass', x: 134, z: 218 },
      { id: 'moon-reef-2', name: 'Beacon Tide Opal', x: 174, z: 208 },
    ],
  },
  {
    id: 'canyon-river-ford',
    name: 'Amber Gorge Sunken Ford',
    hourIndex: 2,
    azimuth: 2.10,
    width: 8.6,
    deckY: 0.35,
    points: [
      [304, -130],
      [286, -158],
      [270, -184],
      [252, -214],
    ],
    moonRelics: [
      { id: 'moon-canyon-1', name: 'Aqueduct Abyss Pearl', x: 278, z: -170 },
    ],
  },
  {
    id: 'frostpeak-tidal-way',
    name: 'Frostpeak Tidal Bridge',
    hourIndex: 3,
    azimuth: -2.31,
    width: 8.8,
    deckY: 0.35,
    points: [
      [-260, -140],
      [-228, -196],
      [-196, -248],
      [-168, -286],
    ],
    moonRelics: [
      { id: 'moon-frost-1', name: 'Glacier Tide Shard', x: -214, z: -220 },
    ],
  },
];

export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function pointToSegDist(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const lenSq = vx * vx + vz * vz;
  let t = lenSq > 1e-6 ? ((px - ax) * vx + (pz - az) * vz) / lenSq : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
}

export function getShadowTideFactor(x, z, shadowAngle) {
  const dx = x - CITADEL_PIVOT.x;
  const dz = z - CITADEL_PIVOT.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 42 || dist > 475) return 0;
  const ang = Math.atan2(dx, dz);
  const diff = Math.abs(wrapAngle(ang - shadowAngle));
  if (diff >= SHADOW_HALF_WIDTH) return 0;
  const angFade = 1 - Math.pow(diff / SHADOW_HALF_WIDTH, 2.2);
  const innerFade = Math.min(1, Math.max(0, (dist - 42) / 36));
  const outerFade = Math.min(1, Math.max(0, (475 - dist) / 55));
  return angFade * innerFade * outerFade;
}

export function isPointInShadowTide(x, z, shadowAngle) {
  return getShadowTideFactor(x, z, shadowAngle) > 0.22;
}

export function sampleSunkenCausewayHeight(x, z, shadowAngle) {
  let maxH = -999;
  for (const cw of SUNKEN_CAUSEWAYS) {
    // Only rises & becomes dry walkable when the Great Sundial's Gnomon Shadow falls on this strait!
    const exposed = Math.abs(wrapAngle(cw.azimuth - shadowAngle)) < SHADOW_HALF_WIDTH * 0.85;
    if (!exposed) continue;
    const pts = cw.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const d = pointToSegDist(x, z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      if (d < cw.width * 0.56) {
        maxH = Math.max(maxH, cw.deckY);
      }
    }
  }
  return maxH;
}

export function createSundialShadowTideSystem(scene, pbr) {
  const root = new THREE.Group();
  root.name = 'SundialShadowTide3D';

  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xf1ece0,
    map: pbr.cobble.map,
    bumpMap: pbr.cobble.bumpMap,
    bumpScale: 0.42,
    roughness: 0.56,
    metalness: 0.06,
  });

  const runeStoneMat = new THREE.MeshStandardMaterial({
    color: 0x3f717c,
    map: pbr.masonry.map,
    bumpMap: pbr.masonry.bumpMap,
    bumpScale: 0.55,
    roughness: 0.48,
    metalness: 0.14,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4be52,
    metalness: 0.86,
    roughness: 0.24,
    envMap: pbr.envMap,
  });

  // Custom Animated GLSL Parted Sea-Wall Shader (living translucent curling turquoise ocean walls held back on either side of exposed bridges!)
  const partedWallUniforms = {
    uTime: { value: 0 },
  };
  const partedWallMat = new THREE.ShaderMaterial({
    uniforms: partedWallUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float wave = sin(uv.x * 16.0 - uTime * 3.2) * 0.18 + cos(uv.x * 9.0 + uTime * 2.1) * 0.12;
        p.x += wave * uv.y;
        p.y += sin(uv.x * 12.0 + uTime * 2.6) * 0.14 * uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float flow1 = sin(vUv.x * 26.0 - uTime * 3.6 + sin(vUv.y * 8.0) * 1.4) * 0.5 + 0.5;
        float flow2 = cos(vUv.x * 14.0 + vUv.y * 12.0 - uTime * 4.4) * 0.5 + 0.5;
        float caust = pow(flow1 * flow2, 1.6);

        vec3 deepTeal = vec3(0.05, 0.52, 0.68);
        vec3 brightAqua = vec3(0.24, 0.92, 0.88);
        vec3 foamWhite = vec3(0.95, 1.0, 1.0);

        vec3 col = mix(deepTeal, brightAqua, vUv.y * 0.78 + caust * 0.35);
        float crestFoam = smoothstep(0.66, 0.96, vUv.y + (flow1 - 0.5) * 0.16);
        float baseFoam = (1.0 - smoothstep(0.0, 0.22, vUv.y)) * 0.65;
        col = mix(col, foamWhite, clamp(crestFoam + baseFoam * flow2, 0.0, 1.0));

        float endFade = smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.92, 1.0, vUv.x));
        float topFade = 1.0 - smoothstep(0.88, 1.0, vUv.y);
        float alpha = (0.18 + crestFoam * 0.34 + caust * 0.14) * endFade * (0.20 + 0.80 * topFade);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.56));
      }
    `,
  });

  function createCurlingPartedWallGeo(length, height, sideSign) {
    const segZ = 20;
    const segY = 7;
    const verts = [];
    const uvs = [];
    const idx = [];
    for (let iz = 0; iz <= segZ; iz++) {
      const u = iz / segZ;
      const z = (u - 0.5) * length;
      for (let iy = 0; iy <= segY; iy++) {
        const v = iy / segY; // 0 = base near bridge, 1 = curled wave crest
        // Sweeps gracefully outward from bridge edge and curls slightly inward at the foaming top lip!
        const outward = sideSign * (0.35 + Math.sin(v * Math.PI * 0.68) * 2.15 - Math.pow(v, 3.0) * 0.85);
        const y = -0.35 + Math.pow(v, 0.88) * height;
        verts.push(outward, y, z);
        uvs.push(u, v);
      }
    }
    for (let iz = 0; iz < segZ; iz++) {
      for (let iy = 0; iy < segY; iy++) {
        const a = iz * (segY + 1) + iy;
        const b = (iz + 1) * (segY + 1) + iy;
        const c = (iz + 1) * (segY + 1) + (iy + 1);
        const d = iz * (segY + 1) + (iy + 1);
        idx.push(a, b, d, b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  // 1. Giant Translucent 3D Sweeping Gnomon Shadow Wedge radiating from Great Sundial Citadel across the sea!
  const wedgeGroup = new THREE.Group();
  wedgeGroup.position.set(CITADEL_PIVOT.x, 0.25, CITADEL_PIVOT.z);

  // Build custom sector fan geometry pointing along local +Z when rotation.y = shadowAngle!
  const segs = 28;
  const innerR = 46;
  const outerR = 460;
  const positions = [];
  const indices = [];
  for (let i = 0; i <= segs; i++) {
    const a = -SHADOW_HALF_WIDTH + (i / segs) * (SHADOW_HALF_WIDTH * 2);
    const sa = Math.sin(a);
    const ca = Math.cos(a);
    positions.push(sa * innerR, 0.0, ca * innerR);
    positions.push(sa * outerR, 0.0, ca * outerR);
    if (i < segs) {
      const b = i * 2;
      indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  const fanGeo = new THREE.BufferGeometry();
  fanGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  fanGeo.setIndex(indices);
  fanGeo.computeVertexNormals();

  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x09223a,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const shadowWedge = new THREE.Mesh(fanGeo, shadowMat);
  wedgeGroup.add(shadowWedge);

  // Glowing golden-cyan Gnomon Edge Rays marking the two borders of the parted Shadow-Tide!
  const rayMat = new THREE.MeshBasicMaterial({
    color: 0x62f5e6,
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const side of [-1, 1]) {
    const a = side * SHADOW_HALF_WIDTH;
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(3.2, outerR - innerR), rayMat);
    beam.rotation.x = -Math.PI / 2;
    const midR = (innerR + outerR) * 0.5;
    beam.position.set(Math.sin(a) * midR, 0.35, Math.cos(a) * midR);
    beam.rotation.z = -a;
    wedgeGroup.add(beam);
  }
  root.add(wedgeGroup);

  // 2. Build all 4 Sunken Ancient Marble Causeways + Carved Sea-Obelisks + 6 Bioluminescent Moon-Relics
  const causewayMeshes = [];
  const moonRelics = [];

  for (const cw of SUNKEN_CAUSEWAYS) {
    const cwGroup = new THREE.Group();
    const runeMat = new THREE.MeshBasicMaterial({
      color: 0x5ff7e4,
      transparent: true,
      opacity: 0.85,
    });

    const pts = cw.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[i + 1];
      const segLen = Math.hypot(bx - ax, bz - az);
      const yaw = Math.atan2(bx - ax, bz - az);
      const mx = (ax + bx) * 0.5;
      const mz = (az + bz) * 0.5;

      // Stepped ancient marble causeway slab (extends down to seabed -5m so it looks like a massive sunken monument!)
      const slabGroup = new THREE.Group();
      slabGroup.position.set(mx, 0, mz);
      slabGroup.rotation.y = yaw;

      const deck = new THREE.Mesh(new THREE.BoxGeometry(cw.width, 1.35, segLen + 2.4), marbleMat);
      deck.position.y = -0.35;
      deck.receiveShadow = true;
      deck.castShadow = true;
      slabGroup.add(deck);

      const foundation = new THREE.Mesh(new THREE.BoxGeometry(cw.width + 2.4, 4.4, segLen + 2.8), runeStoneMat);
      foundation.position.y = -3.1;
      slabGroup.add(foundation);

      // Glowing bioluminescent cyan tide-strips, sculpted curling parted-sea water walls & carved obelisk bollards!
      for (const sideSign of [-1, 1]) {
        const sx = sideSign * cw.width * 0.46;
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, segLen + 1.2), runeMat);
        strip.position.set(sx, 0.36, 0);
        slabGroup.add(strip);

        // Sculpted animated curling ocean surge wall held parted alongside the sunken marble bridge!
        const curlWall = new THREE.Mesh(createCurlingPartedWallGeo(segLen + 2.2, 2.75, sideSign), partedWallMat);
        curlWall.position.set(sideSign * (cw.width * 0.52), 0.12, 0);
        slabGroup.add(curlWall);

        for (const zFrac of [-0.36, 0.36]) {
          const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.44, 2.7, 6), runeStoneMat);
          obelisk.position.set(sx * 1.06, 1.35, zFrac * segLen);
          obelisk.castShadow = true;
          const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), runeMat);
          cap.position.set(sx * 1.06, 2.98, zFrac * segLen);
          slabGroup.add(obelisk, cap);
        }
      }

      // Iconic Ancient Sunken Stone Torii/Archway framing the middle segment of each parted Shadow-Tide bridge!
      if (i === 1) {
        const torii = new THREE.Group();
        for (const ax of [-cw.width * 0.52, cw.width * 0.52]) {
          const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 7.2, 8), runeStoneMat);
          pillar.position.set(ax, 3.6, 0);
          pillar.castShadow = true;
          torii.add(pillar);
        }
        const archBeam = new THREE.Mesh(new THREE.BoxGeometry(cw.width + 2.8, 0.95, 1.15), marbleMat);
        archBeam.position.set(0, 7.35, 0);
        const crestRune = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 0), runeMat);
        crestRune.position.set(0, 8.55, 0);
        torii.add(archBeam, crestRune);
        cwGroup.userData.torii = torii;
        slabGroup.add(torii);
      }

      cwGroup.add(slabGroup);
    }

    root.add(cwGroup);
    causewayMeshes.push({ def: cw, group: cwGroup, runeMat, exposedAmount: 0 });

    // 6 Collectible Bioluminescent Moon-Relics resting along the sunken causeways
    for (const mr of cw.moonRelics) {
      const relicGroup = new THREE.Group();
      relicGroup.position.set(mr.x, 1.8, mr.z);

      const pearlMat = new THREE.MeshBasicMaterial({ color: 0x7ffdf0 });
      const pearl = new THREE.Mesh(new THREE.OctahedronGeometry(0.92, 1), pearlMat);
      const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.11, 6, 22), goldMat);
      const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.08, 6, 18), pearlMat);
      ringB.rotation.x = Math.PI / 2;
      relicGroup.add(pearl, ringA, ringB);
      root.add(relicGroup);

      moonRelics.push({
        ...mr,
        causewayId: cw.id,
        azimuth: cw.azimuth,
        collected: false,
        exposed: false,
        group: relicGroup,
        pearl,
        ringA,
        ringB,
      });
    }
  }

  scene.add(root);

  let hourIndex = 0;
  let currentAngle = SOLAR_HOURS[0].shadowAngle;
  let targetAngle = SOLAR_HOURS[0].shadowAngle;

  function setHourIndex(idx, instant = false) {
    hourIndex = ((idx % SOLAR_HOURS.length) + SOLAR_HOURS.length) % SOLAR_HOURS.length;
    targetAngle = SOLAR_HOURS[hourIndex].shadowAngle;
    if (instant) {
      currentAngle = targetAngle;
    }
    return SOLAR_HOURS[hourIndex];
  }

  function rotateHour(delta) {
    return setHourIndex(hourIndex + delta, false);
  }

  function updateShadowTide(dt, elapsed) {
    partedWallUniforms.uTime.value = elapsed;
    // Smoothly sweep the Great Sundial's Gnomon Shadow across the archipelago!
    const diff = wrapAngle(targetAngle - currentAngle);
    currentAngle = wrapAngle(currentAngle + diff * Math.min(1, dt * 4.5));
    wedgeGroup.rotation.y = currentAngle;

    for (const cw of causewayMeshes) {
      const angDist = Math.abs(wrapAngle(cw.def.azimuth - currentAngle));
      const targetExposed = angDist < SHADOW_HALF_WIDTH * 0.88 ? 1 : 0;
      cw.exposedAmount += (targetExposed - cw.exposedAmount) * Math.min(1, dt * 5.0);

      // When exposed by Shadow-Tide: rises cleanly to walkable deckY (+0.35m above parted sea).
      // When flooded by sunlight: rests cleanly submerged below the waves (-3.45m -> clear for Windskiff & canyon rapids!).
      cw.group.position.y = -3.45 + cw.exposedAmount * 3.80;
      cw.runeMat.opacity = 0.16 + cw.exposedAmount * 0.78;
      if (cw.group.userData.torii) {
        cw.group.userData.torii.visible = cw.exposedAmount > 0.15;
        cw.group.userData.torii.scale.y = Math.max(0.05, cw.exposedAmount);
      }
    }

    for (const mr of moonRelics) {
      const angDist = Math.abs(wrapAngle(mr.azimuth - currentAngle));
      mr.exposed = angDist < SHADOW_HALF_WIDTH * 0.88;
      mr.group.visible = !mr.collected && mr.exposed;
      if (mr.group.visible) {
        mr.group.position.y = 2.05 + Math.sin(elapsed * 2.8 + mr.x) * 0.35;
        mr.pearl.rotation.y = elapsed * 2.0;
        mr.ringA.rotation.x = elapsed * 1.4;
        mr.ringA.rotation.y = -elapsed * 1.1;
        mr.ringB.rotation.z = elapsed * 1.8;
      }
    }
  }

  return {
    root,
    moonRelics,
    causeways: SUNKEN_CAUSEWAYS,
    getHourIndex: () => hourIndex,
    getCurrentHour: () => SOLAR_HOURS[hourIndex],
    getShadowAngle: () => currentAngle,
    getShadowHalfWidth: () => SHADOW_HALF_WIDTH,
    isExposedCauseway: (id) => {
      const cw = SUNKEN_CAUSEWAYS.find((c) => c.id === id);
      return cw ? Math.abs(wrapAngle(cw.azimuth - currentAngle)) < SHADOW_HALF_WIDTH * 0.88 : false;
    },
    isInShadow: (x, z) => isPointInShadowTide(x, z, currentAngle),
    sampleBridgeHeight: (x, z) => sampleSunkenCausewayHeight(x, z, currentAngle),
    setHourIndex,
    rotateHour,
    updateShadowTide,
  };
}
