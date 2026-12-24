// Monumental textured 3D architecture for all 7 iconic Sundial Reach landmarks, Sun-Relays, and Lookout Cairns.

import * as THREE from 'three';
import { LANDMARKS } from './config.js';
import { sampleTerrainHeight } from './terrain.js';

function createMaterials(textures) {
  return {
    limestone: new THREE.MeshStandardMaterial({
      color: 0xefe3cb,
      map: textures?.stoneMasonry ?? null,
      roughness: 0.76,
    }),
    sandstone: new THREE.MeshStandardMaterial({
      color: 0xe3be88,
      map: textures?.stoneMasonry ?? null,
      roughness: 0.78,
    }),
    redRock: new THREE.MeshStandardMaterial({
      color: 0xd46b46,
      map: textures?.stoneMasonry ?? null,
      roughness: 0.8,
    }),
    terracottaRoof: new THREE.MeshStandardMaterial({
      color: 0xd96846,
      map: textures?.roofTile ?? null,
      roughness: 0.68,
    }),
    whitewash: new THREE.MeshStandardMaterial({
      color: 0xfbf5e8,
      map: textures?.stoneMasonry ?? null,
      roughness: 0.74,
    }),
    ochrePlaster: new THREE.MeshStandardMaterial({
      color: 0xf2d19b,
      map: textures?.stoneMasonry ?? null,
      roughness: 0.76,
    }),
    timber: new THREE.MeshStandardMaterial({
      color: 0x7d5333,
      map: textures?.woodPlanks ?? null,
      roughness: 0.82,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xf2c15a,
      roughness: 0.24,
      metalness: 0.86,
    }),
    copper: new THREE.MeshStandardMaterial({
      color: 0x4ba695,
      roughness: 0.36,
      metalness: 0.68,
    }),
    crimson: new THREE.MeshStandardMaterial({
      color: 0xd6453a,
      roughness: 0.62,
      side: THREE.DoubleSide,
    }),
    sail: new THREE.MeshStandardMaterial({
      color: 0xfff7e2,
      roughness: 0.66,
      side: THREE.DoubleSide,
    }),
    slate: new THREE.MeshStandardMaterial({
      color: 0x37495c,
      roughness: 0.66,
    }),
    goldGlow: new THREE.MeshStandardMaterial({
      color: 0xffe89c,
      emissive: 0xffae2b,
      emissiveIntensity: 1.55,
      roughness: 0.18,
      metalness: 0.45,
    }),
  };
}

