// Luxury Obsidian & Gilded Brass Cartographer HUD + 3D-Projected Diegetic World Landmark Distance Pins.

import * as THREE from 'three';
import { LANDMARK_DISTRICTS } from './world-config.js';

export function createCartographerHud(camera, onPickRoute, onRotateSundial) {
  const hudEl = document.getElementById('hud');
  const pinsContainer = document.getElementById('world-pins');
  const mDialBtn = document.getElementById('m-dial-btn');
  const mShadow = document.getElementById('m-shadow');
  const mRelays = document.getElementById('m-relays');
  const mRelics = document.getElementById('m-relics');
  const mShards = document.getElementById('m-shards');
  const mCairns = document.getElementById('m-cairns');
  const mMode = document.getElementById('m-mode');

  if (mDialBtn) {
    mDialBtn.addEventListener('click', () => onRotateSundial && onRotateSundial(1));
  }

  const objHeadline = document.getElementById('obj-headline');
  const objSub = document.getElementById('obj-sub');
  const objTask = document.getElementById('obj-task');

  const toastEl = document.getElementById('discovery-toast');
  const toastHeadline = document.getElementById('toast-headline');
  const toastDetail = document.getElementById('toast-detail');

  const routePanelTitle = document.getElementById('route-panel-title');
  const routeOptionsEl = document.getElementById('route-options');
  const logEntriesEl = document.getElementById('log-entries');

  const interactEl = document.getElementById('interact-prompt');
  const interactKey = document.getElementById('interact-key');
  const interactText = document.getElementById('interact-text');
  const dialogueEl = document.getElementById('dialogue-card');
  const dlgSpeaker = document.getElementById('dlg-speaker');
  const dlgText = document.getElementById('dlg-text');
  const dlgReward = document.getElementById('dlg-reward');
  const minichartProg = document.getElementById('minichart-progress');

  // Pre-build 3D diegetic landmark pin DOM elements
  const pinEls = LANDMARK_DISTRICTS.map((lm) => {
    const el = document.createElement('div');
    el.className = 'world-pin';
    const badge = document.createElement('div');
    badge.className = 'world-pin-badge';
    const stem = document.createElement('div');
    stem.className = 'world-pin-stem';
    el.appendChild(badge);
    el.appendChild(stem);
    if (pinsContainer) pinsContainer.appendChild(el);
    return { lm, el, badge };
  });

  const projVec = new THREE.Vector3();
  let lastRouteSig = '';
  let lastLogSig = '';

  function setVisible(vis) {
    if (hudEl) hudEl.classList.toggle('hidden', !vis);
  }

  function updateHud(state) {
    const {
      stats,
      shadowTide,
      player,
      targetDistrict,
      routes,
      activeRouteIndex,
      logEntries,
      toast,
      dialogue,
      contextPrompt,
      relays,
      atlasOpen,
    } = state;

    if (mShadow && shadowTide?.hour) {
      mShadow.textContent = `${shadowTide.hour.roman} · ${shadowTide.hour.name.toUpperCase()}`;
    }
    if (mRelays) mRelays.textContent = `${stats.relaysAligned} of ${stats.relaysTotal}`;
    if (mRelics) mRelics.textContent = `${stats.moonRelicsCollected ?? 0} / ${stats.moonRelicsTotal ?? 6}`;
    if (mShards) mShards.textContent = `${stats.shardsCollected} / ${stats.shardsTotal}`;
    if (mCairns) mCairns.textContent = `${stats.cairnsDiscovered} / ${stats.cairnsTotal}`;
    if (minichartProg) minichartProg.textContent = `${stats.relaysAligned}/${stats.relaysTotal} lit`;

    const modeLabel =
      player.mode === 'skiff'
        ? 'WINDSKIFF'
        : player.mode === 'gliding' || player.mode === 'glider'
          ? player.inThermal
            ? 'GLIDER · UPDRAFT'
            : 'GULL-GLIDER'
          : 'ON FOOT';
    if (mMode) mMode.textContent = `${modeLabel} · ${Math.round(player.speed)} m/s`;

    // Objective card
    if (targetDistrict) {
      const distToTarget = Math.round(
        Math.hypot(targetDistrict.x - player.x, targetDistrict.z - player.z)
      );
      if (stats.relaysAligned >= stats.relaysTotal) {
        objHeadline.textContent = 'ALL FIVE SOLAR CONDUITS CONVERGE ON THE SUNDIAL CITADEL';
        objSub.textContent = `Citadel awakened · ${stats.moonRelicsCollected ?? 0}/6 Moon-Relics · ${stats.shardsCollected}/24 Shards`;
        objTask.textContent = 'task: rotate Shadow-Tide [Q/R] to unveil every sunken causeway across all 7 biomes';
      } else {
        objHeadline.textContent = 'ROTATE SUNDIAL [Q/R] TO PART THE SEA & ALIGN 5 SUN-RELAYS';
        objSub.textContent = `next: ${targetDistrict.shortName} · ${distToTarget}m · ${shadowTide?.hour?.name || targetDistrict.biome}`;
        objTask.textContent =
          'task: part straits with Gnomon Shadow for sunken bridges, or sail & glide sunlit lanes';
      }
      if (routePanelTitle) {
        routePanelTitle.textContent = `ROUTES TO ${targetDistrict.shortName.toUpperCase()}`;
      }
    }

    // Toast
    if (toastEl) {
      toastEl.classList.toggle('hidden', !toast.visible);
      if (toast.visible) {
        toastHeadline.textContent = toast.headline;
        toastDetail.textContent = toast.detail;
      }
    }

    // Tactical 3-Route Cards (only re-render DOM when values change)
    const routeSig = `${activeRouteIndex}:` + routes.map((r) => `${r.name}-${r.distance}`).join('|');
    if (routeOptionsEl && routeSig !== lastRouteSig) {
      lastRouteSig = routeSig;
      routeOptionsEl.innerHTML = '';
      routes.forEach((rt, idx) => {
        const row = document.createElement('div');
        row.className = `route-row${idx === activeRouteIndex ? ' active' : ''}`;
        row.innerHTML = `
          <div class="route-num" style="color:${rt.cssColor}">${rt.keyNum}</div>
          <div>
            <div class="route-main">
              <span>${rt.name}</span>
              <span>${rt.distance}m · ~${rt.etaSec}s</span>
            </div>
            <div class="route-meta">
              <span>${rt.risk}</span>
              <span class="route-bonus">${rt.bonus}</span>
            </div>
          </div>
        `;
        row.addEventListener('click', () => onPickRoute && onPickRoute(idx));
        routeOptionsEl.appendChild(row);
      });
    }

    // Cartographer Log (clean top 2 entries on vista/gameplay so the right ocean panorama opens wide!)
    const visibleLogs = logEntries.slice(0, 2);
    const logSig = visibleLogs.map((l) => `${l.title}:${l.tag}`).join('|');
    if (logEntriesEl && logSig !== lastLogSig) {
      lastLogSig = logSig;
      logEntriesEl.innerHTML = visibleLogs
        .map(
          (l) => `
        <div class="log-row">
          <div>
            <strong>${l.title}</strong>
            <small>${l.sub}</small>
          </div>
          <span class="log-tag">${l.tag}</span>
        </div>`
        )
        .join('');
    }

    // Diegetic Keeper Chronicle Dialogue Card
    if (dialogueEl) {
      if (dialogue && !atlasOpen) {
        dialogueEl.classList.remove('hidden');
        dlgSpeaker.textContent = dialogue.speaker;
        dlgText.textContent = dialogue.text;
        dlgReward.textContent = dialogue.reward;
      } else {
        dialogueEl.classList.add('hidden');
      }
    }

    // Context Interaction Pill
    if (interactEl) {
      if (contextPrompt && !atlasOpen) {
        interactEl.classList.remove('hidden');
        interactKey.textContent = contextPrompt.key;
        interactText.textContent = contextPrompt.text;
      } else {
        interactEl.classList.add('hidden');
      }
    }

    // Project 3D In-World Diegetic Landmark Pins onto screen (zero HUD panel overlap!)
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    for (const item of pinEls) {
      if (atlasOpen) {
        item.el.style.opacity = '0';
        continue;
      }
      const { lm, el, badge } = item;
      const dist = Math.round(Math.hypot(lm.x - player.x, lm.z - player.z));
      if (dist < 28 || dist > 680) {
        el.style.opacity = '0';
        continue;
      }

      // Hide distant secondary pins that visually stack on top of the Great Sundial Citadel from Harbor vista!
      if (lm.id === 'amber-viaduct' && dist > 380) {
        el.style.opacity = '0';
        continue;
      }

      const pinHeight =
        lm.id === 'sundial-spire'
          ? lm.peak + 55
          : lm.id === 'amber-viaduct'
            ? 49
            : lm.id === 'cedarwatch-lighthouse'
              ? lm.peak + 33
              : lm.peak + 24;

      projVec.set(lm.x, pinHeight, lm.z).project(camera);
      if (projVec.z > 1.0 || projVec.z < -1.0) {
        el.style.opacity = '0';
        continue;
      }

      const sx = (projVec.x * 0.5 + 0.5) * vw;
      const sy = (-projVec.y * 0.5 + 0.5) * vh;

      // Safe-zone check so 3D world pins NEVER collide with Top Bar, Top-Left Pill, Right Dock, or Bottom-Left Minimap!
      const inTopBar = sy < 62;
      const inBottomBar = sy > vh - 42;
      const inLeftBanner = sx < 445 && sy < (toast.visible ? 196 : 112);
      const inRightDock = sx > vw - 290 && sy < 330;
      const inMinimap = sx < 268 && sy > vh - 205;
      const outOfHorizontal = sx < 76 || sx > vw - 76;

      if (inTopBar || inBottomBar || inLeftBanner || inRightDock || inMinimap || outOfHorizontal) {
        el.style.opacity = '0';
        continue;
      }

      const relay = relays.find((r) => r.id === lm.id);
      const isTarget = targetDistrict && targetDistrict.id === lm.id;
      el.classList.toggle('aligned', Boolean(relay && relay.aligned));
      el.classList.toggle('target', Boolean(isTarget));

      const prefix = relay ? (relay.aligned ? '✓ ' : '✦ ') : '◈ ';
      badge.textContent = `${prefix}${lm.shortName.toUpperCase()} · ${dist}m`;
      el.style.left = `${sx.toFixed(1)}px`;
      el.style.top = `${sy.toFixed(1)}px`;
      el.style.opacity = '0.94';
    }
  }

  return {
    setVisible,
    updateHud,
  };
}
