// Seamless 3-mode open-world traversal physics: On Foot (including Viaduct & Quay decks), Trimaran Windskiff, and Gull-Wing Thermal Glider.

import * as THREE from 'three';
import { sampleContinentalHeight } from './terrain-erosion.js';
import { PLAYER_START, SKIFF_START, THERMAL_COLUMNS, WORLD_CONFIG } from './world-config.js';

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerpAngle(a, b, t) {
  return a + wrapAngle(b - a) * Math.min(1, t);
}

// Walkable surface height including elevated 3D architectural decks AND Shadow-Tide Exposed Sunken Marble Causeways!
export function sampleWalkableHeight(x, z, currentY = 999, shadowTide = null) {
  let h = sampleContinentalHeight(x, z);

  // 0. Shadow-Tide Exposed Sunken Marble Causeways (only dry & walkable when Gnomon Shadow parts that strait!)
  if (shadowTide) {
    const bridgeH = shadowTide.sampleBridgeHeight(x, z);
    if (bridgeH > h) h = bridgeH;
  }

  // 1. Amber Gorge Viaduct upper stone roadway deck (center 275, -175, rotation.y = 0.58, deckY = 34.5)
  const vx = x - 275;
  const vz = z - -175;
  const cosA = Math.cos(0.58);
  const sinA = Math.sin(0.58);
  const alongBridge = vx * cosA - vz * sinA;
  const acrossBridge = vx * sinA + vz * cosA;
  if (Math.abs(alongBridge) < 63.5 && Math.abs(acrossBridge) < 3.85 && currentY >= 29.0) {
    h = Math.max(h, 34.5);
  }

  // 2. Lantern Harbor Timber Windskiff Quay deck (-171, 151, rotation.y = PI * 0.74, deck top = 1.65)
  const qx = x - -171;
  const qz = z - 151;
  const qCos = Math.cos(Math.PI * 0.74);
  const qSin = Math.sin(Math.PI * 0.74);
  const localQx = qx * qCos - qz * qSin;
  const localQz = qx * qSin + qz * qCos;
  if (Math.abs(localQx) < 3.8 && localQz > -6.5 && localQz < 12.5 && currentY >= 0.5) {
    h = Math.max(h, 1.65);
  }

  return h;
}

