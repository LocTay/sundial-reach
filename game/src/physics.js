// Weighty on-foot traversal, thermal Wind-Gliding, and land/sea Windskiff sail-boost physics (zero external deps).

import { PLAYER_START, SKIFF_START, THERMAL_COLUMNS, WORLD_CONFIG } from './config.js';
import { sampleTerrainHeight } from './terrain.js';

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
    facingRight: true,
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
    onWater: true,
    windBoost: false,
    steerVisual: 0,
  };

  const trail = [{ x: player.x, z: player.z }];
  let trailAccum = 0;

  function clampToWorld(entity) {
    const limit = WORLD_CONFIG.halfSize - 36;
    const dist = Math.hypot(entity.x, entity.z);
    if (dist > limit) {
      const s = limit / dist;
      entity.x *= s;
      entity.z *= s;
    }
  }

  function isNearSkiff(maxDist = 34) {
    return Math.hypot(player.x - skiff.x, player.z - skiff.z) <= maxDist;
  }

  function toggleMount() {
    if (player.mounted) {
      player.mounted = false;
      player.x = skiff.x + 6;
      player.z = skiff.z + 6;
      player.y = Math.max(0.5, sampleTerrainHeight(player.x, player.z));
      player.vy = 2;
      return 'dismounted';
    }
    if (isNearSkiff(42)) {
      player.mounted = true;
      player.gliding = false;
      return 'mounted';
    }
    return 'too-far';
  }

  function summonSkiff() {
    if (player.mounted) return false;
    skiff.x = player.x + (player.facingRight ? 12 : -12);
    skiff.z = player.z - 8;
    skiff.y = Math.max(WORLD_CONFIG.skiffWaterHover, sampleTerrainHeight(skiff.x, skiff.z) + 0.5);
    skiff.vx = 0;
    skiff.vz = 0;
    skiff.speed = 0;
    return true;
  }

  function update(dt, input, wind, shardCount) {
    const shardBonus = 1 + Math.min(24, shardCount) * 0.015;
    let jumped = false;

    const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const moveZ = (input.backward ? 1 : 0) - (input.forward ? 1 : 0);
    const hasMove = moveX !== 0 || moveZ !== 0;
    if (moveX > 0.1) player.facingRight = true;
    else if (moveX < -0.1) player.facingRight = false;

    let wishX = moveX;
    let wishZ = moveZ;
    const len = Math.hypot(wishX, wishZ);
    if (len > 1e-4) {
      wishX /= len;
      wishZ /= len;
    }

    if (player.mounted) {
      const boostPressed = input.sprint && player.stamina > 3;
      const windDot = hasMove ? wishX * wind.x + wishZ * wind.z : 0.6;
      skiff.windBoost = windDot > 0.25 && hasMove;

      let maxSpd = (boostPressed ? WORLD_CONFIG.skiffBoostSpeed : WORLD_CONFIG.skiffBaseSpeed) * shardBonus;
      if (skiff.windBoost) maxSpd *= 1.22;

      if (boostPressed && hasMove) player.stamina = Math.max(0, player.stamina - 20 * dt);
      else player.stamina = Math.min(100, player.stamina + 20 * dt);

      skiff.vx += (wishX * maxSpd - skiff.vx) * Math.min(1, dt * 4.5);
      skiff.vz += (wishZ * maxSpd - skiff.vz) * Math.min(1, dt * 4.5);
      skiff.x += skiff.vx * dt;
      skiff.z += skiff.vz * dt;
      clampToWorld(skiff);

      const terrainY = sampleTerrainHeight(skiff.x, skiff.z);
      skiff.onWater = terrainY < 0.8;
      skiff.y = skiff.onWater ? WORLD_CONFIG.skiffWaterHover : terrainY + 0.6;
      skiff.speed = Math.hypot(skiff.vx, skiff.vz);
      skiff.steerVisual += (-moveX - skiff.steerVisual) * Math.min(1, dt * 7);
      if (skiff.speed > 1) skiff.yaw = Math.atan2(skiff.vx, -skiff.vz);

      player.x = skiff.x;
      player.y = skiff.y + 0.85;
      player.z = skiff.z;
      player.yaw = skiff.yaw;
      player.speed = skiff.speed;
      player.grounded = true;
      player.gliding = false;
      player.inThermal = false;
    } else {
      player.inThermal = false;
      for (const col of THERMAL_COLUMNS) {
        if (Math.hypot(player.x - col.x, player.z - col.z) < col.radius + 14) {
          player.inThermal = true;
          break;
        }
      }

      if (input.jumpPressed) {
        if (player.grounded) {
          player.vy = WORLD_CONFIG.playerJumpSpeed;
          player.grounded = false;
          jumped = true;
        } else {
          player.gliding = !player.gliding;
        }
      }

      if (player.gliding) {
        const gSpd = WORLD_CONFIG.gliderForwardSpeed * shardBonus;
        const tx = hasMove ? wishX * gSpd : (player.facingRight ? 0.8 : -0.8) * gSpd;
        const tz = hasMove ? wishZ * gSpd : -0.5 * gSpd;
        player.vx += (tx - player.vx) * Math.min(1, dt * 4);
        player.vz += (tz - player.vz) * Math.min(1, dt * 4);

        if (player.inThermal) {
          player.vy += (WORLD_CONFIG.gliderThermalLift - player.vy) * Math.min(1, dt * 4.5);
          player.stamina = Math.min(100, player.stamina + 35 * dt);
        } else {
          player.vy += (-WORLD_CONFIG.gliderSinkSpeed - player.vy) * Math.min(1, dt * 4);
          player.stamina = Math.max(0, player.stamina - 7 * dt);
          if (player.stamina <= 0) player.gliding = false;
        }
      } else {
        const sprinting = input.sprint && hasMove && player.stamina > 2;
        const spd = sprinting ? WORLD_CONFIG.playerSprintSpeed : WORLD_CONFIG.playerWalkSpeed;
        player.vx += (wishX * spd - player.vx) * Math.min(1, dt * 10);
        player.vz += (wishZ * spd - player.vz) * Math.min(1, dt * 10);
        player.vy -= WORLD_CONFIG.gravity * dt;

        if (sprinting) player.stamina = Math.max(0, player.stamina - 15 * dt);
        else player.stamina = Math.min(100, player.stamina + 24 * dt);
      }

      player.x += player.vx * dt;
      player.z += player.vz * dt;
      player.y += player.vy * dt;
      clampToWorld(player);

      const floor = Math.max(-0.3, sampleTerrainHeight(player.x, player.z));
      if (player.y <= floor) {
        player.y = floor;
        player.vy = 0;
        player.grounded = true;
        player.gliding = false;
      }

      player.speed = Math.hypot(player.vx, player.vz);
      if (player.speed > 1) player.yaw = Math.atan2(player.vx, -player.vz);
    }

    trailAccum += player.speed * dt;
    if (trailAccum > 18) {
      trailAccum = 0;
      trail.push({ x: player.x, z: player.z });
      if (trail.length > 220) trail.shift();
    }

    return { jumped };
  }

  return {
    player,
    skiff,
    trail,
    isNearSkiff,
    toggleMount,
    summonSkiff,
    update,
  };
}
