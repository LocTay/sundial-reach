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

    // Physically depress water inside Gnomon Shadow & lift dramatic parted-sea curling surge walls along its edges!
    float surgeCrest = sin(rDist * 0.14 - uTime * 3.4) * 0.28 + 0.72;
    wp.y -= innerPart * 2.85;
    wp.y += edgeBand * (1.85 + surgeCrest * 0.55);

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
    vec2 uv1 = p * 0.22 + vec2(t * 0.18, -t * 0.14);
    vec2 uv2 = p * 0.29 + vec2(-t * 0.15, t * 0.21);
    float a = abs(sin(uv1.x + sin(uv1.y * 1.3)) + cos(uv1.y + cos(uv1.x * 1.2)));
    float b = abs(sin(uv2.x - cos(uv2.y * 1.4)) + cos(uv2.y - sin(uv2.x * 1.1)));
    return pow(clamp(1.0 - min(a, b) * 0.56, 0.0, 1.0), 3.0);
  }

  void main() {
    vec2 mapUv = (vWorldPos.xz + uWorldSize * 0.5) / uWorldSize;
    float inBounds = step(0.0, mapUv.x) * step(mapUv.x, 1.0) * step(0.0, mapUv.y) * step(mapUv.y, 1.0);
    float hSample = texture2D(uHeightMap, clamp(mapUv, 0.0, 1.0)).r;
    float terrainH = mix(-14.0, hSample * 72.0 - 14.0, inBounds);
    float waterDepth = max(0.0, vWorldPos.y - terrainH);

    // Multi-frequency Gerstner ripple normals + micro sun-glitter facets
    float nx = cos(vWorldPos.x * 0.11 + uTime * 1.7) * 0.13
             + cos((vWorldPos.x - vWorldPos.z) * 0.24 + uTime * 1.35) * 0.085
             + sin(vWorldPos.x * 0.52 - uTime * 2.4) * 0.045;
    float nz = -sin(vWorldPos.z * 0.12 - uTime * 1.45) * 0.13
             + sin((vWorldPos.x + vWorldPos.z) * 0.22 + uTime * 1.05) * 0.085
             + cos(vWorldPos.z * 0.48 + uTime * 2.2) * 0.045;
    vec3 N = normalize(vec3(-nx, 1.0, -nz));
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);

    // Jewel-tone Mediterranean Linear-HDR Ocean (crystal turquoise shoals -> teal -> rich cerulean -> deep cobalt)
    vec3 reefSand   = pow(vec3(0.28, 0.90, 0.80), vec3(2.2));
    vec3 turquoise  = pow(vec3(0.06, 0.64, 0.76), vec3(2.2));
    vec3 azureMid   = pow(vec3(0.03, 0.37, 0.64), vec3(2.2));
    vec3 deepCobalt = pow(vec3(0.014, 0.15, 0.36), vec3(2.2));

    vec3 waterCol = mix(reefSand, turquoise, smoothstep(0.0, 2.8, waterDepth));
    waterCol = mix(waterCol, azureMid, smoothstep(2.3, 7.2, waterDepth));
    waterCol = mix(waterCol, deepCobalt, smoothstep(6.2, 14.0, waterDepth));

    // Submerged coral garden warm color accents in shallow crystal water (depths 0.6m..4.5m)
    float coralZone = smoothstep(0.4, 1.5, waterDepth) * (1.0 - smoothstep(2.8, 5.2, waterDepth));
    if (coralZone > 0.02) {
      float patchN = vnoise(vWorldPos.xz * 0.075);
      vec3 coralHue = mix(pow(vec3(0.14, 0.72, 0.58), vec3(2.2)), pow(vec3(0.68, 0.42, 0.36), vec3(2.2)), smoothstep(0.58, 0.82, patchN));
      waterCol = mix(waterCol, coralHue, coralZone * smoothstep(0.46, 0.76, patchN) * 0.36);
    }

    // Underwater sun caustics across coral reefs & canyon riverbed
    float shallowMask = 1.0 - smoothstep(0.3, 7.0, waterDepth);
    if (shallowMask > 0.01) {
      float caust = causticPattern(vWorldPos.xz + N.xz * 2.8, uTime);
      waterCol += pow(vec3(0.52, 0.98, 0.90), vec3(2.2)) * caust * shallowMask * 0.72;
    }

    // Translucent emerald-cyan subsurface scattering through sunlit wave crests & parted-sea surge walls!
    float waveCrest = clamp((vWorldPos.y + 0.15) * 0.85, 0.0, 1.0);
    float sssAngle = pow(max(dot(V, -L + N * 0.55), 0.0), 3.0);
    vec3 sssCol = pow(vec3(0.18, 0.90, 0.82), vec3(2.2));
    waterCol += sssCol * (sssAngle * 0.24 + waveCrest * 0.09 + vSurgeWall * 0.45);

    // Gnomon Shadow-Tide deepening & bioluminescent teal parted-sea shimmer!
    vec3 shadowIndigo = pow(vec3(0.018, 0.11, 0.26), vec3(2.2));
    waterCol = mix(waterCol, shadowIndigo, vShadowMask * 0.66);

    float bioShimmer = causticPattern(vWorldPos.xz * 1.45, uTime * 1.7);
    vec3 bioCyan = pow(vec3(0.34, 0.99, 0.93), vec3(2.2));
    waterCol += bioCyan * vShadowMask * bioShimmer * 0.34;

    // Clean Mediterranean cerulean-azure Fresnel sky reflection
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0);
    vec3 skyReflect = mix(pow(vec3(0.16, 0.58, 0.85), vec3(2.2)), uSkyZenith * 1.28, 0.48);
    waterCol = mix(waterCol, skyReflect, fresnel * 0.48);

    // Liquid-gold sun glitter sparkles along specular path (suppressed inside Gnomon shadow!)
    vec3 H = normalize(L + V);
    float sunLit = 1.0 - vShadowMask * 0.86;
    float specDiamond = pow(max(dot(N, H), 0.0), 280.0) * 3.8 * sunLit;
    float specBroad   = pow(max(dot(N, H), 0.0), 36.0) * 0.20 * sunLit;
    waterCol += uSunColor * (specDiamond + specBroad);

    // Amber Gorge Canyon River: warm golden-sunset reflection + rushing whitewater current streaks beneath Viaduct!
    float canyonDist = length(vWorldPos.xz - vec2(275.0, -175.0));
    float canyonMask = 1.0 - smoothstep(45.0, 108.0, canyonDist);
    if (canyonMask > 0.01) {
      float flowStreak = vnoise(vec2((vWorldPos.x * 0.82 - vWorldPos.z * 0.55) * 0.28, (vWorldPos.x * 0.55 + vWorldPos.z * 0.82) * 0.09 - uTime * 1.85));
      float rapidRibbon = smoothstep(0.56, 0.86, flowStreak) * (0.45 + 0.55 * shallowMask);
      vec3 sunsetBounce = uSunColor * 0.28 * (0.35 + 0.65 * fresnel);
      waterCol += sunsetBounce * canyonMask;
      waterCol = mix(waterCol, vec3(0.95, 0.99, 1.0), rapidRibbon * canyonMask * 0.52);
    }

    // Organic lacy Mediterranean shoreline surf breakup (eliminates solid hard white shoreline strips!)
    float lacy = vnoise(vWorldPos.xz * 0.36 + vec2(uTime * 0.35, -uTime * 0.28)) * 0.65
               + vnoise(vWorldPos.xz * 0.85 - vec2(uTime * 0.55, uTime * 0.40)) * 0.35;
    float wavePhase = sin(waterDepth * 3.9 - uTime * 2.8 + lacy * 3.4);
    float outerBand = (1.0 - smoothstep(0.25, 2.4, waterDepth)) * smoothstep(0.35, 0.88, wavePhase * 0.5 + 0.5) * smoothstep(0.30, 0.72, lacy);
    float beachEdge = (1.0 - smoothstep(0.0, 0.55, waterDepth)) * (0.48 + 0.52 * smoothstep(0.28, 0.72, lacy));
    float surgeFoam = vSurgeWall * (0.55 + 0.45 * smoothstep(0.22, 0.78, lacy));
    float foam = clamp(outerBand * 0.78 + beachEdge * 0.86 + surgeFoam * 1.05, 0.0, 1.0);
    vec3 foamCol = mix(vec3(0.95, 0.99, 1.0), bioCyan * 1.32, vSurgeWall * 0.58);
    waterCol = mix(waterCol, foamCol, foam * 0.88);

    float dist = length(cameraPosition - vWorldPos);
    float fogFactor = smoothstep(420.0, 1360.0, dist);
    waterCol = mix(waterCol, uFogColor, fogFactor);

    float alpha = mix(0.84, 0.99, smoothstep(0.0, 2.0, waterDepth));
    alpha = max(alpha, foam * 0.96);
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
