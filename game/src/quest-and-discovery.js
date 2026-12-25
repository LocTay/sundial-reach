// Open-world quest progression, Solar Relay alignment, Sun-Shard & Cairn discovery, context interaction, and Cartographer Log.

import { sampleContinentalHeight } from './terrain-erosion.js';
import { LANDMARK_DISTRICTS } from './world-config.js';

export function createQuestAndDiscovery(monuments, foliage, audio, shadowTide = null) {
  let pinnedDistrictId = null;

  const logs = [
    {
      title: 'Shadow-Tide Mechanic [Q/R]',
      sub: 'Gnomon Shadow parts Harbor Bay — sunken marble bridge dry',
      tag: 'SHADOW IV',
    },
    {
      title: 'Great Sundial Citadel',
      sub: 'Align 5 Sun-Relays & gather 6 Shadow-Tide Moon-Relics',
      tag: 'EXPEDITION',
    },
  ];

  let toast = {
    visible: false,
    headline: '',
    detail: '',
    timer: 0,
  };

  function addLog(title, sub, tag) {
    logs.unshift({ title, sub, tag });
    if (logs.length > 4) logs.length = 4;
  }

  function syncShadowTideLog(hour) {
    if (!hour) return;
    const idx = logs.findIndex((l) => l.title.startsWith('Shadow-Tide') || l.tag.startsWith('SHADOW'));
    const entry = {
      title: `Shadow-Tide · ${hour.name}`,
      sub: hour.summary,
      tag: `SHADOW ${hour.roman}`,
    };
    if (idx >= 0) {
      logs[idx] = entry;
    } else {
      addLog(entry.title, entry.sub, entry.tag);
    }
  }

  function showToast(headline, detail, duration = 4.5) {
    toast = { visible: true, headline, detail, timer: duration };
  }

  function getAlignedCount() {
    return monuments.relays.filter((r) => r.aligned).length;
  }

  function getCollectedShardsCount() {
    return foliage.shards.filter((s) => s.collected).length;
  }

  function getDiscoveredCairnsCount() {
    return monuments.cairns.filter((c) => c.discovered).length;
  }

  function getCollectedMoonRelicsCount() {
    if (!shadowTide) return 0;
    return shadowTide.moonRelics.filter((m) => m.collected).length;
  }

  function forceCollectMoonRelics(count) {
    if (!shadowTide) return;
    for (let i = 0; i < Math.min(count, shadowTide.moonRelics.length); i++) {
      shadowTide.moonRelics[i].collected = true;
      shadowTide.moonRelics[i].group.visible = false;
    }
    if (count > 0) {
      addLog('Shadow-Tide Moon-Relics', `Unveiled ${count} sunken sea-floor pearls under Gnomon Shadow`, `MOON ${count}/6`);
    }
  }

  function getActiveTarget(playerState) {
    if (pinnedDistrictId) {
      const d = LANDMARK_DISTRICTS.find((lm) => lm.id === pinnedDistrictId);
      if (d) {
        const rel = monuments.relays.find((r) => r.id === d.id);
        return {
          ...d,
          districtId: d.id,
          x: rel ? rel.x : d.x,
          z: rel ? rel.z : d.z,
          aligned: rel ? rel.aligned : false,
        };
      }
    }

    const unaligned = monuments.relays.filter((r) => !r.aligned);
    if (unaligned.length > 0) {
      unaligned.sort(
        (a, b) =>
          Math.hypot(a.x - playerState.x, a.z - playerState.z) -
          Math.hypot(b.x - playerState.x, b.z - playerState.z)
      );
      const next = unaligned[0];
      const d = LANDMARK_DISTRICTS.find((lm) => lm.id === next.id) || LANDMARK_DISTRICTS[0];
      return {
        ...d,
        districtId: d.id,
        x: next.x,
        z: next.z,
        aligned: false,
      };
    }

    const spire = LANDMARK_DISTRICTS[0];
    return { ...spire, districtId: spire.id, aligned: true };
  }

  function alignRelay(relay) {
    if (!relay || relay.aligned) return false;
    monuments.setRelayVisualAligned(relay, true);
    const lit = getAlignedCount();
    audio?.playRelayAlignedChord?.(lit);

    addLog(
      relay.name,
      lit === 5
        ? 'All 5 Golden Conduit Beams converged on the Citadel!'
        : 'Golden solar beam linked to the Great Sundial Spire',
      `RELAY ${lit}/5`
    );

    showToast(
      lit === 5 ? '✦ GREAT SUNDIAL CITADEL AWAKENED!' : '✦ SUN-RELAY ALIGNED',
      `${relay.name.toUpperCase()} · ${lit} OF 5 LINKED TO THE CITADEL`,
      5.0
    );

    if (pinnedDistrictId === relay.id) {
      pinnedDistrictId = null;
    }
    return true;
  }

  function forcePreAlignRelays(relayIndices, customToast = null) {
    for (const r of monuments.relays) {
      if (relayIndices.includes(r.relayIndex)) {
        monuments.setRelayVisualAligned(r, true);
      }
    }
    const lit = getAlignedCount();
    if (lit > 0) {
      const latest = monuments.relays.find((r) => r.relayIndex === relayIndices[relayIndices.length - 1]);
      if (latest) {
        addLog(latest.name, 'Solar conduit linked to the Great Sundial Spire', `RELAY ${lit}/5`);
      }
    }
    if (customToast) {
      toast = {
        visible: true,
        headline: customToast.headline,
        detail: customToast.detail,
        timer: 60,
      };
    }
  }

  function forceCollectShards(count) {
    for (let i = 0; i < Math.min(count, foliage.shards.length); i++) {
      foliage.shards[i].collected = true;
      foliage.shards[i].holder.visible = false;
    }
    if (count > 0) {
      addLog('Golden Sun-Shards', `Gathered ${count} crystalline light fragments`, `${count}/24`);
    }
  }

  function getNearestInteractable(playerState) {
    // 1. Unaligned Solar Relay within 14m
    let bestRelay = null;
    let bestDist = Infinity;
    for (const r of monuments.relays) {
      if (r.aligned) continue;
      const d = Math.hypot(playerState.x - r.x, playerState.z - r.z);
      if (d < 14.0 && d < bestDist) {
        bestDist = d;
        bestRelay = r;
      }
    }
    if (bestRelay) {
      return {
        type: 'relay',
        key: 'E',
        text: `Align ${bestRelay.shortName} Sun-Relay`,
        relay: bestRelay,
      };
    }

    // 2. Windskiff boarding / mooring
    if (playerState.mode === 'skiff') {
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const tx = playerState.skiffX + Math.cos(ang) * 16;
        const tz = playerState.skiffZ + Math.sin(ang) * 16;
        if (sampleContinentalHeight(tx, tz) > 0.95) {
          return {
            type: 'disembark',
            key: 'E',
            text: 'Moor Windskiff & Step Ashore',
          };
        }
      }
      return null;
    }

    const skiffDist = Math.hypot(playerState.x - playerState.skiffX, playerState.z - playerState.skiffZ);
    if (skiffDist < 15.0) {
      return {
        type: 'board',
        key: 'E',
        text: 'Board Sun-Compass Windskiff',
      };
    }
    return null;
  }

  function updateDiscovery(dt, playerState) {
    if (toast.visible) {
      toast.timer -= dt;
      if (toast.timer <= 0) toast.visible = false;
    }

    // Auto-collect nearby Sun-Shards
    const radius = playerState.mode === 'foot' ? 4.8 : 8.5;
    for (const s of foliage.shards) {
      if (s.collected) continue;
      const d = Math.hypot(playerState.x - s.x, playerState.y + 1.2 - s.y, playerState.z - s.z);
      if (d < radius) {
        s.collected = true;
        s.holder.visible = false;
        audio?.playShardChime?.();
        const total = getCollectedShardsCount();
        if (total === 1 || total % 3 === 0 || total === foliage.shards.length) {
          addLog('Golden Sun-Shard', `Recovered crystalline light fragment (${total}/24)`, '+SHARD');
        }
      }
    }

    // Auto-collect Shadow-Tide Moon-Relics unveiled along exposed Sunken Marble Causeways
    if (shadowTide) {
      for (const mr of shadowTide.moonRelics) {
        if (mr.collected || !mr.exposed) continue;
        if (Math.hypot(playerState.x - mr.x, playerState.z - mr.z) < 6.2) {
          mr.collected = true;
          mr.group.visible = false;
          audio?.playRelayChord?.(3);
          const count = getCollectedMoonRelicsCount();
          addLog(mr.name, 'Recovered bioluminescent relic from parted seabed', `MOON ${count}/6`);
          showToast('☾ SHADOW-TIDE MOON-RELIC UNVEILED', `${mr.name.toUpperCase()} · ${count} OF 6 RECOVERED`, 4.0);
        }
      }
    }

    // Auto-chart Lookout Cairns
    for (const c of monuments.cairns) {
      if (c.discovered) continue;
      if (Math.hypot(playerState.x - c.x, playerState.z - c.z) < 13.0) {
        c.discovered = true;
        audio?.playCairnDiscovery?.();
        const count = getDiscoveredCairnsCount();
        addLog(c.name, 'Charted panoramic island horizon', `CAIRN ${count}/6`);
        showToast('✦ LOOKOUT CAIRN CHARTED', `${c.name.toUpperCase()} · ${count} OF 6 SURVEYED`, 3.6);
      }
    }
  }

  return {
    setPinnedDistrict(districtId) {
      pinnedDistrictId = districtId;
    },
    getPinnedDistrict: () => pinnedDistrictId,
    getActiveTarget,
    getAlignedCount,
    getCollectedShardsCount,
    getDiscoveredCairnsCount,
    getCollectedMoonRelicsCount,
    getToast: () => toast,
    getLogs: () => logs,
    alignRelay,
    forcePreAlignRelays,
    forceCollectShards,
    forceCollectMoonRelics,
    showToast,
    addLog,
    syncShadowTideLog,
    getNearestInteractable,
    updateDiscovery,
  };
}
