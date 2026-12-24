// Pure vanilla-JS deterministic archipelago heightfield, causeway distances, and regional vista blending (zero external deps).

import { CAUSEWAYS, LANDMARKS, WORLD_CONFIG } from './config.js';

function hash2(ix, iz) {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm2D(x, z, octaves = 4) {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * (valueNoise2D(x * freq, z * freq) * 2 - 1);
    freq *= 2.04;
    amp *= 0.48;
  }
  return value;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function pointToSegmentDist(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const lenSq = vx * vx + vz * vz;
  let t = lenSq > 1e-6 ? ((px - ax) * vx + (pz - az) * vz) / lenSq : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
}

export function distanceToCauseway(x, z) {
  let minDist = Infinity;
  let nearestWidth = 11;
  for (const road of CAUSEWAYS) {
    const pts = road.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const d = pointToSegmentDist(x, z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      if (d < minDist) {
        minDist = d;
        nearestWidth = road.width;
      }
    }
  }
  return { dist: minDist, width: nearestWidth };
}

export function sampleTerrainHeight(x, z) {
  let h = -8.5;

  for (const lm of LANDMARKS) {
    const dist = Math.hypot(x - lm.x, z - lm.z);
    if (dist < lm.radius * 1.45) {
      const norm = dist / lm.radius;
      if (norm < 1.25) {
        const falloff = 1 - smoothstep(0.12, 1.06, norm);
        const localH = -7.5 + (lm.peak + 7.5) * Math.pow(falloff, 1.26);
        if (localH > h) h = localH;
      }
    }
  }

  h += fbm2D(x * 0.012, z * 0.012, 3) * 3.8;

  const road = distanceToCauseway(x, z);
  if (road.dist < road.width * 1.45) {
    const mask = 1 - smoothstep(road.width * 0.5, road.width * 1.45, road.dist);
    h = h * (1 - mask) + Math.max(h, 2.8) * mask;
  }

  const edgeDist = Math.hypot(x, z) / WORLD_CONFIG.halfSize;
  if (edgeDist > 0.86) {
    h -= smoothstep(0.86, 1.0, edgeDist) * 12;
  }
  return h;
}

export function getNearestLandmark(x, z) {
  let best = LANDMARKS[0];
  let bestDist = Infinity;
  for (const lm of LANDMARKS) {
    const d = Math.hypot(x - lm.x, z - lm.z);
    if (d < bestDist) {
      bestDist = d;
      best = lm;
    }
  }
  return { landmark: best, distance: bestDist };
}

// Converts continuous world (x, z) into normalized Illustrated Atlas UV [0..1] via IDW interpolation over the 7 calibrated anchors
export function worldToAtlasUV(x, z) {
  let sumW = 0;
  let sumU = 0;
  let sumV = 0;
  for (const lm of LANDMARKS) {
    const d = Math.hypot(x - lm.x, z - lm.z);
    if (d < 1.0) return { u: lm.atlasU, v: lm.atlasV };
    const w = 1 / Math.pow(d + 55, 1.85);
    sumW += w;
    sumU += lm.atlasU * w;
    sumV += lm.atlasV * w;
  }
  // Blend gentle global linear fallback near outer sea edges
  const linU = Math.max(0.04, Math.min(0.96, (x + WORLD_CONFIG.halfSize) / WORLD_CONFIG.size));
  const linV = Math.max(0.06, Math.min(0.94, (z + WORLD_CONFIG.halfSize) / WORLD_CONFIG.size));
  const u = (sumU / sumW) * 0.72 + linU * 0.28;
  const v = (sumV / sumW) * 0.72 + linV * 0.28;
  return {
    u: Math.max(0.04, Math.min(0.96, u)),
    v: Math.max(0.06, Math.min(0.94, v)),
  };
}

export function atlasUVToWorld(u, v) {
  // Inverse mapping from chart click to world coordinates
  let bestX = (u - 0.5) * WORLD_CONFIG.size;
  let bestZ = (v - 0.5) * WORLD_CONFIG.size;
  for (const lm of LANDMARKS) {
    if (Math.hypot(u - lm.atlasU, v - lm.atlasV) < 0.055) {
      return { x: lm.x, z: lm.z, matchedLandmark: lm };
    }
  }
  return { x: bestX, z: bestZ, matchedLandmark: null };
}

// Smoothly blends regional vista weights ('harbor', 'shoals', 'canyon') across the seamless archipelago
export function sampleVistaWeights(x, z) {
  const centers = {
    harbor: { x: -135, z: 35 },
    shoals: { x: 225, z: 185 },
    canyon: { x: 245, z: -165 },
  };
  const raw = {};
  let total = 0;
  for (const [key, c] of Object.entries(centers)) {
    const d = Math.hypot(x - c.x, z - c.z);
    const w = 1 / Math.pow(Math.max(40, d), 2.6);
    raw[key] = w;
    total += w;
  }
  return {
    harbor: raw.harbor / total,
    shoals: raw.shoals / total,
    canyon: raw.canyon / total,
  };
}
