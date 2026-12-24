// Lush instanced Mediterranean flora: 3,200+ wind-swaying 3D grass & wildflower tufts, multi-tier umbrella pines & cypresses,
// craggy moss-capped natural rock sea-arches, harbor lantern garlands, moored dock boat, and Sun-Shards.

import * as THREE from 'three';
import { CAUSEWAYS, LANDMARKS } from './config.js';
import { distanceToCauseway, getNearestLandmark, sampleTerrainHeight } from './terrain.js';

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Build a crossed 3-blade grass tuft geometry for rich 3D volume from every camera angle
function createGrassTuftGeometry() {
  const geos = [];
  for (let b = 0; b < 3; b++) {
    const angle = (b * Math.PI) / 3;
    const plane = new THREE.PlaneGeometry(0.95, 1.15, 1, 2);
    // Taper top vertices into pointed grass blades
    const pos = plane.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) + 0.575; // shift base to y=0
      pos.setY(i, y);
      if (y > 0.9) {
        pos.setX(i, pos.getX(i) * 0.28);
      } else if (y > 0.4) {
        pos.setX(i, pos.getX(i) * 0.78);
      }
    }
    plane.rotateY(angle);
    geos.push(plane);
  }

  // Merge the 3 crossed blades into one compact BufferGeometry
  const totalVerts = geos.reduce((acc, g) => acc + g.attributes.position.count, 0);
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices = [];

  let vOffset = 0;
  for (const g of geos) {
    positions.set(g.attributes.position.array, vOffset * 3);
    normals.set(g.attributes.normal.array, vOffset * 3);
    uvs.set(g.attributes.uv.array, vOffset * 2);
    const idx = g.index.array;
    for (let i = 0; i < idx.length; i++) indices.push(idx[i] + vOffset);
    vOffset += g.attributes.position.count;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setIndex(indices);
  // Upward-biased normal so grass catches warm golden sunlight evenly without harsh dark backfaces
  for (let i = 0; i < totalVerts; i++) {
    normals[i * 3] *= 0.25;
    normals[i * 3 + 1] = 0.94;
    normals[i * 3 + 2] *= 0.25;
  }
  merged.attributes.normal.needsUpdate = true;
  return merged;
}