function buildGreatSundialSpire(x, y, z, MATS) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  // Grand three-tier octagonal acropolis plinth + golden mosaic sundial ring
  for (let i = 0; i < 3; i++) {
    const tier = new THREE.Mesh(
      new THREE.CylinderGeometry(24 - i * 4.2, 26.5 - i * 4.2, 2.2, 16),
      i === 1 ? MATS.sandstone : MATS.limestone
    );
    tier.position.y = i * 2.1 + 0.5;
    tier.castShadow = true;
    tier.receiveShadow = true;
    g.add(tier);
  }

  const dialRing = new THREE.Mesh(new THREE.RingGeometry(11, 16.5, 32), MATS.brass);
  dialRing.rotation.x = -Math.PI / 2;
  dialRing.position.y = 5.85;
  g.add(dialRing);

  // Arched colonnade ring of 12 fluted pillars + stone entablature ring
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 1.08, 9.5, 10), MATS.whitewash);
    col.position.set(Math.cos(a) * 18.2, 8.8, Math.sin(a) * 18.2);
    col.castShadow = true;
    g.add(col);

    if (i % 3 === 0) {
      // Glowing corner braziers
      const brazier = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 0.8, 1.4, 8), MATS.brass);
      brazier.position.set(Math.cos(a) * 21.8, 5.2, Math.sin(a) * 21.8);
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), MATS.goldGlow);
      flame.position.set(Math.cos(a) * 21.8, 6.5, Math.sin(a) * 21.8);
      g.add(brazier, flame);
    }
  }
  const entablature = new THREE.Mesh(new THREE.TorusGeometry(18.2, 0.95, 8, 36), MATS.sandstone);
  entablature.rotation.x = Math.PI / 2;
  entablature.position.y = 13.7;
  g.add(entablature);

  // Four cardinal flying buttresses supporting the central gnomon spire
  for (let b = 0; b < 4; b++) {
    const a = (b * Math.PI) / 2 + Math.PI / 4;
    const buttress = new THREE.Mesh(new THREE.BoxGeometry(2.4, 22, 7.5), MATS.sandstone);
    buttress.position.set(Math.cos(a) * 7.2, 15.5, Math.sin(a) * 7.2);
    buttress.rotation.y = -a + Math.PI / 2;
    buttress.rotation.x = 0.24;
    buttress.castShadow = true;
    g.add(buttress);
  }

  // Proportioned 42m fluted central obelisk + golden inlaid ribs (fits whole crown inside cover vista!)
  const spireShaft = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 6.6, 36, 8), MATS.limestone);
  spireShaft.position.y = 22.5;
  spireShaft.castShadow = true;
  g.add(spireShaft);

  const goldRib = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 6.8, 34, 4), MATS.brass);
  goldRib.scale.set(1.03, 1, 0.22);
  goldRib.position.y = 22.5;
  g.add(goldRib);

  const gnomonBlade = new THREE.Mesh(new THREE.ConeGeometry(5.8, 28, 4), MATS.sandstone);
  gnomonBlade.scale.set(0.32, 1, 1.45);
  gnomonBlade.position.set(0, 31, -3.8);
  gnomonBlade.rotation.x = -0.28;
  gnomonBlade.castShadow = true;
  g.add(gnomonBlade);

  // Three giant concentric rotating gilded brass armillary rings at y=46 (clearly framed below top of screen!)
  const crownY = 46.5;
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(11.8, 0.68, 12, 48), MATS.brass);
  ring1.position.y = crownY;
  g.add(ring1);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(8.8, 0.54, 12, 42), MATS.brass);
  ring2.position.y = crownY;
  g.add(ring2);
  const ring3 = new THREE.Mesh(new THREE.TorusGeometry(6.1, 0.42, 10, 36), MATS.copper);
  ring3.position.y = crownY;
  g.add(ring3);

  const coreOrb = new THREE.Mesh(new THREE.OctahedronGeometry(3.5, 1), MATS.goldGlow);
  coreOrb.position.y = crownY;
  g.add(coreOrb);

  // Crisp skyward solar pillar (kept sleek so colonnade & fluted buttresses stay razor-sharp!)
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffdf88,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 3.2, 160, 16, 1, true), beamMat);
  beam.position.y = crownY + 80;
  g.add(beam);

  return { group: g, rings: [ring1, ring2, ring3], coreOrb, beam, beamMat };
}

function buildSaltglassWindmills(x, y, z, MATS) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const rotors = [];
  const offsets = [
    { dx: 0, dz: 0, scale: 1.25 },
    { dx: -26, dz: 22, scale: 1.0 },
    { dx: 24, dz: -24, scale: 0.94 },
  ];

  for (const off of offsets) {
    const wy = sampleTerrainHeight(x + off.dx, z + off.dz) - y;
    const mill = new THREE.Group();
    mill.position.set(off.dx, wy, off.dz);
    mill.scale.setScalar(off.scale);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.8, 3.2, 12), MATS.sandstone);
    plinth.position.y = 1.4;
    plinth.castShadow = true;
    mill.add(plinth);

    const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 5.5, 25, 14), MATS.whitewash);
    tower.position.y = 14.5;
    tower.castShadow = true;
    tower.receiveShadow = true;
    mill.add(tower);

    // Timber balcony ring
    const gallery = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 0.7, 14), MATS.timber);
    gallery.position.y = 11;
    mill.add(gallery);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 6.8, 14), MATS.terracottaRoof);
    roof.position.y = 30.2;
    roof.castShadow = true;
    mill.add(roof);

    // 4-blade timber-lattice & canvas rotor
    const rotor = new THREE.Group();
    rotor.position.set(0, 24.5, 4.2);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 2.2, 12), MATS.brass);
    hub.rotation.x = Math.PI / 2;
    rotor.add(hub);

    for (let b = 0; b < 4; b++) {
      const arm = new THREE.Group();
      arm.rotation.z = (b * Math.PI) / 2;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 16, 0.48), MATS.timber);
      spar.position.y = 8.2;
      arm.add(spar);
      const sail = new THREE.Mesh(new THREE.BoxGeometry(3.4, 12.6, 0.14), MATS.sail);
      sail.position.set(1.85, 9.0, 0.2);
      sail.castShadow = true;
      arm.add(sail);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(3.42, 1.1, 0.17), MATS.crimson);
      trim.position.set(1.85, 14.1, 0.2);
      arm.add(trim);
      rotor.add(arm);
    }

    mill.add(rotor);
    mill.rotation.y = Math.PI * 0.28;
    g.add(mill);
    rotors.push(rotor);
  }

  return { group: g, rotors };
}

