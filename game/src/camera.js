// Smooth third-person exploration camera framing distant horizon landmarks with responsive speed & gliding FOV.

import * as THREE from 'three';
import { sampleTerrainHeight } from './terrain.js';

export function createExplorationCamera(aspect) {
  const camera = new THREE.PerspectiveCamera(58, aspect, 0.4, 2400);

  const state = {
    yaw: Math.PI * 0.25,
    pitch: 0.2,
    distance: 15.5,
    targetDistance: 15.5,
    lookLift: 1.75,
    currentPos: new THREE.Vector3(),
    currentLook: new THREE.Vector3(),
    initialized: false,
  };

  function setAngles(yaw, pitch, distance = 15.5, lookLift = 1.75) {
    state.yaw = yaw;
    state.pitch = Math.max(-0.14, Math.min(1.12, pitch));
    state.targetDistance = Math.max(8, Math.min(36, distance));
    state.distance = state.targetDistance;
    state.lookLift = lookLift;
    state.initialized = false;
  }

  function update(dt, player, input) {
    if (input.lookDx !== 0 || input.lookDy !== 0) {
      state.yaw -= input.lookDx * 0.0042;
      state.pitch = Math.max(-0.08, Math.min(1.06, state.pitch + input.lookDy * 0.0036));
    }

    if (input.wheelDelta !== 0) {
      state.targetDistance = Math.max(8.5, Math.min(34, state.targetDistance + input.wheelDelta * 0.012));
    }

    if (player.mounted && player.speed > 8 && !input.dragging) {
      const desiredYaw = player.yaw + Math.PI;
      let diff = desiredYaw - state.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      state.yaw += diff * Math.min(1, dt * 1.45);
    }

    const modeDistBonus = player.gliding ? 6.5 : player.mounted ? 4.8 : 0;
    const speedBonus = Math.min(4.2, player.speed * 0.085);
    const desiredDist = state.targetDistance + modeDistBonus + speedBonus;
    state.distance += (desiredDist - state.distance) * Math.min(1, dt * 4.5);

    const targetFov = 58 + Math.min(10, player.speed * 0.2) + (player.gliding ? 4 : 0);
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 4.0);
      camera.updateProjectionMatrix();
    }

    const lookOffsetY = player.gliding ? 3.2 : player.mounted ? 3.5 : 2.85;
    const focusX = player.x;
    const focusY = player.y + lookOffsetY;
    const focusZ = player.z;

    const horiz = Math.cos(state.pitch) * state.distance;
    const desiredX = focusX + Math.sin(state.yaw) * horiz;
    const desiredZ = focusZ + Math.cos(state.yaw) * horiz;
    let desiredY = focusY + Math.sin(state.pitch) * state.distance + 1.55;

    const floorAtCam = Math.max(1.4, sampleTerrainHeight(desiredX, desiredZ) + 2.1);
    if (desiredY < floorAtCam) desiredY = floorAtCam;

    if (!state.initialized) {
      state.currentPos.set(desiredX, desiredY, desiredZ);
      state.currentLook.set(focusX, focusY + state.lookLift, focusZ);
      state.initialized = true;
    } else {
      const smooth = Math.min(1, dt * 8.5);
      state.currentPos.lerp(new THREE.Vector3(desiredX, desiredY, desiredZ), smooth);
      state.currentLook.lerp(new THREE.Vector3(focusX, focusY + state.lookLift, focusZ), smooth);
    }

    camera.position.copy(state.currentPos);
    camera.lookAt(state.currentLook);
  }

  return {
    camera,
    state,
    setAngles,
    update,
  };
}
