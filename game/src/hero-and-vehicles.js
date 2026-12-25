// Sculpted articulated 3D Cartographer Explorer (local +Z forward), Gull-Wing Glider, and Sun-Compass Trimaran Windskiff.

import * as THREE from 'three';

export function createGullWingGlider(pbr) {
  const glider = new THREE.Group();
  glider.name = 'GullWingGlider';

  const sparMat = new THREE.MeshStandardMaterial({
    color: 0x6f4424,
    map: pbr.timber.map,
    bumpMap: pbr.timber.bumpMap,
    bumpScale: 0.5,
    roughness: 0.72,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf4be52,
    metalness: 0.85,
    roughness: 0.25,
    envMap: pbr.envMap,
  });
  const wingFabricMat = new THREE.MeshStandardMaterial({
    color: 0xfff3da,
    map: pbr.sail.map,
    bumpMap: pbr.sail.bumpMap,
    bumpScale: 0.25,
    roughness: 0.68,
    side: THREE.DoubleSide,
  });
  const crimsonTrimMat = new THREE.MeshStandardMaterial({
    color: 0xc93b2e,
    roughness: 0.6,
    side: THREE.DoubleSide,
  });

  // Central keel & brass sun-fin (+Z = forward nose, -Z = tail!)
  const keel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.9, 8), sparMat);
  keel.rotation.x = Math.PI / 2;
  keel.position.z = -0.15;
  glider.add(keel);

  const noseFin = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 6), brassMat);
  noseFin.rotation.x = Math.PI / 2;
  noseFin.position.z = 1.42;
  glider.add(noseFin);

  // Sculpted Da Vinci Gull-Wing Left & Right Panels (anhedral inner arch + dihedral outer sweep)
  const wingPanels = [];
  for (const side of [-1, 1]) {
    const innerPivot = new THREE.Group();
    innerPivot.position.set(side * 0.12, 0, 0.35);
    innerPivot.rotation.z = side * 0.16;

    const innerSpar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.15, 6), sparMat);
    innerSpar.rotation.z = Math.PI / 2;
    innerSpar.position.set(side * 1.05, 0, 0.22);
    innerPivot.add(innerSpar);

    // Tapered inner wing sail
    const innerShape = new THREE.Shape();
    innerShape.moveTo(0, 0.45);
    innerShape.lineTo(side * 2.1, 0.18);
    innerShape.lineTo(side * 2.0, -1.05);
    innerShape.lineTo(0, -1.35);
    innerShape.closePath();
    const innerGeo = new THREE.ShapeGeometry(innerShape);
    innerGeo.rotateX(-Math.PI / 2);
    const innerWing = new THREE.Mesh(innerGeo, wingFabricMat);
    innerWing.castShadow = true;
    innerPivot.add(innerWing);

    // Wooden ribs
    for (let r = 1; r <= 3; r++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 1.35 - r * 0.12), sparMat);
      rib.position.set(side * r * 0.56, 0.02, -0.35);
      innerPivot.add(rib);
    }

    // Swept outer gull wingtip + trailing air-stream ribbon
    const outerPivot = new THREE.Group();
    outerPivot.position.set(side * 2.08, 0, 0.12);
    outerPivot.rotation.z = -side * 0.28;

    const outerShape = new THREE.Shape();
    outerShape.moveTo(0, 0.08);
    outerShape.lineTo(side * 1.75, -0.58);
    outerShape.lineTo(side * 1.45, -1.28);
    outerShape.lineTo(0, -1.12);
    outerShape.closePath();
    const outerGeo = new THREE.ShapeGeometry(outerShape);
    outerGeo.rotateX(-Math.PI / 2);
    const outerWing = new THREE.Mesh(outerGeo, crimsonTrimMat);
    outerWing.castShadow = true;
    outerPivot.add(outerWing);

    const ribbon = new THREE.Mesh(
      new THREE.PlaneGeometry(0.12, 2.1, 1, 4),
      new THREE.MeshBasicMaterial({
        color: 0xffe69c,
        transparent: true,
        opacity: 0.44,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    ribbon.rotation.x = Math.PI / 2;
    ribbon.position.set(side * 1.62, -0.02, -2.05);
    outerPivot.add(ribbon);

    innerPivot.add(outerPivot);
    glider.add(innerPivot);
    wingPanels.push({ innerPivot, outerPivot, ribbon, side });
  }

  // V-Tail Stabilizer
  for (const side of [-1, 1]) {
    const tail = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.95), crimsonTrimMat);
    tail.rotation.x = -Math.PI / 2;
    tail.rotation.y = side * 0.32;
    tail.rotation.z = side * 0.25;
    tail.position.set(side * 0.44, 0.12, -1.55);
    glider.add(tail);
  }

  // Handbar trapeze below keel
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 6), brassMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, -0.62, 0.22);
  glider.add(bar);

  glider.visible = false;
  glider.userData.wingPanels = wingPanels;
  return glider;
}

