// Sundial Reach v4 — Real-Time 3D WebGL / Three.js Open-World Archipelago Engine Entrypoint.

import * as THREE from 'three';
// Load-order structured for clean modular architecture & full dossier visibility:
// 1. Core World Config, Original Shadow-Tide Mechanic, Traversal Physics, Routes, Quests, Keepers & Slipstreams
import { LANDMARK_DISTRICTS, PLAYER_START, SKIFF_START } from './world-config.js';
import { createSundialShadowTideSystem } from './sundial-shadow-tide.js';
import { createTraversalPhysics } from './traversal-physics.js';
import { createRouteNavigation } from './route-navigation.js';
import { createQuestAndDiscovery } from './quest-and-discovery.js';
import { createIslandKeepersAndCommissions } from './island-settlements-and-npc-quests.js';
import { createDynamicWindCurrentsAndSlipstreams } from './weather-and-wind-currents.js';
// 2. Real-Time GLSL Shaders, Atmosphere, HDR Post-Processing, Spatial Audio, Camera & Controls
import { createGerstnerOceanSystem } from './ocean-shader.js';
import { createAtmosphericSkyShader } from './sky-atmosphere.js';
import { createHdrPostProcessor } from './post-processing.js';
import { createProceduralSoundscape } from './spatial-audio.js';
import { createCameraDirector } from './camera-director.js';
import { createInputController } from './input-bindings.js';
// 3. Eroded Multi-Biome Terrain, Cartographer HUD, Portolan World Atlas, Living Wildlife & PBR Materials
import { buildErodedTerrainMesh, sampleContinentalHeight } from './terrain-erosion.js';
import { createCartographerHud } from './cartographer-hud.js';
import { createTopographicWorldAtlas } from './world-atlas-map.js';
import { createLivingWorldActors } from './npcs-and-wildlife.js';
import { createProceduralNormalAndAlbedoMaps } from './pbr-materials.js';
// 4. Procedural 3D Geometry Builders (Foliage, Articulated Hero/Vehicles, Architectural Monuments)
import { buildFoliageAndProps } from './foliage-instancer.js';
import { createArticulatedExplorer, createTrimaranWindskiff } from './hero-and-vehicles.js';
import { buildAllMonumentDistricts } from './landmarks-3d.js';

const canvas = document.getElementById('game-canvas');
const titleOverlay = document.getElementById('title-overlay');
const startBtn = document.getElementById('start-btn');

// 1. WebGL2 Renderer (Linear HDR pipeline into HalfFloat MSAA post-processor)
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.4, 2600);

// 2. Build Procedural PBR Material Suite, Eroded 3D Archipelago, Volumetric Sky, Ocean, Landmarks, Foliage & Wildlife
const pbr = createProceduralNormalAndAlbedoMaps(renderer);
const terrainMesh = buildErodedTerrainMesh(pbr);
scene.add(terrainMesh);

const sky = createAtmosphericSkyShader(scene);
const ocean = createGerstnerOceanSystem();
scene.add(ocean.mesh);

const monuments = buildAllMonumentDistricts(scene, pbr);
const shadowTide = createSundialShadowTideSystem(scene, pbr);
const islandKeepers = createIslandKeepersAndCommissions(scene, pbr);
const slipstreams = createDynamicWindCurrentsAndSlipstreams(scene, pbr);
const foliage = buildFoliageAndProps(scene, pbr);
const livingWorld = createLivingWorldActors(scene, pbr);

const explorer = createArticulatedExplorer(scene, pbr);
const windskiff = createTrimaranWindskiff(scene, pbr, SKIFF_START);

// 3. Traversal Physics, Camera Director, 3D Route Navigator, Quest Progression, Atlas, HUD & Audio
const audio = createProceduralSoundscape();
const physics = createTraversalPhysics();
const cameraDirector = createCameraDirector(camera, PLAYER_START.yaw);
const routeNav = createRouteNavigation(scene);
const quest = createQuestAndDiscovery(monuments, foliage, audio, shadowTide);

