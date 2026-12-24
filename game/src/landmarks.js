// Procedural 3D architecture for all 7 iconic Sundial Reach landmarks, Sun-Relays, and Lookout Cairns.

import * as THREE from 'three';
import { LANDMARKS } from './config.js';
import { sampleTerrainHeight } from './terrain.js';

const MATS = {
  limestone: new THREE.MeshStandardMaterial({ color: 0xe6dac1, roughness: 0.82 }),
  sandstone: new THREE.MeshStandardMaterial({ color: 0xd9b382, roughness: 0.84 }),
  terracotta: new THREE.MeshStandardMaterial({ color: 0xc95a3d, roughness: 0.74 }),
  whitewash: new THREE.MeshStandardMaterial({ color: 0xf7f1e3, roughness: 0.78 }),
  timber: new THREE.MeshStandardMaterial({ color: 0x6b472b, roughness: 0.88 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xe4b24c, roughness: 0.32, metalness: 0.76 }),
  crimson: new THREE.MeshStandardMaterial({ color: 0xd24339, roughness: 0.65 }),
  sail: new THREE.MeshStandardMaterial({ color: 0xfef5df, roughness: 0.7, side: THREE.DoubleSide }),
  slate: new THREE.MeshStandardMaterial({ color: 0x3b4c5e, roughness: 0.7 }),
  tealCrystal: new THREE.MeshStandardMaterial({
    color: 0x5ff0e2,
    emissive: 0x22a89c,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  }),
  goldGlow: new THREE.MeshStandardMaterial({
    color: 0xffdf80,
    emissive: 0xf5aa27,
    emissiveIntensity: 1.25,
    roughness: 0.2,
    metalness: 0.5,
  }),
};

function buildGreatSundialSpire(x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  // Stepped circular amphitheater plinth
  for (let i = 0; i < 3; i++) {
    const tier = new THREE.Mesh(
      new THREE.CylinderGeometry(23 - i * 4.5, 25 - i * 4.5, 2.2, 24),
      i === 2 ? MATS.sandstone : MATS.limestone
    );
    tier.position.y = i * 2.1 + 0.5;
    tier.castShadow = true;
    tier.receiveShadow = true;
    g.add(tier);
  }

  // Ring of 12 carved sundial columns
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 10, 8), MATS.limestone);
    col.position.set(Math.cos(a) * 18.5, 6.2, Math.sin(a) * 18.5);
    col.castShadow = true;
    g.add(col);
  }

  // Colossal angled Sundial Gnomon Spire (68m tall unmistakable center landmark)
  const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 7.2, 54, 8), MATS.sandstone);
  spireBase.position.y = 31;
  spireBase.castShadow = true;
  g.add(spireBase);

  const gnomonFin = new THREE.Mesh(new THREE.ConeGeometry(7.5, 42, 4), MATS.limestone);
  gnomonFin.scale.set(0.32, 1, 1.55);
  gnomonFin.position.set(0, 44, -6);
  gnomonFin.rotation.x = -0.34;
  gnomonFin.castShadow = true;
  g.add(gnomonFin);

  // Three giant concentric rotating gilded brass astrolabe rings
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(13.5, 0.72, 10, 42), MATS.brass);
  ring1.position.y = 60;
  g.add(ring1);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(10.2, 0.58, 10, 36), MATS.brass);
  ring2.position.y = 60;
  g.add(ring2);
  const coreOrb = new THREE.Mesh(new THREE.OctahedronGeometry(4.2, 1), MATS.goldGlow);
  coreOrb.position.y = 60;
  g.add(coreOrb);

  // Skyward solar beam (intensifies as relays align)
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe296,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 5.2, 175, 16, 1, true), beamMat);
  beam.position.y = 148;
  g.add(beam);

  return { group: g, rings: [ring1, ring2], coreOrb, beam, beamMat };
}

