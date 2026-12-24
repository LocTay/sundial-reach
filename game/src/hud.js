// Luxury Cartographer HUD: top expedition telemetry, narrative objective banner, 3-route tactical selector, and log.

export function createHudController(callbacks) {
  const hudRoot = document.getElementById('hud');
  const mRelays = document.getElementById('m-relays');
  const mShards = document.getElementById('m-shards');
  const mCairns = document.getElementById('m-cairns');
  const mWind = document.getElementById('m-wind');
  const mMode = document.getElementById('m-mode');

  const objHeadline = document.getElementById('obj-headline');
  const objSub = document.getElementById('obj-sub');
  const objTask = document.getElementById('obj-task');

  const routePanelTitle = document.getElementById('route-panel-title');
  const routePanelSub = document.getElementById('route-panel-sub');
  const routeOptions = document.getElementById('route-options');
  const logEntries = document.getElementById('log-entries');

  const interactPrompt = document.getElementById('interact-prompt');
  const interactKey = document.getElementById('interact-key');
  const interactText = document.getElementById('interact-text');

  const toastEl = document.getElementById('discovery-toast');
  const toastHeadline = document.getElementById('toast-headline');
  const toastDetail = document.getElementById('toast-detail');

  let toastTimer = 0;
  let lastRenderedRouteSignature = '';

  function showHud(visible) {
    hudRoot.classList.toggle('hidden', !visible);
  }

  function showNotification(headline, detail, duration = 4.5) {
    toastHeadline.textContent = headline;
    toastDetail.textContent = detail;
    toastEl.classList.remove('hidden');
    toastTimer = duration;
  }

  function update(dt, player, skiff, questState, relays, interaction, wind, timePresetName) {
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) toastEl.classList.add('hidden');
    }

    mRelays.textContent = `${questState.alignedRelays} of ${relays.length}`;
    mShards.textContent = `${questState.collectedShards} / 24`;
    mCairns.textContent = `${questState.discoveredCairns} / 6`;
    mWind.textContent = `${wind.knots} kt ${wind.cardinal}`;

    const spd = Math.round(player.speed);
    if (player.gliding) {
      mMode.textContent = `WIND-GLIDER · ${spd} m/s`;
    } else if (player.mounted) {
      mMode.textContent = `WINDSKIFF · ${spd} m/s`;
    } else {
      mMode.textContent = `ON FOOT · ${spd} m/s`;
    }

    const target = questState.activeTarget;
    const dist = target ? Math.max(18, Math.round(Math.hypot(target.x - player.x, target.z - player.z))) : 0;

    if (questState.alignedRelays >= relays.length) {
      objHeadline.textContent = 'THE GREAT SUNDIAL SPIRE SHINES ACROSS ALL SEVEN ISLES';
      objSub.textContent = `all 5 Sun-Relays aligned · ${questState.collectedShards} Sun-Shards gathered · ${timePresetName}`;
      objTask.textContent = 'return to the central Sundial Spire amphitheater or chart free routes across the Reach';
    } else {
      objHeadline.textContent = 'THREE PATHS CROSS EVERY STRAIT';
      objSub.textContent = `next: ${target?.shortName || 'Saltglass Mills'} · ${dist}m · ${questState.activeRoute?.name || 'CAUSEWAY'}`;
      objTask.textContent = `task: align ${relays.length - questState.alignedRelays} remaining Sun-Relays to awaken the Spire`;
    }

    // Tactical 3-Route Selector Panel
    routePanelTitle.textContent = `ROUTE TO ${(target?.shortName || 'RELAY').toUpperCase()}`;
    routePanelSub.textContent = `${dist}m away · ${timePresetName.toLowerCase()} · keys [1] [2] [3]`;

    const sig = `${target?.id}-${questState.selectedRouteIndex}-${dist}`;
    if (sig !== lastRenderedRouteSignature) {
      lastRenderedRouteSignature = sig;
      routeOptions.innerHTML = '';
      for (const rt of questState.availableRoutes) {
        const div = document.createElement('div');
        div.className = `route-row${rt.index === questState.selectedRouteIndex ? ' active' : ''}`;
        div.innerHTML = `
          <div class="route-num">${rt.index}</div>
          <div>
            <div class="route-main"><span>${rt.name}</span><span class="route-bonus">${rt.etaText}</span></div>
            <div class="route-meta"><span>${rt.mode}</span><span>${rt.traitText}</span></div>
          </div>
        `;
        div.addEventListener('click', () => callbacks.onSelectRoute?.(rt.index));
        routeOptions.appendChild(div);
      }
    }

    // Cartographer Log Panel
    logEntries.innerHTML = questState.log
      .map(
        (entry) => `
        <div class="log-row">
          <div><strong>${entry.title}</strong><small>${entry.sub}</small></div>
          <span class="log-tag">${entry.tag}</span>
        </div>`
      )
      .join('');

    if (interaction) {
      interactKey.textContent = interaction.key;
      interactText.textContent = interaction.text;
      interactPrompt.classList.remove('hidden');
    } else {
      interactPrompt.classList.add('hidden');
    }
  }

  return { showHud, showNotification, update };
}