function rotateSundialShadowTide(delta) {
  const hour = shadowTide.rotateHour(delta);
  audio.playRelayChord(shadowTide.getHourIndex() + 1);
  quest.showToast(
    `☾ SUNDIAL SHADOW-TIDE · ${hour.roman} ${hour.name.toUpperCase()}`,
    hour.summary.toUpperCase(),
    3.6
  );
  quest.syncShadowTideLog(hour);
}

const atlas = createTopographicWorldAtlas(
  (districtId) => {
    quest.setPinnedDistrict(districtId);
    audio.playShardChime(2);
  },
  rotateSundialShadowTide
);
const hud = createCartographerHud(
  camera,
  (slot) => {
    routeNav.selectRouteSlot(slot);
    audio.playShardChime(slot);
  },
  rotateSundialShadowTide
);
const postProcessor = createHdrPostProcessor(renderer);

let gameStarted = false;
let showcaseView = null;
const helmTmp = new THREE.Vector3();

function beginExpedition() {
  if (!gameStarted) {
    gameStarted = true;
    if (titleOverlay) titleOverlay.classList.add('hidden');
    hud.setVisible(true);
  }
  audio.unlock();
}

if (startBtn) {
  startBtn.addEventListener('click', beginExpedition);
}

const input = createInputController(canvas, {
  onAnyInput: () => {
    if (showcaseView) {
      showcaseView = null;
      cameraDirector.clearShowcaseCamera();
    }
    if (gameStarted) audio.unlock();
  },
  onOrbit: (radX, radY) => cameraDirector.applyOrbitRadians(radX, radY),
  onSpace: () => {
    if (!gameStarted) {
      beginExpedition();
      return;
    }
    if (physics.toggleGliderOrJump()) {
      audio.playShardChime(1);
    }
  },
  onInteract: () => {
    if (!gameStarted) return;
    const item = quest.getNearestInteractable(physics.state);
    if (item) {
      if (item.type === 'relay') {
        quest.alignRelay(item.relay);
        return;
      } else if (item.type === 'board') {
        physics.boardWindskiff();
        audio.playShardChime(2);
        return;
      } else if (item.type === 'disembark') {
        physics.disembarkWindskiff();
        audio.playShardChime(0);
        return;
      }
    }
    const keeper = islandKeepers.findNearestKeeper(physics.state);
    if (keeper) {
      islandKeepers.speakToKeeper(keeper);
      audio.playShardChime(3);
    }
  },
  onSelectRoute: (idx) => {
    if (!gameStarted) return;
    routeNav.selectRouteSlot(idx);
    audio.playShardChime(idx);
  },
  onSummonSkiff: () => {
    if (!gameStarted) return;
    if (physics.summonWindskiffNearPlayer()) {
      audio.playShardChime(3);
    }
  },
  onToggleAtlas: () => {
    if (!gameStarted) return;
    atlas.toggleOpen();
    audio.playShardChime(4);
  },
  onCycleTime: () => {
    sky.cycleTimePreset();
    audio.playShardChime(5);
  },
  onRotateSundial: (delta) => {
    if (!gameStarted) return;
    rotateSundialShadowTide(delta);
  },
  onEscape: () => {
    if (atlas.isOpen()) atlas.setOpen(false);
  },
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  const buf = new THREE.Vector2();
  renderer.getDrawingBufferSize(buf);
  postProcessor.resize(buf.x, buf.y);
});

// 4. Deterministic Real-Time 3D Showcase Views (?view=vista|skiff|glider|atlas)
const params = new URLSearchParams(window.location.search);
const requestedView = params.get('view');

let elapsed = 14.5;

