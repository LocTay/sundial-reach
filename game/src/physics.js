// Weighty on-foot traversal, thermal Wind-Gliding, and land/sea Windskiff sail-boost physics.

import * as THREE from 'three';
import { PLAYER_START, SKIFF_START, THERMAL_COLUMNS, WORLD_CONFIG } from './config.js';
import { sampleTerrainHeight, sampleTerrainNormal } from './terrain.js';

export function createMovementSystem() {
  const startGround = Math.max(0.5, sampleTerrainHeight(PLAYER_START.x, PLAYER_START.z));
  const skiffGround = Math.max(WORLD_CONFIG.skiffWaterHover, sampleTerrainHeight(SKIFF_START.x, SKIFF_START.z) + 0.5);

  const player = {
    x: PLAYER_START.x,
    y: startGround,
    z: PLAYER_START.z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: PLAYER_START.yaw,
    grounded: true,
    gliding: false,
    mounted: false,
    inThermal: false,
    stamina: 100,
    speed: 0,
  };

  const skiff = {
    x: SKIFF_START.x,
    y: skiffGround,
    z: SKIFF_START.z,
    vx: 0,
    vz: 0,
    yaw: SKIFF_START.yaw,
    speed: 0,
    onWater: skiffGround <= WORLD_CONFIG.skiffWaterHover + 0.3,
    windBoost: false,
    steerVisual: 0,
  };

  const trail = [{ x: player.x, z: player.z }];
  let trailAccum = 0;

  function clampToWorld(entity) {
    const limit = WORLD_CONFIG.halfSize - 38;
    const dist = Math.hypot(entity.x, entity.z);
    if (dist > limit) {
      const s = limit / dist;
      entity.x *= s;
      entity.z *= s;
    }
  }

  function isNearSkiff(maxDist = 11) {
    return Math.hypot(player.x - skiff.x, player.z - skiff.z) <= maxDist;
  }

  function toggleMount() {
    if (player.mounted) {
      player.mounted = false;
      // Step off smoothly to the side of the Windskiff
      player.x = skiff.x + Math.cos(skiff.yaw) * 3.2;
      player.z = skiff.z - Math.sin(skiff.yaw) * 3.2;
      const g = Math.max(0.4, sampleTerrainHeight(player.x, player.z));
      player.y = g + 0.3;
      player.vy = 2;
      return 'dismounted';
    }
    if (isNearSkiff(12)) {
      player.mounted = true;
      player.gliding = false;
      return 'mounted';
    }
    return 'too-far';
  }

  function summonSkiff() {
    if (player.mounted) return false;
    // Place skiff cleanly 6m in front of the player
    const fx = Math.sin(player.yaw);
    const fz = Math.cos(player.yaw);
    skiff.x = player.x + fx * 6.5;
    skiff.z = player.z + fz * 6.5;
    skiff.y = Math.max(WORLD_CONFIG.skiffWaterHover, sampleTerrainHeight(skiff.x, skiff.z) + 0.55);
    skiff.vx = 0;
    skiff.vz = 0;
    skiff.speed = 0;
    skiff.yaw = player.yaw;
    return true;
  }

  function update(dt, input, cameraYaw, wind, shardCount) {
    const shardBonus = 1 + Math.min(24, shardCount) * 0.015;
    let jumped = false;

    if (player.mounted) {
      // Windskiff sailing & land-gliding physics with drift & wind alignment boost
      const fwdInput = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
      const turnInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);
      skiff.steerVisual += (turnInput - skiff.steerVisual) * Math.min(1, dt * 8);

      const turnFactor = 0.65 + Math.min(0.6, skiff.speed / 35);
      skiff.yaw += turnInput * WORLD_CONFIG.skiffTurnRate * turnFactor * dt;

      const fx = Math.sin(skiff.yaw);
      const fz = Math.cos(skiff.yaw);
      const windAlign = fx * wind.x + fz * wind.z;
      skiff.windBoost = windAlign > 0.35 && fwdInput > 0;

      const boostPressed = input.sprint && player.stamina > 4;
      let maxSpd = (boostPressed ? WORLD_CONFIG.skiffBoostSpeed : WORLD_CONFIG.skiffBaseSpeed) * shardBonus;
      if (skiff.windBoost) maxSpd *= 1.22;

      if (boostPressed && fwdInput > 0) {
        player.stamina = Math.max(0, player.stamina - 22 * dt);
      } else {
        player.stamina = Math.min(100, player.stamina + 18 * dt);
      }

      const accel = fwdInput >= 0 ? 34 : 24;
      skiff.vx += fx * fwdInput * accel * dt;
      skiff.vz += fz * fwdInput * accel * dt;

      // Slight lateral grip with playful hover-drift
      const forwardVel = skiff.vx * fx + skiff.vz * fz;
      const sideX = Math.cos(skiff.yaw);
      const sideZ = -Math.sin(skiff.yaw);
      const lateralVel = skiff.vx * sideX + skiff.vz * sideZ;
      const dampedLateral = lateralVel * Math.exp(-3.4 * dt);
      const clampedFwd = Math.max(-14, Math.min(maxSpd, forwardVel * Math.exp(-0.75 * dt)));

      skiff.vx = fx * clampedFwd + sideX * dampedLateral;
      skiff.vz = fz * clampedFwd + sideZ * dampedLateral;
      skiff.x += skiff.vx * dt;
      skiff.z += skiff.vz * dt;
      clampToWorld(skiff);

      const terrainY = sampleTerrainHeight(skiff.x, skiff.z);
      skiff.onWater = terrainY < 0.35;
      const targetY = skiff.onWater ? WORLD_CONFIG.skiffWaterHover : terrainY + 0.62;
      skiff.y += (targetY - skiff.y) * Math.min(1, dt * 11);
      skiff.speed = Math.hypot(skiff.vx, skiff.vz);

      // Sync seated Cartographer onto Windskiff deck
      player.x = skiff.x - fx * 0.45;
      player.y = skiff.y + 0.85;
      player.z = skiff.z - fz * 0.45;
      player.yaw = skiff.yaw;
      player.speed = skiff.speed;
      player.grounded = true;
      player.gliding = false;
      player.inThermal = false;
    } else {
      // On-foot + Wind-Glider physics
      const moveZ = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
      const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      const hasMove = moveX !== 0 || moveZ !== 0;

      // Camera-relative movement direction
      const camFwdX = -Math.sin(cameraYaw);
      const camFwdZ = -Math.cos(cameraYaw);
      const camRightX = Math.cos(cameraYaw);
      const camRightZ = -Math.sin(cameraYaw);

      let wishX = camFwdX * moveZ + camRightX * moveX;
      let wishZ = camFwdZ * moveZ + camRightZ * moveX;
      const wishLen = Math.hypot(wishX, wishZ);
      if (wishLen > 1e-4) {
        wishX /= wishLen;
        wishZ /= wishLen;
      }

      // Check thermal updraft columns
      player.inThermal = false;
      for (const col of THERMAL_COLUMNS) {
        const d = Math.hypot(player.x - col.x, player.z - col.z);
        if (d < col.radius && player.y < col.topY) {
          player.inThermal = true;
          break;
        }
      }

      // Jump or deploy Wind-Glider in midair
      if (input.jumpPressed) {
        if (player.grounded) {
          player.vy = WORLD_CONFIG.playerJumpSpeed;
          player.grounded = false;
          jumped = true;
        } else {
          player.gliding = !player.gliding;
        }
      }

      const groundY = sampleTerrainHeight(player.x, player.z);
      const inShallowWater = groundY < -0.5;
      const effectiveFloor = Math.max(-0.55, groundY);

      if (player.gliding) {
        const glideSpeed = WORLD_CONFIG.gliderForwardSpeed * shardBonus;
        const targetVx = hasMove ? wishX * glideSpeed : Math.sin(player.yaw) * glideSpeed * 0.82;
        const targetVz = hasMove ? wishZ * glideSpeed : Math.cos(player.yaw) * glideSpeed * 0.82;
        player.vx += (targetVx - player.vx) * Math.min(1, dt * 3.5);
        player.vz += (targetVz - player.vz) * Math.min(1, dt * 3.5);

        if (player.inThermal) {
          player.vy += (WORLD_CONFIG.gliderThermalLift - player.vy) * Math.min(1, dt * 4.5);
          player.stamina = Math.min(100, player.stamina + 35 * dt);
        } else {
          const sink = -WORLD_CONFIG.gliderSinkSpeed / shardBonus;
          player.vy += (sink - player.vy) * Math.min(1, dt * 4.0);
          player.stamina = Math.max(0, player.stamina - 8 * dt);
          if (player.stamina <= 0) player.gliding = false;
        }
      } else {
        const sprinting = input.sprint && hasMove && player.stamina > 2 && !inShallowWater;
        const targetSpeed = (sprinting ? WORLD_CONFIG.playerSprintSpeed : WORLD_CONFIG.playerWalkSpeed) * (inShallowWater ? 0.65 : 1);
        const accel = player.grounded ? 12 : 4.2;
        player.vx += (wishX * targetSpeed - player.vx) * Math.min(1, dt * accel);
        player.vz += (wishZ * targetSpeed - player.vz) * Math.min(1, dt * accel);
        player.vy -= WORLD_CONFIG.gravity * dt;

        if (sprinting) {
          player.stamina = Math.max(0, player.stamina - 15 * dt);
        } else {
          player.stamina = Math.min(100, player.stamina + 24 * dt);
        }
      }

      player.x += player.vx * dt;
      player.z += player.vz * dt;
      player.y += player.vy * dt;
      clampToWorld(player);

      const newFloor = Math.max(-0.55, sampleTerrainHeight(player.x, player.z));
      if (player.y <= newFloor) {
        player.y = newFloor;
        player.vy = 0;
        player.grounded = true;
        player.gliding = false;
      } else if (player.y > newFloor + 0.4) {
        player.grounded = false;
      }

      // Smoothly turn Cartographer to face travel direction
      player.speed = Math.hypot(player.vx, player.vz);
      if (player.speed > 0.8) {
        const desiredYaw = Math.atan2(player.vx, player.vz);
        let diff = desiredYaw - player.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        player.yaw += diff * Math.min(1, dt * 10);
      }

      // Gently bob idle Windskiff if moored on water
      skiff.vx *= Math.exp(-2.8 * dt);
      skiff.vz *= Math.exp(-2.8 * dt);
      skiff.speed = Math.hypot(skiff.vx, skiff.vz);
    }

    // Record exploration trail for the World Atlas
    trailAccum += player.speed * dt;
    if (trailAccum > 14) {
      trailAccum = 0;
      trail.push({ x: player.x, z: player.z });
      if (trail.length > 260) trail.shift();
    }

    return { jumped };
  }

  function applyMeshTransforms(avatar, skiffMesh, elapsed) {
    avatar.root.position.set(player.x, player.y, player.z);
    avatar.root.rotation.set(0, player.yaw, 0);
    if (player.gliding) {
      avatar.root.rotation.x = 0.24;
    }
    avatar.animate(elapsed, player.speed, player.gliding, player.mounted);

    const bob = skiff.onWater ? Math.sin(elapsed * 2.4) * 0.14 : 0;
    skiffMesh.root.position.set(skiff.x, skiff.y + bob, skiff.z);
    const n = sampleTerrainNormal(skiff.x, skiff.z);
    const pitch = skiff.onWater ? Math.sin(elapsed * 1.9) * 0.03 : -Math.asin(Math.max(-0.35, Math.min(0.35, n.z * Math.cos(skiff.yaw) + n.x * Math.sin(skiff.yaw))));
    const bank = -skiff.steerVisual * Math.min(0.22, skiff.speed * 0.007);
    skiffMesh.root.rotation.set(pitch, skiff.yaw, bank);
    skiffMesh.animate(elapsed, skiff.speed, skiff.steerVisual, skiff.onWater, skiff.windBoost);
  }

  return {
    player,
    skiff,
    trail,
    isNearSkiff,
    toggleMount,
    summonSkiff,
    update,
    applyMeshTransforms,
  };
}
