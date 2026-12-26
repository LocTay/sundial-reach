// Linear-HDR Gerstner ocean & river shader with jewel Mediterranean teal/sapphire reflections (zero lavender wash!),
// underwater sun caustics, and REAL-TIME GNOMON SHADOW-TIDE SEA PARTING + bioluminescent surge walls!

import * as THREE from 'three';
import { sampleContinentalHeight } from './terrain-erosion.js';
import { WORLD_CONFIG } from './world-config.js';

function bakeWaterDepthMap(resolution = 256) {
  const data = new Uint8Array(resolution * resolution * 4);
  const half = WORLD_CONFIG.halfSize;
  const span = WORLD_CONFIG.size;

  for (let iy = 0; iy < resolution; iy++) {
    const z = -half + (iy / (resolution - 1)) * span;
    for (let ix = 0; ix < resolution; ix++) {
      const x = -half + (ix / (resolution - 1)) * span;
      const h = sampleContinentalHeight(x, z);
      const enc = Math.max(0, Math.min(255, Math.round(((h + 14) / 72) * 255)));
      const idx = (iy * resolution + ix) * 4;
      data[idx] = enc;
      data[idx + 1] = enc;
      data[idx + 2] = enc;
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, resolution, resolution, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

const OCEAN_VERT = `
  uniform float uTime;
  uniform float uShadowAngle;
  uniform float uShadowHalfWidth;
  uniform vec2 uShadowCenter;

  varying vec3 vWorldPos;
  varying float vShadowMask;
  varying float vSurgeWall;

  float wrapAng(float a) {
    return mod(a + 3.14159265, 6.2831853) - 3.14159265;
  }

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    float w1 = sin(wp.x * 0.052 + uTime * 1.45) * 0.22;
    float w2 = cos(wp.z * 0.064 - uTime * 1.15) * 0.18;
    float w3 = sin((wp.x * 0.7 + wp.z * 0.9) * 0.036 + uTime * 0.92) * 0.14;
    wp.y += w1 + w2 + w3;

    // Real-time Great Sundial Gnomon Shadow-Tide Sea Parting!
    vec2 rel = wp.xz - uShadowCenter;
    float rDist = length(rel);
    float ang = atan(rel.x, rel.y);
    float aDiff = abs(wrapAng(ang - uShadowAngle));

    float radialMask = smoothstep(42.0, 76.0, rDist) * (1.0 - smoothstep(425.0, 480.0, rDist));
    float innerPart = (1.0 - smoothstep(uShadowHalfWidth * 0.68, uShadowHalfWidth * 1.02, aDiff)) * radialMask;
    float edgeBand = exp(-pow((aDiff - uShadowHalfWidth * 0.96) / 0.075, 2.0)) * radialMask;

    // Physically depress water inside Gnomon Shadow with smooth, serene parted basin & subtle rolling crest!
    float surgeCrest = sin(rDist * 0.08 - uTime * 2.2) * 0.14 + 0.86;
    wp.y -= innerPart * 2.2;
    wp.y += edgeBand * (0.92 + surgeCrest * 0.25);

    vWorldPos = wp.xyz;
    vShadowMask = innerPart;
    vSurgeWall = edgeBand;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const OCEAN_FRAG = `
  uniform float uTime;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uSkyZenith;
  uniform vec3 uFogColor;
  uniform sampler2D uHeightMap;
  uniform float uWorldSize;

  varying vec3 vWorldPos;
  varying float vShadowMask;
  varying float vSurgeWall;

  float hash21(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float causticPattern(vec2 p, float t) {
    vec2 uv1 = p * 0.16 + vec2(t * 0.14, -t * 0.11);
    vec2 uv2 = p * 0.22 + vec2(-t * 0.12, t * 0.16);
    float a = abs(sin(uv1.x + sin(uv1.y * 1.3)) + cos(uv1.y + cos(uv1.x * 1.2)));
    float b = abs(sin(uv2.x - cos(uv2.y * 1.4)) + cos(uv2.y - sin(uv2.x * 1.1)));
    return pow(clamp(1.0 - min(a, b) * 0.54, 0.0, 1.0), 3.4);
  }

  void main() {
    vec2 mapUv = (vWorldPos.xz + uWorldSize * 0.5) / uWorldSize;
    float inBounds = step(0.0, mapUv.x) * step(mapUv.x, 1.0) * step(0.0, mapUv.y) * step(mapUv.y, 1.0);
    float hSample = texture2D(uHeightMap, clamp(mapUv, 0.0, 1.0)).r;
    float terrainH = mix(-14.0, hSample * 72.0 - 14.0, inBounds);
    float waterDepth = max(0.0, vWorldPos.y - terrainH);

    // Subtle serene Gerstner ripples for silky coastal reflections
    float nx = cos(vWorldPos.x * 0.09 + uTime * 1.35) * 0.08
             + cos((vWorldPos.x - vWorldPos.z) * 0.19 + uTime * 1.10) * 0.055
             + sin(vWorldPos.x * 0.42 - uTime * 1.85) * 0.025;
    float nz = -sin(vWorldPos.z * 0.10 - uTime * 1.20) * 0.08
             + sin((vWorldPos.x + vWorldPos.z) * 0.18 + uTime * 0.90) * 0.055
             + cos(vWorldPos.z * 0.40 + uTime * 1.75) * 0.025;
    vec3 N = normalize(vec3(-nx, 1.0, -nz));
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);

    // Serene painterly Mediterranean Linear-HDR Ocean (soft aquamarine shallows -> deep cerulean -> sapphire)
    vec3 reefSand   = pow(vec3(0.18, 0.72, 0.70), vec3(2.2));
    vec3 turquoise  = pow(vec3(0.05, 0.46, 0.62), vec3(2.2));
    vec3 azureMid   = pow(vec3(0.03, 0.28, 0.52), vec3(2.2));
    vec3 deepCobalt = pow(vec3(0.015, 0.12, 0.30), vec3(2.2));

    vec3 waterCol = mix(reefSand, turquoise, smoothstep(0.0, 2.8, waterDepth));
    waterCol = mix(waterCol, azureMid, smoothstep(2.4, 7.6, waterDepth));
    waterCol = mix(waterCol, deepCobalt, smoothstep(6.6, 14.5, waterDepth));

    // Delicate underwater sun caustics across shallow reefs (never harsh neon!)
    float shallowMask = 1.0 - smoothstep(0.4, 5.8, waterDepth);
    if (shallowMask > 0.01) {
      float caust = causticPattern(vWorldPos.xz + N.xz * 2.2, uTime);
      waterCol += pow(vec3(0.38, 0.84, 0.80), vec3(2.2)) * caust * shallowMask * 0.34;
    }

    // Subtle warm golden sunset sheen on sunlit horizon water + serene cerulean Fresnel sky reflection
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);
    vec3 warmHorizonReflect = mix(uFogColor * 0.94, uSkyZenith * 1.15, 0.48);
    waterCol = mix(waterCol, warmHorizonReflect, fresnel * 0.54);

    // Gnomon Shadow-Tide deepening: calm navy-indigo shadow wedge with gentle luminous turquoise rim (NO zebra bands!)
    vec3 shadowIndigo = pow(vec3(0.015, 0.09, 0.22), vec3(2.2));
    waterCol = mix(waterCol, shadowIndigo, vShadowMask * 0.60);
    vec3 bioRim = pow(vec3(0.28, 0.86, 0.84), vec3(2.2));
    waterCol += bioRim * vSurgeWall * 0.38;

    // Liquid-gold sun glitter path strictly along specular reflection (suppressed inside Gnomon shadow!)
    vec3 H = normalize(L + V);
    float sunLit = 1.0 - vShadowMask * 0.88;
    float specDiamond = pow(max(dot(N, H), 0.0), 260.0) * 3.2 * sunLit;
    float specBroad   = pow(max(dot(N, H), 0.0), 28.0) * 0.16 * sunLit;
    waterCol += uSunColor * (specDiamond + specBroad);

    // Canyon River beneath Amber Gorge Viaduct: deep jewel emerald-teal with warm sunset bounce (NO neon cyan slab!)
    float canyonDist = length(vWorldPos.xz - vec2(275.0, -175.0));
    float canyonMask = 1.0 - smoothstep(42.0, 108.0, canyonDist);
    if (canyonMask > 0.01) {
      vec3 gorgeEmerald = pow(vec3(0.04, 0.38, 0.44), vec3(2.2));
      float flowStreak = vnoise(vec2((vWorldPos.x * 0.82 - vWorldPos.z * 0.55) * 0.26, (vWorldPos.x * 0.55 + vWorldPos.z * 0.82) * 0.09 - uTime * 1.4));
      float rapidRibbon = smoothstep(0.62, 0.90, flowStreak) * (0.4 + 0.6 * shallowMask);
      waterCol = mix(waterCol, gorgeEmerald, canyonMask * 0.62);
      waterCol += uSunColor * 0.22 * (0.35 + 0.65 * fresnel) * canyonMask;
      waterCol = mix(waterCol, vec3(0.90, 0.96, 0.98), rapidRibbon * canyonMask * 0.26);
    }

    // Whisper-soft organic shoreline surf lip (NO thick solid white bands or zebra stripes!)
    float lacy = vnoise(vWorldPos.xz * 0.32 + vec2(uTime * 0.24, -uTime * 0.18)) * 0.6
               + vnoise(vWorldPos.xz * 0.78 - vec2(uTime * 0.38, uTime * 0.28)) * 0.4;
    float beachEdge = (1.0 - smoothstep(0.0, 0.68, waterDepth)) * (0.42 + 0.58 * smoothstep(0.28, 0.76, lacy));
    float surgeFoam = vSurgeWall * (0.42 + 0.58 * smoothstep(0.32, 0.78, lacy));
    float foam = clamp(beachEdge * 0.72 + surgeFoam * 0.58, 0.0, 1.0);
    vec3 foamCol = mix(vec3(0.92, 0.97, 0.99), bioRim * 1.12, vSurgeWall * 0.35);
    waterCol = mix(waterCol, foamCol, foam * 0.76);

    float dist = length(cameraPosition - vWorldPos);
    float fogFactor = smoothstep(420.0, 1360.0, dist);
    waterCol = mix(waterCol, uFogColor, fogFactor);

    float alpha = mix(0.88, 0.99, smoothstep(0.0, 1.8, waterDepth));
    alpha = max(alpha, foam * 0.90);
    gl_FragColor = vec4(waterCol, alpha);
  }
`;

export function createGerstnerOceanSystem() {
  const heightMap = bakeWaterDepthMap(256);
  // High-resolution radial ocean plane around playable archipelago so Shadow-Tide sea parting vertex displacements are super crisp!
  const geo = new THREE.PlaneGeometry(1650, 1650, 192, 192);
  geo.rotateX(-Math.PI / 2);

  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.6, 0.4, -0.6).normalize() },
    uSunColor: { value: new THREE.Color(0xffd596) },
    uSkyZenith: { value: new THREE.Color(0x154378) },
    uFogColor: { value: new THREE.Color(0xe6b682) },
    uHeightMap: { value: heightMap },
    uWorldSize: { value: WORLD_CONFIG.size },
    uShadowAngle: { value: -0.85 },
    uShadowHalfWidth: { value: 0.46 },
    uShadowCenter: { value: new THREE.Vector2(0.0, -15.0) },
  };

  const mesh = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      vertexShader: OCEAN_VERT,
      fragmentShader: OCEAN_FRAG,
      uniforms,
      transparent: true,
    })
  );
  mesh.position.y = WORLD_CONFIG.seaLevel;
  mesh.name = 'SundialShadowTideOcean';

  // Outer seamless horizon ocean skirt extending out to 3200m
  const outerSkirt = new THREE.Mesh(
    new THREE.RingGeometry(750, 3200, 64),
    new THREE.MeshBasicMaterial({ color: 0x124470, side: THREE.DoubleSide })
  );
  outerSkirt.rotation.x = -Math.PI / 2;
  outerSkirt.position.y = WORLD_CONFIG.seaLevel - 0.35;
  mesh.add(outerSkirt);

  return {
    mesh,
    updateOceanUniforms(elapsed, sunDir, preset, shadowAngle = -0.85, shadowHalfWidth = 0.46) {
      uniforms.uTime.value = elapsed;
      uniforms.uSunDir.value.copy(sunDir);
      uniforms.uSunColor.value.setHex(preset.sunColor);
      uniforms.uSkyZenith.value.setHex(preset.skyZenith);
      uniforms.uFogColor.value.setHex(preset.fogColor);
      uniforms.uShadowAngle.value = shadowAngle;
      uniforms.uShadowHalfWidth.value = shadowHalfWidth;
      outerSkirt.material.color.setHex(preset.fogColor).lerp(new THREE.Color(0x124470), 0.45);
    },
  };
}
