// Deterministic procedural archipelago heightfield, causeway blending, biome coloring, and mesh builder.

import * as THREE from 'three';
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

function pointToSegmentDist(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const lenSq = vx * vx + vz * vz;
  let t = lenSq > 1e-6 ? ((px - ax) * vx + (pz - az) * vz) / lenSq : 0;
  t = Math.max(0, Math.min(1, t));
  const dx = px - (ax + vx * t);
  const dz = pz - (az + vz * t);
  return Math.hypot(dx, dz);
}

export function distanceToCauseway(x, z) {
  let minDist = Infinity;
  let nearestWidth = 10;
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

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Secondary decorative coastal islets & reefs for visual richness
const EXTRA_ISLETS = [
  { x: -335, z: 140, r: 44, h: 12 },
  { x: 350, z: 32, r: 48, h: 18 },
  { x: 96, z: -315, r: 52, h: 22 },
  { x: -295, z: -265, r: 45, h: 19 },
  { x: 320, z: 310, r: 38, h: 11 },
  { x: -24, z: 115, r: 34, h: 9 },
  { x: 128, z: 125, r: 36, h: 7 },
];

export function sampleTerrainHeight(x, z) {
  let h = -8.5;

  // Main 7 landmark islands with flat buildable crowns for architecture
  for (const lm of LANDMARKS) {
    const dx = x - lm.x;
    const dz = z - lm.z;
    const dist = Math.hypot(dx, dz);
    if (dist < lm.radius * 1.45) {
      const ang = Math.atan2(dz, dx);
      const coastWarp = 1 + 0.13 * Math.sin(ang * 3 + lm.x * 0.03) + 0.08 * Math.cos(ang * 5 - lm.z * 0.02);
      const norm = dist / (lm.radius * coastWarp);
      if (norm < 1.25) {
        // Broad terraced mesa/dome profile with flat landmark plaza at top
        const falloff = 1 - smoothstep(0.14, 1.05, norm);
        const plateau = smoothstep(0.0, 0.24, falloff);
        const ridge = Math.pow(falloff, 1.32);
        const localH = -7.5 + (lm.peak + 7.5) * (0.35 * plateau + 0.65 * ridge);
        if (localH > h) h = localH;
      }
    }
  }

  // Secondary islets
  for (const isl of EXTRA_ISLETS) {
    const d = Math.hypot(x - isl.x, z - isl.z) / isl.r;
    if (d < 1.3) {
      const f = 1 - smoothstep(0.1, 1.15, d);
      const ih = -7.5 + (isl.h + 7.5) * Math.pow(f, 1.45);
      if (ih > h) h = ih;
    }
  }

  // Organic multi-octave detail (damped near landmark summits so architecture sits flat)
  let crownFactor = 1;
  for (const lm of LANDMARKS) {
    const d = Math.hypot(x - lm.x, z - lm.z);
    if (d < 34) {
      crownFactor = Math.min(crownFactor, smoothstep(14, 34, d));
    }
  }
  const detail = fbm2D(x * 0.011, z * 0.011, 4) * 5.2 * crownFactor;
  const micro = fbm2D(x * 0.045 + 17.3, z * 0.045 - 9.1, 2) * 0.9 * crownFactor;
  h += detail + micro;

  // Stone causeways elevated gently above sea level so foot & skiff can cross seamlessly
  const road = distanceToCauseway(x, z);
  if (road.dist < road.width * 1.45) {
    const roadMask = 1 - smoothstep(road.width * 0.48, road.width * 1.45, road.dist);
    const targetRoadY = Math.max(h, 2.85);
    h = h * (1 - roadMask) + targetRoadY * roadMask;
  }

  // Flatten exact summit plazas slightly for crisp architectural foundations
  for (const lm of LANDMARKS) {
    const d = Math.hypot(x - lm.x, z - lm.z);
    if (d < 22) {
      const f = 1 - smoothstep(11, 22, d);
      h = h * (1 - f) + lm.peak * f;
    }
  }

  // Outer ocean floor dropoff near world edge
  const edgeDist = Math.hypot(x, z) / WORLD_CONFIG.halfSize;
  if (edgeDist > 0.84) {
    h -= smoothstep(0.84, 1.0, edgeDist) * 14;
  }

  return h;
}

export function sampleTerrainNormal(x, z) {
  const e = 1.6;
  const hL = sampleTerrainHeight(x - e, z);
  const hR = sampleTerrainHeight(x + e, z);
  const hD = sampleTerrainHeight(x, z - e);
  const hU = sampleTerrainHeight(x, z + e);
  return new THREE.Vector3(hL - hR, 2 * e, hD - hU).normalize();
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

export function getTerrainColor(x, z, y, slope) {
  const color = new THREE.Color();
  const road = distanceToCauseway(x, z);
  if (road.dist < road.width * 0.58 && y > 1.6) {
    // Sunlit cobblestone causeway
    const cobble = 0.94 + 0.06 * valueNoise2D(x * 0.35, z * 0.35);
    return color.setRGB(0.82 * cobble, 0.76 * cobble, 0.64 * cobble);
  }

  if (y < -1.8) {
    return color.setRGB(0.11, 0.34, 0.42);
  }
  if (y < 2.2) {
    // Warm cream-gold coral beach sand
    const grain = 0.95 + 0.05 * valueNoise2D(x * 0.2, z * 0.2);
    return color.setRGB(0.91 * grain, 0.83 * grain, 0.65 * grain);
  }

  const { landmark, distance } = getNearestLandmark(x, z);
  const steep = smoothstep(0.28, 0.62, slope);

  // Biome-tinted grass / meadow / canyon palette
  let baseR = 0.36;
  let baseG = 0.61;
  let baseB = 0.33;
  let cliffR = 0.74;
  let cliffG = 0.65;
  let cliffB = 0.51;

  if (landmark.id === 'amber-viaduct' && distance < 165) {
    baseR = 0.78; baseG = 0.44; baseB = 0.27;
    cliffR = 0.68; cliffG = 0.32; cliffB = 0.21;
  } else if (landmark.id === 'pine-observatory' && distance < 160) {
    baseR = 0.24; baseG = 0.50; baseB = 0.31;
    cliffR = 0.52; cliffG = 0.54; cliffB = 0.52;
  } else if (landmark.id === 'saltglass-ridge' && distance < 155) {
    baseR = 0.69; baseG = 0.66; baseB = 0.34;
    cliffR = 0.84; cliffG = 0.80; cliffB = 0.70;
  } else if (landmark.id === 'sundial-spire' && distance < 130) {
    baseR = 0.52; baseG = 0.63; baseB = 0.36;
    cliffR = 0.82; cliffG = 0.74; cliffB = 0.57;
  } else if (landmark.id === 'cedarwatch-lighthouse' && distance < 135) {
    baseR = 0.43; baseG = 0.65; baseB = 0.38;
    cliffR = 0.83; cliffG = 0.76; cliffB = 0.62;
  }

  const patch = fbm2D(x * 0.035, z * 0.035, 2) * 0.08;
  const r = (baseR + patch) * (1 - steep) + cliffR * steep;
  const g = (baseG + patch * 0.8) * (1 - steep) + cliffG * steep;
  const b = (baseB + patch * 0.5) * (1 - steep) + cliffB * steep;

  // Sun-bleached limestone summits on high peaks
  const summit = smoothstep(32, 43, y) * 0.35;
  return color.setRGB(
    Math.min(1, r * (1 - summit) + 0.86 * summit),
    Math.min(1, g * (1 - summit) + 0.81 * summit),
    Math.min(1, b * (1 - summit) + 0.69 * summit)
  );
}

export function buildTerrainMesh() {
  const segs = WORLD_CONFIG.terrainSegments;
  const geo = new THREE.PlaneGeometry(WORLD_CONFIG.size, WORLD_CONFIG.size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = sampleTerrainHeight(x, z);
    pos.setY(i, y);
  }

  geo.computeVertexNormals();
  const norm = geo.attributes.normal;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ny = norm.getY(i);
    const slope = 1 - Math.max(0, Math.min(1, ny));
    const c = getTerrainColor(x, z, y, slope);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.04,
    flatShading: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  mesh.name = 'SundialReachTerrain';
  return mesh;
}