function buildPineObservatory(x, y, z, MATS) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(17, 19.5, 4.4, 18), MATS.limestone);
  plinth.position.y = 1.6;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  g.add(plinth);

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(11.8, 12.8, 15.5, 18), MATS.whitewash);
  drum.position.y = 11.2;
  drum.castShadow = true;
  g.add(drum);

  // Arched brass-framed windows around rotunda
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.2, 4.6, 0.6), MATS.goldGlow);
    win.position.set(Math.cos(a) * 12.1, 11.5, Math.sin(a) * 12.1);
    win.rotation.y = -a + Math.PI / 2;
    g.add(win);
  }

  const cornice = new THREE.Mesh(new THREE.TorusGeometry(12.2, 0.75, 8, 32), MATS.brass);
  cornice.rotation.x = Math.PI / 2;
  cornice.position.y = 18.8;
  g.add(cornice);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(11.8, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
    MATS.copper
  );
  dome.position.y = 18.8;
  dome.castShadow = true;
  g.add(dome);

  const domeRib = new THREE.Mesh(new THREE.TorusGeometry(11.9, 0.45, 8, 24, Math.PI), MATS.brass);
  domeRib.position.y = 18.8;
  g.add(domeRib);

  const scope = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 2.2, 18.5, 14), MATS.brass);
  scope.position.set(5, 25.5, 7);
  scope.rotation.z = -0.52;
  scope.rotation.x = 0.55;
  scope.castShadow = true;
  g.add(scope);

  return { group: g };
}