function buildSaltglassWindmills(x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const rotors = [];
  const offsets = [
    { dx: 0, dz: 0, scale: 1.25 },
    { dx: -26, dz: 22, scale: 0.98 },
    { dx: 24, dz: -24, scale: 0.92 },
  ];

  for (const off of offsets) {
    const wy = sampleTerrainHeight(x + off.dx, z + off.dz) - y;
    const mill = new THREE.Group();
    mill.position.set(off.dx, wy, off.dz);
    mill.scale.setScalar(off.scale);

    const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 5.6, 26, 12), MATS.whitewash);
    tower.position.y = 13;
    tower.castShadow = true;
    tower.receiveShadow = true;
    mill.add(tower);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 6.5, 12), MATS.terracotta);
    roof.position.y = 29;
    roof.castShadow = true;
    mill.add(roof);

    // Rotating 4-blade canvas rotor
    const rotor = new THREE.Group();
    rotor.position.set(0, 23.5, 4.1);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2, 10), MATS.timber);
    hub.rotation.x = Math.PI / 2;
    rotor.add(hub);

    for (let b = 0; b < 4; b++) {
      const arm = new THREE.Group();
      arm.rotation.z = (b * Math.PI) / 2;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 15.5, 0.45), MATS.timber);
      spar.position.y = 8;
      arm.add(spar);
      const sail = new THREE.Mesh(new THREE.BoxGeometry(3.2, 12.2, 0.14), MATS.sail);
      sail.position.set(1.75, 8.8, 0.18);
      sail.castShadow = true;
      arm.add(sail);
      rotor.add(arm);
    }

    mill.add(rotor);
    mill.rotation.y = Math.PI * 0.28;
    g.add(mill);
    rotors.push(rotor);
  }

  return { group: g, rotors };
}

function buildPineObservatory(x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(16, 18.5, 4, 16), MATS.limestone);
  plinth.position.y = 1.5;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  g.add(plinth);

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 12.5, 16, 16), MATS.whitewash);
  drum.position.y = 11;
  drum.castShadow = true;
  g.add(drum);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(11.5, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    MATS.brass
  );
  dome.position.y = 18.5;
  dome.castShadow = true;
  g.add(dome);

  // Brass telescope tube protruding from dome
  const scope = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.2, 18, 12), MATS.slate);
  scope.position.set(5, 25, 7);
  scope.rotation.z = -0.52;
  scope.rotation.x = 0.55;
  scope.castShadow = true;
  g.add(scope);

  const finial = new THREE.Mesh(new THREE.ConeGeometry(1.1, 8, 8), MATS.brass);
  finial.position.y = 33;
  g.add(finial);

  return { group: g };
}

function buildAmberViaduct(x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  // Monumental 7-arch terracotta stone viaduct spanning across the canyon plateau
  const spanCount = 7;
  const spanWidth = 14;
  const totalLen = spanCount * spanWidth;
  const deckY = 18;

  const deck = new THREE.Mesh(new THREE.BoxGeometry(totalLen + 8, 2.4, 7.6), MATS.sandstone);
  deck.position.set(0, deckY, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  // Parapet walls & banners
  for (const side of [-3.5, 3.5]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(totalLen + 8, 1.3, 0.7), MATS.terracotta);
    wall.position.set(0, deckY + 1.8, side);
    g.add(wall);
  }

  for (let i = 0; i <= spanCount; i++) {
    const px = -totalLen / 2 + i * spanWidth;
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(3.4, 34, 6.8), MATS.terracotta);
    pillar.position.set(px, deckY - 17, 0);
    pillar.castShadow = true;
    g.add(pillar);

    if (i < spanCount) {
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(spanWidth * 0.42, 1.55, 8, 16, Math.PI),
        MATS.sandstone
      );
      arch.position.set(px + spanWidth * 0.5, deckY - 6.5, 0);
      g.add(arch);
    }
  }

  // Twin triumphal gateway towers at the viaduct center
  for (const dx of [-8, 8]) {
    const obelisk = new THREE.Mesh(new THREE.BoxGeometry(3.8, 16, 3.8), MATS.limestone);
    obelisk.position.set(dx, deckY + 8, 0);
    obelisk.castShadow = true;
    g.add(obelisk);
  }

  g.rotation.y = -0.58;
  return { group: g };
}

