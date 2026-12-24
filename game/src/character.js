// Articulated Cartographer 3D character (with deployable Wind-Glider) and hover-sail Windskiff vehicle.

import * as THREE from 'three';

export function createCartographerMesh() {
  const root = new THREE.Group();
  root.name = 'CartographerAvatar';

  const cloakMat = new THREE.MeshStandardMaterial({ color: 0x264663, roughness: 0.72 });
  const tunicMat = new THREE.MeshStandardMaterial({ color: 0xf4ebd7, roughness: 0.75 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0xe04f3d, roughness: 0.58, side: THREE.DoubleSide });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf0c29e, roughness: 0.75 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0xd9a760, roughness: 0.8 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x4b3322, roughness: 0.85 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xebb94e, roughness: 0.28, metalness: 0.78 });

  // Articulated legs
  const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.75, 4, 8), bootMat);
  leftLeg.position.set(-0.24, 0.62, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.75, 4, 8), bootMat);
  rightLeg.position.set(0.24, 0.62, 0);
  rightLeg.castShadow = true;
  root.add(leftLeg, rightLeg);

  // Torso & tunic cloak
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.54, 1.35, 10), cloakMat);
  torso.position.y = 1.62;
  torso.castShadow = true;
  root.add(torso);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.47, 0.22, 10), brassMat);
  belt.position.y = 1.35;
  root.add(belt);

  // Brass cartographer compass pack on back
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.82, 0.42), bootMat);
  pack.position.set(0, 1.72, -0.44);
  pack.castShadow = true;
  root.add(pack);

  const compassDial = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 12), brassMat);
  compassDial.rotation.x = Math.PI / 2;
  compassDial.position.set(0, 1.82, -0.66);
  root.add(compassDial);

  // Arms
  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.7, 4, 8), tunicMat);
  leftArm.position.set(-0.56, 1.66, 0);
  leftArm.castShadow = true;
  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.7, 4, 8), tunicMat);
  rightArm.position.set(0.56, 1.66, 0);
  rightArm.castShadow = true;
  root.add(leftArm, rightArm);

  // Head & wide-brimmed traveler sun hat
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), skinMat);
  head.position.y = 2.55;
  head.castShadow = true;
  root.add(head);

  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.92, 0.09, 16), hatMat);
  hatBrim.position.y = 2.82;
  hatBrim.castShadow = true;
  const hatCrown = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.56, 12), hatMat);
  hatCrown.position.y = 3.12;
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.12, 12), scarfMat);
  hatBand.position.y = 2.9;
  root.add(hatBrim, hatCrown, hatBand);

  // Flowing crimson wind-scarf trailing behind character
  const scarfSegments = [];
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.28 - i * 0.03, 0.08, 0.48), scarfMat);
    seg.position.set(0, 2.18 - i * 0.1, -0.42 - i * 0.42);
    seg.castShadow = true;
    root.add(seg);
    scarfSegments.push(seg);
  }

  // Deployable pleated cream-and-gold Wind-Glider wing
  const glider = new THREE.Group();
  glider.position.set(0, 3.15, 0.05);
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d4,
    emissive: 0x6b4718,
    emissiveIntensity: 0.18,
    roughness: 0.55,
    side: THREE.DoubleSide,
  });
  const leftWing = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 1.35), wingMat);
  leftWing.position.set(-1.35, 0.15, -0.1);
  leftWing.rotation.z = 0.12;
  leftWing.rotation.y = 0.16;
  leftWing.castShadow = true;
  const rightWing = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 1.35), wingMat);
  rightWing.position.set(1.35, 0.15, -0.1);
  rightWing.rotation.z = -0.12;
  rightWing.rotation.y = -0.16;
  rightWing.castShadow = true;
  const gliderSpar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 5.4, 8), brassMat);
  gliderSpar.rotation.z = Math.PI / 2;
  gliderSpar.position.set(0, 0.12, 0.25);
  const trimStripe = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.1, 0.24), scarfMat);
  trimStripe.position.set(0, 0.18, -0.52);
  glider.add(leftWing, rightWing, gliderSpar, trimStripe);
  glider.visible = false;
  root.add(glider);

  return {
    root,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    scarfSegments,
    glider,
    animate(elapsed, speed, isGliding, isMounted) {
      glider.visible = isGliding;
      const walkCycle = elapsed * Math.max(6, speed * 0.72);
      if (isMounted) {
        leftLeg.rotation.x = -0.35;
        rightLeg.rotation.x = -0.35;
        leftArm.rotation.x = -0.75;
        rightArm.rotation.x = -0.75;
      } else if (isGliding) {
        leftLeg.rotation.x = 0.35;
        rightLeg.rotation.x = 0.25;
        leftArm.rotation.x = -2.6;
        rightArm.rotation.x = -2.6;
      } else {
        const stride = Math.min(1, speed / 12) * 0.75;
        leftLeg.rotation.x = Math.sin(walkCycle) * stride;
        rightLeg.rotation.x = -Math.sin(walkCycle) * stride;
        leftArm.rotation.x = -Math.sin(walkCycle) * stride * 0.7;
        rightArm.rotation.x = Math.sin(walkCycle) * stride * 0.7;
      }

      // Billowing scarf trail
      const flutter = 0.15 + Math.min(0.65, speed * 0.03);
      scarfSegments.forEach((seg, idx) => {
        seg.position.x = Math.sin(elapsed * 9 - idx * 1.1) * flutter * (idx + 1) * 0.22;
        seg.position.y = 2.18 - idx * 0.08 + Math.cos(elapsed * 7 - idx) * 0.08 * (idx + 1);
      });
    },
  };
}