export function createTraversalPhysics() {
  const startY = Math.max(1.2, sampleContinentalHeight(PLAYER_START.x, PLAYER_START.z));
  const state = {
    mode: 'foot', // 'foot' | 'glider' | 'skiff'
    x: PLAYER_START.x,
    y: startY,
    z: PLAYER_START.z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: PLAYER_START.yaw,
    bank: 0,
    turnRate: 0,
    horizontalSpeed: 0,
    grounded: true,
    inThermal: false,
    skiffX: SKIFF_START.x,
    skiffZ: SKIFF_START.z,
    skiffYaw: SKIFF_START.yaw,
    skiffSpeed: 0,
  };

  const helmVec = new THREE.Vector3();

  function toggleGliderOrJump() {
    if (state.mode === 'skiff') {
      // Launch directly from Windskiff deck into an exhilarating sea-breeze leap!
      state.mode = 'glider';
      state.grounded = false;
      state.y += 4.5;
      state.vy = 11.5;
      state.yaw = state.skiffYaw;
      return 'glider';
    }

    if (state.mode === 'foot') {
      if (state.grounded) {
        state.vy = WORLD_CONFIG.playerJumpSpeed;
        state.grounded = false;
        return 'jump';
      }
      state.mode = 'glider';
      state.vy = Math.max(state.vy, 3.2);
      return 'glider';
    }

    if (state.mode === 'glider') {
      state.mode = 'foot';
      state.bank = 0;
      state.inThermal = false;
      return 'foot';
    }
    return null;
  }

  function boardWindskiff() {
    state.mode = 'skiff';
    state.grounded = false;
    state.inThermal = false;
    state.vx = 0;
    state.vy = 0;
    state.vz = 0;
    state.yaw = state.skiffYaw;
  }

  function disembarkWindskiff() {
    if (state.mode !== 'skiff') return;
    state.mode = 'foot';
    state.skiffSpeed *= 0.25;
    // Step onto nearest dry shore or pier within 14m if available
    let bestSpot = { x: state.skiffX - Math.cos(state.skiffYaw) * 4.2, z: state.skiffZ + Math.sin(state.skiffYaw) * 4.2 };
    let bestH = sampleWalkableHeight(bestSpot.x, bestSpot.z, 4.0);
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      for (const dist of [5, 8, 12]) {
        const tx = state.skiffX + Math.cos(ang) * dist;
        const tz = state.skiffZ + Math.sin(ang) * dist;
        const th = sampleWalkableHeight(tx, tz, 4.0);
        if (th > bestH && th < 14) {
          bestH = th;
          bestSpot = { x: tx, z: tz };
        }
      }
    }
    state.x = bestSpot.x;
    state.z = bestSpot.z;
    state.y = Math.max(1.2, bestH) + 0.3;
    state.vy = 4.0;
    state.grounded = false;
  }

  function summonWindskiffNearPlayer() {
    for (const dist of [8, 13, 19, 27, 36, 48]) {
      for (let i = 0; i < 16; i++) {
        const ang = state.yaw + (i / 16) * Math.PI * 2;
        const wx = state.x + Math.sin(ang) * dist;
        const wz = state.z + Math.cos(ang) * dist;
        if (sampleContinentalHeight(wx, wz) < -0.75) {
          state.skiffX = wx;
          state.skiffZ = wz;
          state.skiffYaw = state.yaw;
          state.skiffSpeed = 0;
          boardWindskiff();
          return true;
        }
      }
    }
    return false;
  }

  function updatePhysics(dt, keys, camYaw, wind, windskiff, shadowTide = null, upgrades = null) {
    const prevYaw = state.yaw;
    state.inThermal = false;
    const skiffMult = upgrades?.skiffSpeedMult ?? 1.0;
    const sailMult = upgrades?.sailReachMult ?? 1.0;
    const liftMult = upgrades?.gliderLiftMult ?? 1.0;

    if (state.mode === 'skiff') {
      // Trimaran Windskiff Naval Physics (Sunlit channels gain +18% Solar Trade-Wind surge + Keeper upgrades!)
      const steerInput = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
      const throttle = (keys.forward ? 1 : 0) - (keys.backward ? 0.65 : 0);

      const fwdX = Math.sin(state.skiffYaw);
      const fwdZ = Math.cos(state.skiffYaw);
      const windAlign = Math.max(0, fwdX * wind.x + fwdZ * wind.z);
      const inShadow = shadowTide ? shadowTide.isInShadow(state.skiffX, state.skiffZ) : false;
      const solarBonus = inShadow ? 0.86 : 1.18;
      const maxSpd =
        (keys.sprint ? WORLD_CONFIG.skiffBoostSpeed : WORLD_CONFIG.skiffBaseSpeed) *
        (1 + windAlign * 0.16 * sailMult) *
        solarBonus *
        skiffMult;

      if (Math.abs(throttle) > 0.01) {
        state.skiffSpeed += throttle * 36.0 * dt;
      } else {
        state.skiffSpeed *= Math.max(0, 1 - 1.5 * dt);
      }
      state.skiffSpeed = THREE.MathUtils.clamp(state.skiffSpeed, -14, maxSpd);

      const turnFactor = WORLD_CONFIG.skiffTurnRate * (0.45 + 0.55 * Math.min(1, Math.abs(state.skiffSpeed) / 18));
      state.turnRate = steerInput * turnFactor;
      state.skiffYaw = wrapAngle(state.skiffYaw + state.turnRate * dt);

      const nextX = state.skiffX + Math.sin(state.skiffYaw) * state.skiffSpeed * dt;
      const nextZ = state.skiffZ + Math.cos(state.skiffYaw) * state.skiffSpeed * dt;
      const seabed = Math.max(
        sampleContinentalHeight(nextX, nextZ),
        shadowTide ? shadowTide.sampleBridgeHeight(nextX, nextZ) : -999
      );

      if (seabed < 0.35 && Math.abs(nextX) < WORLD_CONFIG.halfSize - 35 && Math.abs(nextZ) < WORLD_CONFIG.halfSize - 35) {
        state.skiffX = nextX;
        state.skiffZ = nextZ;
      } else {
        // Gentle shoal deflection
        state.skiffSpeed *= -0.25;
      }

      windskiff.root.position.set(state.skiffX, 0.36, state.skiffZ);
      windskiff.root.rotation.y = state.skiffYaw;
      windskiff.root.updateMatrixWorld(true);
      windskiff.updateSkiffVisuals(performance.now() * 0.001, state.skiffSpeed, -state.turnRate, wind.angle);

      windskiff.getHelmWorldPosition(helmVec);
      state.x = helmVec.x;
      state.y = helmVec.y;
      state.z = helmVec.z;
      state.yaw = state.skiffYaw;
      state.horizontalSpeed = Math.abs(state.skiffSpeed);
      return;
    }

    // Keep moored Windskiff gently bobbing at its anchor coordinates
    windskiff.root.position.set(state.skiffX, 0.36, state.skiffZ);
    windskiff.root.rotation.y = state.skiffYaw;
    windskiff.updateSkiffVisuals(performance.now() * 0.001, 0, 0, wind.angle);

    if (state.mode === 'glider') {
      // Gull-Wing Thermal Glider Aerodynamics
      const steer = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
      if (Math.abs(steer) > 0.01) {
        state.yaw = wrapAngle(state.yaw + steer * 1.85 * dt);
      } else {
        // Gently align toward camera look direction when hands-off A/D
        state.yaw = lerpAngle(state.yaw, camYaw, dt * 1.35);
      }

      state.turnRate = wrapAngle(state.yaw - prevYaw) / Math.max(0.001, dt);
      state.bank = THREE.MathUtils.lerp(state.bank, THREE.MathUtils.clamp(-state.turnRate * 0.28, -0.55, 0.55), dt * 6);

      const targetAirspeed = keys.sprint || keys.forward
        ? WORLD_CONFIG.gliderForwardSpeed * 1.24
        : keys.backward
        ? WORLD_CONFIG.gliderForwardSpeed * 0.72
        : WORLD_CONFIG.gliderForwardSpeed;

      state.horizontalSpeed = THREE.MathUtils.lerp(state.horizontalSpeed, targetAirspeed, dt * 4);
      state.vx = Math.sin(state.yaw) * state.horizontalSpeed + wind.x * 2.4;
      state.vz = Math.cos(state.yaw) * state.horizontalSpeed + wind.z * 2.4;

      // Check Sunlit Golden Thermal Columns! (Shaded columns slumber until rotated into sunlight!)
      let targetVy = -WORLD_CONFIG.gliderSinkSpeed;
      for (const col of THERMAL_COLUMNS) {
        const shaded = shadowTide ? shadowTide.isInShadow(col.x, col.z) : false;
        if (shaded) continue;
        const d = Math.hypot(state.x - col.x, state.z - col.z);
        if (d < col.radius * 1.2 && state.y < col.topY + 12) {
          state.inThermal = true;
          targetVy = WORLD_CONFIG.gliderThermalLift * liftMult * (1 - Math.max(0, state.y - col.topY) / 16);
          break;
        }
      }
      state.vy = THREE.MathUtils.lerp(state.vy, targetVy, dt * 3.5);

      state.x = THREE.MathUtils.clamp(state.x + state.vx * dt, -WORLD_CONFIG.halfSize + 30, WORLD_CONFIG.halfSize - 30);
      state.z = THREE.MathUtils.clamp(state.z + state.vz * dt, -WORLD_CONFIG.halfSize + 30, WORLD_CONFIG.halfSize - 30);
      state.y += state.vy * dt;

      const groundY = sampleWalkableHeight(state.x, state.z, state.y, shadowTide);
      const minSurface = Math.max(0.2, groundY);
      if (state.y <= minSurface + 0.15) {
        // If gliding straight onto the moored Windskiff, auto-land aboard the deck!
        if (Math.hypot(state.x - state.skiffX, state.z - state.skiffZ) < 8.5) {
          boardWindskiff();
          return;
        }
        if (groundY < -0.5) {
          // Skim just above water if gliding over lagoon
          state.y = 0.85;
          state.vy = 2.0;
        } else {
          state.y = groundY;
          state.vy = 0;
          state.mode = 'foot';
          state.grounded = true;
          state.bank = 0;
        }
      }
      return;
    }

    // On-Foot Cartographer Movement (Camera-Relative WASD)
    const inFwd = (keys.forward ? 1 : 0) - (keys.backward ? 1 : 0);
    const inRight = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);

    // Camera forward = (sin(camYaw), cos(camYaw)); Camera right = (-cos(camYaw), sin(camYaw))
    const camFwdX = Math.sin(camYaw);
    const camFwdZ = Math.cos(camYaw);
    const camRightX = -Math.cos(camYaw);
    const camRightZ = Math.sin(camYaw);

    let moveX = camFwdX * inFwd + camRightX * inRight;
    let moveZ = camFwdZ * inFwd + camRightZ * inRight;
    const moveLen = Math.hypot(moveX, moveZ);

    const maxWalk = keys.sprint ? WORLD_CONFIG.playerSprintSpeed : WORLD_CONFIG.playerWalkSpeed;
    if (moveLen > 0.01) {
      moveX /= moveLen;
      moveZ /= moveLen;
      const desiredYaw = Math.atan2(moveX, moveZ);
      state.yaw = lerpAngle(state.yaw, desiredYaw, dt * 11);
      state.vx = THREE.MathUtils.lerp(state.vx, moveX * maxWalk, dt * 10);
      state.vz = THREE.MathUtils.lerp(state.vz, moveZ * maxWalk, dt * 10);
    } else {
      state.vx = THREE.MathUtils.lerp(state.vx, 0, dt * 12);
      state.vz = THREE.MathUtils.lerp(state.vz, 0, dt * 12);
    }

    state.turnRate = wrapAngle(state.yaw - prevYaw) / Math.max(0.001, dt);
    state.horizontalSpeed = Math.hypot(state.vx, state.vz);

    const candidateX = THREE.MathUtils.clamp(state.x + state.vx * dt, -WORLD_CONFIG.halfSize + 30, WORLD_CONFIG.halfSize - 30);
    const candidateZ = THREE.MathUtils.clamp(state.z + state.vz * dt, -WORLD_CONFIG.halfSize + 30, WORLD_CONFIG.halfSize - 30);
    const candidateGround = sampleWalkableHeight(candidateX, candidateZ, state.y, shadowTide);

    // Prevent walking underwater when on foot (wade up to ankle-deep y = -0.35m; deeper water awaits Windskiff or Shadow-Tide!)
    if (candidateGround > -0.35 || !state.grounded) {
      state.x = candidateX;
      state.z = candidateZ;
    } else {
      state.vx = 0;
      state.vz = 0;
      state.horizontalSpeed = 0;
    }

    state.vy -= WORLD_CONFIG.gravity * dt;
    state.y += state.vy * dt;

    const floorY = sampleWalkableHeight(state.x, state.z, state.y + 1.2, shadowTide);
    if (floorY < -0.5 && state.y < 0.3) {
      // Splashed into deep water after a jump -> bounce onto nearest dry bank or summon skiff
      summonWindskiffNearPlayer();
      return;
    }

    if (state.y <= Math.max(-0.3, floorY)) {
      state.y = Math.max(-0.3, floorY);
      state.vy = 0;
      state.grounded = true;
    } else {
      state.grounded = false;
    }
  }

  return {
    state,
    toggleGliderOrJump,
    boardWindskiff,
    disembarkWindskiff,
    summonWindskiffNearPlayer,
    updatePhysics,
  };
}
