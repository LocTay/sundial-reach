// Living open-world ecosystem: Harbor townsfolk & market merchants, hillside grazing deer herds,
// ambient cruising lateen sailboats along archipelago sea lanes, and soaring flocks of flapping white seagulls.

import * as THREE from 'three';
import { sampleContinentalHeight } from './terrain-erosion.js';

export function createLivingWorldActors(scene, pbr) {
  const group = new THREE.Group();
  group.name = 'LivingWorldActors3D';

  // ---------------------------------------------------------------------------
  // 1. HARBOR TOWNSFOLK & MARKET MERCHANTS
  // ---------------------------------------------------------------------------
  const townsfolk = [];
  const cloakColors = [0xc94a38, 0x2d749e, 0xd89632, 0x3b8a62, 0x7c4c88, 0xb86435];
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf0c49c, roughness: 0.65 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0xe6c884, roughness: 0.78 });

  const npcRoutes = [
    { cx: -215, cz: 195, r: 10.5, speed: 0.28, phase: 0.0 },
    { cx: -215, cz: 195, r: 13.5, speed: -0.22, phase: 2.1 },
    { cx: -206, cz: 186, r: 6.5, speed: 0.32, phase: 4.0 },
    { cx: -176, cz: 156, r: 4.2, speed: 0.25, phase: 1.3 },
    { cx: 0, cz: 8, r: 9.0, speed: 0.20, phase: 0.7 },
    { cx: -320, cz: -78, r: 7.5, speed: -0.24, phase: 3.1 },
  ];

  npcRoutes.forEach((rt, idx) => {
    const npc = new THREE.Group();
    const robeMat = new THREE.MeshStandardMaterial({ color: cloakColors[idx % cloakColors.length], roughness: 0.72 });
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.32, 8), robeMat);
    body.position.y = 0.72;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), skinMat);
    head.position.y = 1.54;
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.2, 10), hatMat);
    hat.position.y = 1.72;
    npc.add(body, head, hat);
    npc.traverse((o) => {
      if (o.isMesh) o.castShadow = true;
    });
    group.add(npc);
    townsfolk.push({ mesh: npc, ...rt });
  });

  // ---------------------------------------------------------------------------
  // 2. GRAZING MEADOW DEER HERDS
  // ---------------------------------------------------------------------------
  const deerList = [];
  const coatMat = new THREE.MeshStandardMaterial({ color: 0xa66e42, roughness: 0.78 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: 0xe4d4b8, roughness: 0.7 });

  const deerZones = [
    { x: -125, z: 75 },
    { x: -118, z: 82 },
    { x: -255, z: -55 },
    { x: -248, z: -49 },
    { x: 145, z: -85 },
    { x: 152, z: -79 },
    { x: -62, z: -135 },
  ];

  deerZones.forEach((dz, idx) => {
    const deer = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.58, 1.32), coatMat);
    torso.position.y = 0.95;
    deer.add(torso);

    for (const lx of [-0.2, 0.2]) {
      for (const lz of [-0.46, 0.46]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.85, 6), coatMat);
        leg.position.set(lx, 0.42, lz);
        deer.add(leg);
      }
    }

    const neckPivot = new THREE.Group();
    neckPivot.position.set(0, 1.15, 0.56);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.58, 6), coatMat);
    neck.position.set(0, 0.24, 0.14);
    neck.rotation.x = 0.35;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.44), coatMat);
    head.position.set(0, 0.5, 0.34);
    for (const ax of [-0.12, 0.12]) {
      const antler = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.42, 5), antlerMat);
      antler.position.set(ax, 0.74, 0.24);
      antler.rotation.z = -ax * 2.2;
      neckPivot.add(antler);
    }
    neckPivot.add(neck, head);
    deer.add(neckPivot);
    deer.traverse((o) => {
      if (o.isMesh) o.castShadow = true;
    });
    group.add(deer);
    deerList.push({ mesh: deer, neckPivot, cx: dz.x, cz: dz.z, phase: idx * 1.4 });
  });

  // ---------------------------------------------------------------------------
  // 3. AMBIENT CRUISING MERCHANT LATEEN SAILBOATS ACROSS SEA LANES
  // ---------------------------------------------------------------------------
  const sailboats = [];
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x6b3e22,
    map: pbr.timber.map,
    roughness: 0.7,
  });
  const sailColors = [0xfff2d6, 0xf2c678, 0xe88d67, 0xfaf6ec];

  const seaLoops = [
    { cx: 185, cz: 132, rx: 68, rz: 44, speed: 0.085, phase: 0.4 },
    { cx: -75, cz: 215, rx: 68, rz: 46, speed: -0.095, phase: 2.2 },
    { cx: 175, cz: 35, rx: 75, rz: 82, speed: 0.075, phase: 3.9 },
    { cx: -215, cz: 35, rx: 62, rz: 74, speed: -0.08, phase: 1.1 },
  ];

  seaLoops.forEach((sl, idx) => {
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.ConeGeometry(1.4, 6.6, 7), hullMat);
    hull.rotation.x = Math.PI / 2;
    hull.scale.set(1.0, 0.55, 1.0);
    hull.position.y = 0.35;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 6.8, 6), hullMat);
    mast.position.set(0, 3.6, 0.3);

    const sMat = new THREE.MeshStandardMaterial({
      color: sailColors[idx % sailColors.length],
      side: THREE.DoubleSide,
      roughness: 0.68,
    });
    const sailShape = new THREE.Shape();
    sailShape.moveTo(0, -2.4);
    sailShape.quadraticCurveTo(0.8, 0.4, 0, 3.4);
    sailShape.lineTo(-3.6, -2.1);
    sailShape.closePath();
    const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape), sMat);
    sail.rotation.y = Math.PI / 2;
    sail.position.set(0.18, 3.6, 0.9);

    boat.add(hull, mast, sail);
    boat.traverse((o) => {
      if (o.isMesh) o.castShadow = true;
    });
    group.add(boat);
    sailboats.push({ mesh: boat, ...sl });
  });

  // ---------------------------------------------------------------------------
  // 4. SOARING FLOCKS OF FLAPPING WHITE SEAGULLS
  // ---------------------------------------------------------------------------
  const gulls = [];
  const gullMat = new THREE.MeshStandardMaterial({ color: 0xfbfcff, roughness: 0.5, side: THREE.DoubleSide });
  const gullCenters = [
    { cx: -165, cz: 145, y: 26, r: 34 },
    { cx: 245, cz: 205, y: 34, r: 38 },
    { cx: 275, cz: -175, y: 48, r: 42 },
    { cx: 0, cz: -15, y: 62, r: 36 },
  ];

  gullCenters.forEach((gc, cIdx) => {
    for (let b = 0; b < 5; b++) {
      const bird = new THREE.Group();
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.78, 5), gullMat);
      body.rotation.x = Math.PI / 2;
      const wingL = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.28), gullMat);
      wingL.rotation.x = -Math.PI / 2;
      wingL.position.x = 0.48;
      const wingR = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.28), gullMat);
      wingR.rotation.x = -Math.PI / 2;
      wingR.position.x = -0.48;
      bird.add(body, wingL, wingR);
      group.add(bird);
      gulls.push({
        bird,
        wingL,
        wingR,
        cx: gc.cx,
        cz: gc.cz,
        baseY: gc.y + b * 2.4,
        r: gc.r + (b - 2) * 5,
        speed: 0.42 + (b % 3) * 0.08,
        phase: cIdx * 1.7 + b * 1.25,
      });
    }
  });

  scene.add(group);

  return {
    group,
    updateLivingWorld(elapsed) {
      for (const npc of townsfolk) {
        const a = elapsed * npc.speed + npc.phase;
        const nx = npc.cx + Math.cos(a) * npc.r;
        const nz = npc.cz + Math.sin(a) * npc.r;
        const ny = Math.max(0.8, sampleContinentalHeight(nx, nz));
        npc.mesh.position.set(nx, ny + Math.abs(Math.sin(elapsed * 5.2 + npc.phase)) * 0.06, nz);
        const dirX = -Math.sin(a) * Math.sign(npc.speed);
        const dirZ = Math.cos(a) * Math.sign(npc.speed);
        npc.mesh.rotation.y = Math.atan2(dirX, dirZ);
      }

      for (const d of deerList) {
        const a = elapsed * 0.14 + d.phase;
        const dx = d.cx + Math.cos(a) * 5.5;
        const dz = d.cz + Math.sin(a) * 5.5;
        const dy = sampleContinentalHeight(dx, dz);
        d.mesh.position.set(dx, dy, dz);
        d.mesh.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a));
        const graze = Math.sin(elapsed * 1.4 + d.phase);
        d.neckPivot.rotation.x = graze > 0.2 ? 0.65 : 0.05;
      }

      for (const sb of sailboats) {
        const a = elapsed * sb.speed + sb.phase;
        const bx = sb.cx + Math.cos(a) * sb.rx;
        const bz = sb.cz + Math.sin(a) * sb.rz;
        // Nudge away if shallow island shelf happens to intersect loop
        if (sampleContinentalHeight(bx, bz) < -0.8) {
          sb.mesh.visible = true;
          sb.mesh.position.set(bx, 0.25 + Math.sin(elapsed * 1.7 + sb.phase) * 0.14, bz);
          const vx = -Math.sin(a) * sb.rx * Math.sign(sb.speed);
          const vz = Math.cos(a) * sb.rz * Math.sign(sb.speed);
          sb.mesh.rotation.y = Math.atan2(vx, vz);
          sb.mesh.rotation.z = Math.sin(elapsed * 1.5 + sb.phase) * 0.07;
        } else {
          sb.mesh.visible = false;
        }
      }

      for (const g of gulls) {
        const a = elapsed * g.speed + g.phase;
        const gx = g.cx + Math.cos(a) * g.r;
        const gz = g.cz + Math.sin(a) * g.r;
        g.bird.position.set(gx, g.baseY + Math.sin(elapsed * 1.6 + g.phase) * 1.8, gz);
        g.bird.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a));
        g.bird.rotation.z = -0.24;
        const flap = Math.sin(elapsed * 7.5 + g.phase * 2) * 0.48;
        g.wingL.rotation.y = flap;
        g.wingR.rotation.y = -flap;
      }
    },
  };
}
