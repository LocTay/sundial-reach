// Tactical 3-Route Open-World Expedition Planner ([1] Stone Causeway, [2] Skiff Reef Channel, [3] Thermal Sky-Ridge)
// with real-time 3D glowing wayfinder wind-motes & ribbon inside the Three.js scene.

import * as THREE from 'three';
import { sampleContinentalHeight } from './terrain-erosion.js';
import { THERMAL_COLUMNS } from './world-config.js';

function polylineLength(pts) {
  let sum = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    sum += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][2] - pts[i][2]);
  }
  return Math.max(12, Math.round(sum));
}

export function createRouteNavigation(scene) {
  const visualGroup = new THREE.Group();
  visualGroup.name = 'TacticalRouteMotes3D';

  const moteCount = 26;
  const motes = [];
  const moteGeo = new THREE.OctahedronGeometry(0.56, 0);
  const moteMat = new THREE.MeshBasicMaterial({
    color: 0xf3c464,
    transparent: true,
    opacity: 0.88,
  });

  for (let i = 0; i < moteCount; i++) {
    const m = new THREE.Mesh(moteGeo, moteMat);
    visualGroup.add(m);
    motes.push(m);
  }

  const lineMat = new THREE.LineBasicMaterial({
    color: 0xf3c464,
    transparent: true,
    opacity: 0.42,
  });
  const guideLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 1, 1)]),
    lineMat
  );
  visualGroup.add(guideLine);
  scene.add(visualGroup);

  let selectedSlot = 0;
  let cachedRoutes = [];
  let activeCurve = null;
  let lastCurveSignature = '';

  function evaluateThreeRoutes(playerPos, target) {
    const sx = playerPos.x;
    const sz = playerPos.z;
    const dx = target.x;
    const dz = target.z;
    const mx = (sx + dx) * 0.5;
    const mz = (sz + dz) * 0.5;
    const perpX = -(dz - sz) * 0.24;
    const perpZ = (dx - sx) * 0.24;

    // [1] Stone Causeway / Footpath (curves across highland roads or Great Sundial Citadel hub)
    const longSpan = Math.hypot(dx - sx, dz - sz) > 250;
    const land2D = longSpan
      ? [
          [sx, sz],
          [(sx - 20) * 0.5, (sz + 10) * 0.5],
          [-16, -6],
          [(dx - 16) * 0.5, (dz - 6) * 0.5],
          [dx, dz],
        ]
      : [
          [sx, sz],
          [mx - perpX * 0.42, mz - perpZ * 0.42],
          [dx, dz],
        ];
    const landPts = land2D.map(([x, z]) => [x, Math.max(2.3, sampleContinentalHeight(x, z) + 1.9), z]);

    // [2] Coral Skiff Channel (arcs through deep navigable turquoise water)
    let seaMidX = mx + perpX * 0.85 + (mx >= 0 ? 85 : -85);
    let seaMidZ = mz + perpZ * 0.85 + (mz >= 0 ? 75 : -75);
    if (sampleContinentalHeight(seaMidX, seaMidZ) > -0.8) {
      seaMidX += mx >= 0 ? 70 : -70;
      seaMidZ += mz >= 0 ? 60 : -60;
    }
    const seaPts = [
      [sx, Math.max(2.1, (playerPos.y || 2) + 1.0), sz],
      [(sx + seaMidX) * 0.5, 2.3, (sz + seaMidZ) * 0.5],
      [seaMidX, 2.3, seaMidZ],
      [(seaMidX + dx) * 0.5, 2.3, (seaMidZ + dz) * 0.5],
      [dx, Math.max(2.6, sampleContinentalHeight(dx, dz) + 2.0), dz],
    ];

    // [3] Canyon Thermal Sky-Ridge (intercepts nearest golden thermal updraft column)
    let bestThermal = THERMAL_COLUMNS[0];
    let bestDist = Infinity;
    for (const col of THERMAL_COLUMNS) {
      const d = Math.hypot(col.x - mx, col.z - mz);
      if (d < bestDist) {
        bestDist = d;
        bestThermal = col;
      }
    }
    const skyPts = [
      [sx, Math.max(3.2, (playerPos.y || 2) + 1.8), sz],
      [bestThermal.x, Math.min(bestThermal.topY * 0.74, 62), bestThermal.z],
      [(bestThermal.x + dx) * 0.5, Math.max(36, (target.peak || 24) + 14), (bestThermal.z + dz) * 0.5],
      [dx, Math.max(3.6, sampleContinentalHeight(dx, dz) + 2.8), dz],
    ];

    const landDist = polylineLength(landPts);
    const seaDist = polylineLength(seaPts);
    const skyDist = polylineLength(skyPts);

    cachedRoutes = [
      {
        slot: 0,
        num: '1',
        keyNum: '1',
        mode: 'foot',
        name: 'Stone Causeway',
        distance: landDist,
        etaSec: Math.max(8, Math.round(landDist / 19)),
        meta: 'Paved lantern road',
        risk: 'Paved lantern road',
        bonus: '+2 Sun-Shards',
        colorHex: 0xf3c464,
        cssColor: '#f3c464',
        points: landPts,
      },
      {
        slot: 1,
        num: '2',
        keyNum: '2',
        mode: 'skiff',
        name: 'Skiff Reef Channel',
        distance: seaDist,
        etaSec: Math.max(6, Math.round(seaDist / 39)),
        meta: '15 kt NE tailwind',
        risk: '15 kt NE tailwind',
        bonus: 'Fastest sea lane',
        colorHex: 0x57e5d0,
        cssColor: '#57e5d0',
        points: seaPts,
      },
      {
        slot: 2,
        num: '3',
        keyNum: '3',
        mode: 'glider',
        name: 'Thermal Sky-Ridge',
        distance: skyDist,
        etaSec: Math.max(7, Math.round(skyDist / 31)),
        meta: 'Canyon updraft',
        risk: 'Canyon updraft',
        bonus: `+${bestThermal.topY}m Thermal`,
        colorHex: 0xff9368,
        cssColor: '#ff9368',
        points: skyPts,
      },
    ];
    return cachedRoutes;
  }

  function updateRouteMotes(elapsed, playerPos, target) {
    if (!target) return;
    const sig = `${Math.round(playerPos.x / 6)}_${Math.round(playerPos.z / 6)}_${target.id || target.districtId}_${selectedSlot}`;
    if (sig !== lastCurveSignature || !activeCurve) {
      lastCurveSignature = sig;
      const routes = evaluateThreeRoutes(playerPos, target);
      const chosen = routes[selectedSlot] || routes[0];
      moteMat.color.setHex(chosen.colorHex);
      lineMat.color.setHex(chosen.colorHex);

      const vecs = chosen.points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
      activeCurve = new THREE.CatmullRomCurve3(vecs);
      guideLine.geometry.dispose();
      guideLine.geometry = new THREE.BufferGeometry().setFromPoints(activeCurve.getPoints(54));
    }

    if (!activeCurve) return;
    for (let i = 0; i < moteCount; i++) {
      const u = ((i / moteCount) + elapsed * 0.085) % 1;
      const pt = activeCurve.getPointAt(u);
      const tan = activeCurve.getTangentAt(u);
      const m = motes[i];
      m.position.set(pt.x, pt.y + Math.sin(elapsed * 3.1 + i) * 0.28, pt.z);
      m.lookAt(pt.x + tan.x, pt.y + tan.y, pt.z + tan.z);
      const s = 0.55 + Math.sin(u * Math.PI) * 0.55;
      m.scale.set(0.55 * s, 0.55 * s, 1.45 * s);
    }
  }

  return {
    selectRouteSlot(slot) {
      selectedSlot = ((slot % 3) + 3) % 3;
      lastCurveSignature = '';
    },
    getSelectedSlot: () => selectedSlot,
    getRoutes: () => cachedRoutes,
    evaluateThreeRoutes,
    updateRouteMotes,
  };
}
