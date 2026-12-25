// Five Named Archipelago Keepers & Field Commissions across Sundial Reach's 7 monument districts.
// Speaking with Keepers ([E]) reveals archipelago lore, grants sightline commissions, and unlocks permanent traversal upgrades.

import * as THREE from 'three';
import { sampleContinentalHeight } from './terrain-erosion.js';

export const ARCHIPELAGO_KEEPERS = [
  {
    id: 'keeper-mara',
    name: 'Harbormaster Mara',
    role: 'Lantern Harbor Quay',
    districtId: 'lantern-harbor',
    x: -180.5,
    z: 162.5,
    yaw: 2.2,
    cloakColor: 0x26758c,
    commissionTitle: 'Part the Harbor Tide',
    dialogue:
      'Turn the Great Sundial [Q/R] to IV · Harbor Low-Tide — the shadow parts our cove and unveils the ancient marble bridge & Moon-Pearls!',
    rewardLabel: 'Gilded Keel (+15% Skiff Speed)',
    checkCompleted: (stats) => stats.moonRelicsCollected >= 1,
  },
  {
    id: 'keeper-orin',
    name: 'Wind-Miller Orin',
    role: 'Saltglass Terrace',
    districtId: 'saltglass-ridge',
    x: -316,
    z: -77,
    yaw: 0.85,
    cloakColor: 0xc98a2e,
    commissionTitle: 'Wake the Western Relay',
    dialogue:
      'Align our cliffside Sun-Relay to beam golden light across the strait — our trade winds will fill your Windskiff sail!',
    rewardLabel: 'Sun-Woven Mainsail (+15% Reach)',
    checkCompleted: (stats) => stats.relaysAligned >= 1,
  },
  {
    id: 'keeper-selene',
    name: 'Stargazer Selene',
    role: 'Frostpeak Observatory',
    districtId: 'pine-observatory',
    x: -134,
    z: -335,
    yaw: 0.4,
    cloakColor: 0x524d96,
    commissionTitle: 'Chart the Alpine Summit',
    dialogue:
      'From our copper dome you can watch all 5 solar beams converge on the Citadel. Rotate to XVI to unveil the Frostpeak Tidal Bridge.',
    rewardLabel: 'Astrolabe Sight (Long-Range Pins)',
    checkCompleted: (stats) => stats.relaysAligned >= 2,
  },
  {
    id: 'keeper-tarek',
    name: 'Bridge-Warden Tarek',
    role: 'Amber Gorge Viaduct',
    districtId: 'amber-viaduct',
    x: 233,
    z: -144,
    yaw: -0.9,
    cloakColor: 0xb8432e,
    commissionTitle: 'Thread the Seven Arches',
    dialogue:
      'Keep Amber Gorge sunlit to ignite the +92m canyon thermal, then swoop through our central Roman Arch Slipstream Gate!',
    rewardLabel: 'Sun-Silk Wingtips (+20% Lift)',
    checkCompleted: (stats) => stats.gatesPassed >= 1 || stats.relaysAligned >= 3,
  },
  {
    id: 'keeper-lyra',
    name: 'Keeper Lyra',
    role: 'Cedarwatch Lighthouse',
    districtId: 'cedarwatch-lighthouse',
    x: 244,
    z: 196,
    yaw: -2.1,
    cloakColor: 0x2f8760,
    commissionTitle: 'Sail the Coral Sea-Arch',
    dialogue:
      'Catch the turquoise Current Gate straight beneath the mossy limestone Sea-Arch — when the reef is sunlit, no hull outruns a Windskiff!',
    rewardLabel: 'Beacon Tide Compass',
    checkCompleted: (stats) => stats.shardsCollected >= 10,
  },
];

