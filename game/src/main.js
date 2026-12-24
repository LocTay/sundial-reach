// Sundial Reach v3 — Main bootstrap orchestrating offline painterly assets, 2.5D parallax engine, physics, routes, and Atlas.

import { loadPainterlyAssets } from './assets.js';
import { createAudioEngine } from './audio.js';
import { LANDMARKS, TIME_PRESETS } from './config.js';
import { createHudController } from './hud.js';
import { createInputController } from './input.js';
import { createMapSystem } from './map.js';
import { createPainterlyRenderer } from './painterly.js';
import { createMovementSystem } from './physics.js';
import { createQuestSystem } from './quests.js';

async function bootstrapSundialReach() {
  const canvas = document.getElementById('game-canvas');
  const titleOverlay = document.getElementById('title-overlay');
  const startBtn = document.getElementById('start-btn');

  const assets = await loadPainterlyAssets();
  const renderer = createPainterlyRenderer(canvas, assets);
  const movement = createMovementSystem();
  const quests = createQuestSystem();
  const audio = createAudioEngine();

  let timePresetIndex = 0;
  let gameStarted = false;

  const hud = createHudController({
    onSelectRoute(idx) {
      quests.selectRoute(idx);
      audio.playEffect('shard');
    },
  });

  const maps = createMapSystem(assets.atlasChart, {
    onSetWaypoint(wx, wz, label, matchedLm) {
      quests.setCustomWaypoint(wx, wz, label, matchedLm);
      audio.playEffect('cairn');
    },
  });

  const input = createInputController(canvas, {
    onSelectRoute(idx) {
      if (!gameStarted) return;
      quests.selectRoute(idx);
      audio.playEffect('shard');
    },
    onToggleAtlas() {
      if (!gameStarted) return;
      maps.toggleAtlas();
    },
    onCycleTime() {
      if (!gameStarted) return;
      timePresetIndex = (timePresetIndex + 1) % TIME_PRESETS.length;
      hud.showNotification(
        `✦ ${TIME_PRESETS[timePresetIndex].name.toUpperCase()}`,
        'SUNLIGHT & LAGOON REFLECTIONS SHIFTED ACROSS THE REACH',
        2.6
      );
    },
  });

  startBtn.addEventListener('click', () => {
    if (gameStarted) return;
    gameStarted = true;
    titleOverlay.classList.add('hidden');
    hud.showHud(true);
    audio.init();
    hud.showNotification(
      '✦ EXPEDITION BEGUN AT LANTERN HARBOR',
      'WALK THE CAUSEWAY [1], SAIL THE WINDSKIFF [2], OR RIDE CANYON THERMALS [3]',
      4.2
    );
  });

  window.addEventListener('resize', () => renderer.resize());

  const viewParam = new URLSearchParams(window.location.search).get('view');
  if (viewParam) {
    gameStarted = true;
    titleOverlay.classList.add('hidden');
    hud.showHud(true);
    applyShowcaseState(viewParam);
  }

  function applyShowcaseState(mode) {
    const { player, skiff, trail } = movement;
    if (mode === 'vista') {
      // Shot 1 (Cover): On foot at Lantern Harbor cobblestone overlook facing Great Sundial Spire & Windmills
      player.x = -205;
      player.z = 182;
      player.speed = 14;
      player.mounted = false;
      player.gliding = false;
      quests.selectRoute(1);
      quests.setCustomWaypoint(-340, -75, 'Saltglass Windmill Ridge', LANDMARKS[2]);
      timePresetIndex = 0;
    } else if (mode === 'skiff') {
      // Shot 2 (Vehicle): Sailing Sun-Compass Windskiff across Coral Shoals toward Cedarwatch Lighthouse
      quests.relays[0].aligned = true;
      quests.relays[1].aligned = true;
      quests.state.alignedRelays = 2;
      quests.state.collectedShards = 9;
      quests.state.discoveredCairns = 3;
      player.mounted = true;
      player.gliding = false;
      player.x = 205;
      player.z = 185;
      player.speed = 39;
      skiff.x = 205;
      skiff.z = 185;
      skiff.speed = 39;
      skiff.windBoost = true;
      quests.selectRoute(2);
      quests.setCustomWaypoint(295, 145, 'Cedarwatch Lighthouse', LANDMARKS[5]);
      quests.state.log = [
        { title: 'Sun-Compass Skiff', sub: 'riding 14 kt tailwind across coral reef', tag: 'sailing' },
        { title: 'Pine Observatory', sub: 'second solar beam linked to the Spire', tag: '2 of 5' },
        { title: 'Cedarwatch Reef', sub: 'reach the striped lighthouse pier ahead', tag: '145m' },
      ];
      timePresetIndex = 0;
    } else if (mode === 'glider') {
      // Shot 3 (Aerial): Soaring on Gull-Wing Wind-Glider over Amber Canyon 7-Arch Roman Viaduct & Relay Shrine
      quests.relays[0].aligned = true;
      quests.relays[1].aligned = true;
      quests.relays[2].aligned = true;
      quests.state.alignedRelays = 3;
      quests.state.collectedShards = 16;
      quests.state.discoveredCairns = 5;
      player.mounted = false;
      player.grounded = false;
      player.gliding = true;
      player.inThermal = true;
      player.x = 228;
      player.z = -142;
      player.y = 48;
      player.speed = 42;
      quests.selectRoute(3);
      quests.setCustomWaypoint(295, 145, 'Cedarwatch Lighthouse', LANDMARKS[5]);
      quests.state.log = [
        { title: 'Amber Viaduct Lit', sub: 'seven Roman arches carry the third beam', tag: '+relay' },
        { title: 'Gull-Wing Glider', sub: 'climbing golden gorge thermal updraft', tag: 'soaring' },
        { title: 'Expedition Task', sub: '2 coastal relays remain along the south sea', tag: '3 of 5' },
      ];
      hud.showNotification(
        '✦ AMBER CANYON RELAY ALIGNED',
        'SEVEN ARCHES LINKED · 3 OF 5 SUN-RELAYS SHINE INTO THE GREAT SPIRE',
        99
      );
      timePresetIndex = 2; // Amber Twilight
    } else if (mode === 'atlas') {
      // Shot 4 (World Chart): Full-screen Illustrated Archipelago Atlas showing 3 aligned beams & plotted sea route
      quests.relays[0].aligned = true;
      quests.relays[1].aligned = true;
      quests.relays[2].aligned = true;
      quests.state.alignedRelays = 3;
      quests.state.collectedShards = 14;
      quests.state.discoveredCairns = 4;
      player.x = -35;
      player.z = 15;
      skiff.x = 95;
      skiff.z = 165;
      trail.length = 0;
      [
        [-245, 225], [-160, 140], [-55, 25], [-185, -55], [-340, -75],
        [-260, -195], [-185, -310], [-75, -145], [85, -85], [275, -165],
        [115, -55], [-35, 15],
      ].forEach(([tx, tz]) => trail.push({ x: tx, z: tz }));
      quests.selectRoute(2);
      quests.setCustomWaypoint(295, 145, 'Cedarwatch Lighthouse', LANDMARKS[5]);
      maps.setAtlasOpen(true);
      timePresetIndex = 0;
    }
  }

  let lastTime = performance.now();
  let elapsed = 3.6;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    elapsed += dt;

    const windAngle = Math.PI * 0.24 + Math.sin(elapsed * 0.05) * 0.25;
    const wind = {
      x: Math.cos(windAngle),
      z: -Math.sin(windAngle),
      knots: 14,
      cardinal: 'NE',
    };

    const inp = input.sampleFrame();

    if (gameStarted && !maps.isAtlasOpen() && !viewParam) {
      if (inp.summonPressed && movement.summonSkiff()) {
        audio.playEffect('mount');
        hud.showNotification('✦ WINDSKIFF SUMMONED', 'PRESS [E] TO BOARD YOUR SUN-COMPASS TRIMARAN', 2.4);
      }

      const interaction = quests.findNearbyInteraction(movement.player, movement.isNearSkiff(42));
      if (inp.interactPressed && interaction) {
        if (interaction.type === 'skiff') {
          const res = movement.toggleMount();
          if (res === 'mounted' || res === 'dismounted') audio.playEffect('mount');
        } else {
          quests.triggerInteraction(interaction, {
            onNotify: (h, d) => hud.showNotification(h, d),
            onChime: (k) => audio.playEffect(k),
          });
        }
      }

      const { jumped } = movement.update(dt, inp, wind, quests.state.collectedShards);
      if (jumped) audio.playEffect('jump');

      quests.update(movement.player, wind, {
        onNotify: (h, d) => hud.showNotification(h, d),
        onChime: (k) => audio.playEffect(k),
      });
      audio.update(dt, movement.player);
    } else {
      quests.update(movement.player, wind, {});
    }

    const postInteract = viewParam
      ? null
      : quests.findNearbyInteraction(movement.player, movement.isNearSkiff(42));

    hud.update(
      dt,
      movement.player,
      movement.skiff,
      quests.state,
      quests.relays,
      postInteract,
      wind,
      TIME_PRESETS[timePresetIndex].name
    );

    maps.update(elapsed, movement.player, movement.skiff, quests.relays, movement.trail, quests.state);

    renderer.render(dt, elapsed, {
      player: movement.player,
      skiff: movement.skiff,
      relays: quests.relays,
      activeRoute: quests.state.activeRoute,
      activeTarget: quests.state.activeTarget,
      timePresetIndex,
      lookPan: inp.lookPan,
      viewOverride: viewParam,
    });

    input.clearTransient();
  }

  requestAnimationFrame(frame);
}

bootstrapSundialReach();