export function createWindskiffMesh() {
  const root = new THREE.Group();
  root.name = 'WindskiffVehicle';

  const hullMat = new THREE.MeshStandardMaterial({ color: 0xf4e8d1, roughness: 0.45, metalness: 0.15 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x22687d, roughness: 0.5 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c502d, roughness: 0.8 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xebb94e, roughness: 0.26, metalness: 0.8 });
  const sailMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e6,
    roughness: 0.62,
    side: THREE.DoubleSide,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xe04f3d, roughness: 0.6, side: THREE.DoubleSide });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x62f4e6,
    emissive: 0x29c9bc,
    emissiveIntensity: 1.4,
  });

  // Sleek sculpted hover-skiff hull
  const hullBody = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.85, 5.4), hullMat);
  hullBody.position.y = 0.65;
  hullBody.castShadow = true;
  hullBody.receiveShadow = true;
  root.add(hullBody);

  // Tapered prow nose
  const prow = new THREE.Mesh(new THREE.ConeGeometry(1.55, 2.7, 4), trimMat);
  prow.rotation.x = Math.PI / 2;
  prow.rotation.y = Math.PI / 4;
  prow.scale.set(1.12, 1, 0.46);
  prow.position.set(0, 0.72, 3.85);
  prow.castShadow = true;
  root.add(prow);

  // Timber deck & brass rails
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.16, 4.7), woodMat);
  deck.position.set(0, 1.1, -0.1);
  root.add(deck);

  for (const sx of [-1.25, 1.25]) {
    const outrigger = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.6, 8), trimMat);
    outrigger.rotation.x = Math.PI / 2;
    outrigger.position.set(sx * 1.38, 0.35, -0.1);
    outrigger.castShadow = true;
    root.add(outrigger);

    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.28), brassMat);
    strut.position.set(sx * 1.0, 0.72, 0.4);
    root.add(strut);

    // Teal hover cushion glow pods
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 2.8), glowMat);
    pod.position.set(sx * 1.38, 0.14, -0.1);
    root.add(pod);
  }

  // Tall mast & articulated canvas wind-sail
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 6.2, 8), woodMat);
  mast.position.set(0, 4.1, 0.75);
  mast.castShadow = true;
  root.add(mast);

  const sailPivot = new THREE.Group();
  sailPivot.position.set(0, 4.0, 0.75);

  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 6), woodMat);
  boom.rotation.x = Math.PI / 2;
  boom.position.set(0, -1.7, -1.75);
  sailPivot.add(boom);

  // Curved triangular-trapezoid sail with crimson sun-band
  const sail = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.6, 6, 4), sailMat);
  sail.rotation.y = Math.PI / 2;
  sail.position.set(0, 0.55, -1.65);
  sail.castShadow = true;
  sailPivot.add(sail);

  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(3.38, 0.78), crimsonMat);
  stripe.rotation.y = Math.PI / 2;
  stripe.position.set(0.04, 0.85, -1.65);
  sailPivot.add(stripe);

  const mastPennant = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.45), crimsonMat);
  mastPennant.position.set(0.9, 3.05, 0);
  sailPivot.add(mastPennant);

  root.add(sailPivot);

  // Animated wake / dust trail puffs behind skiff
  const wakeGroup = new THREE.Group();
  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0xf4fbfc,
    transparent: true,
    opacity: 0.55,
  });
  const wakePuffs = [];
  for (let i = 0; i < 8; i++) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), wakeMat);
    puff.visible = false;
    wakeGroup.add(puff);
    wakePuffs.push(puff);
  }
  root.add(wakeGroup);

  return {
    root,
    sailPivot,
    wakePuffs,
    wakeMat,
    animate(elapsed, speed, steerInput, onWater, windBoost) {
      // Swing sail naturally with steering & wind
      sailPivot.rotation.y = -steerInput * 0.42 + Math.sin(elapsed * 3.5) * 0.06;
      const showWake = speed > 4;
      wakeMat.color.setHex(onWater ? 0xf2fcfc : 0xebd7b2);
      wakePuffs.forEach((p, idx) => {
        p.visible = showWake;
        if (!showWake) return;
        const side = idx % 2 === 0 ? -1 : 1;
        const t = ((elapsed * 3.2 + idx * 0.35) % 1);
        p.position.set(side * (0.95 + t * 1.4), 0.25 + t * 0.5, -2.6 - t * 5.2);
        const s = (0.45 + t * 1.1) * Math.min(1.5, speed / 22) * (windBoost ? 1.25 : 1);
        p.scale.set(s, s * 0.55, s);
      });
    },
  };
}