function buildAmberViaduct(x, y, z, MATS) {
  // Note: terrain under (235, -155) is carved down to a turquoise canyon channel (-2.4m)!
  // Anchor viaduct base cleanly at sea level (y=0) so tall hollowed Roman arches span open water & sky!
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const spanCount = 7;
  const spanWidth = 14.5;
  const totalLen = spanCount * spanWidth;
  const deckY = 35;

  // Main paved bridge roadway & upper shimmering aqueduct trough
  const deck = new THREE.Mesh(new THREE.BoxGeometry(totalLen + 14, 2.6, 8.8), MATS.sandstone);
  deck.position.set(0, deckY, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  const waterChannel = new THREE.Mesh(
    new THREE.BoxGeometry(totalLen + 10, 0.45, 3.6),
    new THREE.MeshStandardMaterial({ color: 0x3ad1c8, roughness: 0.14, metalness: 0.25 })
  );
  waterChannel.position.set(0, deckY + 1.35, 0);
  g.add(waterChannel);

  // Crenellated sandstone parapets
  for (const side of [-4.0, 4.0]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(totalLen + 14, 1.5, 0.8), MATS.redRock);
    wall.position.set(0, deckY + 1.9, side);
    g.add(wall);
  }

  // Slender tall masonry piers rising out of the turquoise canyon stream + open semicircular Roman arches!
  for (let i = 0; i <= spanCount; i++) {
    const px = -totalLen / 2 + i * spanWidth;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(3.4, deckY + 5, 7.6), MATS.redRock);
    pier.position.set(px, (deckY - 5) * 0.5, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    g.add(pier);

    // Cutwater stone footing at water level
    const footing = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.2, 4.5, 6), MATS.sandstone);
    footing.position.set(px, 1.2, 0);
    g.add(footing);

    if (i < spanCount) {
      // Open Roman arch ring between piers (sky & canyon water visible straight through!)
      const archRadius = (spanWidth - 3.0) * 0.5;
      for (const zOff of [-2.8, 0, 2.8]) {
        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(archRadius, 1.45, 8, 18, Math.PI),
          MATS.sandstone
        );
        arch.position.set(px + spanWidth * 0.5, deckY - 7.2, zOff);
        arch.castShadow = true;
        g.add(arch);
      }

      // Hanging crimson-and-gold banners on alternating spans
      if (i % 2 === 1) {
        const banner = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 7.2), MATS.crimson);
        banner.position.set(px + spanWidth * 0.5, deckY - 4.8, 4.55);
        g.add(banner);
      }
    }
  }

  // Twin triumphal watchtowers framing the viaduct center
  for (const dx of [-totalLen * 0.5 - 4, totalLen * 0.5 + 4]) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(7.2, 13, 9.6), MATS.sandstone);
    tower.position.set(dx, deckY + 6.5, 0);
    tower.castShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(6.4, 4.8, 4), MATS.terracottaRoof);
    roof.position.set(dx, deckY + 15.2, 0);
    roof.rotation.y = Math.PI / 4;
    g.add(tower, roof);
  }

  g.rotation.y = -0.58;
  return { group: g };
}

function buildCedarwatchLighthouse(x, y, z, MATS) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  // Stone foundation terrace & keeper's cozy Mediterranean cottage beside the tower
  const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 10.2, 3.2, 16), MATS.limestone);
  basePlinth.position.y = 1.2;
  basePlinth.receiveShadow = true;
  basePlinth.castShadow = true;
  g.add(basePlinth);

  const cottage = new THREE.Group();
  cottage.position.set(-9.5, 0.8, 4.5);
  cottage.rotation.y = 0.35;
  const cBody = new THREE.Mesh(new THREE.BoxGeometry(9.5, 6.4, 7.2), MATS.whitewash);
  cBody.position.y = 3.2;
  cBody.castShadow = true;
  const cRoof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 3.8, 4), MATS.terracottaRoof);
  cRoof.position.y = 8.1;
  cRoof.rotation.y = Math.PI / 4;
  cRoof.castShadow = true;
  const cWin = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 7.4), MATS.goldGlow);
  cWin.position.y = 3.5;
  cottage.add(cBody, cRoof, cWin);
  g.add(cottage);

  // Striped crimson & textured masonry lighthouse shaft
  const bands = 6;
  for (let i = 0; i < bands; i++) {
    const rBot = 6.0 - i * 0.46;
    const rTop = 6.0 - (i + 1) * 0.46;
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBot, 6.2, 18),
      i % 2 === 0 ? MATS.whitewash : MATS.crimson
    );
    band.position.y = i * 6.2 + 4.4;
    band.castShadow = true;
    g.add(band);
  }

  const topY = bands * 6.2 + 1.3;
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 3.8, 1.6, 18), MATS.slate);
  gallery.position.y = topY + 0.5;
  g.add(gallery);

  const rail = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.16, 6, 24), MATS.brass);
  rail.rotation.x = Math.PI / 2;
  rail.position.y = topY + 1.9;
  g.add(rail);

  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 5.2, 14), MATS.goldGlow);
  lantern.position.y = topY + 3.8;
  g.add(lantern);

  const cupola = new THREE.Mesh(new THREE.SphereGeometry(3.3, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), MATS.copper);
  cupola.position.y = topY + 6.2;
  g.add(cupola);

  const spireTip = new THREE.Mesh(new THREE.ConeGeometry(0.6, 3.6, 8), MATS.brass);
  spireTip.position.y = topY + 10.6;
  g.add(spireTip);

  // Twin revolving golden volumetric light beams
  const beamGroup = new THREE.Group();
  beamGroup.position.y = topY + 3.8;
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xffe89e,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  for (const dir of [-1, 1]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(12.5, 88, 18, 1, true), coneMat);
    cone.rotation.z = (dir * Math.PI) / 2;
    cone.position.x = dir * 44;
    beamGroup.add(cone);
  }
  g.add(beamGroup);

  return { group: g, beamGroup };
}

