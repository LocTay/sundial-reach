// Smooth third-person exploration camera that frames distant landmarks and responds to speed & gliding.

import * as THREE from 'three';
import { sampleTerrainHeight } from './terrain.js';

export function createExplorationCamera(aspect) {
  const camera = new THREE.PerspectiveCamera(58, aspect, 0.4, 2200);

  const state = {
    yaw: Math.PI * 0.25,
    pitch: 0.24,
    distance: 15.5,
    targetDistance: 15.5,
    currentPos: new THREE.Vector3(),
    currentLook: new THREE.Vector3(),
    initialized: false,
  };

  function setAngles(yaw, pitch, distance = 15.5) {
    state.yaw = yaw;
    state.pitch = Math.max(-0.08, Math.min(1.15, pitch));
    state.targetDistance = Math.max(8, Math.min(34, distance));
  }

  function update(dt, player, input) {
    // Mouse drag / pointer-lock orbit
    if (input.lookDx !== 0 || input.lookDy !== 0) {
      state.yaw -= input.lookDx * 0.0042;
      state.pitch = Math.max(-0.05, Math.min(1.08, state.pitch + input.lookDy * 0.0036));
    }

    if (input.wheelDelta !== 0) {
      state.targetDistance = Math.max(8.5, Math.min(32, state.targetDistance + input.wheelDelta * 0.012));
    }

    // Subtle auto-follow behind Windskiff when cruising without dragging mouse
    if (player.mounted && player.speed > 8 && !input.dragging) {
      const desiredYaw = player.yaw + Math.PI;
      let diff = desiredYaw - state.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      state.yaw += diff * Math.min(1, dt * 1.45);
    }

    // Pull camera back & widen FOV gracefully while gliding or boosting on Windskiff
    const modeDistBonus = player.gliding ? 7.5 : player.mounted ? 5.2 : 0;
    const speedBonus = Math.min(4.5, player.speed * 0.09);
    const desiredDist = state.targetDistance + modeDistBonus + speedBonus;
    state.distance += (desiredDist - state.distance) * Math.min(1, dt * 4.5);

    const targetFov = 58 + Math.min(11, player.speed * 0.22) + (player.gliding ? 5 : 0);
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 4.0);
      camera.updateProjectionMatrix();
    }

    const lookOffsetY = player.gliding ? 3.2 : player.mounted ? 3.6 : 2.9;
    const focusX = player.x;
    const focusY = player.y + lookOffsetY;
    const focusZ = player.z;

    const horiz = Math.cos(state.pitch) * state.distance;
    const desiredX = focusX + Math.sin(state.yaw) * horiz;
    const desiredZ = focusZ + Math.cos(state.yaw) * horiz;
    let desiredY = focusY + Math.sin(state.pitch) * state.distance + 1.8;

    // Prevent camera from dipping underneath terrain or sea surface
    const floorAtCam = Math.max(1.4, sampleTerrainHeight(desiredX, desiredZ) + 2.2);
    if (desiredY < floorAtCam) desiredY = floorAtCam;

    if (!state.initialized) {
      state.currentPos.set(desiredX, desiredY, desiredZ);
      state.currentLook.set(focusX, focusY + 1.2, focusZ);
      state.initialized = true;
    } else {
      const smooth = Math.min(1, dt * 8.5);
      state.currentPos.lerp(new THREE.Vector3(desiredX, desiredY, desiredZ), smooth);
      state.currentLook.lerp(new THREE.Vector3(focusX, focusY + 1.2, focusZ), smooth);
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
