// Sun-Relay expedition questline, Sun-Shard upgrades, Lookout Cairns, custom route waypoints, and 3D route guide.

import * as THREE from 'three';
import { LANDMARKS } from './config.js';
import { getNearestLandmark, sampleTerrainHeight } from './terrain.js';

export function createQuestSystem(scene, landmarkRig, floraRig) {
  const state = {
    alignedRelays: 0,
    collectedShards: 0,
    discoveredCairns: 0,
    visitedRegions: new Set(['lantern-harbor']),
    currentRegion: LANDMARKS.find((l) => l.id === 'lantern-harbor'),
    customWaypoint: null, // { x, z, label }
    activeTarget: null,
  };

  // Visible 3D golden route-guide motes stretching from player toward active objective
  const guideGroup = new THREE.Group();
  guideGroup.name = 'GoldenRouteGuide';
  const moteMat = new THREE.MeshBasicMaterial({
    color: 0xffe28a,
    transparent: true,
    opacity: 0.78,
  });
  const guideMotes = [];
  for (let i = 0; i < 14; i++) {
    const mote = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), moteMat);
    guideGroup.add(mote);
    guideMotes.push(mote);
  }
  scene.add(guideGroup);

  function computeActiveTarget(player) {
    if (state.customWaypoint) {
      return {
        x: state.customWaypoint.x,
        z: state.customWaypoint.z,
        label: state.customWaypoint.label || 'Custom Waypoint',
        isCustom: true,
      };
    }

    // Nearest unaligned Sun-Relay
    let nearest = null;
    let minDist = Infinity;
    for (const r of landmarkRig.relays) {
      if (r.aligned) continue;
      const d = Math.hypot(r.x - player.x, r.z - player.z);
      if (d < minDist) {
        minDist = d;
        nearest = r;
      }
    }

    if (nearest) {
      return { x: nearest.x, z: nearest.z, label: nearest.name, isCustom: false };
    }

    // All 5 relays aligned — return to Great Sundial Spire summit!
    const spire = LANDMARKS[0];
    return { x: spire.x, z: spire.z, label: 'Return to Great Sundial Spire', isCustom: false };
  }

  function setCustomWaypoint(x, z, label = 'Custom Chart Route') {
    state.customWaypoint = { x, z, label };
  }

  function clearCustomWaypoint() {
    state.customWaypoint = null;
  }

  function findNearbyInteraction(player, isNearSkiff) {
    // Check unaligned relays first
    for (const r of landmarkRig.relays) {
      if (!r.aligned && Math.hypot(player.x - r.x, player.z - r.z) < 13) {
        return { type: 'relay', relay: r, key: 'E', text: `Align ${r.name} Relay` };
      }
    }
    // Check undiscovered lookout cairns
    for (const c of landmarkRig.cairns) {
      if (!c.discovered && Math.hypot(player.x - c.x, player.z - c.z) < 11) {
        return { type: 'cairn', cairn: c, key: 'E', text: `Chart ${c.name} Cairn` };
      }
    }
    // Board / dismount Windskiff
    if (player.mounted) {
      return { type: 'skiff', key: 'E', text: 'Dismount Windskiff' };
    }
    if (isNearSkiff) {
      return { type: 'skiff', key: 'E', text: 'Board Windskiff' };
    }
    return null;
  }

  function triggerInteraction(interaction, callbacks) {
    if (!interaction) return false;
    if (interaction.type === 'relay') {
      const r = interaction.relay;
      r.aligned = true;
      state.alignedRelays += 1;
      callbacks.onNotify?.(
        'SUN-RELAY ALIGNED',
        r.name,
        `${state.alignedRelays} / ${landmarkRig.relays.length} relays linked to the Sundial Spire`
      );
      callbacks.onChime?.('relay');
      return true;
    }
    if (interaction.type === 'cairn') {
      const c = interaction.cairn;
      c.discovered = true;
      state.discoveredCairns += 1;
      callbacks.onNotify?.(
        'LOOKOUT CAIRN CHARTED',
        c.name,
        `Topographic landmarks updated (${state.discoveredCairns} / ${landmarkRig.cairns.length})`
      );
      callbacks.onChime?.('cairn');
      return true;
    }
    return false;
  }

  function update(dt, elapsed, player, callbacks) {
    // Detect entering a new biome/landmark region
    const { landmark, distance } = getNearestLandmark(player.x, player.z);
    if (distance < landmark.radius * 1.1) {
      state.currentRegion = landmark;
      if (!state.visitedRegions.has(landmark.id)) {
        state.visitedRegions.add(landmark.id);
        callbacks.onNotify?.('REGION DISCOVERED', landmark.name, landmark.description);
        callbacks.onChime?.('discover');
      }
    }

    // Auto-collect nearby golden Sun-Shards
    for (const s of floraRig.shards) {
      if (s.collected) continue;
      if (Math.hypot(player.x - s.x, player.z - s.z) < 6.2 && Math.abs(player.y - s.y) < 7) {
        s.collected = true;
        s.mesh.visible = false;
        state.collectedShards += 1;
        callbacks.onChime?.('shard');
        callbacks.onNotify?.(
          'SUN-SHARD COLLECTED',
          `Shard #${state.collectedShards}`,
          'Glider lift & Windskiff top speed boosted'
        );
      }
    }

    // Clear custom waypoint automatically when reached
    if (state.customWaypoint && Math.hypot(player.x - state.customWaypoint.x, player.z - state.customWaypoint.z) < 16) {
      state.customWaypoint = null;
    }

    state.activeTarget = computeActiveTarget(player);

    // Position 3D golden route guide motes along sightline toward active target
    if (state.activeTarget) {
      const dx = state.activeTarget.x - player.x;
      const dz = state.activeTarget.z - player.z;
      const dist = Math.hypot(dx, dz);
      const dirX = dist > 1 ? dx / dist : 0;
      const dirZ = dist > 1 ? dz / dist : 1;

      guideMotes.forEach((mote, i) => {
        const stepDist = 11 + i * 9.5 + ((elapsed * 14) % 9.5);
        if (stepDist > dist - 6) {
          mote.visible = false;
          return;
        }
        mote.visible = true;
        const mx = player.x + dirX * stepDist;
        const mz = player.z + dirZ * stepDist;
        const my = Math.max(2.6, sampleTerrainHeight(mx, mz) + 2.8) + Math.sin(elapsed * 3.2 + i * 0.6) * 0.65;
        mote.position.set(mx, my, mz);
        mote.rotation.y = elapsed * 2 + i;
      });
    }
  }

  return {
    state,
    setCustomWaypoint,
    clearCustomWaypoint,
    findNearbyInteraction,
    triggerInteraction,
    update,
  };
}