function buildCedarwatchLighthouse(x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  // Striped crimson & ivory coastal lighthouse (50m tall!)
  const bands = 6;
  for (let i = 0; i < bands; i++) {
    const rBot = 6.2 - i * 0.52;
    const rTop = 6.2 - (i + 1) * 0.52;
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBot, 6.6, 16),
      i % 2 === 0 ? MATS.whitewash : MATS.crimson
    );
    band.position.y = i * 6.6 + 3.3;
    band.castShadow = true;
    g.add(band);
  }

  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.1, 1.4, 16), MATS.slate);
  gallery.position.y = bands * 6.6 + 0.5;
  g.add(gallery);

  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 5.2, 12), MATS.goldGlow);
  lantern.position.y = bands * 6.6 + 3.8;
  g.add(lantern);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(3.8, 4.8, 12), MATS.crimson);
  cap.position.y = bands * 6.6 + 8.6;
  g.add(cap);

  // Revolving golden lighthouse light cones
  const beamGroup = new THREE.Group();
  beamGroup.position.y = bands * 6.6 + 3.8;
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xffe494,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  for (const dir of [-1, 1]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(13, 86, 16, 1, true), coneMat);
    cone.rotation.z = (dir * Math.PI) / 2;
    cone.position.x = dir * 43;
    beamGroup.add(cone);
  }
  g.add(beamGroup);

  return { group: g, beamGroup };
}

function buildTidalSanctum(x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const altar = new THREE.Mesh(new THREE.CylinderGeometry(11, 13, 2.4, 12), MATS.limestone);
  altar.position.y = 0.8;
  altar.receiveShadow = true;
  g.add(altar);

  // Ring of 8 dramatic leaning monolith arches
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const stone = new THREE.Mesh(new THREE.BoxGeometry(3.2, 16 + (i % 3) * 4, 2.4), MATS.sandstone);
    stone.position.set(Math.cos(a) * 18, 7, Math.sin(a) * 18);
    stone.rotation.y = -a;
    stone.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.08;
    stone.castShadow = true;
    g.add(stone);
  }

  return { group: g };
}

function buildLanternHarborVillage(x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  // Cartographer's Guild Archway framing the western village plaza (leaving the bay overlook wide open)
  const archGroup = new THREE.Group();
  archGroup.position.set(-14, sampleTerrainHeight(x - 14, z + 16) - y, 16);
  archGroup.rotation.y = Math.PI * 0.25;
  for (const sx of [-4.5, 4.5]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(2.1, 11, 2.1), MATS.limestone);
    pier.position.set(sx, 5.5, 0);
    pier.castShadow = true;
    archGroup.add(pier);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(12.2, 2.2, 2.5), MATS.sandstone);
  lintel.position.y = 11.4;
  lintel.castShadow = true;
  archGroup.add(lintel);
  const crest = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.32, 8, 20), MATS.brass);
  crest.position.y = 14.5;
  archGroup.add(crest);
  g.add(archGroup);

  // Whitewashed Mediterranean cottages with terracotta roofs
  const cottages = [
    { dx: -16, dz: -8, rot: 0.4, w: 8.5, h: 6.2, d: 6.8 },
    { dx: -24, dz: 10, rot: -0.3, w: 9.2, h: 7.4, d: 7.2 },
    { dx: -6, dz: 20, rot: 0.85, w: 7.6, h: 5.8, d: 6.5 },
    { dx: 12, dz: 18, rot: -0.5, w: 8.8, h: 6.6, d: 7.0 },
    { dx: -28, dz: -20, rot: 0.15, w: 7.4, h: 5.5, d: 6.2 },
  ];

  for (const c of cottages) {
    const cy = sampleTerrainHeight(x + c.dx, z + c.dz) - y;
    const house = new THREE.Group();
    house.position.set(c.dx, cy, c.dz);
    house.rotation.y = c.rot;

    const body = new THREE.Mesh(new THREE.BoxGeometry(c.w, c.h, c.d), MATS.whitewash);
    body.position.y = c.h * 0.5 - 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    house.add(body);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(c.w, c.d) * 0.78, 3.6, 4), MATS.terracotta);
    roof.position.y = c.h + 1.1;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    house.add(roof);

    // Warm window glow
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, c.d + 0.16), MATS.goldGlow);
    win.position.set(0, c.h * 0.52, 0);
    house.add(win);

    g.add(house);
  }

  return { group: g };
}

