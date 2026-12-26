// Dynamic Trade-Wind Aerial Slipstream Gates & Turquoise Ocean Current Boost Rings linking the 7 islands.
// Passing through a glowing ring triggers a thrilling velocity surge, FOV kick, and harmonic chime!

import * as THREE from 'three';

export const SLIPSTREAM_GATES = [
  // 3 Sea-Lane Ocean Current Rings placed cleanly along open straits (leaving the natural Coral Sea-Arch unobstructed!)
  { id: 'gate-sea-arch', kind: 'sea', name: 'Coral Reef Current', x: 184, y: 4.5, z: 162, yaw: 0.92, radius: 10.5 },
  { id: 'gate-harbor-bay', kind: 'sea', name: 'Harbor Reef Jetstream', x: -118, y: 4.5, z: 162, yaw: 1.95, radius: 10.5 },
  { id: 'gate-lagoon-run', kind: 'sea', name: 'Sanctum Lagoon Current', x: 168, y: 4.5, z: 112, yaw: 0.42, radius: 10.5 },
  // 3 Aerial Solar Slipstream Rings soaring cleanly above canyons & peaks (never blocking Viaduct arch silhouette!)
  { id: 'gate-viaduct-arch', kind: 'sky', name: 'Amber Canyon Slipstream', x: 245, y: 52.0, z: -138, yaw: -2.56, radius: 9.2 },
  { id: 'gate-citadel-ring', kind: 'sky', name: 'Citadel Armillary Slipstream', x: 64, y: 46.0, z: -54, yaw: 1.05, radius: 10.0 },
  { id: 'gate-frost-ridge', kind: 'sky', name: 'Frostpeak Alpine Jetstream', x: -195, y: 52.0, z: -215, yaw: 0.62, radius: 10.0 },
];

export function createDynamicWindCurrentsAndSlipstreams(scene, pbr) {
  const group = new THREE.Group();
  group.name = 'WindAndOceanSlipstreams3D';

  const goldRingMat = new THREE.MeshStandardMaterial({
    color: 0xf4c456,
    metalness: 0.85,
    roughness: 0.24,
    envMap: pbr.envMap,
  });

  const seaGlowMat = new THREE.MeshBasicMaterial({
    color: 0x5ff7e6,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const skyGlowMat = new THREE.MeshBasicMaterial({
    color: 0xffdf80,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const gates = SLIPSTREAM_GATES.map((cfg, idx) => {
    const holder = new THREE.Group();
    holder.position.set(cfg.x, cfg.y, cfg.z);
    holder.rotation.y = cfg.yaw;

    const outer = new THREE.Mesh(
      new THREE.TorusGeometry(cfg.radius, 0.28, 8, 32),
      cfg.kind === 'sea' ? seaGlowMat : skyGlowMat
    );
    const inner = new THREE.Mesh(
      new THREE.TorusGeometry(cfg.radius * 0.86, 0.14, 6, 28),
      goldRingMat
    );

    // 4 Directional Wind-Chevron Fin Nodes around the ring
    const chevrons = [];
    for (let c = 0; c < 4; c++) {
      const a = (c * Math.PI) / 2;
      const fin = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.65, 0),
        cfg.kind === 'sea' ? seaGlowMat : skyGlowMat
      );
      fin.position.set(Math.cos(a) * cfg.radius, Math.sin(a) * cfg.radius, 0);
      holder.add(fin);
      chevrons.push(fin);
    }

    holder.add(outer, inner);
    group.add(holder);

    return {
      ...cfg,
      holder,
      outer,
      inner,
      chevrons,
      cooldown: 0,
      passed: false,
      phase: idx * 1.1,
    };
  });

  scene.add(group);

  let boostTimer = 0;

  function updateSlipstreams(dt, elapsed, playerState, shadowTide, onGateBoost) {
    if (boostTimer > 0) {
      boostTimer = Math.max(0, boostTimer - dt);
    }

    for (const g of gates) {
      if (g.cooldown > 0) g.cooldown -= dt;

      const shaded = shadowTide ? shadowTide.isInShadow(g.x, g.z) : false;
      const spinSpeed = shaded ? 0.35 : 1.35;
      g.inner.rotation.z = elapsed * spinSpeed + g.phase;
      const breathe = 0.96 + Math.sin(elapsed * 2.4 + g.phase) * 0.05;
      g.outer.scale.setScalar(breathe);

      // Trigger exhilarating Speed-Surge when sailing or gliding through a ring!
      if (g.cooldown <= 0) {
        const dist3D = Math.hypot(playerState.x - g.x, playerState.y + 1.5 - g.y, playerState.z - g.z);
        if (dist3D < g.radius * 1.05) {
          g.cooldown = 6.0;
          g.passed = true;
          boostTimer = 2.8;
          if (playerState.mode === 'skiff') {
            playerState.skiffSpeed = Math.min(62, Math.max(playerState.skiffSpeed + 14, 48));
          } else if (playerState.mode === 'glider') {
            playerState.horizontalSpeed = Math.min(44, playerState.horizontalSpeed + 10);
            playerState.vy = Math.max(playerState.vy, 7.5);
          }
          if (onGateBoost) onGateBoost(g);
        }
      }
    }
  }

  return {
    gates,
    updateSlipstreams,
    isBoosting: () => boostTimer > 0,
    getPassedCount: () => gates.filter((g) => g.passed).length,
  };
}
