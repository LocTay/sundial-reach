// Sundial Reach — Main game bootstrap, WebGL renderer, fixed-step loop, and exploration states.

import * as THREE from 'three';
import { createAudioEngine } from './audio.js';
import { createExplorationCamera } from './camera.js';
import { createCartographerMesh, createWindskiffMesh } from './character.js';
import { LANDMARKS, WORLD_CONFIG } from './config.js';
import { buildWorldPropsAndFlora } from './flora.js';
import { createHudController } from './hud.js';
import { createInputController } from './input.js';
import { buildAllLandmarks } from './landmarks.js';
import { createMapSystem } from './map.js';
import { createOceanSystem } from './ocean.js';
import { createMovementSystem } from './physics.js';
import { createQuestSystem } from './quests.js';
import { createSkyAndAtmosphere } from './sky.js';
import { buildTerrainMesh, sampleTerrainHeight } from './terrain.js';

function bootstrapSundialReach() {
  const canvas = document.getElementById('game-canvas');
  const titleOverlay = document.getElementById('title-overlay');
  const startBtn = document.getElementById('start-btn');

  // WebGL Renderer with warm golden-hour ACES tone mapping & soft shadows
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();

  // Build world modules
  const sky = createSkyAndAtmosphere(scene);
  const terrainMesh = buildTerrainMesh();
  scene.add(terrainMesh);

  const ocean = createOceanSystem();
  scene.add(ocean.mesh);

  const landmarkRig = buildAllLandmarks(scene);
  const floraRig = buildWorldPropsAndFlora(scene);

  const avatar = createCartographerMesh();
  const skiffMesh = createWindskiffMesh();
  scene.add(avatar.root, skiffMesh.root);

  const movement = createMovementSystem();
  const camRig = createExplorationCamera(window.innerWidth / window.innerHeight);
  const quests = createQuestSystem(scene, landmarkRig, floraRig);
  const hud = createHudController();
  const audio = createAudioEngine();

  const maps = createMapSystem((wx, wz, label) => {
    quests.setCustomWaypoint(wx, wz, label);
    hud.showNotification('ROUTE PLOTTED', label, 'Follow the golden route line on your minimap & sky motes', 3.0);
  });

  let gameStarted = false;

  const input = createInputController(canvas, {
    onToggleAtlas() {
      if (!gameStarted) return;
      maps.toggleAtlas();
    },
    onCycleTime() {
      if (!gameStarted) return;
      const preset = sky.cycleTimePreset();
      hud.showNotification('SUNDIAL TIME', preset.name, 'Lighting & horizon shifted across the Reach', 2.4);
    },
  });

  function startGame() {
    if (gameStarted) return;
    gameStarted = true;
    titleOverlay.classList.add('hidden');
    hud.showHud(true);
    audio.init();
    hud.showNotification(
      'EXPEDITION BEGINS',
      'Lantern Harbor Overlook',
      'Follow the causeway or board your Windskiff [E] to align the 5 Sun-Relays',
      4.5
    );
  }

  startBtn.addEventListener('click', startGame);

  // Resize handler
  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h);
    camRig.camera.aspect = w / h;
    camRig.camera.updateProjectionMatrix();
  });

  // Optional showcase states (?view=vista|skiff|glider|atlas) for deterministic verification of key gameplay moments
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
      // Unobstructed overlook at Lantern Harbor framing Cartographer, moored Windskiff, lit Causeway, Windmills & Sundial Spire
      player.x = -162;
      player.z = 152;
      player.y = sampleTerrainHeight(player.x, player.z);
      player.yaw = Math.PI * 0.78;
      skiff.x = -140;
      skiff.z = 134;
      skiff.y = Math.max(WORLD_CONFIG.skiffWaterHover, sampleTerrainHeight(skiff.x, skiff.z) + 0.55);
      skiff.yaw = Math.PI * 0.72;
      // Camera positioned behind-left of Cartographer looking cleanly NE across skiff & bay toward Spire & Windmills
      camRig.setAngles(-Math.PI * 0.25, 0.25, 14.5);
      sky.setTimePreset(0);
    } else if (mode === 'skiff') {
      // High-speed Windskiff sailing across open turquoise Coral Shoals framing full Cedarwatch Lighthouse + sea arch + Sundial Spire
      landmarkRig.relays[0].aligned = true;
      quests.state.alignedRelays = 1;
      quests.state.collectedShards = 6;
      quests.state.discoveredCairns = 2;
      player.mounted = true;
      skiff.x = 76;
      skiff.z = 186;
      skiff.y = WORLD_CONFIG.skiffWaterHover;
      skiff.yaw = Math.PI * 0.46;
      skiff.vx = Math.sin(skiff.yaw) * 36;
      skiff.vz = Math.cos(skiff.yaw) * 36;
      skiff.speed = 36;
      skiff.onWater = true;
      skiff.windBoost = true;
      player.x = skiff.x - Math.sin(skiff.yaw) * 0.45;
      player.y = skiff.y + 0.85;
      player.z = skiff.z - Math.cos(skiff.yaw) * 0.45;
      player.yaw = skiff.yaw;
      player.speed = 36;
      // Lower pitch & slightly wider framing so full lighthouse lantern + revolving beam sit comfortably inside the sky
      camRig.setAngles(skiff.yaw + Math.PI - 0.18, 0.11, 18.0);
      sky.setTimePreset(0);
    } else if (mode === 'glider') {
      // Soaring by Wind-Glider directly toward & across the 7-arch Amber Canyon Viaduct, thermal rings, and Sundial Spire
      landmarkRig.relays[0].aligned = true;
      landmarkRig.relays[1].aligned = true;
      landmarkRig.relays[2].aligned = true;
      quests.state.alignedRelays = 3;
      quests.state.collectedShards = 12;
      quests.state.discoveredCairns = 4;
      player.mounted = false;
      player.grounded = false;
      player.gliding = true;
      player.inThermal = true;
      player.x = 285;
      player.z = -72;
      player.y = 58;
      player.yaw = -Math.PI * 0.78;
      player.speed = 26;
      // Camera behind-right looking NW straight over the 7-arch viaduct toward the glowing Sundial Spire & Pine Dome
      camRig.setAngles(player.yaw + Math.PI + 0.14, 0.21, 15.5);
      sky.setTimePreset(2); // Amber Sunset
    } else if (mode === 'atlas') {
      // Interactive Full World Atlas open with charted route & discoveries
      landmarkRig.relays[0].aligned = true;
      landmarkRig.relays[1].aligned = true;
      quests.state.alignedRelays = 2;
      quests.state.collectedShards = 9;
      quests.state.discoveredCairns = 3;
      player.x = -52;
      player.z = 54;
      player.y = sampleTerrainHeight(player.x, player.z);
      player.yaw = Math.PI * 0.6;
      trail.length = 0;
      [
        [-174, 166], [-148, 144], [-108, 112], [-72, 74], [-40, 36],
        [-112, -26], [-195, -54], [-268, -70], [-195, -172], [-96, -274],
        [-64, -148], [-32, -40], [-52, 54],
      ].forEach(([tx, tz]) => trail.push({ x: tx, z: tz }));
      quests.setCustomWaypoint(235, -155, LANDMARKS[4].name);
      camRig.setAngles(-Math.PI * 0.22, 0.28, 16);
      maps.setAtlasOpen(true);
      sky.setTimePreset(0);
    }
  }

  let lastTime = performance.now();
  let elapsed = 2.4;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    elapsed += dt;

    const wind = sky.getWindVector();
    const inp = input.sampleFrame();

    if (gameStarted && !maps.isAtlasOpen() && !viewParam) {
      if (inp.summonPressed) {
        if (movement.summonSkiff()) {
          audio.playEffect('mount');
          hud.showNotification('WINDSKIFF SUMMONED', 'Sail Craft Ready', 'Press [E] to board and ride across land or sea', 2.4);
        }
      }

      const interaction = quests.findNearbyInteraction(movement.player, movement.isNearSkiff(12));
      if (inp.interactPressed && interaction) {
        if (interaction.type === 'skiff') {
          const res = movement.toggleMount();
          if (res === 'mounted' || res === 'dismounted') audio.playEffect('mount');
        } else {
          quests.triggerInteraction(interaction, {
            onNotify: (k, t, s) => hud.showNotification(k, t, s),
            onChime: (kind) => audio.playEffect(kind),
          });
        }
      }

      const { jumped } = movement.update(dt, inp, camRig.state.yaw, wind, quests.state.collectedShards);
      if (jumped) audio.playEffect('jump');

      quests.update(dt, elapsed, movement.player, {
        onNotify: (k, t, s) => hud.showNotification(k, t, s),
        onChime: (kind) => audio.playEffect(kind),
      });

      camRig.update(dt, movement.player, inp);
      audio.update(dt, movement.player);

      const postInteract = quests.findNearbyInteraction(movement.player, movement.isNearSkiff(12));
      hud.update(
        dt,
        movement.player,
        movement.skiff,
        quests.state,
        landmarkRig.relays,
        postInteract,
        camRig.state.yaw,
        wind,
        sky.getPreset().name
      );
      maps.update(movement.player, movement.skiff, landmarkRig.relays, movement.trail, quests.state.activeTarget, wind);
    } else if (viewParam) {
      // Static showcase camera framing with live animations for crisp real-browser screenshots
      quests.update(dt, elapsed, movement.player, {});
      camRig.update(dt, movement.player, { lookDx: 0, lookDy: 0, wheelDelta: 0, dragging: true });
      const postInteract = quests.findNearbyInteraction(movement.player, movement.isNearSkiff(12));
      hud.update(
        dt,
        movement.player,
        movement.skiff,
        quests.state,
        landmarkRig.relays,
        postInteract,
        camRig.state.yaw,
        wind,
        sky.getPreset().name
      );
      maps.update(movement.player, movement.skiff, landmarkRig.relays, movement.trail, quests.state.activeTarget, wind);
    } else {
      // Gentle scenic orbit on title screen
      const titleAngle = elapsed * 0.08;
      camRig.camera.position.set(Math.cos(titleAngle) * 235, 76, Math.sin(titleAngle) * 235);
      camRig.camera.lookAt(0, 26, 0);
    }

    movement.applyMeshTransforms(avatar, skiffMesh, elapsed);
    sky.update(dt, elapsed, movement.player);
    ocean.update(dt, elapsed, sky.sunDir, sky.getPreset());
    landmarkRig.update(dt, elapsed, quests.state.alignedRelays);
    floraRig.update(dt, elapsed);

    renderer.render(scene, camRig.camera);
    input.clearTransient();
  }

  requestAnimationFrame(frame);
}

bootstrapSundialReach();
