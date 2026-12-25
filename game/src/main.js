// Sundial Reach v4 — Real-Time 3D WebGL / Three.js Open-World Archipelago Engine Entrypoint.

import * as THREE from 'three';
import { createCameraDirector } from './camera-director.js';
import { createCartographerHud } from './cartographer-hud.js';
import { buildFoliageAndProps } from './foliage-instancer.js';
import { createArticulatedExplorer, createTrimaranWindskiff } from './hero-and-vehicles.js';
import { createInputController } from './input-bindings.js';
import { buildAllMonumentDistricts } from './landmarks-3d.js';
import { createLivingWorldActors } from './npcs-and-wildlife.js';
import { createGerstnerOceanSystem } from './ocean-shader.js';
import { createProceduralNormalAndAlbedoMaps } from './pbr-materials.js';
import { createHdrPostProcessor } from './post-processing.js';
import { createQuestAndDiscovery } from './quest-and-discovery.js';
import { createRouteNavigation } from './route-navigation.js';
import { createAtmosphericSkyShader } from './sky-atmosphere.js';
import { createProceduralSoundscape } from './spatial-audio.js';
import { buildErodedTerrainMesh, sampleContinentalHeight } from './terrain-erosion.js';
import { createTraversalPhysics } from './traversal-physics.js';
import { createTopographicWorldAtlas } from './world-atlas-map.js';
import { LANDMARK_DISTRICTS, PLAYER_START, SKIFF_START } from './world-config.js';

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
const foliage = buildFoliageAndProps(scene, pbr);
const livingWorld = createLivingWorldActors(scene, pbr);

const explorer = createArticulatedExplorer(scene, pbr);
const windskiff = createTrimaranWindskiff(scene, pbr, SKIFF_START);

// 3. Traversal Physics, Camera Director, 3D Route Navigator, Quest Progression, Atlas, HUD & Audio
const audio = createProceduralSoundscape();
const physics = createTraversalPhysics();
const cameraDirector = createCameraDirector(camera, PLAYER_START.yaw);
const routeNav = createRouteNavigation(scene);
const quest = createQuestAndDiscovery(monuments, foliage, audio);
const atlas = createTopographicWorldAtlas((districtId) => {
  quest.setPinnedDistrict(districtId);
  audio.playShardChime(2);
});
const hud = createCartographerHud(camera, (slot) => {
  routeNav.selectRouteSlot(slot);
  audio.playShardChime(slot);
});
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
    if (!item) return;
    if (item.type === 'relay') {
      quest.alignRelay(item.relay);
    } else if (item.type === 'board') {
      physics.boardWindskiff();
      audio.playShardChime(2);
    } else if (item.type === 'disembark') {
      physics.disembarkWindskiff();
      audio.playShardChime(0);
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
    // 1-vista: Explorer on Lantern Harbor Promenade overlooking moored Trimaran Windskiff, lit Causeway & Great Sundial Citadel
    sky.setTimePreset(0); // Golden Hour
    quest.forcePreAlignRelays([0]);
    quest.forceCollectShards(7);
    monuments.cairns[2].discovered = true;

    const px = -190;
    const pz = 171;
    const py = sampleContinentalHeight(px, pz);
    Object.assign(physics.state, {
      mode: 'foot',
      x: px,
      y: py,
      z: pz,
      yaw: Math.atan2(0 - px, -15 - pz),
      horizontalSpeed: 5.5,
      grounded: true,
      skiffX: -164,
      skiffZ: 144,
      skiffYaw: Math.PI * 0.64,
      skiffSpeed: 0,
    });
    quest.setPinnedDistrict('pine-observatory');
    routeNav.selectRouteSlot(0);
    cameraDirector.setShowcaseCamera(
      { x: -198.4, y: py + 4.2, z: 178.4 },
      { x: -84, y: 30.0, z: 64 }
    );
  } else if (requestedView === 'skiff') {
    // 2-skiff: Sailing Trimaran Windskiff across caustic turquoise reef shoals past the Mossy Sea-Arch (134, 208) toward Cedarwatch Lighthouse (255, 205)!
    sky.setTimePreset(1); // Crisp Midday reef caustics
    quest.forcePreAlignRelays([0, 1]);
    quest.forceCollectShards(12);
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
      { x: 83.2, y: 7.4, z: 238.8 },
      { x: 204, y: 12.2, z: 206 }
    );
  } else if (requestedView === 'glider') {
    // 3-glider: Soaring on Gull-Wing Glider looking straight through all 7 open Roman arches of Amber Gorge Viaduct & turquoise canyon river!
    sky.setTimePreset(2); // Crimson Sunset
    quest.forcePreAlignRelays([0, 1, 3], {
      headline: '✦ THERMAL UPDRAFT CAUGHT',
      detail: 'SOARING TOWARD AMBER GORGE VIADUCT · 3 OF 5 RELAYS ALIGNED',
    });
    quest.forceCollectShards(17);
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
        x: 275 + 73.5 * Math.sin(0.58) + 1.2,
        y: 31.8,
        z: -175 + 73.5 * Math.cos(0.58) - 0.8,
      },
      { x: 275, y: 22.0, z: -175 }
    );
  } else if (requestedView === 'atlas') {
    // 4-atlas: Full 3D Hillshaded Topographic World Atlas open over sunlit archipelago
    sky.setTimePreset(0);
    quest.forcePreAlignRelays([0, 1, 3]);
    quest.forceCollectShards(18);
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
    physics.updatePhysics(dt, input.state, cameraDirector.getYaw(), wind, windskiff);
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

  explorer.updateAnimation(elapsed, physics.state);
  quest.updateDiscovery(dt, physics.state);

  const activeTarget = quest.getActiveTarget(physics.state);
  routeNav.evaluateThreeRoutes(physics.state, activeTarget);
  routeNav.updateRouteMotes(elapsed, physics.state, activeTarget);

  monuments.updateMonuments(elapsed);
  foliage.updateFoliage(elapsed);
  livingWorld.updateLivingWorld(elapsed);

  sky.updateDayNightAndWeather(dt, elapsed, physics.state);
  ocean.updateOceanUniforms(elapsed, sky.sunDir, sky.getPreset());
  cameraDirector.updateCamera(dt, physics.state);
  audio.updateAmbience(physics.state);

  const targetDistrict =
    (activeTarget &&
      LANDMARK_DISTRICTS.find((d) => d.id === (activeTarget.id || activeTarget.districtId))) ||
    LANDMARK_DISTRICTS[2];

  const hudState = {
    stats: {
      relaysAligned: quest.getAlignedCount(),
      relaysTotal: monuments.relays.length,
      shardsCollected: quest.getCollectedShardsCount(),
      shardsTotal: foliage.shards.length,
      cairnsDiscovered: quest.getDiscoveredCairnsCount(),
      cairnsTotal: monuments.cairns.length,
    },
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
    contextPrompt: quest.getNearestInteractable(physics.state),
    relays: monuments.relays,
    shards: foliage.shards,
    atlasOpen: atlas.isOpen(),
  };

  hud.updateHud(hudState);
  atlas.renderMaps(hudState);
  postProcessor.renderFrame(scene, camera);
}

requestAnimationFrame(animate);
