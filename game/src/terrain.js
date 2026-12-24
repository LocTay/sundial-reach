// Deterministic sculpted archipelago heightfield, carved Amber Canyon gorge, terraced cliffs, and triplanar PBR shader.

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

function ridgedNoise2D(x, z) {
  const n1 = 1 - Math.abs(valueNoise2D(x, z) * 2 - 1);
  const n2 = 1 - Math.abs(valueNoise2D(x * 2.1 + 5.2, z * 2.1 - 3.4) * 2 - 1);
  return (n1 * 0.68 + n2 * 0.32);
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

// Secondary rocky islets, sea stacks, and reef shoals
const EXTRA_ISLETS = [
  { x: -335, z: 140, r: 46, h: 16 },
  { x: 350, z: 32, r: 50, h: 21 },
  { x: 96, z: -315, r: 54, h: 25 },
  { x: -295, z: -265, r: 47, h: 22 },
  { x: 320, z: 310, r: 40, h: 14 },
  { x: -24, z: 115, r: 34, h: 10 },
  { x: 128, z: 125, r: 36, h: 8 },
  { x: -112, z: -150, r: 30, h: 13 },
  { x: 150, z: -255, r: 38, h: 19 },
];

export function sampleTerrainHeight(x, z) {
  let h = -8.8;

  // Main 7 landmark islands with natural terraced cliff shelves
  for (const lm of LANDMARKS) {
    const dx = x - lm.x;
    const dz = z - lm.z;
    const dist = Math.hypot(dx, dz);
    if (dist < lm.radius * 1.48) {
      const ang = Math.atan2(dz, dx);
      const coastWarp =
        1 +
        0.14 * Math.sin(ang * 3 + lm.x * 0.03) +
        0.09 * Math.cos(ang * 5 - lm.z * 0.02) +
        0.05 * Math.sin(ang * 8 + 1.4);
      const norm = dist / (lm.radius * coastWarp);
      if (norm < 1.25) {
        const falloff = 1 - smoothstep(0.12, 1.06, norm);
        // Sculpted terraced steps so islands look like Mediterranean limestone cliffs rather than smooth domes
        const terraceSteps = Math.floor(falloff * 4.2) / 4.2;
        const terraced = falloff * 0.78 + smoothstep(0, 1, terraceSteps) * 0.22;
        const localH = -7.8 + (lm.peak + 7.8) * Math.pow(terraced, 1.22);
        if (localH > h) h = localH;
      }
    }
  }

  // Secondary rocky islets & sea stacks
  for (const isl of EXTRA_ISLETS) {
    const d = Math.hypot(x - isl.x, z - isl.z) / isl.r;
    if (d < 1.32) {
      const f = 1 - smoothstep(0.08, 1.15, d);
      const ih = -7.8 + (isl.h + 7.8) * Math.pow(f, 1.35);
      if (ih > h) h = ih;
    }
  }

  // Carve dramatic open river/sea gorge directly underneath the 7-arch Amber Canyon Viaduct!
  // Viaduct sits at (235, -155) rotated by -0.58 rad (span axis along angle -0.58, gorge cuts perpendicular!)
  {
    const vx = x - 235;
    const vz = z - (-155);
    const cosA = Math.cos(0.58);
    const sinA = Math.sin(0.58);
    const alongSpan = vx * cosA - vz * sinA; // [-52, +52] under the 7 arches
    const acrossSpan = vx * sinA + vz * cosA; // distance along the canyon stream
    if (Math.abs(alongSpan) < 42 && Math.abs(acrossSpan) < 95) {
      const gorgeWidthMask = 1 - smoothstep(14, 38, Math.abs(alongSpan));
      const gorgeLengthMask = 1 - smoothstep(56, 94, Math.abs(acrossSpan));
      const carve = gorgeWidthMask * gorgeLengthMask;
      // Carve canyon floor down to turquoise water channel (-2.2m) while leaving high Twin Buttes at ends!
      h = h * (1 - carve) + -2.4 * carve;
    }
  }

  // Organic multi-octave ridges & rock detail (damped on immediate architectural plazas)
  let crownFactor = 1;
  for (const lm of LANDMARKS) {
    if (lm.id === 'amber-viaduct') continue;
    const d = Math.hypot(x - lm.x, z - lm.z);
    if (d < 32) {
      crownFactor = Math.min(crownFactor, smoothstep(13, 32, d));
    }
  }
  const detail = fbm2D(x * 0.012, z * 0.012, 4) * 5.4 * crownFactor;
  const crags = (ridgedNoise2D(x * 0.028, z * 0.028) - 0.5) * 3.1 * crownFactor * smoothstep(4, 24, h);
  const micro = fbm2D(x * 0.055 + 17.3, z * 0.055 - 9.1, 2) * 0.85 * crownFactor;
  h += detail + crags + micro;

  // Elevated stone causeways connecting islands above sea level
  const road = distanceToCauseway(x, z);
  if (road.dist < road.width * 1.48) {
    const roadMask = 1 - smoothstep(road.width * 0.5, road.width * 1.48, road.dist);
    const targetRoadY = Math.max(h, 2.95);
    h = h * (1 - roadMask) + targetRoadY * roadMask;
  }

  // Level architectural summit plazas (skip Amber Viaduct center so gorge stays open beneath the bridge!)
  for (const lm of LANDMARKS) {
    if (lm.id === 'amber-viaduct') continue;
    const d = Math.hypot(x - lm.x, z - lm.z);
    if (d < 21) {
      const f = 1 - smoothstep(11, 21, d);
      h = h * (1 - f) + lm.peak * f;
    }
  }

  // Outer ocean floor dropoff
  const edgeDist = Math.hypot(x, z) / WORLD_CONFIG.halfSize;
  if (edgeDist > 0.84) {
    h -= smoothstep(0.84, 1.0, edgeDist) * 14;
  }

  return h;
}

export function sampleTerrainNormal(x, z) {
  const e = 1.4;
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
  if (road.dist < road.width * 0.56 && y > 1.5) {
    const border = road.dist > road.width * 0.44 ? 0.88 : 1.0;
    return color.setRGB(0.88 * border, 0.81 * border, 0.68 * border);
  }

  if (y < -1.8) {
    return color.setRGB(0.14, 0.42, 0.48);
  }
  if (y < 0.75) {
    // Wet darkened golden shoreline sand
    return color.setRGB(0.72, 0.62, 0.45);
  }
  if (y < 2.5) {
    // Dry warm coral beach sand
    const grain = 0.96 + 0.04 * valueNoise2D(x * 0.22, z * 0.22);
    return color.setRGB(0.94 * grain, 0.85 * grain, 0.66 * grain);
  }

  const { landmark, distance } = getNearestLandmark(x, z);
  const steep = smoothstep(0.24, 0.56, slope);

  // Rich warm Mediterranean sunlit meadow & limestone palette
  let baseR = 0.44;
  let baseG = 0.66;
  let baseB = 0.31;
  let cliffR = 0.80;
  let cliffG = 0.71;
  let cliffB = 0.56;

  if (landmark.id === 'amber-viaduct' && distance < 170) {
    baseR = 0.84; baseG = 0.47; baseB = 0.28;
    cliffR = 0.74; cliffG = 0.34; cliffB = 0.21;
  } else if (landmark.id === 'pine-observatory' && distance < 165) {
    baseR = 0.27; baseG = 0.55; baseB = 0.33;
    cliffR = 0.62; cliffG = 0.63; cliffB = 0.59;
  } else if (landmark.id === 'saltglass-ridge' && distance < 160) {
    baseR = 0.75; baseG = 0.70; baseB = 0.36;
    cliffR = 0.88; cliffG = 0.83; cliffB = 0.72;
  } else if (landmark.id === 'sundial-spire' && distance < 135) {
    baseR = 0.54; baseG = 0.68; baseB = 0.35;
    cliffR = 0.86; cliffG = 0.77; cliffB = 0.60;
  } else if (landmark.id === 'cedarwatch-lighthouse' && distance < 140) {
    baseR = 0.48; baseG = 0.69; baseB = 0.36;
    cliffR = 0.86; cliffG = 0.78; cliffB = 0.64;
  }

  const patch = fbm2D(x * 0.035, z * 0.035, 2) * 0.09;
  const r = (baseR + patch) * (1 - steep) + cliffR * steep;
  const g = (baseG + patch * 0.85) * (1 - steep) + cliffG * steep;
  const b = (baseB + patch * 0.5) * (1 - steep) + cliffB * steep;

  const summit = smoothstep(32, 43, y) * 0.36;
  return color.setRGB(
    Math.min(1, r * (1 - summit) + 0.90 * summit),
    Math.min(1, g * (1 - summit) + 0.84 * summit),
    Math.min(1, b * (1 - summit) + 0.72 * summit)
  );
}

export function buildTerrainMesh(textures) {
  const segs = 256;
  const geo = new THREE.PlaneGeometry(WORLD_CONFIG.size, WORLD_CONFIG.size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  // Extra attribute encoding [roadMask, cliffMask, wetSandMask] for crisp shader texture blending!
  const masks = new Float32Array(pos.count * 3);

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

    const road = distanceToCauseway(x, z);
    const roadMask = y > 1.5 ? 1 - smoothstep(road.width * 0.46, road.width * 0.65, road.dist) : 0;
    const cliffMask = smoothstep(0.22, 0.52, slope);
    const wetMask = y > -0.6 && y < 1.1 ? 1 - Math.abs(y - 0.25) / 0.85 : 0;

    masks[i * 3] = roadMask;
    masks[i * 3 + 1] = cliffMask;
    masks[i * 3 + 2] = Math.max(0, wetMask);
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aMasks', new THREE.BufferAttribute(masks, 3));

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.84,
    metalness: 0.03,
  });

  if (textures) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uGrassTex = { value: textures.grassMap };
      shader.uniforms.uCliffTex = { value: textures.cliffMap };
      shader.uniforms.uCobbleTex = { value: textures.cobbleMap };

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
           // World-space grass + triplanar stratified cliff rock + cobblestone paving
           vec3 grassSample = texture2D(uGrassTex, vWorldP.xz * 0.065).rgb;
           vec3 grassMacro  = texture2D(uGrassTex, vWorldP.xz * 0.016).rgb;
           vec3 grassDetail = mix(grassSample, grassMacro, 0.35);

           vec3 blendW = abs(normalize(vWorldN));
           blendW = pow(blendW, vec3(3.0));
           blendW /= (blendW.x + blendW.y + blendW.z + 0.0001);
           vec3 cliffX = texture2D(uCliffTex, vWorldP.zy * 0.045).rgb;
           vec3 cliffZ = texture2D(uCliffTex, vWorldP.xy * 0.045).rgb;
           vec3 cliffY = texture2D(uCliffTex, vWorldP.xz * 0.045).rgb;
           vec3 cliffDetail = cliffX * blendW.x + cliffY * blendW.y + cliffZ * blendW.z;

           vec3 cobbleDetail = texture2D(uCobbleTex, vWorldP.xz * 0.16).rgb;

           // Modulate vertex biome color with rich high-frequency surface texture
           vec3 surfTex = mix(grassDetail * 1.42, cliffDetail * 1.28, vMasks.y);
           surfTex = mix(surfTex, cobbleDetail * 1.26, vMasks.x);

           // Moving dappled cloud shadows across islands
           float cloudPatch = 0.92 + 0.12 * sin(vWorldP.x * 0.018 + vWorldP.z * 0.014);
           diffuseColor.rgb *= surfTex * cloudPatch;`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
           // Wet glossy shoreline sand & smoother stone causeways
           roughnessFactor = mix(roughnessFactor, 0.62, vMasks.x);
           roughnessFactor = mix(roughnessFactor, 0.24, vMasks.z);`
        );
    };
  }

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  mesh.name = 'SundialReachTerrain';
  return mesh;
}