function buildSunRelayShrine(lm) {
  const y = sampleTerrainHeight(lm.x, lm.z);
  const g = new THREE.Group();
  g.position.set(lm.x, y, lm.z);

  const dais = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 5.2, 1.2, 12), MATS.limestone);
  dais.position.y = 0.6;
  dais.receiveShadow = true;
  g.add(dais);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.34, 8, 28), MATS.brass);
  ring.position.y = 5.4;
  g.add(ring);

  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xffc864,
    emissive: 0xd97324,
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.4,
  });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.85, 0), crystalMat);
  crystal.position.y = 5.4;
  crystal.castShadow = true;
  g.add(crystal);

  // Tall sightline pillar of light (turns golden-teal & bright when aligned!)
  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0xffb85c,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 2.2, 115, 12, 1, true), beaconMat);
  beacon.position.y = 62;
  g.add(beacon);

  return {
    id: lm.id,
    name: lm.name,
    x: lm.x,
    y,
    z: lm.z,
    group: g,
    ring,
    crystal,
    crystalMat,
    beacon,
    beaconMat,
    aligned: false,
  };
}

function buildLookoutCairn(lm) {
  const cx = lm.x + lm.cairnOffset.x;
  const cz = lm.z + lm.cairnOffset.z;
  const cy = sampleTerrainHeight(cx, cz);
  const g = new THREE.Group();
  g.position.set(cx, cy, cz);

  const sizes = [1.4, 1.05, 0.72];
  let accumY = 0;
  for (const s of sizes) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), MATS.limestone);
    rock.scale.set(1.2, 0.65, 1.1);
    rock.position.y = accumY + s * 0.45;
    rock.castShadow = true;
    g.add(rock);
    accumY += s * 0.85;
  }

  const orbMat = new THREE.MeshStandardMaterial({
    color: 0x62f2e4,
    emissive: 0x1ca396,
    emissiveIntensity: 0.7,
  });
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), orbMat);
  orb.position.y = accumY + 0.9;
  g.add(orb);

  return { id: lm.id, name: lm.shortName, x: cx, y: cy, z: cz, group: g, orb, orbMat, discovered: false };
}

