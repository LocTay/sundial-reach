// Instanced flora, causeway route lanterns, wooden docks, coral sea-arches, and golden Sun-Shards.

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

export function buildWorldPropsAndFlora(scene) {
  const group = new THREE.Group();
  group.name = 'WorldFloraAndProps';
  const rand = seededRand(20261224);

  // 1. Instanced Stylized Mediterranean Cypress & Alpine Pines
  const treePositions = [];
  for (let i = 0; i < 650; i++) {
    const x = (rand() - 0.5) * 920;
    const z = (rand() - 0.5) * 920;
    const y = sampleTerrainHeight(x, z);
    if (y < 3.4 || y > 36) continue;
    const road = distanceToCauseway(x, z);
    if (road.dist < road.width * 1.25) continue;

    // Keep immediate landmark plazas uncluttered
    let tooClose = false;
    for (const lm of LANDMARKS) {
      if (Math.hypot(x - lm.x, z - lm.z) < 28) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;

    const { landmark } = getNearestLandmark(x, z);
    // Fewer trees on red-rock canyon
    if (landmark.id === 'amber-viaduct' && rand() < 0.72) continue;

    const scale = 0.8 + rand() * 1.1;
    const pineBias = landmark.id === 'pine-observatory' ? 1 : 0;
    treePositions.push({ x, y, z, scale, rot: rand() * Math.PI * 2, pineBias });
    if (treePositions.length >= 260) break;
  }

  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.55, 3.8, 6);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4a30, roughness: 0.9 });
  const crownGeo = new THREE.ConeGeometry(2.3, 8.2, 7);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x2f6d45, roughness: 0.85 });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treePositions.length);
  trunks.castShadow = true;
  crowns.castShadow = true;
  crowns.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const cColor = new THREE.Color();
  treePositions.forEach((t, i) => {
    dummy.position.set(t.x, t.y + 1.6 * t.scale, t.z);
    dummy.rotation.set(0, t.rot, 0);
    dummy.scale.set(t.scale, t.scale, t.scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(t.x, t.y + (t.pineBias ? 6.2 : 5.6) * t.scale, t.z);
    dummy.scale.set(t.scale * (t.pineBias ? 1.15 : 0.88), t.scale * (t.pineBias ? 1.18 : 1.05), t.scale * (t.pineBias ? 1.15 : 0.88));
    dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);

    const shade = 0.85 + (i % 5) * 0.06;
    if (t.pineBias) cColor.setRGB(0.16 * shade, 0.42 * shade, 0.27 * shade);
    else cColor.setRGB(0.24 * shade, 0.51 * shade, 0.29 * shade);
    crowns.setColorAt(i, cColor);
  });
  group.add(trunks, crowns);

  // 2. Instanced Coastal Limestone Boulders
  const rockGeo = new THREE.DodecahedronGeometry(2.2, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0xc9beaa, roughness: 0.92 });
  const rocks = [];
  for (let i = 0; i < 240; i++) {
    const x = (rand() - 0.5) * 900;
    const z = (rand() - 0.5) * 900;
    const y = sampleTerrainHeight(x, z);
    if (y < -1.5 || y > 26) continue;
    if (distanceToCauseway(x, z).dist < 13) continue;
    rocks.push({ x, y, z, s: 0.6 + rand() * 1.9, rx: rand() * 3, ry: rand() * 3 });
    if (rocks.length >= 110) break;
  }
  const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, rocks.length);
  rockMesh.castShadow = true;
  rockMesh.receiveShadow = true;
  rocks.forEach((r, i) => {
    dummy.position.set(r.x, r.y + r.s * 0.4, r.z);
    dummy.rotation.set(r.rx, r.ry, 0);
    dummy.scale.set(r.s * 1.25, r.s * 0.72, r.s);
    dummy.updateMatrix();
    rockMesh.setMatrixAt(i, dummy.matrix);
  });
  group.add(rockMesh);

  // 3. Roadside Lantern Posts & Crimson Route Pennants along every Causeway (visual leading lines!)
  const postMat = new THREE.MeshStandardMaterial({ color: 0x5c3e26, roughness: 0.85 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    emissive: 0xffaa33,
    emissiveIntensity: 1.5,
  });
  const pennantMat = new THREE.MeshStandardMaterial({
    color: 0xe05240,
    roughness: 0.6,
    side: THREE.DoubleSide,
  });

  const pennants = [];
  for (const road of CAUSEWAYS) {
    const pts = road.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[i + 1];
      const segLen = Math.hypot(bx - ax, bz - az);
      const steps = Math.max(2, Math.floor(segLen / 24));
      const nx = -(bz - az) / segLen;
      const nz = (bx - ax) / segLen;

      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const side = s % 2 === 0 ? 1 : -1;
        const px = ax + (bx - ax) * t + nx * (road.width * 0.58) * side;
        const pz = az + (bz - az) * t + nz * (road.width * 0.58) * side;
        const py = sampleTerrainHeight(px, pz);

        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 4.8, 6), postMat);
        pole.position.set(px, py + 2.3, pz);
        pole.castShadow = true;
        group.add(pole);

        const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), lampMat);
        lamp.position.set(px, py + 4.9, pz);
        group.add(lamp);

        if (s % 2 === 0) {
          const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.85), pennantMat);
          flag.position.set(px + 1.05, py + 4.2, pz);
          group.add(flag);
          pennants.push({ mesh: flag, phase: px * 0.08 + pz * 0.05 });
        }
      }
    }
  }

  // 4. Timber Windskiff Jetty at Lantern Harbor & Scenic Stone Sea-Arches in the Coral Shoals
  const jetty = new THREE.Mesh(new THREE.BoxGeometry(10, 1.4, 24), postMat);
  jetty.position.set(-148, 1.4, 147);
  jetty.rotation.y = Math.PI * 0.25;
  jetty.receiveShadow = true;
  jetty.castShadow = true;
  group.add(jetty);

  const seaArchMat = new THREE.MeshStandardMaterial({ color: 0xd9c39e, roughness: 0.88 });
  const seaArches = [
    { x: 118, z: 162, rot: 0.55, r: 22 },
    { x: 175, z: 95, rot: -0.35, r: 19 },
    { x: -135, z: 75, rot: 1.1, r: 17 },
    { x: 64, z: -168, rot: 0.2, r: 24 },
  ];
  for (const sa of seaArches) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(sa.r, 3.2, 8, 20, Math.PI), seaArchMat);
    arch.position.set(sa.x, -1.5, sa.z);
    arch.rotation.y = sa.rot;
    arch.castShadow = true;
    arch.receiveShadow = true;
    group.add(arch);
  }

  // 5. 24 Collectible Golden Sun-Shards placed along scenic causeways, islands, and sea-arches
  const shardGeo = new THREE.OctahedronGeometry(1.15, 0);
  const shardMat = new THREE.MeshStandardMaterial({
    color: 0xffe485,
    emissive: 0xf4a825,
    emissiveIntensity: 1.35,
    roughness: 0.15,
    metalness: 0.65,
  });

  const shardCoords = [
    [-124, 126], [-86, 92], [-48, 48], [-115, -30], [-180, -50],
    [-40, -112], [-66, -180], [112, -60], [166, -104], [-72, 238],
    [118, 162], [175, 95], [-135, 75], [64, -168], [15, 118],
    [125, 188], [-235, 25], [-210, -165], [140, -210], [260, 40],
    [-55, 245], [88, 225], [-14, -22], [28, 35],
  ];

  const shards = shardCoords.map(([sx, sz], idx) => {
    const baseH = Math.max(2.2, sampleTerrainHeight(sx, sz) + 2.4);
    const mesh = new THREE.Mesh(shardGeo, shardMat);
    mesh.position.set(sx, baseH, sz);
    mesh.castShadow = true;
    group.add(mesh);
    return { id: idx, x: sx, y: baseH, z: sz, mesh, collected: false };
  });

  scene.add(group);

  return {
    group,
    shards,
    update(dt, elapsed) {
      for (const p of pennants) {
        p.mesh.rotation.y = Math.sin(elapsed * 4.2 + p.phase) * 0.25;
      }
      for (const s of shards) {
        if (s.collected) continue;
        s.mesh.rotation.y = elapsed * 2.1 + s.id;
        s.mesh.position.y = s.y + Math.sin(elapsed * 3 + s.id) * 0.45;
      }
    },
  };
}