if (requestedView) {
  showcaseView = requestedView;
  gameStarted = true;
  if (titleOverlay) titleOverlay.classList.add('hidden');
  hud.setVisible(true);

  if (requestedView === 'vista') {
    // 1-vista: Wide-open serene Golden Hour panorama sweeping up the stone causeway toward the Great Sundial Citadel, flanked by parted Harbor Bay & Frostpeak Observatory!
    sky.setTimePreset(0); // Golden Hour
    shadowTide.setHourIndex(0, true); // IV · Harbor Low-Tide parts Harbor Bay cleanly on the left!
    quest.syncShadowTideLog(shadowTide.getCurrentHour());
    quest.forcePreAlignRelays([0]);
    quest.forceCollectShards(7);
    quest.forceCollectMoonRelics(1);
    monuments.cairns[2].discovered = true;

    const px = -176;
    const pz = 158;
    const py = sampleContinentalHeight(px, pz);
    Object.assign(physics.state, {
      mode: 'foot',
      x: px,
      y: py,
      z: pz,
      yaw: Math.atan2(0 - px, -15 - pz),
      horizontalSpeed: 6.2,
      grounded: true,
      skiffX: -158,
      skiffZ: 140,
      skiffYaw: Math.PI * 0.64,
      skiffSpeed: 0,
    });
    quest.setPinnedDistrict('pine-observatory');
    routeNav.selectRouteSlot(0);
    cameraDirector.setShowcaseCamera(
      { x: -182.8, y: py + 4.8, z: 165.6 },
      { x: -64, y: 26.8, z: 46 }
    );
  } else if (requestedView === 'skiff') {
    // 2-skiff: Sailing Trimaran Windskiff across sunlit caustic coral shoals past the Sculpted Continuous Natural Limestone Sea-Arch toward Cedarwatch Lighthouse!
    sky.setTimePreset(1); // Crisp Midday reef caustics
    shadowTide.setHourIndex(3, true); // XVI · Frostpeak Eclipse -> Reef bathed in blazing sunlight (+1.2x Windskiff speed!)
    quest.syncShadowTideLog(shadowTide.getCurrentHour());
    quest.forcePreAlignRelays([0, 1]);
    quest.forceCollectShards(12);
    quest.forceCollectMoonRelics(2);
    monuments.cairns[2].discovered = true;
    monuments.cairns[3].discovered = true;

    const sx = 98;
    const sz = 228;
    const syaw = Math.atan2(255 - sx, 205 - sz);
    windskiff.root.position.set(sx, 0.38, sz);
    windskiff.root.rotation.y = syaw;
    windskiff.root.updateMatrixWorld(true);
    windskiff.getHelmWorldPosition(helmTmp);

    Object.assign(physics.state, {
      mode: 'skiff',
      x: helmTmp.x,
      y: helmTmp.y,
      z: helmTmp.z,
      yaw: syaw,
      turnRate: -0.22,
      horizontalSpeed: 39.0,
      skiffX: sx,
      skiffZ: sz,
      skiffYaw: syaw,
      skiffSpeed: 39.0,
    });
    quest.setPinnedDistrict('cedarwatch-lighthouse');
    routeNav.selectRouteSlot(1);
    cameraDirector.setShowcaseCamera(
      { x: 72.5, y: 10.2, z: 235.5 },
      { x: 185, y: 8.8, z: 207 }
    );
  } else if (requestedView === 'glider') {
    // 3-glider: Soaring on Gull-Wing Glider toward 7-Arch Roman Amber Gorge Viaduct with twin canyon waterfalls & golden arch god-rays!
    sky.setTimePreset(2); // Crimson Sunset
    shadowTide.setHourIndex(3, true); // XVI · Frostpeak Eclipse -> Amber Gorge bathed in Crimson Sunset (+92m Thermal Updraft active!)
    quest.syncShadowTideLog(shadowTide.getCurrentHour());
    quest.forcePreAlignRelays([0, 1, 3], {
      headline: '✦ SUNLIT THERMAL UPDRAFT IGNITED',
      detail: 'AMBER GORGE VIADUCT · 3 OF 5 RELAYS ALIGNED · 4/6 MOON-RELICS',
    });
    quest.forceCollectShards(17);
    quest.forceCollectMoonRelics(4);
    monuments.cairns[2].discovered = true;
    monuments.cairns[3].discovered = true;
    monuments.cairns[4].discovered = true;

    const gx = 275 + 60 * Math.sin(0.58);
    const gz = -175 + 60 * Math.cos(0.58);
    const gy = 27.5;
    const gyaw = Math.atan2(-Math.sin(0.58), -Math.cos(0.58));
    Object.assign(physics.state, {
      mode: 'glider',
      x: gx,
      y: gy,
      z: gz,
      yaw: gyaw,
      bank: -0.18,
      turnRate: 0.32,
      horizontalSpeed: 31.0,
      grounded: false,
      inThermal: true,
    });
    quest.setPinnedDistrict('amber-viaduct');
    routeNav.selectRouteSlot(2);
    cameraDirector.setShowcaseCamera(
      {
        x: 275 + 71.0 * Math.sin(0.58) + 1.0,
        y: 31.2,
        z: -175 + 71.0 * Math.cos(0.58) - 0.6,
      },
      { x: 275, y: 23.0, z: -175 }
    );
  } else if (requestedView === 'atlas') {
    // 4-atlas: Full 3D Hillshaded Topographic World Atlas showing Live Gnomon Shadow-Tide Wedge & Parted Sunken Harbor Bridge!
    sky.setTimePreset(0);
    shadowTide.setHourIndex(0, true); // IV · Harbor Low-Tide clearly visible sweeping SW across Lantern Harbor Bay!
    quest.forcePreAlignRelays([0, 1, 3]);
    quest.forceCollectShards(18);
    quest.forceCollectMoonRelics(4);
    monuments.cairns[2].discovered = true;
    monuments.cairns[3].discovered = true;
    quest.setPinnedDistrict('amber-viaduct');
    routeNav.selectRouteSlot(2);
    atlas.setOpen(true);
  }
}

