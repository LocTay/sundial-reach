// Hero Cartographer adventurer (poncho, lantern light, map scroll, gull-wing glider) & trimaran Windskiff with Sun-Emblem lateen sail.

import * as THREE from 'three';

export function createCartographerMesh(textures) {
  const root = new THREE.Group();
  root.name = 'CartographerAvatar';

  const cloakMat = new THREE.MeshStandardMaterial({ color: 0x224c6e, roughness: 0.68 });
  const ponchoTrimMat = new THREE.MeshStandardMaterial({ color: 0xf2c158, roughness: 0.36, metalness: 0.62 });
  const tunicMat = new THREE.MeshStandardMaterial({ color: 0xf7eedb, roughness: 0.72 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0xe34c3b, roughness: 0.55, side: THREE.DoubleSide });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf2c5a0, roughness: 0.74 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0xe2b36b, roughness: 0.76 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x523622, roughness: 0.82 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf0be52, roughness: 0.24, metalness: 0.86 });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffecb0,
    emissive: 0xffaa2b,
    emissiveIntensity: 2.2,
  });

  // Articulated traveler boots & legs
  const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.76, 6, 10), bootMat);
  leftLeg.position.set(-0.24, 0.62, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.76, 6, 10), bootMat);
  rightLeg.position.set(0.24, 0.62, 0);
  rightLeg.castShadow = true;
  root.add(leftLeg, rightLeg);

  // Layered adventurer tunic & flared poncho cape
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.56, 1.38, 12), cloakMat);
  torso.position.y = 1.62;
  torso.castShadow = true;
  root.add(torso);

  const ponchoMantle = new THREE.Mesh(new THREE.ConeGeometry(0.74, 0.82, 12, 1, true), cloakMat);
  ponchoMantle.position.y = 1.98;
  ponchoMantle.castShadow = true;
  root.add(ponchoMantle);

  const goldHem = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.045, 6, 20), ponchoTrimMat);
  goldHem.rotation.x = Math.PI / 2;
  goldHem.position.y = 1.58;
  root.add(goldHem);

  // Explorer backpack, rolled parchment map tube & warm glowing brass lantern!
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.84, 0.44), bootMat);
  pack.position.set(0, 1.74, -0.44);
  pack.castShadow = true;
  root.add(pack);

  const mapScroll = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.92, 10), tunicMat);
  mapScroll.rotation.z = Math.PI / 2;
  mapScroll.position.set(0, 2.22, -0.46);
  root.add(mapScroll);

  const compassDial = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.12, 14), brassMat);
  compassDial.rotation.x = Math.PI / 2;
  compassDial.position.set(-0.14, 1.78, -0.68);
  root.add(compassDial);

  const lanternCage = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.34, 8), lanternGlowMat);
  lanternCage.position.set(0.32, 1.62, -0.66);
  root.add(lanternCage);

  const lanternLight = new THREE.PointLight(0xffb84d, 2.4, 11);
  lanternLight.position.set(0.35, 1.7, -0.8);
  root.add(lanternLight);

  // Sleeved arms
  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.72, 6, 10), tunicMat);
  leftArm.position.set(-0.58, 1.66, 0);
  leftArm.castShadow = true;
  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.72, 6, 10), tunicMat);
  rightArm.position.set(0.58, 1.66, 0);
  rightArm.castShadow = true;
  root.add(leftArm, rightArm);

  // Head & sculpted wide-brimmed straw sun hat with brass finial
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), skinMat);
  head.position.y = 2.55;
  head.castShadow = true;
  root.add(head);

  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.98, 0.08, 20), hatMat);
  hatBrim.position.y = 2.82;
  hatBrim.castShadow = true;
  const hatCrown = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.58, 16), hatMat);
  hatCrown.position.y = 3.12;
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.46, 0.13, 16), scarfMat);
  hatBand.position.y = 2.9;
  const hatFinial = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), brassMat);
  hatFinial.position.y = 3.44;
  root.add(hatBrim, hatCrown, hatBand, hatFinial);

  // 6-segment flowing crimson wind-scarf
  const scarfSegments = [];
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.3 - i * 0.03, 0.07, 0.42), scarfMat);
    seg.position.set(0, 2.18 - i * 0.08, -0.45 - i * 0.36);
    seg.castShadow = true;
    root.add(seg);
    scarfSegments.push(seg);
  }

  // Ornate gull-wing Wind-Glider with wooden ribs, sun-emblem canvas & glowing wingtip air trails
  const glider = new THREE.Group();
  glider.position.set(0, 3.18, 0.05);
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xfff6de,
    map: textures?.sailEmblem ?? null,
    emissive: 0x8a581c,
    emissiveIntensity: 0.22,
    roughness: 0.52,
    side: THREE.DoubleSide,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x7a4e2c,
    map: textures?.woodPlanks ?? null,
    roughness: 0.78,
  });

  for (const dir of [-1, 1]) {
    const innerWing = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 1.48), wingMat);
    innerWing.position.set(dir * 0.98, 0.16, -0.04);
    innerWing.rotation.z = dir * -0.14;
    innerWing.rotation.y = dir * -0.12;
    innerWing.castShadow = true;

    const outerWing = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.05, 1.12), wingMat);
    outerWing.position.set(dir * 2.62, 0.24, -0.32);
    outerWing.rotation.z = dir * 0.18;
    outerWing.rotation.y = dir * -0.28;
    outerWing.castShadow = true;

    const tipTrail = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 3.2),
      new THREE.MeshBasicMaterial({ color: 0xfff0b2, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    tipTrail.rotation.x = Math.PI / 2;
    tipTrail.position.set(dir * 3.38, 0.12, -2.1);

    glider.add(innerWing, outerWing, tipTrail);
  }

  const mainSpar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 6.6, 8), woodMat);
  mainSpar.rotation.z = Math.PI / 2;
  mainSpar.position.set(0, 0.18, 0.28);
  const centerHub = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), brassMat);
  centerHub.position.set(0, 0.24, 0.28);
  glider.add(mainSpar, centerHub);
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
        leftLeg.rotation.x = -0.32;
        rightLeg.rotation.x = -0.32;
        leftArm.rotation.x = -0.78;
        rightArm.rotation.x = -0.78;
      } else if (isGliding) {
        leftLeg.rotation.x = 0.36;
        rightLeg.rotation.x = 0.24;
        leftArm.rotation.x = -2.65;
        rightArm.rotation.x = -2.65;
      } else {
        const stride = Math.min(1, speed / 12) * 0.76;
        leftLeg.rotation.x = Math.sin(walkCycle) * stride;
        rightLeg.rotation.x = -Math.sin(walkCycle) * stride;
        leftArm.rotation.x = -Math.sin(walkCycle) * stride * 0.72;
        rightArm.rotation.x = Math.sin(walkCycle) * stride * 0.72;
      }

      const flutter = 0.16 + Math.min(0.7, speed * 0.032);
      scarfSegments.forEach((seg, idx) => {
        seg.position.x = Math.sin(elapsed * 9.5 - idx * 0.95) * flutter * (idx + 1) * 0.18;
        seg.position.y = 2.18 - idx * 0.07 + Math.cos(elapsed * 7.4 - idx) * 0.07 * (idx + 1);
      });
    },
  };
}