export function buildAllLandmarks(scene) {
  const root = new THREE.Group();
  root.name = 'ArchipelagoLandmarks';

  const spireLm = LANDMARKS.find((l) => l.id === 'sundial-spire');
  const spire = buildGreatSundialSpire(spireLm.x, sampleTerrainHeight(spireLm.x, spireLm.z), spireLm.z);
  root.add(spire.group);

  const millLm = LANDMARKS.find((l) => l.id === 'saltglass-ridge');
  const mills = buildSaltglassWindmills(millLm.x, sampleTerrainHeight(millLm.x, millLm.z), millLm.z);
  root.add(mills.group);

  const pineLm = LANDMARKS.find((l) => l.id === 'pine-observatory');
  const observatory = buildPineObservatory(pineLm.x, sampleTerrainHeight(pineLm.x, pineLm.z), pineLm.z);
  root.add(observatory.group);

  const canyonLm = LANDMARKS.find((l) => l.id === 'amber-viaduct');
  const viaduct = buildAmberViaduct(canyonLm.x, sampleTerrainHeight(canyonLm.x, canyonLm.z), canyonLm.z);
  root.add(viaduct.group);

  const lightLm = LANDMARKS.find((l) => l.id === 'cedarwatch-lighthouse');
  const lighthouse = buildCedarwatchLighthouse(lightLm.x, sampleTerrainHeight(lightLm.x, lightLm.z), lightLm.z);
  root.add(lighthouse.group);

  const sanctumLm = LANDMARKS.find((l) => l.id === 'tidal-sanctum');
  const sanctum = buildTidalSanctum(sanctumLm.x, sampleTerrainHeight(sanctumLm.x, sanctumLm.z), sanctumLm.z);
  root.add(sanctum.group);

  const harborLm = LANDMARKS.find((l) => l.id === 'lantern-harbor');
  const harbor = buildLanternHarborVillage(harborLm.x, sampleTerrainHeight(harborLm.x, harborLm.z), harborLm.z);
  root.add(harbor.group);

  // Interactive Sun-Relays (5) and Lookout Cairns (6)
  const relays = [];
  const cairns = [];
  for (const lm of LANDMARKS) {
    if (lm.relay) {
      const relay = buildSunRelayShrine(lm);
      root.add(relay.group);
      relays.push(relay);
    }
    if (lm.id !== 'tidal-sanctum') {
      const cairn = buildLookoutCairn(lm);
      root.add(cairn.group);
      cairns.push(cairn);
    }
  }

  scene.add(root);

  return {
    root,
    relays,
    cairns,
    spire,
    update(dt, elapsed, alignedCount) {
      // Spin giant sundial astrolabe rings (faster & brighter as relays align)
      const speedBoost = 1 + alignedCount * 0.45;
      spire.rings[0].rotation.y = elapsed * 0.35 * speedBoost;
      spire.rings[0].rotation.x = Math.sin(elapsed * 0.25) * 0.45;
      spire.rings[1].rotation.z = -elapsed * 0.52 * speedBoost;
      spire.rings[1].rotation.y = elapsed * 0.28;
      spire.coreOrb.rotation.y = elapsed * 1.1;
      spire.beamMat.opacity = 0.18 + alignedCount * 0.09;

      // Spin Saltglass windmill sails
      mills.rotors.forEach((r, idx) => {
        r.rotation.z -= dt * (0.75 + idx * 0.14);
      });

      // Revolve Cedarwatch lighthouse beam
      lighthouse.beamGroup.rotation.y = elapsed * 0.65;

      // Animate Sun-Relays & Lookout Cairns
      for (const r of relays) {
        r.ring.rotation.y = elapsed * (r.aligned ? 2.2 : 0.7);
        r.crystal.rotation.y = -elapsed * 1.6;
        r.crystal.position.y = 5.4 + Math.sin(elapsed * 2.4 + r.x) * 0.45;
        if (r.aligned) {
          r.crystalMat.color.setHex(0x63f7e8);
          r.crystalMat.emissive.setHex(0x28c7b7);
          r.crystalMat.emissiveIntensity = 1.6;
          r.beaconMat.color.setHex(0x6ef7e6);
          r.beaconMat.opacity = 0.42;
        }
      }

      for (const c of cairns) {
        c.orb.rotation.y = elapsed * 1.8;
        c.orb.position.y = 3.2 + Math.sin(elapsed * 2.8 + c.x) * 0.28;
        if (c.discovered) {
          c.orbMat.color.setHex(0xffdf80);
          c.orbMat.emissive.setHex(0xf4b23c);
          c.orbMat.emissiveIntensity = 1.4;
        }
      }
    },
  };
}
