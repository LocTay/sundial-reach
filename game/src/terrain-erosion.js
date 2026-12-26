// Eroded multi-biome archipelago & surrounding snow-capped alpine mountain range with triplanar normal/bump relief.

import * as THREE from 'three';
import { LANDMARK_DISTRICTS, ROAD_NETWORK, WORLD_CONFIG } from './world-config.js';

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
    freq *= 2.05;
    amp *= 0.48;
  }
  return value;
}

function ridgedMultifractal(x, z, octaves = 4) {
  let sum = 0;
  let amp = 0.58;
  let freq = 1;
  let prev = 1.0;
  for (let i = 0; i < octaves; i++) {
    let n = 1.0 - Math.abs(valueNoise2D(x * freq, z * freq) * 2 - 1);
    n = n * n;
    sum += n * amp * prev;
    prev = n;
    freq *= 2.12;
    amp *= 0.5;
  }
  return sum;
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

export function distanceToRoad(x, z) {
  let minDist = Infinity;
  let nearestWidth = 11;
  for (const road of ROAD_NETWORK) {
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

// Dramatic outer snow-capped alpine peaks & coastal sea stacks framing the horizon in real 3D!
const OUTER_MOUNTAIN_PEAKS = [
  { x: -420, z: -430, r: 195, h: 128 },
  { x: -85, z: -535, r: 210, h: 138 },
  { x: 245, z: -490, r: 185, h: 118 },
  { x: 515, z: -310, r: 175, h: 108 },
  { x: -535, z: -185, r: 168, h: 104 },
  { x: -495, z: 165, r: 145, h: 78 },
  { x: 485, z: 95, r: 150, h: 82 },
  { x: -35, z: 145, r: 38, h: 12 },
  { x: 138, z: 132, r: 42, h: 11 },
  { x: -132, z: -158, r: 36, h: 16 },
];

export function sampleContinentalHeight(x, z) {
  let h = -9.2;

  // 1. Seven main playable island & peninsula districts with terraced limestone shelves
  for (const lm of LANDMARK_DISTRICTS) {
    const dx = x - lm.x;
    const dz = z - lm.z;
    const dist = Math.hypot(dx, dz);
    if (dist < lm.radius * 1.5) {
      const ang = Math.atan2(dz, dx);
      const warp =
        1 +
        0.15 * Math.sin(ang * 3 + lm.x * 0.02) +
        0.09 * Math.cos(ang * 5 - lm.z * 0.02) +
        0.05 * Math.sin(ang * 8 + 1.2);
      const norm = dist / (lm.radius * warp);
      if (norm < 1.26) {
        const falloff = 1 - smoothstep(0.11, 1.07, norm);
        const stepShelf = Math.floor(falloff * 4.5) / 4.5;
        const terraced = falloff * 0.8 + smoothstep(0, 1, stepShelf) * 0.2;
        const localH = -8.2 + (lm.peak + 8.2) * Math.pow(terraced, 1.2);
        if (localH > h) h = localH;
      }
    }
  }

  // 2. Towering jagged 3D alpine mountain range along the northern/western horizon
  for (const pk of OUTER_MOUNTAIN_PEAKS) {
    const d = Math.hypot(x - pk.x, z - pk.z) / pk.r;
    if (d < 1.25) {
      const f = 1 - smoothstep(0.04, 1.12, d);
      const ridge = ridgedMultifractal(x * 0.012 + pk.x, z * 0.012 - pk.z, 4);
      const mh = -8.2 + (pk.h * (0.62 + ridge * 0.56) + 8.2) * Math.pow(f, 1.42);
      if (mh > h) h = mh;
    }
  }

  // 3. Carve deep turquoise river gorge directly beneath the 7-arch Roman Amber Gorge Viaduct (275, -175)!
  {
    const vx = x - 275;
    const vz = z - (-175);
    const cosA = Math.cos(0.58);
    const sinA = Math.sin(0.58);
    const alongSpan = vx * cosA - vz * sinA;
    const acrossSpan = vx * sinA + vz * cosA;
    if (Math.abs(alongSpan) < 46 && Math.abs(acrossSpan) < 108) {
      const wMask = 1 - smoothstep(16, 42, Math.abs(alongSpan));
      const lMask = 1 - smoothstep(64, 106, Math.abs(acrossSpan));
      const carve = wMask * lMask;
      h = h * (1 - carve) + -2.8 * carve;
    }
  }

  // 4. Eroded multi-octave ridges (damped on immediate architectural plazas)
  let crownFactor = 1;
  for (const lm of LANDMARK_DISTRICTS) {
    if (lm.id === 'amber-viaduct') continue;
    const d = Math.hypot(x - lm.x, z - lm.z);
    if (d < 34) crownFactor = Math.min(crownFactor, smoothstep(14, 34, d));
  }
  const detail = fbm2D(x * 0.011, z * 0.011, 4) * 5.8 * crownFactor;
  const crags = (ridgedMultifractal(x * 0.024, z * 0.024, 3) - 0.42) * 4.5 * crownFactor * smoothstep(6, 32, h);
  h += detail + crags;

  // 5. Elevated paved cobblestone roads & stone causeways
  const road = distanceToRoad(x, z);
  if (road.dist < road.width * 1.48) {
    const roadMask = 1 - smoothstep(road.width * 0.5, road.width * 1.48, road.dist);
    const targetY = Math.max(h, 3.15);
    h = h * (1 - roadMask) + targetY * roadMask;
  }

  // 6. Flatten immediate building plazas cleanly
  for (const lm of LANDMARK_DISTRICTS) {
    if (lm.id === 'amber-viaduct') continue;
    const d = Math.hypot(x - lm.x, z - lm.z);
    if (d < 22) {
      const f = 1 - smoothstep(11, 22, d);
      h = h * (1 - f) + lm.peak * f;
    }
  }

  return h;
}

export function sampleTerrainNormal(x, z) {
  const e = 1.5;
  const hL = sampleContinentalHeight(x - e, z);
  const hR = sampleContinentalHeight(x + e, z);
  const hD = sampleContinentalHeight(x, z - e);
  const hU = sampleContinentalHeight(x, z + e);
  return new THREE.Vector3(hL - hR, 2 * e, hD - hU).normalize();
}

export function getNearestDistrict(x, z) {
  let best = LANDMARK_DISTRICTS[0];
  let bestDist = Infinity;
  for (const lm of LANDMARK_DISTRICTS) {
    const d = Math.hypot(x - lm.x, z - lm.z);
    if (d < bestDist) {
      bestDist = d;
      best = lm;
    }
  }
  return { landmark: best, distance: bestDist };
}

export function getTerrainBiomeColor(x, z, y, slope) {
  const color = new THREE.Color();
  const road = distanceToRoad(x, z);
  if (road.dist < road.width * 0.56 && y > 1.5) {
    const curb = road.dist > road.width * 0.43 ? 0.85 : 1.0;
    return color.setRGB(0.88 * curb, 0.81 * curb, 0.68 * curb);
  }

  if (y < -1.8) return color.setRGB(0.13, 0.42, 0.49);
  if (y < 0.8) return color.setRGB(0.70, 0.60, 0.44);
  if (y < 2.6) return color.setRGB(0.93, 0.84, 0.65);

  // Glistening alpine snowcaps on high peaks (y > 60m)!
  if (y > 56) {
    const snowMask = smoothstep(56, 76, y) * (1 - smoothstep(0.46, 0.76, slope) * 0.65);
    if (snowMask > 0.02) {
      const rockR = 0.54; const rockG = 0.55; const rockB = 0.58;
      return color.setRGB(
        rockR * (1 - snowMask) + 0.97 * snowMask,
        rockG * (1 - snowMask) + 0.98 * snowMask,
        rockB * (1 - snowMask) + 1.0 * snowMask
      );
    }
  }

  const { landmark, distance } = getNearestDistrict(x, z);
  const steep = smoothstep(0.21, 0.50, slope);

  // Sun-drenched Mediterranean olive-emerald hillsides with golden grass variation & warm limestone cliffs
  let baseR = 0.43; let baseG = 0.62; let baseB = 0.28;
  let cliffR = 0.84; let cliffG = 0.76; let cliffB = 0.62;

  if (landmark.id === 'amber-viaduct' && distance < 190) {
    baseR = 0.80; baseG = 0.48; baseB = 0.28;
    cliffR = 0.76; cliffG = 0.40; cliffB = 0.25;
  } else if (landmark.id === 'pine-observatory' && distance < 210) {
    baseR = 0.27; baseG = 0.50; baseB = 0.32;
    cliffR = 0.64; cliffG = 0.66; cliffB = 0.64;
  } else if (landmark.id === 'saltglass-ridge' && distance < 175) {
    baseR = 0.78; baseG = 0.70; baseB = 0.35;
    cliffR = 0.89; cliffG = 0.83; cliffB = 0.70;
  }

  // Natural painterly meadow mottling: sun-warmed golden grass patches + occasional Mediterranean lavender scrub
  const patch = fbm2D(x * 0.028, z * 0.028, 3);
  const warmMeadow = smoothstep(0.08, 0.45, patch) * 0.14;
  const r = baseR + patch * 0.06 + warmMeadow;
  const g = baseG + patch * 0.05 + warmMeadow * 0.55;
  const b = baseB + patch * 0.03 - warmMeadow * 0.15;
  return color.setRGB(
    r * (1 - steep) + cliffR * steep,
    g * (1 - steep) + cliffG * steep,
    b * (1 - steep) + cliffB * steep
  );
}

export function buildErodedTerrainMesh(pbr) {
  const segs = WORLD_CONFIG.terrainSegments;
  const geo = new THREE.PlaneGeometry(WORLD_CONFIG.size, WORLD_CONFIG.size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const masks = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, sampleContinentalHeight(pos.getX(i), pos.getZ(i)));
  }
  geo.computeVertexNormals();
  const norm = geo.attributes.normal;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const slope = 1 - Math.max(0, Math.min(1, norm.getY(i)));
    const c = getTerrainBiomeColor(x, z, y, slope);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;

    const road = distanceToRoad(x, z);
    masks[i * 3] = y > 1.5 ? 1 - smoothstep(road.width * 0.46, road.width * 0.64, road.dist) : 0;
    masks[i * 3 + 1] = smoothstep(0.22, 0.50, slope);
    masks[i * 3 + 2] = y > -0.6 && y < 1.1 ? 1 - Math.abs(y - 0.25) / 0.85 : 0;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aMasks', new THREE.BufferAttribute(masks, 3));

  // Use organic micro-blade grass bumpMap on rolling meadows (eliminates square rock-grid tiling on green hills!)
  const terrainBump = pbr.grass.bumpMap.clone();
  terrainBump.repeat.set(56, 56);
  terrainBump.needsUpdate = true;

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    bumpMap: terrainBump,
    bumpScale: 0.42,
    roughness: 0.86,
    metalness: 0.02,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uGrassTex = { value: pbr.grass.map };
    shader.uniforms.uCliffTex = { value: pbr.cliff.map };
    shader.uniforms.uCobbleTex = { value: pbr.cobble.map };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         attribute vec3 aMasks;
         varying vec3 vWorldP;
         varying vec3 vWorldN;
         varying vec3 vMasks;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vWorldP = (modelMatrix * vec4(transformed, 1.0)).xyz;
         vWorldN = normalize(mat3(modelMatrix) * objectNormal);
         vMasks = aMasks;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform sampler2D uGrassTex;
         uniform sampler2D uCliffTex;
         uniform sampler2D uCobbleTex;
         varying vec3 vWorldP;
         varying vec3 vWorldN;
         varying vec3 vMasks;`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         vec3 gNear = texture2D(uGrassTex, vWorldP.xz * 0.055).rgb;
         vec3 gFar  = texture2D(uGrassTex, vWorldP.xz * 0.013).rgb;
         vec3 grassTex = mix(gNear, gFar, 0.48);

         vec3 bw = pow(abs(normalize(vWorldN)), vec3(3.0));
         bw /= (bw.x + bw.y + bw.z + 0.0001);
         vec3 cliffTex = texture2D(uCliffTex, vWorldP.zy * 0.042).rgb * bw.x
                       + texture2D(uCliffTex, vWorldP.xz * 0.042).rgb * bw.y
                       + texture2D(uCliffTex, vWorldP.xy * 0.042).rgb * bw.z;

         vec3 cobbleTex = texture2D(uCobbleTex, vWorldP.xz * 0.22).rgb;
         float snowZone = smoothstep(58.0, 74.0, vWorldP.y);
         // Sunlit painterly rolling hills + luminous stratified limestone ledges + travertine flagstone causeways
         vec3 surf = mix(grassTex * 1.42, cliffTex * 1.18, vMasks.y);
         surf = mix(surf, cobbleTex * 1.16, vMasks.x);
         surf = mix(surf, vec3(1.06), snowZone * 0.88);

         // Warm sunlit slope rim boost + organic cloud shadow dapple across hills
         float sunSlope = clamp(vWorldN.y * 0.6 + vWorldN.x * 0.25 + vWorldN.z * 0.15, 0.72, 1.12);
         float cloudDapple = 0.92 + 0.11 * sin(vWorldP.x * 0.011 + vWorldP.z * 0.009) * cos(vWorldP.z * 0.008);
         diffuseColor.rgb *= surf * cloudDapple * sunSlope;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         roughnessFactor = mix(roughnessFactor, 0.62, vMasks.x);
         roughnessFactor = mix(roughnessFactor, 0.24, vMasks.z);`
      )
      .replace(
        '#include <dithering_fragment>',
        `// Painterly Studio Ghibli sunlit hill-crest warmth + height-aware aerial perspective atmospheric depth!
         float camDist = length(cameraPosition - vWorldP);
         float aerial = smoothstep(210.0, 780.0, camDist) * (1.0 - smoothstep(48.0, 145.0, vWorldP.y) * 0.44);
         vec3 hazeCol = mix(vec3(0.58, 0.74, 0.89), vec3(0.96, 0.76, 0.54), clamp(1.0 - vWorldP.y / 95.0, 0.15, 0.82));
         gl_FragColor.rgb = mix(gl_FragColor.rgb, hazeCol * 0.62, aerial * 0.46);
         #include <dithering_fragment>`
      );
  };

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  mesh.name = 'SundialContinentalTerrain';
  return mesh;
}