function buildTidalSanctum(x, y, z, MATS) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const altar = new THREE.Mesh(new THREE.CylinderGeometry(12, 14, 2.4, 16), MATS.limestone);
  altar.position.y = 0.8;
  altar.receiveShadow = true;
  g.add(altar);

  // Ruined Classical colonnade trilithons rising around the tidal mirror
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.65, 14 + (i % 3) * 3, 10), MATS.sandstone);
    col.position.set(Math.cos(a) * 17.5, 6.5, Math.sin(a) * 17.5);
    col.castShadow = true;
    g.add(col);

    if (i % 2 === 0) {
      const aNext = ((i + 1) / 8) * Math.PI * 2;
      const mx = (Math.cos(a) + Math.cos(aNext)) * 0.5 * 17.5;
      const mz = (Math.sin(a) + Math.sin(aNext)) * 0.5 * 17.5;
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(15, 2.1, 3.2), MATS.limestone);
      lintel.position.set(mx, 14.2, mz);
      lintel.rotation.y = -(a + aNext) * 0.5;
      lintel.castShadow = true;
      g.add(lintel);
    }
  }

  return { group: g };
}

function buildLanternHarborVillage(x, y, z, MATS) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  // Ornate Cartographer's Guild Archway framing the western village plaza (leaving NE bay vista clear!)
  const archGroup = new THREE.Group();
  archGroup.position.set(-16, sampleTerrainHeight(x - 16, z + 18) - y, 18);
  archGroup.rotation.y = Math.PI * 0.25;
  for (const sx of [-4.6, 4.6]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(2.2, 11.5, 2.2), MATS.limestone);
    pier.position.set(sx, 5.6, 0);
    pier.castShadow = true;
    archGroup.add(pier);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(12.6, 2.3, 2.7), MATS.sandstone);
  lintel.position.y = 11.8;
  lintel.castShadow = true;
  archGroup.add(lintel);
  const crest = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.34, 8, 22), MATS.brass);
  crest.position.y = 15.0;
  archGroup.add(crest);
  g.add(archGroup);

  // Multi-story stepped Mediterranean harbor villas with balconies, chimneys & terracotta roofs
  const cottages = [
    { dx: -18, dz: -12, rot: 0.42, w: 9.2, h: 7.2, d: 7.4, ochre: false },
    { dx: -27, dz: 6, rot: -0.28, w: 10.4, h: 9.2, d: 7.8, ochre: true },
    { dx: -8, dz: 22, rot: 0.82, w: 8.4, h: 6.4, d: 6.8, ochre: false },
    { dx: 11, dz: 21, rot: -0.48, w: 9.4, h: 7.6, d: 7.2, ochre: true },
    { dx: -30, dz: -22, rot: 0.18, w: 8.2, h: 6.2, d: 6.6, ochre: false },
    { dx: 4, dz: -26, rot: 0.62, w: 8.6, h: 6.8, d: 6.8, ochre: true },
    { dx: 24, dz: 4, rot: -0.75, w: 7.8, h: 5.8, d: 6.4, ochre: false },
  ];

  for (const c of cottages) {
    const cy = sampleTerrainHeight(x + c.dx, z + c.dz) - y;
    const house = new THREE.Group();
    house.position.set(c.dx, cy, c.dz);
    house.rotation.y = c.rot;

    const wallMat = c.ochre ? MATS.ochrePlaster : MATS.whitewash;
    const body = new THREE.Mesh(new THREE.BoxGeometry(c.w, c.h, c.d), wallMat);
    body.position.y = c.h * 0.5 - 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    house.add(body);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(c.w, c.d) * 0.8, 3.9, 4), MATS.terracottaRoof);
    roof.position.y = c.h + 1.25;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    house.add(roof);

    // Timber balcony + warm glowing windows
    const balcony = new THREE.Mesh(new THREE.BoxGeometry(c.w * 0.56, 0.45, 1.4), MATS.timber);
    balcony.position.set(0, c.h * 0.48, c.d * 0.5 + 0.5);
    house.add(balcony);

    for (const wx of [-c.w * 0.22, c.w * 0.22]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.65, c.d + 0.18), MATS.goldGlow);
      win.position.set(wx, c.h * 0.58, 0);
      house.add(win);
    }

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.8, 1.1), MATS.limestone);
    chimney.position.set(c.w * 0.26, c.h + 1.9, -c.d * 0.18);
    house.add(chimney);

    g.add(house);
  }

  return { group: g };
}

