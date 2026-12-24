// Sun-Relay expedition questline, 24 Sun-Shards, 6 Lookout Cairns, tactical route choice, and Cartographer Log.

import { LANDMARKS } from './config.js';
import { buildRoutesForLandmark } from './routes.js';
import { getNearestLandmark } from './terrain.js';

export function createQuestSystem() {
  const relays = LANDMARKS.filter((lm) => lm.relay).map((lm) => ({
    id: lm.id,
    name: lm.name,
    shortName: lm.shortName,
    x: lm.x,
    z: lm.z,
    atlasU: lm.atlasU,
    atlasV: lm.atlasV,
    aligned: false,
  }));

  const cairns = LANDMARKS.filter((lm) => lm.id !== 'tidal-sanctum').map((lm) => ({
    id: lm.id,
    name: lm.shortName,
    x: lm.x + lm.cairnOffset.x,
    z: lm.z + lm.cairnOffset.z,
    discovered: lm.id === 'lantern-harbor',
  }));

  const shards = Array.from({ length: 24 }, (_, idx) => {
    const a = (idx / 24) * Math.PI * 2;
    const r = 95 + (idx % 4) * 82;
    return {
      id: idx,
      x: Math.cos(a) * r,
      z: Math.sin(a) * r,
      collected: false,
    };
  });

  const state = {
    alignedRelays: 0,
    collectedShards: 0,
    discoveredCairns: 1,
    selectedRouteIndex: 1, // 1 = Causeway, 2 = Skiff Channel, 3 = Thermal Ridge
    visitedRegions: new Set(['lantern-harbor']),
    currentRegion: LANDMARKS.find((l) => l.id === 'lantern-harbor'),
    customWaypoint: null,
    activeTarget: null,
    availableRoutes: [],
    activeRoute: null,
    log: [
      { title: 'Lantern Harbor', sub: 'chart calibrated at the stone pier', tag: 'start' },
      { title: 'Trade Winds', sub: '14 kt NE tailwind fills the skiff sail', tag: '1.5x' },
      { title: 'Expedition Task', sub: 'align 5 Sun-Relays to wake the Spire', tag: '5 to light' },
    ],
  };

  function pushLog(title, sub, tag) {
    state.log.unshift({ title, sub, tag });
    if (state.log.length > 4) state.log.pop();
  }

  function selectRoute(routeIndex) {
    state.selectedRouteIndex = Math.max(1, Math.min(3, routeIndex));
  }

  function computeActiveTarget(player) {
    if (state.customWaypoint) {
      return state.customWaypoint;
    }
    let nearest = null;
    let minDist = Infinity;
    for (const r of relays) {
      if (r.aligned) continue;
      const d = Math.hypot(r.x - player.x, r.z - player.z);
      if (d < minDist) {
        minDist = d;
        nearest = r;
      }
    }
    if (nearest) {
      return {
        id: nearest.id,
        x: nearest.x,
        z: nearest.z,
        atlasU: nearest.atlasU,
        atlasV: nearest.atlasV,
        label: nearest.name,
        shortName: nearest.shortName,
      };
    }
    const spire = LANDMARKS[0];
    return {
      id: spire.id,
      x: spire.x,
      z: spire.z,
      atlasU: spire.atlasU,
      atlasV: spire.atlasV,
      label: spire.name,
      shortName: spire.shortName,
    };
  }

  function setCustomWaypoint(x, z, label, matchedLandmark = null) {
    state.customWaypoint = {
      id: matchedLandmark?.id || 'custom-pin',
      x,
      z,
      atlasU: matchedLandmark?.atlasU,
      atlasV: matchedLandmark?.atlasV,
      label: matchedLandmark?.name || label,
      shortName: matchedLandmark?.shortName || label,
    };
    pushLog(state.customWaypoint.shortName, 'plotted golden route on the Atlas', 'route');
  }

  function findNearbyInteraction(player, isNearSkiff) {
    for (const r of relays) {
      if (!r.aligned && Math.hypot(player.x - r.x, player.z - r.z) < 42) {
        return { type: 'relay', relay: r, key: 'E', text: `Align ${r.shortName} Relay` };
      }
    }
    for (const c of cairns) {
      if (!c.discovered && Math.hypot(player.x - c.x, player.z - c.z) < 34) {
        return { type: 'cairn', cairn: c, key: 'E', text: `Chart ${c.name} Cairn` };
      }
    }
    if (player.mounted) {
      return { type: 'skiff', key: 'E', text: 'Dismount Windskiff' };
    }
    if (isNearSkiff) {
      return { type: 'skiff', key: 'E', text: 'Board Sun-Compass Windskiff' };
    }
    return null;
  }

  function triggerInteraction(interaction, callbacks) {
    if (!interaction) return false;
    if (interaction.type === 'relay') {
      const r = interaction.relay;
      r.aligned = true;
      state.alignedRelays += 1;
      pushLog(r.shortName, 'solar beam linked to the Great Spire', `${state.alignedRelays} of 5`);
      callbacks.onNotify?.(
        `✦ ${r.name.toUpperCase()} LIT`,
        `${state.alignedRelays} OF 5 SUN-RELAYS LINKED TO THE GREAT SUNDIAL SPIRE`
      );
      callbacks.onChime?.('relay');
      return true;
    }
    if (interaction.type === 'cairn') {
      const c = interaction.cairn;
      c.discovered = true;
      state.discoveredCairns += 1;
      pushLog(`${c.name} Cairn`, 'surveyed island winds & reef channels', '+chart');
      callbacks.onNotify?.('◈ LOOKOUT CAIRN CHARTED', `${c.name.toUpperCase()} SURVEY ADDED TO ATLAS`);
      callbacks.onChime?.('cairn');
      return true;
    }
    return false;
  }

  function update(player, wind, callbacks) {
    const { landmark, distance } = getNearestLandmark(player.x, player.z);
    if (distance < landmark.radius * 1.15) {
      state.currentRegion = landmark;
      if (!state.visitedRegions.has(landmark.id)) {
        state.visitedRegions.add(landmark.id);
        pushLog(landmark.shortName, landmark.description.toLowerCase(), 'isle');
        callbacks.onNotify?.(`✦ ${landmark.name.toUpperCase()}`, landmark.description.toUpperCase());
        callbacks.onChime?.('discover');
      }
    }

    for (const s of shards) {
      if (s.collected) continue;
      if (Math.hypot(player.x - s.x, player.z - s.z) < 26) {
        s.collected = true;
        state.collectedShards += 1;
        callbacks.onChime?.('shard');
      }
    }

    if (state.customWaypoint && Math.hypot(player.x - state.customWaypoint.x, player.z - state.customWaypoint.z) < 28) {
      state.customWaypoint = null;
    }

    state.activeTarget = computeActiveTarget(player);
    state.availableRoutes = buildRoutesForLandmark(state.activeTarget, player, wind);
    state.activeRoute =
      state.availableRoutes.find((rt) => rt.index === state.selectedRouteIndex) || state.availableRoutes[0];
  }

  return {
    relays,
    cairns,
    shards,
    state,
    pushLog,
    selectRoute,
    setCustomWaypoint,
    findNearbyInteraction,
    triggerInteraction,
    update,
  };
}
