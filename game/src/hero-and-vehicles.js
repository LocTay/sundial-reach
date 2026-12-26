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
    color: 0xfff4de,
    map: pbr.sail.map,
    bumpMap: pbr.sail.bumpMap,
    bumpScale: 0.22,
    roughness: 0.62,
    emissive: new THREE.Color(0x5a3c16),
    emissiveIntensity: 0.22, // sunlit warm translucent linen glow!
    side: THREE.DoubleSide,
  });
  const crimsonTrimMat = new THREE.MeshStandardMaterial({
    color: 0xc84032,
    roughness: 0.58,
    emissive: new THREE.Color(0x4a120a),
    emissiveIntensity: 0.16,
    side: THREE.DoubleSide,
  });

  // Custom GLSL Soft Feathered Vortex Ribbon Shader (smoothly fades to 0 alpha at tips & edges — ZERO stiff toothpick bars!)
  const vortexUniforms = { uTime: { value: 0 } };
  const vortexMat = new THREE.ShaderMaterial({
    uniforms: vortexUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        // Graceful undulating aerodynamic trailing vortex wave
        float trail = 1.0 - uv.y;
        p.x += sin(trail * 6.5 - uTime * 8.0) * 0.22 * trail;
        p.y += cos(trail * 5.0 - uTime * 7.2) * 0.16 * trail;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      void main() {
        float across = 1.0 - abs(vUv.x - 0.5) * 2.0;
        float softWidth = smoothstep(0.0, 0.85, across);
        float trailFade = smoothstep(0.0, 0.22, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
        vec3 col = mix(vec3(1.0, 0.86, 0.56), vec3(1.0, 0.98, 0.90), softWidth);
        gl_FragColor = vec4(col, softWidth * trailFade * 0.42);
      }
    `,
  });

  // Central keel & brass sun-fin (+Z = forward nose, -Z = tail!)
  const keel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 2.95, 8), sparMat);
  keel.rotation.x = Math.PI / 2;
  keel.position.z = -0.15;
  glider.add(keel);

  const noseFin = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48, 6), brassMat);
  noseFin.rotation.x = Math.PI / 2;
  noseFin.position.z = 1.44;
  glider.add(noseFin);

  // Sculpted Cambered Da Vinci / Miyazaki Gull-Wing Left & Right Airfoils
  const wingPanels = [];
  for (const side of [-1, 1]) {
    const innerPivot = new THREE.Group();
    innerPivot.position.set(side * 0.12, 0, 0.35);
    innerPivot.rotation.z = side * 0.16;

    const innerSpar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 2.25, 6), sparMat);
    innerSpar.rotation.z = Math.PI / 2;
    innerSpar.position.set(side * 1.1, 0.03, 0.24);
    innerPivot.add(innerSpar);

    // Sculpted 3D cambered inner airfoil canvas (curved camber lift + scalloped trailing edge!)
    const innerGeo = new THREE.PlaneGeometry(2.2, 1.75, 8, 6);
    innerGeo.rotateX(-Math.PI / 2);
    const ip = innerGeo.attributes.position;
    for (let i = 0; i < ip.count; i++) {
      const u = THREE.MathUtils.clamp((ip.getX(i) + 1.1) / 2.2, 0, 1); // 0 = root, 1 = mid-joint
      const v = THREE.MathUtils.clamp((ip.getZ(i) + 0.875) / 1.75, 0, 1); // 0 = trailing, 1 = leading
      const x = side * u * 2.15;
      const scallop = Math.sin(u * Math.PI * 3.0) * 0.08 * (1 - v);
      const leadZ = 0.45 - u * 0.26;
      const trailZ = -1.28 + u * 0.24 + scallop;
      const z = trailZ + v * (leadZ - trailZ);
      const camber = Math.sin(v * Math.PI) * 0.16 + Math.sin(u * Math.PI) * 0.05;
      ip.setXYZ(i, x, camber, z);
    }
    innerGeo.computeVertexNormals();
    const innerWing = new THREE.Mesh(innerGeo, wingFabricMat);
    innerWing.castShadow = true;
    innerPivot.add(innerWing);

    // Curved bamboo battens
    for (let r = 1; r <= 3; r++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 1.38 - r * 0.1), sparMat);
      rib.position.set(side * r * 0.56, 0.09, -0.35);
      innerPivot.add(rib);
    }

    // Swept cambered outer gull wingtip + feathered trailing vortex ribbon!
    const outerPivot = new THREE.Group();
    outerPivot.position.set(side * 2.12, 0.03, 0.12);
    outerPivot.rotation.z = -side * 0.24;

    const outerGeo = new THREE.PlaneGeometry(1.85, 1.35, 6, 5);
    outerGeo.rotateX(-Math.PI / 2);
    const op = outerGeo.attributes.position;
    for (let i = 0; i < op.count; i++) {
      const u = THREE.MathUtils.clamp((op.getX(i) + 0.925) / 1.85, 0, 1);
      const v = THREE.MathUtils.clamp((op.getZ(i) + 0.675) / 1.35, 0, 1);
      const x = side * u * 1.82;
      const chord = 1.0 - Math.pow(u, 1.35) * 0.68;
      const leadZ = 0.08 - u * 0.68;
      const trailZ = leadZ - 1.22 * chord;
      const z = trailZ + v * (leadZ - trailZ);
      const camber = Math.sin(v * Math.PI) * 0.11 * (1 - u * 0.5) + u * u * 0.14; // graceful upturned bird wingtip!
      op.setXYZ(i, x, camber, z);
    }
    outerGeo.computeVertexNormals();
    const outerWing = new THREE.Mesh(outerGeo, crimsonTrimMat);
    outerWing.castShadow = true;
    outerPivot.add(outerWing);

    // Soft curved glowing wingtip vortex wisp (completely replaces stiff flat bar!)
    const ribbonGeo = new THREE.PlaneGeometry(0.28, 3.2, 2, 10);
    ribbonGeo.rotateX(-Math.PI / 2);
    const ribbon = new THREE.Mesh(ribbonGeo, vortexMat);
    ribbon.position.set(side * 1.78, 0.14, -2.35);
    outerPivot.add(ribbon);

    innerPivot.add(outerPivot);
    glider.add(innerPivot);
    wingPanels.push({ innerPivot, outerPivot, ribbon, side });
  }

  // Swept Gull V-Tail Stabilizer with Brass Center Finial
  for (const side of [-1, 1]) {
    const tailShape = new THREE.Shape();
    tailShape.moveTo(0, 0.35);
    tailShape.lineTo(side * 0.92, -0.18);
    tailShape.lineTo(side * 0.68, -0.58);
    tailShape.lineTo(0, -0.45);
    tailShape.closePath();
    const tailGeo = new THREE.ShapeGeometry(tailShape);
    tailGeo.rotateX(-Math.PI / 2);
    const tail = new THREE.Mesh(tailGeo, crimsonTrimMat);
    tail.rotation.z = side * 0.24;
    tail.position.set(side * 0.04, 0.10, -1.45);
    glider.add(tail);
  }

  // Handbar trapeze & brass rigging wires below keel
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.15, 6), brassMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, -0.62, 0.22);
  glider.add(bar);

  glider.visible = false;
  glider.userData.wingPanels = wingPanels;
  glider.userData.vortexUniforms = vortexUniforms;
  return glider;
}

export function createArticulatedExplorer(scene, pbr) {
  const root = new THREE.Group();
  root.name = 'CartographerExplorer3D';

  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  const tunicMat = new THREE.MeshStandardMaterial({ color: 0x1e5c68, roughness: 0.68 });
  const mantleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: pbr.cloak.map,
    bumpMap: pbr.cloak.bumpMap,
    bumpScale: 0.35,
    roughness: 0.62,
    emissive: new THREE.Color(0x3a0e0a),
    emissiveIntensity: 0.16,
    side: THREE.DoubleSide,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xc93b2e, roughness: 0.64, side: THREE.DoubleSide });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x5c3920,
    map: pbr.timber.map,
    roughness: 0.72,
  });
  const trouserMat = new THREE.MeshStandardMaterial({ color: 0x3b352e, roughness: 0.8 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c59e, roughness: 0.64 });
  const strawMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d4,
    map: pbr.straw.map,
    bumpMap: pbr.straw.bumpMap,
    bumpScale: 0.35,
    roughness: 0.74,
  });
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

  // Head + Gently Curved Woven Mediterranean Straw Sun-Hat with Crimson Band & Trailing Ribbons
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.94, 0.02);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), skinMat);
  const brimGeo = new THREE.CylinderGeometry(0.56, 0.60, 0.045, 20);
  const bp = brimGeo.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const bx = bp.getX(i);
    const bz = bp.getZ(i);
    const r2 = bx * bx + bz * bz;
    // Soft sunhat wave dip along sides & front
    bp.setY(i, bp.getY(i) - r2 * 0.16 + Math.cos(Math.atan2(bz, bx) * 2.0) * 0.035 * r2);
  }
  brimGeo.computeVertexNormals();
  const hatBrim = new THREE.Mesh(brimGeo, strawMat);
  hatBrim.position.y = 0.15;
  hatBrim.rotation.x = -0.08;
  const hatCrown = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), strawMat);
  hatCrown.position.y = 0.16;
  hatCrown.scale.set(1.0, 0.92, 1.0);
  const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.032, 6, 16), crimsonMat);
  hatBand.rotation.x = Math.PI / 2 - 0.08;
  hatBand.position.y = 0.17;
  // Twin trailing crimson hat ribbons at the back of the woven sunhat
  const hatTailL = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.34), crimsonMat);
  hatTailL.position.set(-0.08, 0.02, -0.34);
  hatTailL.rotation.set(0.32, 0.12, 0.16);
  const hatTailR = new THREE.Mesh(new THREE.PlaneGeometry(0.055, 0.28), crimsonMat);
  hatTailR.position.set(0.07, 0.04, -0.34);
  hatTailR.rotation.set(0.36, -0.14, -0.18);
  headGroup.add(head, hatBrim, hatCrown, hatBand, hatTailL, hatTailR);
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

  // Sweeping Layered Embroidered Cartographer Cloak (gracefully tapered silhouette with sun-astrolabe crest!)
  const cloakPivot = new THREE.Group();
  cloakPivot.position.set(0, 1.64, -0.22);
  const capeGeo = new THREE.CylinderGeometry(0.28, 0.48, 1.06, 14, 4, true, Math.PI * 0.62, Math.PI * 0.76);
  const capeMesh = new THREE.Mesh(capeGeo, mantleMat);
  capeMesh.position.y = -0.52;
  const collarTrim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 6, 16), brassMat);
  collarTrim.rotation.x = Math.PI / 2;
  collarTrim.position.y = -0.02;
  const goldHem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.49, 0.06, 14, 1, true, Math.PI * 0.62, Math.PI * 0.76),
    brassMat
  );
  goldHem.position.y = -1.02;
  cloakPivot.add(capeMesh, collarTrim, goldHem);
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
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.24 - s * 0.03, 0.38), crimsonMat);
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

  // Gilded Astrolabe Sundial Wayfinder Staff carried gracefully at right side (compact proportions — never blocks hat!)
  const staffGroup = new THREE.Group();
  staffGroup.position.set(-0.04, -0.58, 0.14);
  staffGroup.rotation.x = 0.42;
  staffGroup.rotation.z = -0.14;
  const staffShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 1.62, 8), leatherMat);
  staffShaft.position.y = 0.16;
  const staffRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 6, 16), brassMat);
  staffRing.position.y = 1.06;
  const staffGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.07, 0),
    new THREE.MeshBasicMaterial({ color: 0x6ef7e6 })
  );
  staffGem.position.y = 1.06;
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

        if (glider.userData.vortexUniforms) {
          glider.userData.vortexUniforms.uTime.value = elapsed;
        }
        for (const wp of glider.userData.wingPanels) {
          wp.outerPivot.rotation.z = -wp.side * (0.24 + Math.sin(elapsed * 4.2) * 0.03);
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
    color: 0xfff8ea,
    map: pbr.sail.map,
    bumpMap: pbr.sail.bumpMap,
    bumpScale: 0.28,
    roughness: 0.62,
    emissive: new THREE.Color(0x523c1a),
    emissiveIntensity: 0.20, // warm backlit sunlit canvas sail translucency!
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

  // Custom GLSL Animated Organic Foaming Sea-Wake V-Fan Shader (ZERO rigid paper-ruler rectangles!)
  const wakeUniforms = {
    uTime: { value: 0 },
    uSpeed: { value: 0 },
  };
  const wakeShaderMat = new THREE.ShaderMaterial({
    uniforms: wakeUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime;
      uniform float uSpeed;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        // After rotateX(-PI/2): uv.y = 0 is at +Z (boat stern), uv.y = 1 is at -Z (far trailing wake)!
        float dist = uv.y;
        p.y += sin(dist * 10.0 - uTime * 7.5 + abs(uv.x - 0.5) * 8.0) * 0.12 * dist * uSpeed;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uSpeed;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vnoise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      void main() {
        // After rotateX(-PI/2): vUv.y = 0 at stern (+Z), 1 at far trailing tail (-Z)
        float d = vUv.y;
        float cx = abs(vUv.x - 0.5) * 2.0; // 0 = centerline, 1 = outer fan edge

        // Expanding Kelvin V-wake arms + twin outrigger pontoon spray tracks!
        float vArmCenter = 0.06 + d * 0.56;
        float vArm = exp(-pow((cx - vArmCenter) / (0.065 + d * 0.11), 2.0));
        float pontoonCenter = 0.36 + d * 0.34;
        float pontoonArm = exp(-pow((cx - pontoonCenter) / (0.042 + d * 0.06), 2.0)) * 0.80;
        float centerTurbulence = exp(-pow(cx / (0.12 + d * 0.18), 2.0)) * 0.52;

        // Scrolling bubbly foam & lacy sea-spray breakup
        float n1 = vnoise(vec2(vUv.x * 16.0, d * 16.0 - uTime * 5.2));
        float n2 = vnoise(vec2(vUv.x * 32.0 + 4.3, d * 32.0 - uTime * 8.6));
        float bubbles = n1 * 0.62 + n2 * 0.38;

        float wakeShape = clamp(vArm + pontoonArm + centerTurbulence, 0.0, 1.0);
        float foamMask = wakeShape * smoothstep(0.18, 0.68, bubbles + wakeShape * 0.42);

        // Smooth fade at stern origin & trailing tail & lateral bounds (ZERO hard quad borders!)
        float sternFade = smoothstep(0.0, 0.06, d);
        float tailFade = 1.0 - smoothstep(0.36, 1.0, d);
        float sideFade = 1.0 - smoothstep(0.76, 1.0, cx);

        vec3 aquaWash = vec3(0.42, 0.96, 0.97);
        vec3 surfWhite = vec3(0.98, 1.0, 1.0);
        vec3 col = mix(aquaWash, surfWhite, smoothstep(0.28, 0.72, foamMask));

        float alpha = foamMask * sternFade * tailFade * sideFade * clamp(uSpeed * 0.85, 0.0, 1.0) * 0.56;
        if (alpha < 0.015) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const wakeGroup = new THREE.Group();
  const wakeFanGeo = new THREE.PlaneGeometry(17.5, 22.0, 20, 20);
  wakeFanGeo.rotateX(-Math.PI / 2);
  const wakeMesh = new THREE.Mesh(wakeFanGeo, wakeShaderMat);
  wakeMesh.position.set(0, 0.36, -11.4);
  wakeMesh.renderOrder = 2;
  wakeGroup.add(wakeMesh);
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

      wakeUniforms.uTime.value = elapsed;
      wakeUniforms.uSpeed.value = speedNorm;
      wakeGroup.visible = speedNorm > 0.05;
      wakeGroup.scale.set(0.82 + speedNorm * 0.26, 1, 0.55 + speedNorm * 0.65);
    },
  };
}