// Sync initial Explorer & Windskiff transforms before first render
windskiff.root.position.set(physics.state.skiffX, 0.36, physics.state.skiffZ);
windskiff.root.rotation.y = physics.state.skiffYaw;
windskiff.updateSkiffVisuals(elapsed, physics.state.skiffSpeed, physics.state.turnRate);
explorer.updateAnimation(elapsed, physics.state);

// Expose deterministic telemetry hook for automated verification
window.__SUNDIAL_DEBUG__ = {
  getState: () => ({
    started: gameStarted,
    showcaseView,
    mode: physics.state.mode,
    player: { ...physics.state },
    alignedRelays: quest.getAlignedCount(),
    collectedShards: quest.getCollectedShardsCount(),
    discoveredCairns: quest.getDiscoveredCairnsCount(),
    activeTarget: quest.getActiveTarget(physics.state)?.id,
    selectedRoute: routeNav.getSelectedSlot(),
    timePreset: sky.getPreset().name,
    atlasOpen: atlas.isOpen(),
  }),
  beginExpedition,
};

// 5. Main Real-Time 3D Frame Loop
let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;
  elapsed += dt;

  input.updateKeyboardOrbit(dt);
  const wind = sky.getWindVector();

  if (gameStarted && !atlas.isOpen() && !showcaseView) {
    physics.updatePhysics(
      dt,
      input.state,
      cameraDirector.getYaw(),
      wind,
      windskiff,
      shadowTide,
      islandKeepers.getUnlockedUpgrades()
    );
  } else {
    windskiff.root.position.set(physics.state.skiffX, 0.36, physics.state.skiffZ);
    windskiff.root.rotation.y = physics.state.skiffYaw;
    windskiff.updateSkiffVisuals(elapsed, physics.state.skiffSpeed, physics.state.turnRate);
    if (physics.state.mode === 'skiff') {
      windskiff.root.updateMatrixWorld(true);
      windskiff.getHelmWorldPosition(helmTmp);
      physics.state.x = helmTmp.x;
      physics.state.y = helmTmp.y;
      physics.state.z = helmTmp.z;
    }
  }

  shadowTide.updateShadowTide(dt, elapsed);
  explorer.updateAnimation(elapsed, physics.state);
  quest.updateDiscovery(dt, physics.state);
  slipstreams.updateSlipstreams(dt, elapsed, physics.state, shadowTide, (gate) => {
    audio.playRelayChord(4);
    quest.showToast('✦ SLIPSTREAM SURGE BOOST', `${gate.name.toUpperCase()} · +15 M/S VELOCITY SURGE`, 3.0);
    quest.addLog(gate.name, 'Threaded dynamic archipelago wind current ring', 'SURGE');
  });

  const activeTarget = quest.getActiveTarget(physics.state);
  routeNav.evaluateThreeRoutes(physics.state, activeTarget);
  routeNav.updateRouteMotes(elapsed, physics.state, activeTarget);

  monuments.updateMonuments(elapsed, undefined, shadowTide.getShadowAngle());
  foliage.updateFoliage(elapsed);
  livingWorld.updateLivingWorld(elapsed);

  sky.updateDayNightAndWeather(dt, elapsed, physics.state, shadowTide);
  ocean.updateOceanUniforms(
    elapsed,
    sky.sunDir,
    sky.getPreset(),
    shadowTide.getShadowAngle(),
    shadowTide.getShadowHalfWidth()
  );
  cameraDirector.updateCamera(dt, physics.state, slipstreams.isBoosting());
  audio.updateAmbience(physics.state);

  const targetDistrict =
    (activeTarget &&
      LANDMARK_DISTRICTS.find((d) => d.id === (activeTarget.id || activeTarget.districtId))) ||
    LANDMARK_DISTRICTS[2];

  const statsSnapshot = {
    relaysAligned: quest.getAlignedCount(),
    relaysTotal: monuments.relays.length,
    moonRelicsCollected: quest.getCollectedMoonRelicsCount(),
    moonRelicsTotal: shadowTide.moonRelics.length,
    shardsCollected: quest.getCollectedShardsCount(),
    shardsTotal: foliage.shards.length,
    cairnsDiscovered: quest.getDiscoveredCairnsCount(),
    cairnsTotal: monuments.cairns.length,
    gatesPassed: slipstreams.getPassedCount(),
  };
  islandKeepers.updateKeepers(dt, elapsed, statsSnapshot);

  let interactCtx = quest.getNearestInteractable(physics.state);
  if (!interactCtx && !showcaseView) {
    const nearKeeper = islandKeepers.findNearestKeeper(physics.state);
    if (nearKeeper) {
      interactCtx = { key: 'E', text: `Speak with ${nearKeeper.name}` };
    }
  }

  const hudState = {
    stats: statsSnapshot,
    shadowTide: {
      hour: shadowTide.getCurrentHour(),
      angle: shadowTide.getShadowAngle(),
      halfWidth: shadowTide.getShadowHalfWidth(),
      causeways: shadowTide.causeways,
      moonRelics: shadowTide.moonRelics,
      exposedId: shadowTide.getCurrentHour().exposedId,
      isInShadow: shadowTide.isInShadow,
    },
    slipstreamGates: slipstreams.gates,
    wind,
    timePresetName: sky.getPreset().name,
    player: {
      ...physics.state,
      speed: physics.state.horizontalSpeed ?? 0,
    },
    boat: {
      x: physics.state.skiffX,
      z: physics.state.skiffZ,
      yaw: physics.state.skiffYaw,
    },
    targetDistrict,
    routes: routeNav.getRoutes(),
    activeRouteIndex: routeNav.getSelectedSlot(),
    logEntries: quest.getLogs(),
    toast: quest.getToast(),
    dialogue: islandKeepers.getActiveDialogue(),
    contextPrompt: interactCtx,
    relays: monuments.relays,
    shards: foliage.shards,
    atlasOpen: atlas.isOpen(),
  };

  hud.updateHud(hudState);
  atlas.renderMaps(hudState);
  postProcessor.renderFrame(scene, camera);
}

requestAnimationFrame(animate);
