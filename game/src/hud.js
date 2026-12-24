// Minimalist Cartographer HUD: compass ribbon, objective tracker, telemetry, interaction prompts, and discovery toasts.

import { LANDMARKS } from './config.js';

const CARDINALS = [
  { label: 'N', angle: 0 },
  { label: 'NE', angle: Math.PI * 0.25 },
  { label: 'E', angle: Math.PI * 0.5 },
  { label: 'SE', angle: Math.PI * 0.75 },
  { label: 'S', angle: Math.PI },
  { label: 'SW', angle: -Math.PI * 0.75 },
  { label: 'W', angle: -Math.PI * 0.5 },
  { label: 'NW', angle: -Math.PI * 0.25 },
];

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function createHudController() {
  const hudRoot = document.getElementById('hud');
  const compassTrack = document.getElementById('compass-track');
  const regionBanner = document.getElementById('region-banner');
  const relayPips = document.getElementById('relay-pips');
  const relayCount = document.getElementById('relay-count');
  const questTitle = document.getElementById('quest-title');
  const questTargetText = document.getElementById('quest-target-text');
  const shardStat = document.getElementById('shard-stat');
  const cairnStat = document.getElementById('cairn-stat');
  const modeBadge = document.getElementById('mode-badge');
  const windArrow = document.getElementById('wind-arrow');
  const windSpeed = document.getElementById('wind-speed');
  const speedVal = document.getElementById('speed-val');
  const staminaLabel = document.getElementById('stamina-label');
  const staminaFill = document.getElementById('stamina-fill');
  const interactPrompt = document.getElementById('interact-prompt');
  const interactKey = document.getElementById('interact-key');
  const interactText = document.getElementById('interact-text');
  const toastEl = document.getElementById('discovery-toast');
  const toastKicker = document.getElementById('toast-kicker');
  const toastTitle = document.getElementById('toast-title');
  const toastSub = document.getElementById('toast-sub');

  let toastTimer = 0;

  function showHud(visible) {
    hudRoot.classList.toggle('hidden', !visible);
  }

  function showNotification(kicker, title, subtitle, duration = 4.2) {
    toastKicker.textContent = kicker;
    toastTitle.textContent = title;
    toastSub.textContent = subtitle;
    toastEl.classList.remove('hidden');
    toastTimer = duration;
  }

  function updateCompass(cameraYaw, player, relays, activeTarget) {
    // Camera forward direction in compass angle (0 = North = -Z, +PI/2 = East = +X)
    const lookX = -Math.sin(cameraYaw);
    const lookZ = -Math.cos(cameraYaw);
    const camHeading = Math.atan2(lookX, -lookZ);
    const fovHalf = 1.15;

    // Collect landmark markers prioritized by active target & proximity, de-colliding horizontally
    const candidates = LANDMARKS.map((lm) => {
      const dx = lm.x - player.x;
      const dz = lm.z - player.z;
      const dist = Math.round(Math.hypot(dx, dz));
      const bearing = Math.atan2(dx, -dz);
      const diff = wrapAngle(bearing - camHeading);
      const isTarget = activeTarget && Math.hypot(activeTarget.x - lm.x, activeTarget.z - lm.z) < 20;
      return { lm, dist, diff, pct: 50 + (diff / fovHalf) * 50, isTarget };
    })
      .filter((item) => item.dist >= 22 && Math.abs(item.diff) <= fovHalf * 0.84)
      .sort((a, b) => (b.isTarget ? 1 : 0) - (a.isTarget ? 1 : 0) || a.dist - b.dist);

    const placedMarkers = [];
    for (const cand of candidates) {
      if (placedMarkers.length >= 2) break;
      if (placedMarkers.some((p) => Math.abs(p.pct - cand.pct) < 34)) continue;
      placedMarkers.push(cand);
    }

    const pieces = [];
    for (const c of CARDINALS) {
      const diff = wrapAngle(c.angle - camHeading);
      if (Math.abs(diff) > fovHalf * 0.94) continue;
      const pct = 50 + (diff / fovHalf) * 50;
      // Hide cardinal tick if a landmark pill sits right over it
      if (placedMarkers.some((m) => Math.abs(m.pct - pct) < 16)) continue;
      const cls = c.label.length === 1 ? 'compass-tick cardinal' : 'compass-tick';
      pieces.push(`<span class="${cls}" style="left:${pct.toFixed(1)}%">${c.label}</span>`);
    }

    for (const m of placedMarkers) {
      const relay = relays.find((r) => r.id === m.lm.id);
      const alignedCls = relay?.aligned ? ' aligned' : '';
      pieces.push(
        `<span class="compass-tick marker${alignedCls}" style="left:${m.pct.toFixed(1)}%">${m.lm.shortName} ${m.dist}m</span>`
      );
    }
    compassTrack.innerHTML = pieces.join('');
  }

  function update(dt, player, skiff, questState, relays, interaction, cameraYaw, wind, timePresetName) {
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) toastEl.classList.add('hidden');
    }

    updateCompass(cameraYaw, player, relays, questState.activeTarget);

    if (questState.currentRegion) {
      regionBanner.textContent = `${questState.currentRegion.name.toUpperCase()} · ${timePresetName.toUpperCase()}`;
    }

    // Relay progress pips
    relayPips.innerHTML = relays
      .map((r) => `<span class="relay-pip${r.aligned ? ' done' : ''}"></span>`)
      .join('');
    relayCount.textContent = `${questState.alignedRelays} / ${relays.length} Relays`;
    questTitle.textContent =
      questState.alignedRelays >= relays.length
        ? 'Sundial Spire Awakened — Reach Mastered!'
        : 'Align the 5 Ancient Sun-Relays';

    if (questState.activeTarget) {
      const dist = Math.round(Math.hypot(questState.activeTarget.x - player.x, questState.activeTarget.z - player.z));
      questTargetText.textContent = `Route: ${questState.activeTarget.label} · ${dist}m`;
    }

    shardStat.textContent = `✦ ${questState.collectedShards} / 24 Shards`;
    cairnStat.textContent = `◈ ${questState.discoveredCairns} / 6 Cairns`;

    // Mode & telemetry badge
    if (player.mounted) {
      modeBadge.textContent = skiff.windBoost ? 'WINDSKIFF · TAILWIND' : 'WINDSKIFF';
      modeBadge.className = 'mode-badge skiff';
      staminaLabel.textContent = 'SAIL BOOST RESERVE';
    } else if (player.gliding) {
      modeBadge.textContent = player.inThermal ? 'GLIDING · THERMAL LIFT' : 'WIND-GLIDER';
      modeBadge.className = 'mode-badge gliding';
      staminaLabel.textContent = 'GLIDER LIFT RESERVE';
    } else {
      modeBadge.textContent = 'ON FOOT';
      modeBadge.className = 'mode-badge';
      staminaLabel.textContent = 'SPRINT / GLIDE STAMINA';
    }

    const windDeg = Math.round((wind.angle * 180) / Math.PI);
    windArrow.style.transform = `rotate(${windDeg}deg)`;
    windSpeed.textContent = `${wind.knots} kt`;
    speedVal.textContent = `${player.speed.toFixed(1)} m/s`;
    staminaFill.style.width = `${Math.round(player.stamina)}%`;

    if (interaction) {
      interactKey.textContent = interaction.key;
      interactText.textContent = interaction.text;
      interactPrompt.classList.remove('hidden');
    } else {
      interactPrompt.classList.add('hidden');
    }
  }

  return {
    showHud,
    showNotification,
    update,
  };
}