function buildSunRelayShrine(lm, MATS) {
  // For Amber Viaduct, place Relay on the NW Bridgehead Terrace (204, -135) where the causeway meets the canyon!
  const rx = lm.id === 'amber-viaduct' ? 204 : lm.x;
  const rz = lm.id === 'amber-viaduct' ? -135 : lm.z;
  const y = sampleTerrainHeight(rx, rz);
  const g = new THREE.Group();
  g.position.set(rx, y, rz);

  const dais = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.5, 1.3, 14), MATS.limestone);
  dais.position.y = 0.65;
  dais.receiveShadow = true;
  g.add(dais);

  // Four carved corner pillars around shrine
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.75, 4.2, 0.75), MATS.sandstone);
    p.position.set(Math.cos(a) * 3.8, 2.6, Math.sin(a) * 3.8);
    g.add(p);
  }

  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.36, 10, 32), MATS.brass);
  ring.position.y = 5.6;
  g.add(ring);

  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xffcf70,
    emissive: 0xe68225,
    emissiveIntensity: 1.25,
    roughness: 0.18,
    metalness: 0.45,
  });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.9, 0), crystalMat);
  crystal.position.y = 5.6;
  crystal.castShadow = true;
  g.add(crystal);

  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0xffc266,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 2.2, 118, 14, 1, true), beaconMat);
  beacon.position.y = 64;
  g.add(beacon);

  return {
    id: lm.id,
    name: lm.name,
    x: rx,
    y,
    z: rz,
    group: g,
    ring,
    crystal,
    crystalMat,
    beacon,
    beaconMat,
    aligned: false,
  };
}

function buildLookoutCairn(lm, MATS) {
  const cx = lm.x + lm.cairnOffset.x;
  const cz = lm.z + lm.cairnOffset.z;
  const cy = sampleTerrainHeight(cx, cz);
  const g = new THREE.Group();
  g.position.set(cx, cy, cz);

  const sizes = [1.45, 1.08, 0.74];
  let accumY = 0;
  for (const s of sizes) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), MATS.limestone);
    rock.scale.set(1.22, 0.66, 1.12);
    rock.position.y = accumY + s * 0.45;
    rock.castShadow = true;
    g.add(rock);
    accumY += s * 0.85;
  }

  const orbMat = new THREE.MeshStandardMaterial({
    color: 0x68f5e7,
    emissive: 0x22b5a7,
    emissiveIntensity: 1.1,
  });
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), orbMat);
  orb.position.y = accumY + 0.95;
  g.add(orb);

  return { id: lm.id, name: lm.shortName, x: cx, y: cy, z: cz, group: g, orb, orbMat, discovered: false };
}