export function createArticulatedExplorer(scene, pbr) {
  const root = new THREE.Group();
  root.name = 'CartographerExplorer3D';

  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  const tunicMat = new THREE.MeshStandardMaterial({ color: 0x1e5c68, roughness: 0.68 });
  const mantleMat = new THREE.MeshStandardMaterial({ color: 0xc93b2e, roughness: 0.65, side: THREE.DoubleSide });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x5c3920,
    map: pbr.timber.map,
    roughness: 0.72,
  });
  const trouserMat = new THREE.MeshStandardMaterial({ color: 0x3b352e, roughness: 0.8 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c59e, roughness: 0.64 });
  const strawMat = new THREE.MeshStandardMaterial({ color: 0xe6c47a, roughness: 0.76 });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf4be52,
    metalness: 0.85,
    roughness: 0.25,
    envMap: pbr.envMap,
  });

  // Torso + Flared Adventurer Coat Skirt + Brass Belt Buckle
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.27, 0.78, 10), tunicMat);
  chest.position.y = 1.34;
  chest.scale.set(1.12, 1, 0.82);
  const coatSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.44, 0.52, 10, 1, true), tunicMat);
  coatSkirt.material.side = THREE.DoubleSide;
  coatSkirt.position.y = 0.88;
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.30, 0.13, 10), leatherMat);
  belt.position.y = 1.02;
  belt.scale.set(1.14, 1, 0.86);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.08), brassMat);
  buckle.position.set(0, 1.02, 0.26); // +Z = front!
  const mantle = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.36, 10, 1, true), mantleMat);
  mantle.position.y = 1.62;
  bodyRig.add(chest, coatSkirt, belt, buckle, mantle);

  // Head + Broad Explorer Straw Sun-Hat with Crimson Band
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.94, 0.02);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 10), skinMat);
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.58, 0.05, 16), strawMat);
  hatBrim.position.y = 0.14;
  hatBrim.rotation.x = -0.1;
  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.22, 14), strawMat);
  hatCrown.position.y = 0.25;
  hatCrown.rotation.x = -0.1;
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.285, 0.07, 14), mantleMat);
  hatBand.position.y = 0.18;
  hatBand.rotation.x = -0.1;
  headGroup.add(head, hatBrim, hatCrown, hatBand);
  bodyRig.add(headGroup);

  // Cartographer Leather Backpack + Rolled Map Scroll + Glowing Brass Wayfinder Lantern (-Z = back!)
  const pack = new THREE.Group();
  pack.position.set(0, 1.38, -0.28);
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.58, 0.28), leatherMat);
  const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.68, 10), strawMat);
  scroll.rotation.z = Math.PI / 2;
  scroll.position.set(0, 0.34, -0.02);
  const scrollCapL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 8), brassMat);
  scrollCapL.rotation.z = Math.PI / 2;
  scrollCapL.position.set(-0.34, 0.34, -0.02);
  const scrollCapR = scrollCapL.clone();
  scrollCapR.position.x = 0.34;

  // Hanging Brass Lantern + Warm PointLight
  const lanternArm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.35, 6), brassMat);
  lanternArm.rotation.z = -0.6;
  lanternArm.position.set(-0.32, 0.26, -0.08);
  const lanternOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd27a })
  );
  lanternOrb.position.set(-0.44, 0.14, -0.1);
  const lanternLight = new THREE.PointLight(0xffbe66, 1.35, 16, 1.8);
  lanternLight.position.set(-0.45, 0.2, -0.2);

  pack.add(bag, scroll, scrollCapL, scrollCapR, lanternArm, lanternOrb, lanternLight);
  bodyRig.add(pack);

  // Sweeping Layered Asymmetric Adventurer Travel Cloak with Gilded Gold Hem Trim (-Z drape!)
  const cloakPivot = new THREE.Group();
  cloakPivot.position.set(0, 1.64, -0.22);
  const capeGeo = new THREE.CylinderGeometry(0.32, 0.62, 1.08, 10, 4, true, Math.PI * 0.58, Math.PI * 0.84);
  const capeMesh = new THREE.Mesh(capeGeo, mantleMat);
  capeMesh.position.y = -0.52;
  const goldHem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.60, 0.63, 0.08, 10, 1, true, Math.PI * 0.58, Math.PI * 0.84),
    brassMat
  );
  goldHem.position.y = -1.04;
  cloakPivot.add(capeMesh, goldHem);
  bodyRig.add(cloakPivot);

  // Flowing Multi-Segment Crimson Wind Scarf trailing toward -Z!
  const scarfSegments = [];
  let scarfParent = bodyRig;
  for (let s = 0; s < 4; s++) {
    const segPivot = new THREE.Group();
    if (s === 0) {
      segPivot.position.set(0.06, 1.66, -0.22);
    } else {
      segPivot.position.set(0, -0.05, -0.34);
    }
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.24 - s * 0.03, 0.38), mantleMat);
    cloth.rotation.x = Math.PI * 0.42;
    cloth.position.z = -0.18;
    segPivot.add(cloth);
    scarfParent.add(segPivot);
    scarfParent = segPivot;
    scarfSegments.push(segPivot);
  }

  // Articulated Arms & Cuffed Boots
  function makeArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.42, 1.62, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.42, 8), tunicMat);
    upper.position.y = -0.2;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.28, 8), leatherMat);
    cuff.position.y = -0.5;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), skinMat);
    hand.position.y = -0.66;
    pivot.add(upper, cuff, hand);
    bodyRig.add(pivot);
    return pivot;
  }

  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.17, 0.92, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.095, 0.46, 8), trouserMat);
    thigh.position.y = -0.23;

    const knee = new THREE.Group();
    knee.position.y = -0.45;
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.085, 0.42, 8), leatherMat);
    boot.position.y = -0.21;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.28), leatherMat);
    foot.position.set(0, -0.41, 0.06); // toes point +Z!
    knee.add(boot, foot);
    hip.add(thigh, knee);
    bodyRig.add(hip);
    return { hip, knee };
  }

  const leftArm = makeArm(1);
  const rightArm = makeArm(-1);
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);

  // Gilded Astrolabe Sundial Wayfinder Staff carried in right hand (signature Explorer silhouette!)
  const staffGroup = new THREE.Group();
  staffGroup.position.set(0, -0.62, 0.14);
  staffGroup.rotation.x = 0.24;
  const staffShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 2.25, 8), leatherMat);
  staffShaft.position.y = 0.42;
  const staffRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 6, 18), brassMat);
  staffRing.position.y = 1.66;
  const staffGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.11, 0),
    new THREE.MeshBasicMaterial({ color: 0x6ef7e6 })
  );
  staffGem.position.y = 1.66;
  staffGroup.add(staffShaft, staffRing, staffGem);
  rightArm.add(staffGroup);

  // Overhead Glider mounted to Explorer
  const glider = createGullWingGlider(pbr);
  glider.position.set(0, 2.52, 0.05);
  bodyRig.add(glider);

  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  scene.add(root);

  function updateAnimation(elapsed, state) {
      const speed = state.horizontalSpeed ?? state.speed ?? 0;
      const { mode, grounded, turnRate = 0 } = state;
      const isGliding = mode === 'glider' || mode === 'gliding';
      glider.visible = isGliding;

      root.position.set(state.x, state.y, state.z);
      root.rotation.y = state.yaw;

      if (isGliding) {
        bodyRig.rotation.x = 0.58; // streamlined prone-forward flight attitude toward +Z
        bodyRig.rotation.z = state.bank !== undefined ? state.bank : THREE.MathUtils.clamp(-turnRate * 0.35, -0.52, 0.52);
        bodyRig.position.y = -0.25;
        leftArm.rotation.x = -2.35; // reaching up to glider control bar!
        rightArm.rotation.x = -2.35;
        leftLeg.hip.rotation.x = 0.32;
        rightLeg.hip.rotation.x = 0.38;
        leftLeg.knee.rotation.x = 0.35;
        rightLeg.knee.rotation.x = 0.28;

        for (const wp of glider.userData.wingPanels) {
          wp.outerPivot.rotation.z = -wp.side * (0.28 + Math.sin(elapsed * 4.5) * 0.03);
          wp.ribbon.rotation.z = Math.sin(elapsed * 9.0 + wp.side) * 0.18;
        }
      } else if (mode === 'skiff') {
        // Hero stands confidently at the helm of the Windskiff!
        bodyRig.rotation.x = 0.04;
        bodyRig.rotation.z = 0;
        bodyRig.position.y = 0;
        leftArm.rotation.x = -0.82;
        rightArm.rotation.x = -0.82;
        leftLeg.hip.rotation.x = -0.08;
        rightLeg.hip.rotation.x = 0.08;
        leftLeg.knee.rotation.x = 0.12;
        rightLeg.knee.rotation.x = 0.12;
      } else {
        // On Foot / Jumping
        bodyRig.rotation.z = THREE.MathUtils.clamp(-turnRate * 0.12, -0.18, 0.18);
        if (!grounded) {
          bodyRig.rotation.x = 0.14;
          bodyRig.position.y = 0;
          leftArm.rotation.x = -0.85;
          rightArm.rotation.x = -0.55;
          leftLeg.hip.rotation.x = -0.45;
          rightLeg.hip.rotation.x = 0.32;
          leftLeg.knee.rotation.x = 0.55;
          rightLeg.knee.rotation.x = 0.35;
        } else {
          const strideFactor = Math.min(1, speed / 14);
          const phase = elapsed * (5.5 + speed * 0.36);
          const swing = Math.sin(phase) * 0.72 * strideFactor;
          bodyRig.rotation.x = strideFactor * 0.11;
          bodyRig.position.y = Math.abs(Math.cos(phase)) * 0.075 * strideFactor;

          leftLeg.hip.rotation.x = swing;
          rightLeg.hip.rotation.x = -swing;
          leftLeg.knee.rotation.x = Math.max(0, -swing * 0.85);
          rightLeg.knee.rotation.x = Math.max(0, swing * 0.85);
          leftArm.rotation.x = -swing * 0.78;
          rightArm.rotation.x = swing * 0.78;
        }
      }

      // Flowing crimson cloak & scarf physics + spinning Astrolabe Staff ring!
      staffGroup.visible = !isGliding;
      staffRing.rotation.y = elapsed * 2.2;
      staffGem.rotation.y = -elapsed * 3.0;
      cloakPivot.rotation.x = isGliding
        ? 0.42 + Math.sin(elapsed * 8.0) * 0.08
        : 0.10 + Math.min(0.32, speed * 0.015) + Math.sin(elapsed * 5.2) * 0.05;
      const windAmp = 0.14 + Math.min(1, speed / 28) * 0.38;
      scarfSegments.forEach((seg, idx) => {
        seg.rotation.x = 0.18 * (1 - Math.min(1, speed / 22)) + Math.sin(elapsed * 7.5 - idx * 0.85) * windAmp * 0.45;
        seg.rotation.y = Math.cos(elapsed * 5.6 - idx * 0.7) * windAmp * 0.5;
      });
  }

  return {
    root,
    mesh: root,
    glider,
    updateAnimation,
    updateExplorerVisuals(_dt, elapsed, state) {
      updateAnimation(elapsed, state);
    },
  };
}

