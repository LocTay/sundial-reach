// Sundial Reach v2 — Main game bootstrap, HDR bloom post-processing, PBR procedural textures, wildlife, and loop.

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
import { createPostProcessor } from './postfx.js';
import { createQuestSystem } from './quests.js';
import { createSkyAndAtmosphere } from './sky.js';
import { buildTerrainMesh, sampleTerrainHeight } from './terrain.js';
import { createProceduralTextures } from './textures.js';
import { createWildlifeAndTraffic } from './wildlife.js';

function bootstrapSundialReach() {
  const canvas = document.getElementById('game-canvas');
  const titleOverlay = document.getElementById('title-overlay');
  const startBtn = document.getElementById('start-btn');

  // WebGL Renderer feeding our custom MSAA + Golden Bloom + ACES Post-Processing pipeline
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

  const scene = new THREE.Scene();
  const textures = createProceduralTextures(renderer);
  scene.environment = textures.envMap;
  scene.environmentIntensity = 0.72;

  const postfx = createPostProcessor(renderer);

  // Build world modules with procedural PBR textures
  const sky = createSkyAndAtmosphere(scene);
  const terrainMesh = buildTerrainMesh(textures);
  scene.add(terrainMesh);

  const ocean = createOceanSystem();
  scene.add(ocean.mesh);

  const landmarkRig = buildAllLandmarks(scene, textures);
  const floraRig = buildWorldPropsAndFlora(scene, textures);
  const wildlife = createWildlifeAndTraffic(scene, textures);

  const avatar = createCartographerMesh(textures);
  const skiffMesh = createWindskiffMesh(textures);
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

  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h);
    postfx.resize();
    camRig.camera.aspect = w / h;
    camRig.camera.updateProjectionMatrix();
  });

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
      // Hero cover shot: Cartographer on right cobble shoulder, Sun-Emblem Windskiff clearly separated in turquoise cove on left,
      // lit stone causeway leading straight up to the razor-sharp Great Sundial Spire + 3 rotating brass rings + Observatory!
      player.x = -153;
      player.z = 152;
      player.y = sampleTerrainHeight(player.x, player.z);
      player.yaw = Math.PI * 0.76;
      skiff.x = -149;
      skiff.z = 136;
      skiff.y = Math.max(WORLD_CONFIG.skiffWaterHover, sampleTerrainHeight(skiff.x, skiff.z) + 0.55);
      skiff.yaw = Math.PI * 0.62;
      camRig.setAngles(-Math.PI * 0.24, 0.05, 14.5, 2.45);
      sky.setTimePreset(0);
    } else if (mode === 'skiff') {
      // High-speed trimaran Windskiff banking through turquoise coral shoals toward Cedarwatch Lighthouse & craggy sea-arch
      landmarkRig.relays[0].aligned = true;
      quests.state.alignedRelays = 1;
      quests.state.collectedShards = 7;
      quests.state.discoveredCairns = 2;
      player.mounted = true;
      skiff.x = 76;
      skiff.z = 186;
      skiff.y = WORLD_CONFIG.skiffWaterHover;
      skiff.yaw = Math.PI * 0.45;
      skiff.vx = Math.sin(skiff.yaw) * 38;
      skiff.vz = Math.cos(skiff.yaw) * 38;
      skiff.speed = 38;
      skiff.onWater = true;
      skiff.windBoost = true;
      skiff.steerVisual = -0.25;
      player.x = skiff.x - Math.sin(skiff.yaw) * 0.45;
      player.y = skiff.y + 0.85;
      player.z = skiff.z - Math.cos(skiff.yaw) * 0.45;
      player.yaw = skiff.yaw;
      player.speed = 38;
      camRig.setAngles(skiff.yaw + Math.PI - 0.22, 0.09, 17.5, 2.05);
      sky.setTimePreset(0);
    } else if (mode === 'glider') {
      // Soaring NE (yaw = 2.52 rad in +Z-south coords!) on gull-wing Wind-Glider looking STRAIGHT THROUGH all 7 open Roman arches
      // of Amber Canyon Viaduct spanning the carved turquoise canyon gorge!
      landmarkRig.relays[0].aligned = true;
      landmarkRig.relays[1].aligned = true;
      landmarkRig.relays[2].aligned = true;
      quests.state.alignedRelays = 3;
      quests.state.collectedShards = 14;
      quests.state.discoveredCairns = 4;
      player.mounted = false;
      player.grounded = false;
      player.gliding = true;
      player.inThermal = true;
      player.x = 184;
      player.z = -86;
      player.y = 44;
      player.yaw = 2.52;
      player.speed = 27;
      camRig.setAngles(player.yaw - Math.PI + 0.06, 0.11, 14.2, 1.55);
      sky.setTimePreset(2); // Amber Sunset
    } else if (mode === 'atlas') {
      // Hillshaded Nautical & Topographic World Atlas with ley-lines, charted red trail & custom golden route
      landmarkRig.relays[0].aligned = true;
      landmarkRig.relays[1].aligned = true;
      quests.state.alignedRelays = 2;
      quests.state.collectedShards = 11;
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
      quests.setCustomWaypoint(204, -135, LANDMARKS[4].name);
      camRig.setAngles(-Math.PI * 0.22, 0.18, 16, 1.9);
      maps.setAtlasOpen(true);
      sky.setTimePreset(0);
    }
  }

  let lastTime = performance.now();
  let elapsed = 3.2;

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
      const titleAngle = elapsed * 0.08;
      camRig.camera.position.set(Math.cos(titleAngle) * 235, 76, Math.sin(titleAngle) * 235);
      camRig.camera.lookAt(0, 26, 0);
    }

    movement.applyMeshTransforms(avatar, skiffMesh, elapsed);
    sky.update(dt, elapsed, movement.player);
    ocean.update(dt, elapsed, sky.sunDir, sky.getPreset());
    landmarkRig.update(dt, elapsed, quests.state.alignedRelays);
    floraRig.update(dt, elapsed);
    wildlife.update(dt, elapsed, movement.player);

    postfx.render(scene, camRig.camera);
    input.clearTransient();
  }

  requestAnimationFrame(frame);
}

bootstrapSundialReach();