export function buildWorldPropsAndFlora(scene, textures) {
  const group = new THREE.Group();
  group.name = 'WorldFloraAndProps';
  const rand = seededRand(20261224);
  const dummy = new THREE.Object3D();
  const cColor = new THREE.Color();

  // 1. Multi-Tiered Stylized Mediterranean Cypresses, Umbrella Pines & Blossom Shrubs
  const treeSpots = [];
  for (let i = 0; i < 950; i++) {
    const x = (rand() - 0.5) * 940;
    const z = (rand() - 0.5) * 940;
    const y = sampleTerrainHeight(x, z);
    if (y < 3.1 || y > 37) continue;
    const road = distanceToCauseway(x, z);
    if (road.dist < road.width * 1.18) continue;

    let tooClose = false;
    for (const lm of LANDMARKS) {
      if (Math.hypot(x - lm.x, z - lm.z) < 26) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;

    const { landmark } = getNearestLandmark(x, z);
    if (landmark.id === 'amber-viaduct' && rand() < 0.68) continue;

    const scale = 0.82 + rand() * 1.12;
    const kind =
      landmark.id === 'pine-observatory'
        ? 'alpine'
        : rand() < 0.45
          ? 'umbrella'
          : 'cypress';
    treeSpots.push({ x, y, z, scale, rot: rand() * Math.PI * 2, kind });
    if (treeSpots.length >= 340) break;
  }

  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.54, 4.4, 7);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x7a5336,
    map: textures?.woodPlanks ?? null,
    roughness: 0.88,
  });
  // Warm sunlit foliage material with subtle warm emissive bounce so shadows stay rich teal-emerald (never dead black!)
  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.78,
    emissive: 0x163322,
    emissiveIntensity: 0.34,
  });

  const tier1Geo = new THREE.DodecahedronGeometry(2.35, 1);
  const tier2Geo = new THREE.ConeGeometry(2.25, 4.8, 9);
  const tier3Geo = new THREE.ConeGeometry(1.65, 4.2, 9);

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeSpots.length);
  const tier1 = new THREE.InstancedMesh(tier1Geo, foliageMat, treeSpots.length);
  const tier2 = new THREE.InstancedMesh(tier2Geo, foliageMat, treeSpots.length);
  const tier3 = new THREE.InstancedMesh(tier3Geo, foliageMat, treeSpots.length);
  trunks.castShadow = true;
  tier1.castShadow = true;
  tier2.castShadow = true;
  tier3.castShadow = true;
  tier1.receiveShadow = true;
  tier2.receiveShadow = true;

  treeSpots.forEach((t, i) => {
    dummy.position.set(t.x, t.y + 1.9 * t.scale, t.z);
    dummy.rotation.set((rand() - 0.5) * 0.08, t.rot, (rand() - 0.5) * 0.08);
    dummy.scale.set(t.scale, t.scale, t.scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    const shade = 0.88 + (i % 6) * 0.05;
    if (t.kind === 'umbrella') {
      // Mediterranean Stone Umbrella Pine (broad sunlit cushion canopy!)
      cColor.setRGB(0.32 * shade, 0.62 * shade, 0.30 * shade);
      dummy.position.set(t.x, t.y + 5.1 * t.scale, t.z);
      dummy.scale.set(t.scale * 1.48, t.scale * 0.68, t.scale * 1.42);
      dummy.updateMatrix();
      tier1.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x + 0.6 * t.scale, t.y + 6.2 * t.scale, t.z - 0.4 * t.scale);
      dummy.scale.set(t.scale * 1.15, t.scale * 0.52, t.scale * 1.15);
      dummy.updateMatrix();
      tier2.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x - 0.5 * t.scale, t.y + 6.5 * t.scale, t.z + 0.5 * t.scale);
      dummy.scale.set(t.scale * 0.95, t.scale * 0.45, t.scale * 0.95);
      dummy.updateMatrix();
      tier3.setMatrixAt(i, dummy.matrix);
    } else if (t.kind === 'alpine') {
      // Layered 3-tier Alpine Cedar
      cColor.setRGB(0.22 * shade, 0.52 * shade, 0.33 * shade);
      dummy.position.set(t.x, t.y + 3.8 * t.scale, t.z);
      dummy.scale.set(t.scale * 1.05, t.scale * 0.85, t.scale * 1.05);
      dummy.updateMatrix();
      tier1.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 5.8 * t.scale, t.z);
      dummy.scale.set(t.scale * 1.1, t.scale * 1.0, t.scale * 1.1);
      dummy.updateMatrix();
      tier2.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 8.1 * t.scale, t.z);
      dummy.scale.set(t.scale * 0.95, t.scale * 1.05, t.scale * 0.95);
      dummy.updateMatrix();
      tier3.setMatrixAt(i, dummy.matrix);
    } else {
      // Slender Golden-Tipped Tuscan Cypress
      cColor.setRGB(0.36 * shade, 0.60 * shade, 0.28 * shade);
      dummy.position.set(t.x, t.y + 3.8 * t.scale, t.z);
      dummy.scale.set(t.scale * 0.65, t.scale * 1.15, t.scale * 0.65);
      dummy.updateMatrix();
      tier1.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 6.0 * t.scale, t.z);
      dummy.scale.set(t.scale * 0.68, t.scale * 1.15, t.scale * 0.68);
      dummy.updateMatrix();
      tier2.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 8.2 * t.scale, t.z);
      dummy.scale.set(t.scale * 0.58, t.scale * 1.1, t.scale * 0.58);
      dummy.updateMatrix();
      tier3.setMatrixAt(i, dummy.matrix);
    }

    tier1.setColorAt(i, cColor);
    tier2.setColorAt(i, cColor.clone().multiplyScalar(1.08));
    tier3.setColorAt(i, cColor.clone().multiplyScalar(1.16));
  });
  group.add(trunks, tier1, tier2, tier3);

  // 2. 3,200 GPU Wind-Animated 3D Grass & Wildflower Clusters across meadows & harbors!
  const grassSpots = [];
  // Concentrate rich grass around Lantern Harbor vista, causeway shoulders, and all islands
  for (let i = 0; i < 9500; i++) {
    // Bias 35% of samples near visible islands/harbor for ultra-lush foreground density
    let x;
    let z;
    if (i < 2400) {
      const lm = LANDMARKS[i % LANDMARKS.length];
      const a = rand() * Math.PI * 2;
      const r = 10 + Math.sqrt(rand()) * (lm.radius * 0.92);
      x = lm.x + Math.cos(a) * r;
      z = lm.z + Math.sin(a) * r;
    } else {
      x = (rand() - 0.5) * 860;
      z = (rand() - 0.5) * 860;
    }
    const y = sampleTerrainHeight(x, z);
    if (y < 2.3 || y > 39) continue;
    const road = distanceToCauseway(x, z);
    if (road.dist < road.width * 0.56) continue;

    grassSpots.push({ x, y, z, s: 0.72 + rand() * 0.85, rot: rand() * Math.PI });
    if (grassSpots.length >= 3200) break;
  }

  const grassGeo = createGrassTuftGeometry();
  const grassUniforms = { uTime: { value: 0 } };
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.82,
    side: THREE.DoubleSide,
    emissive: 0x1d3818,
    emissiveIntensity: 0.25,
  });
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = grassUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uTime;`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vec4 instWp = instanceMatrix * vec4(transformed, 1.0);
         float sway = sin(uTime * 2.4 + instWp.x * 0.14 + instWp.z * 0.11) * 0.26 * transformed.y;
         transformed.x += sway;
         transformed.z += sway * 0.6;`
      );
  };

  const grassMesh = new THREE.InstancedMesh(grassGeo, grassMat, grassSpots.length);
  grassSpots.forEach((g, i) => {
    dummy.position.set(g.x, g.y - 0.08, g.z);
    dummy.rotation.set(0, g.rot, 0);
    dummy.scale.set(g.s, g.s * (0.85 + (i % 4) * 0.15), g.s);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(i, dummy.matrix);

    const { landmark } = getNearestLandmark(g.x, g.z);
    if (i % 17 === 0) {
      // Golden marigold / wildflower cluster accent!
      cColor.setRGB(0.96, 0.78, 0.28);
    } else if (i % 29 === 0) {
      // Coral coastal wildflower accent!
      cColor.setRGB(0.92, 0.46, 0.36);
    } else if (landmark.id === 'saltglass-ridge') {
      cColor.setRGB(0.76, 0.74, 0.34);
    } else if (landmark.id === 'amber-viaduct') {
      cColor.setRGB(0.72, 0.56, 0.28);
    } else {
      const tint = 0.88 + (i % 5) * 0.06;
      cColor.setRGB(0.42 * tint, 0.68 * tint, 0.28 * tint);
    }
    grassMesh.setColorAt(i, cColor);
  });
  group.add(grassMesh);

  // 3. Textured Craggy Limestone Boulders
  const rockGeo = new THREE.DodecahedronGeometry(2.2, 1);
  const rPos = rockGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const vx = rPos.getX(i);
    const vy = rPos.getY(i);
    const vz = rPos.getZ(i);
    const jag = 0.84 + 0.26 * Math.sin(vx * 2.3 + vy * 1.7 - vz * 2.1);
    rPos.setXYZ(i, vx * jag, vy * jag * 0.78, vz * jag);
  }
  rockGeo.computeVertexNormals();

  const rockMat = new THREE.MeshStandardMaterial({
    color: 0xd8ccb6,
    map: textures?.cliffMap ?? null,
    roughness: 0.88,
  });
  const rocks = [];
  for (let i = 0; i < 320; i++) {
    const x = (rand() - 0.5) * 900;
    const z = (rand() - 0.5) * 900;
    const y = sampleTerrainHeight(x, z);
    if (y < -1.8 || y > 28) continue;
    if (distanceToCauseway(x, z).dist < 12) continue;
    rocks.push({ x, y, z, s: 0.65 + rand() * 1.85, rx: rand() * 3, ry: rand() * 3 });
    if (rocks.length >= 135) break;
  }
  const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, rocks.length);
  rockMesh.castShadow = true;
  rockMesh.receiveShadow = true;
  rocks.forEach((r, i) => {
    dummy.position.set(r.x, r.y + r.s * 0.35, r.z);
    dummy.rotation.set(r.rx, r.ry, 0);
    dummy.scale.set(r.s * 1.25, r.s * 0.85, r.s);
    dummy.updateMatrix();
    rockMesh.setMatrixAt(i, dummy.matrix);
  });
  group.add(rockMesh);

  // 4. Sculpted Craggy Natural Rock Sea-Arches with Moss Caps (replacing v1's smooth donut tubes!)
  const seaArches = [
    { x: 112, z: 162, rot: 0.62, r: 21 },
    { x: 175, z: 95, rot: -0.35, r: 19 },
    { x: -135, z: 75, rot: 1.1, r: 17 },
    { x: 64, z: -168, rot: 0.2, r: 23 },
  ];
  const mossMat = new THREE.MeshStandardMaterial({
    color: 0x4b7d3b,
    map: textures?.grassMap ?? null,
    roughness: 0.85,
  });
  for (const sa of seaArches) {
    const archGroup = new THREE.Group();
    archGroup.position.set(sa.x, -1.2, sa.z);
    archGroup.rotation.y = sa.rot;

    // Build arch out of 13 overlapping craggy faceted cliff blocks + lush green moss crest!
    const segs = 13;
    for (let k = 0; k <= segs; k++) {
      const a = (k / segs) * Math.PI;
      const bx = Math.cos(a) * sa.r;
      const by = Math.sin(a) * (sa.r * 0.92);
      const thickness = 4.6 - Math.sin(a) * 1.5;
      const block = new THREE.Mesh(rockGeo, rockMat);
      block.position.set(bx, by, (k % 2 === 0 ? 1 : -1) * 0.45);
      block.scale.set(thickness * 0.55, thickness * 0.65, thickness * 0.6);
      block.rotation.set(k * 0.7, k * 1.1, -a);
      block.castShadow = true;
      block.receiveShadow = true;
      archGroup.add(block);

      if (k >= 3 && k <= 10 && k % 2 === 1) {
        const moss = new THREE.Mesh(rockGeo, mossMat);
        moss.position.set(bx, by + thickness * 0.68, 0);
        moss.scale.set(thickness * 0.48, thickness * 0.22, thickness * 0.46);
        archGroup.add(moss);
      }
    }
    group.add(archGroup);
  }

  // 5. Ornate Causeway Lantern Posts, Stone Mileposts & Crimson-Gold Route Pennants
  const postMat = new THREE.MeshStandardMaterial({
    color: 0x68452a,
    map: textures?.woodPlanks ?? null,
    roughness: 0.84,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xefc056, roughness: 0.26, metalness: 0.84 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xffefb8,
    emissive: 0xffad2e,
    emissiveIntensity: 2.1,
  });
  const pennantMat = new THREE.MeshStandardMaterial({
    color: 0xe24d3b,
    roughness: 0.58,
    side: THREE.DoubleSide,
  });

  const pennants = [];
  for (const road of CAUSEWAYS) {
    const pts = road.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[i + 1];
      const segLen = Math.hypot(bx - ax, bz - az);
      const steps = Math.max(2, Math.floor(segLen / 22));
      const nx = -(bz - az) / segLen;
      const nz = (bx - ax) / segLen;

      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const side = s % 2 === 0 ? 1 : -1;
        const px = ax + (bx - ax) * t + nx * (road.width * 0.56) * side;
        const pz = az + (bz - az) * t + nz * (road.width * 0.56) * side;
        const py = sampleTerrainHeight(px, pz);

        // Carved stone plinth + timber post + curved brass lantern arm
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.9, 0.75), rockMat);
        plinth.position.set(px, py + 0.4, pz);
        group.add(plinth);

        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 4.9, 8), postMat);
        pole.position.set(px, py + 2.6, pz);
        pole.castShadow = true;
        group.add(pole);

        const crossArm = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.12, 0.12), brassMat);
        crossArm.position.set(px - nx * 0.38 * side, py + 4.95, pz - nz * 0.38 * side);
        crossArm.rotation.y = Math.atan2(nx, nz);
        group.add(crossArm);

        const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), lampMat);
        lamp.position.set(px - nx * 0.72 * side, py + 4.62, pz - nz * 0.72 * side);
        group.add(lamp);

        if (s % 2 === 0) {
          const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 0.82), pennantMat);
          flag.position.set(px + 1.08, py + 4.2, pz);
          group.add(flag);
          pennants.push({ mesh: flag, phase: px * 0.08 + pz * 0.05 });
        }
      }
    }
  }

  // 6. Planked Timber Windskiff Pier at Lantern Harbor with Bollards, Crates & Lanterns
  const pierGroup = new THREE.Group();
  pierGroup.position.set(-146, 1.35, 145);
  pierGroup.rotation.y = Math.PI * 0.25;

  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.55, 24), postMat);
  pierDeck.receiveShadow = true;
  pierDeck.castShadow = true;
  pierGroup.add(pierDeck);

  for (const px of [-4.2, 4.2]) {
    for (const pz of [-10, -3, 4, 10]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 5.2, 8), postMat);
      piling.position.set(px, -1.3, pz);
      pierGroup.add(piling);
    }
  }
  // Cargo crates & brass harbor lantern on pier corner
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 1.6), postMat);
  crate.position.set(-3.1, 0.95, 6.5);
  crate.castShadow = true;
  const pierLamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), lampMat);
  pierLamp.position.set(4.2, 1.75, 10);
  pierGroup.add(crate, pierLamp);
  group.add(pierGroup);

  // 7. 24 Collectible Golden Sun-Shards with Orbiting Brass Halo Rings!
  const shardGeo = new THREE.OctahedronGeometry(1.15, 0);
  const shardMat = new THREE.MeshStandardMaterial({
    color: 0xffec99,
    emissive: 0xffa822,
    emissiveIntensity: 1.75,
    roughness: 0.14,
    metalness: 0.65,
  });
  const shardHaloGeo = new THREE.TorusGeometry(1.65, 0.08, 6, 20);

  const shardCoords = [
    [-124, 126], [-86, 92], [-48, 48], [-115, -30], [-180, -50],
    [-40, -112], [-66, -180], [112, -60], [166, -104], [-72, 238],
    [112, 162], [175, 95], [-135, 75], [64, -168], [15, 118],
    [125, 188], [-235, 25], [-210, -165], [140, -210], [260, 40],
    [-55, 245], [88, 225], [-14, -22], [28, 35],
  ];

  const shards = shardCoords.map(([sx, sz], idx) => {
    const baseH = Math.max(2.3, sampleTerrainHeight(sx, sz) + 2.4);
    const holder = new THREE.Group();
    holder.position.set(sx, baseH, sz);

    const core = new THREE.Mesh(shardGeo, shardMat);
    core.castShadow = true;
    const halo = new THREE.Mesh(shardHaloGeo, brassMat);
    holder.add(core, halo);
    group.add(holder);
    return { id: idx, x: sx, y: baseH, z: sz, mesh: holder, halo, collected: false };
  });

  scene.add(group);

  return {
    group,
    shards,
    update(dt, elapsed) {
      grassUniforms.uTime.value = elapsed;
      for (const p of pennants) {
        p.mesh.rotation.y = Math.sin(elapsed * 4.2 + p.phase) * 0.25;
      }
      for (const s of shards) {
        if (s.collected) continue;
        s.mesh.rotation.y = elapsed * 2.1 + s.id;
        s.halo.rotation.x = elapsed * 2.8 + s.id;
        s.mesh.position.y = s.y + Math.sin(elapsed * 3 + s.id) * 0.45;
      }
    },
  };
}