export function buildAllLandmarks(scene, textures) {
  const MATS = createMaterials(textures);
  const root = new THREE.Group();
  root.name = 'ArchipelagoLandmarks';

  const spireLm = LANDMARKS.find((l) => l.id === 'sundial-spire');
  const spire = buildGreatSundialSpire(spireLm.x, sampleTerrainHeight(spireLm.x, spireLm.z), spireLm.z, MATS);
  root.add(spire.group);

  const millLm = LANDMARKS.find((l) => l.id === 'saltglass-ridge');
  const mills = buildSaltglassWindmills(millLm.x, sampleTerrainHeight(millLm.x, millLm.z), millLm.z, MATS);
  root.add(mills.group);

  const pineLm = LANDMARKS.find((l) => l.id === 'pine-observatory');
  const observatory = buildPineObservatory(pineLm.x, sampleTerrainHeight(pineLm.x, pineLm.z), pineLm.z, MATS);
  root.add(observatory.group);

  const canyonLm = LANDMARKS.find((l) => l.id === 'amber-viaduct');
  const viaduct = buildAmberViaduct(canyonLm.x, 0, canyonLm.z, MATS);
  root.add(viaduct.group);

  const lightLm = LANDMARKS.find((l) => l.id === 'cedarwatch-lighthouse');
  const lighthouse = buildCedarwatchLighthouse(lightLm.x, sampleTerrainHeight(lightLm.x, lightLm.z), lightLm.z, MATS);
  root.add(lighthouse.group);

  const sanctumLm = LANDMARKS.find((l) => l.id === 'tidal-sanctum');
  const sanctum = buildTidalSanctum(sanctumLm.x, sampleTerrainHeight(sanctumLm.x, sanctumLm.z), sanctumLm.z, MATS);
  root.add(sanctum.group);

  const harborLm = LANDMARKS.find((l) => l.id === 'lantern-harbor');
  const harbor = buildLanternHarborVillage(harborLm.x, sampleTerrainHeight(harborLm.x, harborLm.z), harborLm.z, MATS);
  root.add(harbor.group);

  const relays = [];
  const cairns = [];
  for (const lm of LANDMARKS) {
    if (lm.relay) {
      const relay = buildSunRelayShrine(lm, MATS);
      root.add(relay.group);
      relays.push(relay);
    }
    if (lm.id !== 'tidal-sanctum') {
      const cairn = buildLookoutCairn(lm, MATS);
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
      const speedBoost = 1 + alignedCount * 0.42;
      spire.rings[0].rotation.y = elapsed * 0.35 * speedBoost;
      spire.rings[0].rotation.x = Math.sin(elapsed * 0.25) * 0.42;
      spire.rings[1].rotation.z = -elapsed * 0.5 * speedBoost;
      spire.rings[1].rotation.y = elapsed * 0.28;
      spire.rings[2].rotation.x = elapsed * 0.62 * speedBoost;
      spire.coreOrb.rotation.y = elapsed * 1.1;
      spire.beamMat.opacity = 0.2 + alignedCount * 0.08;

      mills.rotors.forEach((r, idx) => {
        r.rotation.z -= dt * (0.78 + idx * 0.14);
      });

      lighthouse.beamGroup.rotation.y = elapsed * 0.65;

      for (const r of relays) {
        r.ring.rotation.y = elapsed * (r.aligned ? 2.2 : 0.7);
        r.crystal.rotation.y = -elapsed * 1.6;
        r.crystal.position.y = 5.6 + Math.sin(elapsed * 2.4 + r.x) * 0.45;
        if (r.aligned) {
          r.crystalMat.color.setHex(0x66f7e8);
          r.crystalMat.emissive.setHex(0x28c7b7);
          r.crystalMat.emissiveIntensity = 1.75;
          r.beaconMat.color.setHex(0x6ef7e6);
          r.beaconMat.opacity = 0.42;
        }
      }

      for (const c of cairns) {
        c.orb.rotation.y = elapsed * 1.8;
        c.orb.position.y = 3.25 + Math.sin(elapsed * 2.8 + c.x) * 0.28;
        if (c.discovered) {
          c.orbMat.color.setHex(0xffdf80);
          c.orbMat.emissive.setHex(0xf4b23c);
          c.orbMat.emissiveIntensity = 1.5;
        }
      }
    },
  };
}
