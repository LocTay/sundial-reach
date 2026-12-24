// Tactical 3-Route Navigation System: compares Stone Causeway, Coral Skiff Channel, and Canyon Thermal Ridge routes.

import { LANDMARKS } from './config.js';

export function buildRoutesForLandmark(targetLandmark, player, wind) {
  const lm =
    LANDMARKS.find((item) => item.id === targetLandmark?.id) ||
    LANDMARKS.find((item) => item.id === 'saltglass-ridge');

  const distMeters = Math.max(45, Math.round(Math.hypot(lm.x - player.x, lm.z - player.z)));
  const walkSec = Math.max(8, Math.round(distMeters / 16));
  const skiffSec = Math.max(5, Math.round(distMeters / 28));
  const glideSec = Math.max(4, Math.round(distMeters / 35));

  return [
    {
      index: 1,
      id: 'causeway',
      name: 'STONE CAUSEWAY',
      mode: 'On Foot',
      etaText: `${walkSec}s · +2 Shards`,
      traitText: 'safe lantern bridge climb',
      curveBias: -0.06,
      color: '#ffe08a',
    },
    {
      index: 2,
      id: 'skiff-channel',
      name: 'SKIFF REEF CHANNEL',
      mode: 'Windskiff',
      etaText: `${skiffSec}s · 1.5x Wind`,
      traitText: `${wind.knots} kt tailwind across shoals`,
      curveBias: 0.07,
      color: '#5ef2df',
    },
    {
      index: 3,
      id: 'thermal-ridge',
      name: 'THERMAL SKY RIDGE',
      mode: 'Wind-Glider',
      etaText: `${glideSec}s · +3 Shards`,
      traitText: 'fastest canyon updraft glide',
      curveBias: -0.14,
      color: '#ffb46e',
    },
  ];
}

// Evaluates a smooth quadratic Bezier route curve in normalized [0..1] screen or chart space
export function sampleRouteCurve(p0, p2, bias = 0, steps = 22) {
  const mx = (p0.x + p2.x) * 0.5;
  const my = (p0.y + p2.y) * 0.5;
  const dx = p2.x - p0.x;
  const dy = p2.y - p0.y;
  const p1 = {
    x: mx - dy * bias,
    y: my + dx * bias - Math.abs(bias) * 0.35,
  };

  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    pts.push({
      t,
      x: inv * inv * p0.x + 2 * inv * t * p1.x + t * t * p2.x,
      y: inv * inv * p0.y + 2 * inv * t * p1.y + t * t * p2.y,
    });
  }
  return pts;
}