export function createTrimaranWindskiff(scene, pbr, startCfg = { x: -164, z: 144, yaw: 2.0 }) {
  const root = new THREE.Group();
  root.name = 'TrimaranWindskiff3D';

  const hullGroup = new THREE.Group();
  root.add(hullGroup);

  const hullWood = new THREE.MeshStandardMaterial({
    color: 0x7c4826,
    map: pbr.timber.map,
    bumpMap: pbr.timber.bumpMap,
    bumpScale: 0.7,
    roughness: 0.62,
  });
  const creamTrim = new THREE.MeshStandardMaterial({ color: 0xf6ead2, roughness: 0.55 });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf4be52,
    metalness: 0.86,
    roughness: 0.24,
    envMap: pbr.envMap,
  });
  const sailMat = new THREE.MeshStandardMaterial({
    color: 0xfff7e6,
    map: pbr.sail.map,
    bumpMap: pbr.sail.bumpMap,
    bumpScale: 0.32,
    roughness: 0.66,
    side: THREE.DoubleSide,
  });
  const runeGlow = new THREE.MeshBasicMaterial({ color: 0x5ff7e2 });

  // Sculpted Lofted Main Trimaran Hull (+Z = sharp curved bow, -Z = transom stern)
  const hullLen = 8.2;
  const hullGeo = new THREE.CylinderGeometry(0.95, 1.05, hullLen, 12, 10);
  hullGeo.rotateX(Math.PI / 2);
  const pos = hullGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((z + hullLen * 0.5) / hullLen, 0, 1); // 0 = stern (-Z), 1 = bow (+Z)
    const widthProfile = Math.sin(Math.pow(Math.max(0, 1 - t * 0.88), 0.72) * Math.PI * 0.92 + 0.14);
    const taper = t > 0.62 ? Math.max(0.06, 1 - ((t - 0.62) / 0.38) * 0.94) : 0.78 + 0.22 * Math.sin(t * Math.PI);
    x *= widthProfile * taper * 1.18;
    // Flat deck on top, deep V-keel below, upswept prow sheer
    if (y > 0) y *= 0.32;
    else y *= 0.85 * (0.55 + 0.45 * taper);
    y += Math.pow(Math.abs(t - 0.42), 2.0) * 0.95; // graceful boat sheer curve!
    pos.setXYZ(i, x, y, z);
  }
  hullGeo.computeVertexNormals();
  const mainHull = new THREE.Mesh(hullGeo, hullWood);
  mainHull.position.y = 0.55;
  hullGroup.add(mainHull);

  // Planked cockpit deck + brass helm wheel + gilded bowsprit & sun-bird figurehead
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.14, 4.8), creamTrim);
  deck.position.set(0, 0.92, -0.4);
  const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 2.2, 8), hullWood);
  bowsprit.rotation.x = Math.PI * 0.42;
  bowsprit.position.set(0, 1.25, 4.4);
  const figurehead = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), brassMat);
  figurehead.scale.set(0.7, 0.9, 1.6);
  figurehead.position.set(0, 1.44, 5.35);

  const helmPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.95, 8), hullWood);
  helmPost.position.set(0, 1.38, -1.35);
  const helmWheel = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 6, 16), brassMat);
  helmWheel.position.set(0, 1.72, -1.18);
  hullGroup.add(deck, bowsprit, figurehead, helmPost, helmWheel);

  // Curved Twin Outrigger Crossbeams & Sleek Wave-Piercing Pontoons
  for (const side of [-1, 1]) {
    for (const bz of [-1.4, 1.2]) {
      const akas = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.1, 8), hullWood);
      akas.rotation.z = Math.PI / 2 - side * 0.1;
      akas.position.set(side * 1.65, 0.92, bz);
      hullGroup.add(akas);
    }

    const pGeo = new THREE.CylinderGeometry(0.32, 0.32, 5.2, 10, 6);
    pGeo.rotateX(Math.PI / 2);
    const pp = pGeo.attributes.position;
    for (let i = 0; i < pp.count; i++) {
      const pz = pp.getZ(i);
      const pt = Math.abs(pz) / 2.6;
      const tap = Math.max(0.12, 1 - Math.pow(pt, 1.8));
      pp.setX(i, pp.getX(i) * tap);
      pp.setY(i, pp.getY(i) * tap + pt * pt * 0.28);
    }
    pGeo.computeVertexNormals();
    const pontoon = new THREE.Mesh(pGeo, creamTrim);
    pontoon.position.set(side * 3.05, 0.38, 0.0);

    const runeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 3.4), runeGlow);
    runeStrip.position.set(side * 3.22, 0.48, 0.0);
    hullGroup.add(pontoon, runeStrip);
  }

  // Tall Raked Mast + Curved Billowing 3D Lateen Sun-Compass Sail!
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.15, 8.6, 10), hullWood);
  mast.position.set(0, 5.0, 0.65);
  mast.rotation.x = -0.08;
  hullGroup.add(mast);

  const sailPivot = new THREE.Group();
  sailPivot.position.set(0, 5.0, 0.65);

  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 5.6, 8), hullWood);
  boom.rotation.x = Math.PI / 2;
  boom.position.set(0, -2.5, -1.6);
  sailPivot.add(boom);

  const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 7.6, 8), hullWood);
  yard.rotation.x = 0.72;
  yard.position.set(0, 1.2, -0.5);
  sailPivot.add(yard);

  // Curved 3D billowing main lateen sail with golden sun-compass texture
  const sailGeo = new THREE.PlaneGeometry(4.8, 6.8, 10, 12);
  const sp = sailGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const u = THREE.MathUtils.clamp((sp.getX(i) + 2.4) / 4.8, 0, 1); // 0 = mast edge, 1 = trailing leech
    const v = THREE.MathUtils.clamp((sp.getY(i) + 3.4) / 6.8, 0, 1); // 0 = bottom boom, 1 = peak
    // Taper into classic lateen/bermuda silhouette + billow outward in X!
    const chord = 1 - Math.pow(v, 1.45) * 0.82;
    const zCoord = -u * 4.6 * chord + 0.4 * (1 - v);
    const yCoord = (v - 0.5) * 6.8;
    const billow = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.82;
    sp.setXYZ(i, billow, yCoord, zCoord);
  }
  sailGeo.computeVertexNormals();
  const mainSail = new THREE.Mesh(sailGeo, sailMat);
  mainSail.position.set(0, 0.4, 0.15);
  sailPivot.add(mainSail);

  // Forward triangular jib sail
  const jibGeo = new THREE.PlaneGeometry(2.6, 4.6, 6, 8);
  const jp = jibGeo.attributes.position;
  for (let i = 0; i < jp.count; i++) {
    const u = THREE.MathUtils.clamp((jp.getX(i) + 1.3) / 2.6, 0, 1);
    const v = THREE.MathUtils.clamp((jp.getY(i) + 2.3) / 4.6, 0, 1);
    const zCoord = 0.6 + (1 - v) * 3.8 * u;
    const yCoord = -2.2 + v * 5.2;
    const billow = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.36;
    jp.setXYZ(i, billow, yCoord, zCoord);
  }
  jibGeo.computeVertexNormals();
  const jibSail = new THREE.Mesh(jibGeo, sailMat);
  hullGroup.add(jibSail);

  // Masthead Crimson Pennant
  const pennant = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 0.36),
    new THREE.MeshStandardMaterial({ color: 0xc93b2e, side: THREE.DoubleSide })
  );
  pennant.rotation.y = Math.PI / 2;
  pennant.position.set(0, 9.3, -0.1);
  hullGroup.add(pennant);
  hullGroup.add(sailPivot);

  // Dynamic Multi-Ribbon V-Shape Foaming Water Wake & Outrigger Rooster-Tails trailing behind (-Z)!
  const wakeGroup = new THREE.Group();
  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0xf0fdff,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const sprayMat = new THREE.MeshBasicMaterial({
    color: 0x8ef9f2,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  for (const side of [-1, 1]) {
    const mainArm = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 13.5), wakeMat);
    mainArm.rotation.x = -Math.PI / 2;
    mainArm.rotation.z = side * 0.28;
    mainArm.position.set(side * 2.1, 0.22, -7.2);
    mainArm.renderOrder = 2;
    wakeGroup.add(mainArm);

    // Outrigger pontoon foaming ribbons
    const pontoonWake = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 10.5), sprayMat);
    pontoonWake.rotation.x = -Math.PI / 2;
    pontoonWake.rotation.z = side * 0.14;
    pontoonWake.position.set(side * 3.35, 0.24, -6.4);
    pontoonWake.renderOrder = 2;
    wakeGroup.add(pontoonWake);
  }
  const centerWash = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 11.5), sprayMat);
  centerWash.rotation.x = -Math.PI / 2;
  centerWash.position.set(0, 0.20, -6.8);
  centerWash.renderOrder = 2;
  wakeGroup.add(centerWash);
  root.add(wakeGroup);

  root.traverse((o) => {
    if (o.isMesh && o.parent !== wakeGroup) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  root.position.set(startCfg.x, 0.36, startCfg.z);
  root.rotation.y = startCfg.yaw;
  scene.add(root);

  const helmLocal = new THREE.Vector3(0, 1.0, -1.75);

  return {
    root,
    mesh: root,
    helmAnchor: helmLocal,
    getHelmWorldPosition(outVec) {
      return outVec.copy(helmLocal).applyMatrix4(root.matrixWorld);
    },
    updateSkiffVisuals(elapsed, speed, turnRate) {
      const speedNorm = Math.min(1, Math.abs(speed) / 42);
      hullGroup.rotation.z = THREE.MathUtils.clamp(-turnRate * 0.22, -0.26, 0.26) + Math.sin(elapsed * 1.8) * 0.03;
      hullGroup.rotation.x = -speedNorm * 0.08 + Math.cos(elapsed * 2.1) * 0.025;
      sailPivot.rotation.y = 0.38 + Math.sin(elapsed * 1.4) * 0.08 - turnRate * 0.14;
      pennant.rotation.x = Math.sin(elapsed * 8.0) * 0.22;

      wakeGroup.visible = speedNorm > 0.08;
      wakeMat.opacity = speedNorm * 0.62;
      wakeGroup.scale.set(0.85 + speedNorm * 0.35, 1, 0.6 + speedNorm * 0.85);
    },
  };
}