export function createWindskiffMesh(textures) {
  const root = new THREE.Group();
  root.name = 'WindskiffVehicle';

  const hullMat = new THREE.MeshStandardMaterial({ color: 0xf6ebd6, roughness: 0.4, metalness: 0.16 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1d667c, roughness: 0.44 });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x8a5a34,
    map: textures?.woodPlanks ?? null,
    roughness: 0.72,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf2c158, roughness: 0.22, metalness: 0.88 });
  const sailMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures?.sailEmblem ?? null,
    roughness: 0.56,
    side: THREE.DoubleSide,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xe04a3a, roughness: 0.55, side: THREE.DoubleSide });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x6af7e8,
    emissive: 0x26d4c5,
    emissiveIntensity: 1.85,
  });

  // Sculpted trimaran central hull + planked mahogany deck
  const hullBody = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.82, 5.6), hullMat);
  hullBody.position.y = 0.65;
  hullBody.castShadow = true;
  hullBody.receiveShadow = true;
  root.add(hullBody);

  const gunwale = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.22, 5.72), trimMat);
  gunwale.position.y = 1.02;
  root.add(gunwale);

  // Carved prow & golden sun-bird figurehead
  const prow = new THREE.Mesh(new THREE.ConeGeometry(1.52, 2.85, 4), trimMat);
  prow.rotation.x = Math.PI / 2;
  prow.rotation.y = Math.PI / 4;
  prow.scale.set(1.1, 1, 0.48);
  prow.position.set(0, 0.76, 4.0);
  prow.castShadow = true;
  root.add(prow);

  const figurehead = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), brassMat);
  figurehead.scale.set(0.7, 0.7, 1.8);
  figurehead.position.set(0, 1.05, 5.2);
  root.add(figurehead);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.16, 4.95), woodMat);
  deck.position.set(0, 1.12, -0.05);
  root.add(deck);

  // Brass helm console
  const helmPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.95, 8), woodMat);
  helmPost.position.set(0, 1.6, 0.15);
  const helmWheel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 6, 16), brassMat);
  helmWheel.position.set(0, 2.02, 0.05);
  root.add(helmPost, helmWheel);

  // Twin outrigger pontoons with curved brass wing-struts & glowing aether levitation rings
  for (const sx of [-1, 1]) {
    const outrigger = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 3.8, 6, 12), hullMat);
    outrigger.rotation.x = Math.PI / 2;
    outrigger.position.set(sx * 1.82, 0.42, -0.05);
    outrigger.castShadow = true;
    root.add(outrigger);

    const pontoontrim = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 3.8), trimMat);
    pontoontrim.position.set(sx * 1.82, 0.62, -0.05);
    root.add(pontoontrim);

    for (const sz of [-1.15, 1.15]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 0.26), brassMat);
      strut.position.set(sx * 1.28, 0.78, sz);
      strut.rotation.z = sx * -0.18;
      root.add(strut);
    }

    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 3.1), glowMat);
    pod.position.set(sx * 1.82, 0.16, -0.05);
    root.add(pod);
  }

  // Raked timber mast + billowing curved lateen sail emblazoned with the Golden Sun-Compass!
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 6.8, 10), woodMat);
  mast.position.set(0, 4.35, 0.9);
  mast.rotation.x = -0.08;
  mast.castShadow = true;
  root.add(mast);

  const sailPivot = new THREE.Group();
  sailPivot.position.set(0, 4.25, 0.9);

  // Angled lateen yardarm & boom
  const yardarm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 5.8, 8), woodMat);
  yardarm.rotation.x = 0.85;
  yardarm.position.set(0, 0.95, -1.45);
  sailPivot.add(yardarm);

  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 4.1, 8), woodMat);
  boom.rotation.x = Math.PI / 2;
  boom.position.set(0, -1.85, -1.9);
  sailPivot.add(boom);

  // Billowing curved 3D sail geometry (displaced vertices so it bellies into the wind!)
  const sailGeo = new THREE.PlaneGeometry(3.85, 5.0, 10, 10);
  const sPos = sailGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const u = (sPos.getX(i) + 1.925) / 3.85;
    const v = (sPos.getY(i) + 2.5) / 5.0;
    const belly = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.62;
    sPos.setZ(i, belly);
  }
  sailGeo.computeVertexNormals();

  const sail = new THREE.Mesh(sailGeo, sailMat);
  sail.rotation.y = Math.PI / 2;
  sail.position.set(0, 0.52, -1.78);
  sail.castShadow = true;
  sailPivot.add(sail);

  const mastPennant = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.46), crimsonMat);
  mastPennant.position.set(1.0, 3.35, -0.1);
  sailPivot.add(mastPennant);

  root.add(sailPivot);

  // Sleek V-shaped water foam wake ribbons & fine spray droplets
  const wakeGroup = new THREE.Group();
  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0xf4fdff,
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const wakePuffs = [];
  for (let i = 0; i < 16; i++) {
    const ribbon = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.48, 12), wakeMat);
    ribbon.rotation.x = -Math.PI / 2;
    ribbon.visible = false;
    wakeGroup.add(ribbon);
    wakePuffs.push(ribbon);
  }
  root.add(wakeGroup);

  return {
    root,
    sailPivot,
    wakePuffs,
    wakeMat,
    animate(elapsed, speed, steerInput, onWater, windBoost) {
      sailPivot.rotation.y = -steerInput * 0.42 + Math.sin(elapsed * 3.5) * 0.06;
      const showWake = speed > 4;
      wakeMat.color.setHex(onWater ? 0xeefcff : 0xe5cfa8);
      wakePuffs.forEach((p, idx) => {
        p.visible = showWake;
        if (!showWake) return;
        const side = idx % 2 === 0 ? -1 : 1;
        const t = (elapsed * 3.8 + idx * 0.19) % 1;
        p.position.set(side * (1.35 + t * 2.1), 0.08, -2.2 - t * 7.8);
        const s = (0.55 + t * 1.6) * Math.min(1.3, speed / 26) * (windBoost ? 1.18 : 1);
        p.scale.set(s * 0.72, s * 1.45, 1);
      });
    },
  };
}
