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

    // Physically depress water inside Gnomon Shadow & lift dramatic parted-sea surge walls along its edges!
    wp.y -= innerPart * 2.55;
    wp.y += edgeBand * 1.15;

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

    float nx = cos(vWorldPos.x * 0.11 + uTime * 1.7) * 0.12
             + cos((vWorldPos.x - vWorldPos.z) * 0.22 + uTime * 1.3) * 0.075
             + sin(vWorldPos.x * 0.45 - uTime * 2.3) * 0.036;
    float nz = -sin(vWorldPos.z * 0.12 - uTime * 1.4) * 0.12
             + sin((vWorldPos.x + vWorldPos.z) * 0.20 + uTime * 1.0) * 0.075
             + cos(vWorldPos.z * 0.42 + uTime * 2.1) * 0.036;
    vec3 N = normalize(vec3(-nx, 1.0, -nz));
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);

    // Vivid Mediterranean Jewel-Tone Linear-HDR Ocean (crisp emerald shoals -> rich turquoise -> deep sapphire)
    vec3 reefSand   = pow(vec3(0.22, 0.86, 0.78), vec3(2.2));
    vec3 turquoise  = pow(vec3(0.05, 0.58, 0.72), vec3(2.2));
    vec3 azureMid   = pow(vec3(0.03, 0.34, 0.60), vec3(2.2));
    vec3 deepCobalt = pow(vec3(0.015, 0.14, 0.34), vec3(2.2));

    vec3 waterCol = mix(reefSand, turquoise, smoothstep(0.0, 2.6, waterDepth));
    waterCol = mix(waterCol, azureMid, smoothstep(2.1, 6.8, waterDepth));
    waterCol = mix(waterCol, deepCobalt, smoothstep(5.8, 13.5, waterDepth));

    // Underwater sun caustics across coral reefs & canyon riverbed
    float shallowMask = 1.0 - smoothstep(0.3, 6.6, waterDepth);
    if (shallowMask > 0.01) {
      float caust = causticPattern(vWorldPos.xz + N.xz * 2.5, uTime);
      waterCol += pow(vec3(0.46, 0.96, 0.88), vec3(2.2)) * caust * shallowMask * 0.62;
    }

    // Gnomon Shadow-Tide deepening & bioluminescent teal parted-sea surge foam!
    vec3 shadowIndigo = pow(vec3(0.02, 0.12, 0.28), vec3(2.2));
    waterCol = mix(waterCol, shadowIndigo, vShadowMask * 0.62);

    float bioShimmer = causticPattern(vWorldPos.xz * 1.4, uTime * 1.6);
    vec3 bioCyan = pow(vec3(0.32, 0.98, 0.92), vec3(2.2));
    waterCol += bioCyan * vShadowMask * bioShimmer * 0.28;

    // Clean cerulean-azure Fresnel sky sheen (NO orange-pink lavender wash!)
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.2);
    vec3 skyReflect = mix(pow(vec3(0.14, 0.56, 0.82), vec3(2.2)), uSkyZenith * 1.25, 0.45);
    waterCol = mix(waterCol, skyReflect, fresnel * 0.46);

    // Liquid-gold sun glitter path strictly along sun specular highlight (suppressed inside Gnomon shadow!)
    vec3 H = normalize(L + V);
    float sunLit = 1.0 - vShadowMask * 0.85;
    float specSharp = pow(max(dot(N, H), 0.0), 210.0) * 2.8 * sunLit;
    float specSoft  = pow(max(dot(N, H), 0.0), 32.0) * 0.18 * sunLit;
    waterCol += uSunColor * (specSharp + specSoft);

    // Double-band shoreline surf foam + frothy parted-sea tide wall crests!
    float wavePhase = sin(waterDepth * 4.4 - uTime * 3.1 + sin(vWorldPos.x * 0.18 + vWorldPos.z * 0.15) * 1.6);
    float outerBand = (1.0 - smoothstep(0.2, 2.5, waterDepth)) * smoothstep(0.24, 0.82, wavePhase * 0.5 + 0.5);
    float beachEdge = 1.0 - smoothstep(0.0, 0.72, waterDepth);
    float surgeFoam = vSurgeWall * (0.68 + 0.32 * sin(vWorldPos.x * 0.35 + vWorldPos.z * 0.35 - uTime * 4.5));
    float foam = clamp(outerBand * 0.78 + beachEdge * 0.94 + surgeFoam * 0.95, 0.0, 1.0);
    vec3 foamCol = mix(vec3(0.95, 0.99, 1.0), bioCyan * 1.25, vSurgeWall * 0.55);
    waterCol = mix(waterCol, foamCol, foam * 0.90);

    float dist = length(cameraPosition - vWorldPos);
    float fogFactor = smoothstep(420.0, 1360.0, dist);
    waterCol = mix(waterCol, uFogColor, fogFactor);

    float alpha = mix(0.90, 0.99, smoothstep(0.0, 2.2, waterDepth));
    alpha = max(alpha, foam * 0.98);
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
