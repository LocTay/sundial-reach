// Cinematic 3rd-person spring-damped chase camera with mouse orbit, terrain anti-clip, dynamic speed FOV & deterministic showcase lock.

import * as THREE from 'three';
import { sampleContinentalHeight } from './terrain-erosion.js';

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerpAngle(a, b, t) {
  return a + wrapAngle(b - a) * Math.min(1, t);
}

export function createCameraDirector(camera, initialYaw = 0) {
  let orbitYaw = initialYaw;
  let orbitPitch = 0.22;
  let manualOrbitTimer = 0;
  let showcase = null;

  const currentPos = new THREE.Vector3(-192, 22, 174);
  const currentLook = new THREE.Vector3(-150, 18, 130);
  const desiredPos = new THREE.Vector3();
  const desiredLook = new THREE.Vector3();
  let initialized = false;

  function applyPointerDelta(dx, dy) {
    showcase = null;
    orbitYaw = wrapAngle(orbitYaw - dx * 0.0052);
    orbitPitch = THREE.MathUtils.clamp(orbitPitch + dy * 0.0042, -0.18, 0.92);
    manualOrbitTimer = 2.8;
  }

  function applyOrbitRadians(radX, radY) {
    showcase = null;
    orbitYaw = wrapAngle(orbitYaw - radX);
    orbitPitch = THREE.MathUtils.clamp(orbitPitch + radY, -0.18, 0.92);
    manualOrbitTimer = 2.8;
  }

  function setShowcaseCamera(pos, lookAt) {
    showcase = {
      pos: new THREE.Vector3(pos.x, pos.y, pos.z),
      look: new THREE.Vector3(lookAt.x, lookAt.y, lookAt.z),
    };
    camera.position.copy(showcase.pos);
    camera.lookAt(showcase.look);
    camera.fov = 53;
    camera.updateProjectionMatrix();
  }

  function clearShowcaseCamera() {
    showcase = null;
  }

  function updateCamera(dt, playerState, isBoosting = false) {
    if (showcase) {
      camera.position.copy(showcase.pos);
      camera.lookAt(showcase.look);
      return;
    }

    if (manualOrbitTimer > 0) {
      manualOrbitTimer -= dt;
    } else if (playerState.horizontalSpeed > 3.5) {
      // Gently swing behind active Windskiff / Glider / Explorer heading when cruising
      const alignRate = playerState.mode === 'foot' ? 1.4 : 2.3;
      orbitYaw = lerpAngle(orbitYaw, playerState.yaw, dt * alignRate);
    }

    let dist = 9.6;
    let heightLift = 3.2;
    let lookAhead = 6.5;
    let lookLift = 2.2;
    let targetFov = 54;

    if (playerState.mode === 'skiff') {
      dist = 16.5;
      heightLift = 5.4;
      lookAhead = 12.0;
      lookLift = 3.4;
      targetFov = 55 + Math.min(6, (playerState.horizontalSpeed / 50) * 6);
    } else if (playerState.mode === 'glider') {
      dist = 12.4;
      heightLift = 3.8;
      lookAhead = 11.0;
      lookLift = 1.8;
      targetFov = 58;
    } else if (playerState.horizontalSpeed > 18) {
      targetFov = 56.5;
    }
    if (isBoosting) {
      targetFov += 7.0;
    }

    const horizDist = Math.cos(orbitPitch) * dist;
    const vertOffset = Math.sin(orbitPitch) * dist + heightLift;

    // Behind forward (sin(yaw), cos(yaw)) is (-sin(yaw), -cos(yaw)), plus slight over-shoulder offset
    const shoulderX = -Math.cos(orbitYaw) * 0.65;
    const shoulderZ = Math.sin(orbitYaw) * 0.65;

    desiredPos.set(
      playerState.x - Math.sin(orbitYaw) * horizDist + shoulderX,
      playerState.y + vertOffset,
      playerState.z - Math.cos(orbitYaw) * horizDist + shoulderZ
    );

    // Prevent camera from dipping below terrain or sea surface
    const groundAtCam = Math.max(0.8, sampleContinentalHeight(desiredPos.x, desiredPos.z) + 1.6);
    if (desiredPos.y < groundAtCam) desiredPos.y = groundAtCam;

    desiredLook.set(
      playerState.x + Math.sin(orbitYaw) * lookAhead,
      playerState.y + lookLift,
      playerState.z + Math.cos(orbitYaw) * lookAhead
    );

    if (!initialized) {
      currentPos.copy(desiredPos);
      currentLook.copy(desiredLook);
      initialized = true;
    } else {
      const smooth = 1 - Math.exp(-8.5 * dt);
      currentPos.lerp(desiredPos, smooth);
      currentLook.lerp(desiredLook, smooth);
    }

    camera.position.copy(currentPos);
    camera.lookAt(currentLook);

    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dt * 4.5);
      camera.updateProjectionMatrix();
    }
  }

  return {
    getYaw: () => orbitYaw,
    applyPointerDelta,
    applyOrbitRadians,
    setShowcaseCamera,
    clearShowcaseCamera,
    updateCamera,
  };
}
