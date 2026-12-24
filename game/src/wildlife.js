// Living archipelago wildlife & sea traffic: soaring flocks of seagulls, ambient NPC lateen sailboats, and golden sun motes.

import * as THREE from 'three';

export function createWildlifeAndTraffic(scene, textures) {
  const group = new THREE.Group();
  group.name = 'ArchipelagoWildlife';

  // 1. Soaring Flocks of White Seagulls circling Harbor, Spire, Lighthouse & Canyon
  const birdMat = new THREE.MeshStandardMaterial({
    color: 0xfffbf2,
    roughness: 0.6,
    side: THREE.DoubleSide,
  });
  const wingTipMat = new THREE.MeshStandardMaterial({
    color: 0x2c3b4d,
    roughness: 0.7,
    side: THREE.DoubleSide,
  });

  const flockCenters = [
    { x: -115, z: 105, y: 34, r: 46 }, // Between Lantern Harbor & Sundial Spire (visible in vista!)
    { x: 185, z: 175, y: 38, r: 44 },  // Around Cedarwatch Lighthouse (visible in skiff shot!)
    { x: 225, z: -145, y: 52, r: 48 }, // Around Amber Canyon Viaduct (visible in glider shot!)
    { x: 0, z: 0, y: 74, r: 52 },      // Circling Great Sundial Spire crown
  ];

  const birds = [];
  flockCenters.forEach((fc, fIdx) => {
    for (let i = 0; i < 6; i++) {
      const bird = new THREE.Group();
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.1, 6), birdMat);
      body.rotation.x = Math.PI / 2;
      bird.add(body);

      const leftWing = new THREE.Group();
      const lwInner = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.42), birdMat);
      lwInner.rotation.x = -Math.PI / 2;
      lwInner.position.x = -0.68;
      const lwTip = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.3), wingTipMat);
      lwTip.rotation.x = -Math.PI / 2;
      lwTip.position.x = -1.55;
      leftWing.add(lwInner, lwTip);

      const rightWing = new THREE.Group();
      const rwInner = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.42), birdMat);
      rwInner.rotation.x = -Math.PI / 2;
      rwInner.position.x = 0.68;
      const rwTip = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.3), wingTipMat);
      rwTip.rotation.x = -Math.PI / 2;
      rwTip.position.x = 1.55;
      rightWing.add(rwInner, rwTip);

      bird.add(leftWing, rightWing);
      bird.scale.setScalar(1.15);
      group.add(bird);

      birds.push({
        mesh: bird,
        leftWing,
        rightWing,
        cx: fc.x,
        cz: fc.z,
        baseY: fc.y + (i % 3) * 4.5,
        radius: fc.r + (i - 2.5) * 6.5,
        speed: 0.28 + (i % 3) * 0.05,
        phase: (i / 6) * Math.PI * 2 + fIdx * 1.1,
      });
    }
  });

  // 2. Ambient Distant Merchant / Fishing Sailboats cruising open-sea channels
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x7a4b2b,
    map: textures?.woodPlanks ?? null,
    roughness: 0.78,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf4e8d1, roughness: 0.6 });
  const sailColors = [0xfff3d6, 0xf2a65a, 0xe26246, 0xf7e6be];

  const boatRoutes = [
    { cx: 145, cz: 45, rx: 95, rz: 68, speed: 0.07, phase: 0.4 },
    { cx: -195, cz: 42, rx: 75, rz: 52, speed: 0.08, phase: 2.1 },
    { cx: 135, cz: 255, rx: 88, rz: 48, speed: 0.075, phase: 1.3 },
    { cx: -25, cz: -185, rx: 70, rz: 56, speed: 0.065, phase: 3.8 },
  ];

  const boats = boatRoutes.map((br, idx) => {
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.3, 8.6), hullMat);
    hull.position.y = 0.55;
    hull.castShadow = true;
    const bow = new THREE.Mesh(new THREE.ConeGeometry(2.1, 3.6, 4), hullMat);
    bow.rotation.x = Math.PI / 2;
    bow.rotation.y = Math.PI / 4;
    bow.scale.set(1.12, 1, 0.55);
    bow.position.set(0, 0.65, 5.8);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 2.8), trimMat);
    cabin.position.set(0, 1.45, -1.6);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 9.2, 8), hullMat);
    mast.position.set(0, 5.1, 0.8);

    const sailMat = new THREE.MeshStandardMaterial({
      color: sailColors[idx % sailColors.length],
      roughness: 0.62,
      side: THREE.DoubleSide,
    });
    const sailGeo = new THREE.PlaneGeometry(5.2, 6.8, 6, 6);
    const sp = sailGeo.attributes.position;
    for (let k = 0; k < sp.count; k++) {
      const u = (sp.getX(k) + 2.6) / 5.2;
      const v = (sp.getY(k) + 3.4) / 6.8;
      sp.setZ(k, Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.85);
    }
    sailGeo.computeVertexNormals();
    const sail = new THREE.Mesh(sailGeo, sailMat);
    sail.rotation.y = Math.PI / 2 - 0.25;
    sail.position.set(0.3, 5.4, 0.2);
    sail.castShadow = true;

    boat.add(hull, bow, cabin, mast, sail);
    group.add(boat);
    return { mesh: boat, ...br };
  });

  // 3. Floating Golden Sunlit Dust & Pollen Motes drifting around the camera/player
  const moteCount = 140;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = ((i * 73) % 70) - 35;
    motePos[i * 3 + 1] = ((i * 31) % 22) + 1.5;
    motePos[i * 3 + 2] = ((i * 97) % 70) - 35;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xffe89e,
    size: 0.15,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  const moteCloud = new THREE.Points(moteGeo, moteMat);
  group.add(moteCloud);

  scene.add(group);

  return {
    update(dt, elapsed, playerPos) {
      // Soar & flap seagulls
      for (const b of birds) {
        const a = elapsed * b.speed + b.phase;
        const bx = b.cx + Math.cos(a) * b.radius;
        const bz = b.cz + Math.sin(a) * b.radius;
        const by = b.baseY + Math.sin(elapsed * 1.4 + b.phase) * 2.4;
        b.mesh.position.set(bx, by, bz);
        // Face tangent direction around circle
        b.mesh.rotation.y = -a;
        b.mesh.rotation.z = 0.22; // graceful inward bank

        const flap = Math.sin(elapsed * 7.5 + b.phase * 3) * 0.48;
        b.leftWing.rotation.z = flap;
        b.rightWing.rotation.z = -flap;
      }

      // Cruise distant sailboats along open water ellipses
      for (const bt of boats) {
        const a = elapsed * bt.speed + bt.phase;
        const x = bt.cx + Math.cos(a) * bt.rx;
        const z = bt.cz + Math.sin(a) * bt.rz;
        const dx = -Math.sin(a) * bt.rx;
        const dz = Math.cos(a) * bt.rz;
        bt.mesh.position.set(x, Math.sin(elapsed * 1.8 + bt.phase) * 0.16, z);
        bt.mesh.rotation.y = Math.atan2(dx, dz);
        bt.mesh.rotation.z = Math.sin(elapsed * 1.5 + bt.phase) * 0.05;
      }

      // Keep golden dust mote volume centered loosely near player
      moteCloud.position.set(
        playerPos.x,
        Math.max(1, playerPos.y) + Math.sin(elapsed * 0.9) * 0.8,
        playerPos.z
      );
      moteCloud.rotation.y = elapsed * 0.05;
    },
  };
}