export function createIslandKeepersAndCommissions(scene, pbr) {
  const group = new THREE.Group();
  group.name = 'ArchipelagoKeepers3D';

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c59e, roughness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4be52,
    metalness: 0.85,
    roughness: 0.25,
    envMap: pbr.envMap,
  });
  const markerMat = new THREE.MeshBasicMaterial({ color: 0xffe58a });
  const doneMat = new THREE.MeshBasicMaterial({ color: 0x64f0a8 });

  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf4e8d2, roughness: 0.72 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4324, roughness: 0.78 });
  const glowLampMat = new THREE.MeshBasicMaterial({ color: 0xffd77d });

  const keepers = ARCHIPELAGO_KEEPERS.map((cfg, idx) => {
    const npc = new THREE.Group();
    const y = Math.max(1.2, sampleContinentalHeight(cfg.x, cfg.z));
    npc.position.set(cfg.x, y, cfg.z);
    npc.rotation.y = cfg.yaw;

    const robeMat = new THREE.MeshStandardMaterial({ color: cfg.cloakColor, roughness: 0.70, side: THREE.DoubleSide });
    // Articulated Stylized Mediterranean Archipelago Keeper (layered coat, cream tunic, shoulder shawl, arms & brass harbor lantern!)
    const boots = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.38, 10), woodMat);
    boots.position.y = 0.20;
    const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.44, 1.02, 12), robeMat);
    coat.position.y = 0.78;
    const tunic = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.25, 0.56, 10), creamMat);
    tunic.position.y = 1.46;
    const shawl = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.42, 12, 1, true), robeMat);
    shawl.position.y = 1.62;
    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 6, 14), goldMat);
    sash.rotation.x = Math.PI / 2;
    sash.position.y = 1.24;

    // Articulated Arms + Handheld Brass Maritime Lantern Staff
    const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.56, 8), robeMat);
    leftArm.position.set(0.36, 1.38, 0.06);
    leftArm.rotation.z = 0.22;
    const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.56, 8), robeMat);
    rightArm.position.set(-0.36, 1.42, 0.14);
    rightArm.rotation.x = -0.45;
    rightArm.rotation.z = -0.18;

    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 2.05, 6), woodMat);
    staff.position.set(-0.44, 1.05, 0.30);
    const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.12, 6), goldMat);
    lampCap.position.set(-0.44, 2.02, 0.30);
    const lampGlow = new THREE.Mesh(new THREE.SphereGeometry(0.10, 8, 8), glowLampMat);
    lampGlow.position.set(-0.44, 1.90, 0.30);

    // Sculpted Head + Wide-Brim Nautical/Scholar Hat with Gilded Band
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.20, 12, 10), skinMat);
    head.position.y = 1.92;
    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.05, 16), robeMat);
    hatBrim.position.y = 2.05;
    hatBrim.rotation.x = -0.08;
    const hatDome = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), robeMat);
    hatDome.position.y = 2.06;
    const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.028, 6, 14), goldMat);
    hatBand.rotation.x = Math.PI / 2 - 0.08;
    hatBand.position.y = 2.08;

    // Refined Floating Chronicle Diamond hovering above Keeper
    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 0), markerMat.clone());
    beacon.scale.set(0.82, 1.35, 0.82);
    beacon.position.y = 2.82;

    npc.add(boots, coat, tunic, shawl, sash, leftArm, rightArm, staff, lampCap, lampGlow, head, hatBrim, hatDome, hatBand, beacon);
    npc.traverse((o) => {
      if (o.isMesh && o !== beacon && o !== lampGlow) o.castShadow = true;
    });
    group.add(npc);

    return {
      ...cfg,
      y,
      mesh: npc,
      beacon,
      phase: idx * 1.3,
      spoken: false,
      completed: false,
    };
  });

  scene.add(group);

  let activeDialogue = null;
  let dialogueTimer = 0;

  function speakToKeeper(keeper) {
    if (!keeper) return null;
    keeper.spoken = true;
    activeDialogue = {
      speaker: `${keeper.name} · ${keeper.role}`,
      text: keeper.dialogue,
      reward: keeper.completed ? `✓ Unlocked: ${keeper.rewardLabel}` : `Commission: ${keeper.commissionTitle} → ${keeper.rewardLabel}`,
    };
    dialogueTimer = 6.5;
    return activeDialogue;
  }

  function updateKeepers(dt, elapsed, stats) {
    if (dialogueTimer > 0) {
      dialogueTimer -= dt;
      if (dialogueTimer <= 0) activeDialogue = null;
    }

    let completedCount = 0;
    for (const k of keepers) {
      if (!k.completed && k.checkCompleted(stats)) {
        k.completed = true;
        k.beacon.material = doneMat;
      }
      if (k.completed) completedCount++;

      k.beacon.position.y = 2.85 + Math.sin(elapsed * 2.6 + k.phase) * 0.16;
      k.beacon.rotation.y = elapsed * 2.2;
      k.mesh.rotation.y = k.yaw + Math.sin(elapsed * 0.7 + k.phase) * 0.14;
    }
    return completedCount;
  }

  function findNearestKeeper(playerState, maxDist = 11.5) {
    let best = null;
    let bestD = maxDist;
    for (const k of keepers) {
      const d = Math.hypot(playerState.x - k.x, playerState.z - k.z);
      if (d < bestD) {
        bestD = d;
        best = k;
      }
    }
    return best;
  }

  return {
    keepers,
    findNearestKeeper,
    speakToKeeper,
    updateKeepers,
    getActiveDialogue: () => activeDialogue,
    getCompletedCount: () => keepers.filter((k) => k.completed).length,
    getTotalCount: () => keepers.length,
    getUnlockedUpgrades: () => ({
      skiffSpeedMult: keepers[0]?.completed ? 1.15 : 1.0,
      sailReachMult: keepers[1]?.completed ? 1.15 : 1.0,
      gliderLiftMult: keepers[3]?.completed ? 1.20 : 1.0,
    }),
  };
}
