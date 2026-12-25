// Linear-HDR Gerstner ocean & river shader with underwater sun caustics, coral reef hues, Fresnel sheen, and lacy surf foam.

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
  varying vec3 vWorldPos;

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    float w1 = sin(wp.x * 0.05 + uTime * 1.45) * 0.24;
    float w2 = cos(wp.z * 0.062 - uTime * 1.15) * 0.19;
    float w3 = sin((wp.x * 0.7 + wp.z * 0.9) * 0.034 + uTime * 0.9) * 0.15;
    wp.y += w1 + w2 + w3;
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const OCEAN_FRAG = `
  uniform float uTime;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uSkyHorizon;
  uniform vec3 uFogColor;
  uniform sampler2D uHeightMap;
  uniform float uWorldSize;

  varying vec3 vWorldPos;

  float causticPattern(vec2 p, float t) {
    vec2 uv1 = p * 0.21 + vec2(t * 0.18, -t * 0.14);
    vec2 uv2 = p * 0.28 + vec2(-t * 0.15, t * 0.20);
    float a = abs(sin(uv1.x + sin(uv1.y * 1.3)) + cos(uv1.y + cos(uv1.x * 1.2)));
    float b = abs(sin(uv2.x - cos(uv2.y * 1.4)) + cos(uv2.y - sin(uv2.x * 1.1)));
    return pow(clamp(1.0 - min(a, b) * 0.55, 0.0, 1.0), 3.2);
  }

  void main() {
    vec2 mapUv = (vWorldPos.xz + uWorldSize * 0.5) / uWorldSize;
    float inBounds = step(0.0, mapUv.x) * step(mapUv.x, 1.0) * step(0.0, mapUv.y) * step(mapUv.y, 1.0);
    float hSample = texture2D(uHeightMap, clamp(mapUv, 0.0, 1.0)).r;
    float terrainH = mix(-14.0, hSample * 72.0 - 14.0, inBounds);
    float waterDepth = max(0.0, vWorldPos.y - terrainH);

    float nx = cos(vWorldPos.x * 0.11 + uTime * 1.7) * 0.12
             + cos((vWorldPos.x - vWorldPos.z) * 0.21 + uTime * 1.3) * 0.07
             + sin(vWorldPos.x * 0.44 - uTime * 2.3) * 0.035;
    float nz = -sin(vWorldPos.z * 0.12 - uTime * 1.4) * 0.12
             + sin((vWorldPos.x + vWorldPos.z) * 0.19 + uTime * 1.0) * 0.07
             + cos(vWorldPos.z * 0.41 + uTime * 2.1) * 0.035;
    vec3 N = normalize(vec3(-nx, 1.0, -nz));
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);

    // Rich Linear-HDR emerald reef -> Mediterranean turquoise -> royal sapphire
    vec3 reefSand   = pow(vec3(0.24, 0.82, 0.74), vec3(2.2));
    vec3 turquoise  = pow(vec3(0.07, 0.56, 0.68), vec3(2.2));
    vec3 azureMid   = pow(vec3(0.04, 0.32, 0.56), vec3(2.2));
    vec3 deepCobalt = pow(vec3(0.02, 0.15, 0.34), vec3(2.2));

    vec3 waterCol = mix(reefSand, turquoise, smoothstep(0.0, 2.4, waterDepth));
    waterCol = mix(waterCol, azureMid, smoothstep(2.0, 6.5, waterDepth));
    waterCol = mix(waterCol, deepCobalt, smoothstep(5.5, 13.5, waterDepth));

    float shallowMask = 1.0 - smoothstep(0.4, 6.2, waterDepth);
    if (shallowMask > 0.01) {
      float caust = causticPattern(vWorldPos.xz + N.xz * 2.4, uTime);
      waterCol += pow(vec3(0.44, 0.94, 0.86), vec3(2.2)) * caust * shallowMask * 0.55;
    }

    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.8);
    waterCol = mix(waterCol, uSkyHorizon * 0.82, fresnel * 0.52);

    vec3 H = normalize(L + V);
    float specSharp = pow(max(dot(N, H), 0.0), 170.0) * 2.4;
    float specSoft  = pow(max(dot(N, H), 0.0), 24.0) * 0.2;
    waterCol += uSunColor * (specSharp + specSoft);

    float wavePhase = sin(waterDepth * 4.4 - uTime * 3.1 + sin(vWorldPos.x * 0.18 + vWorldPos.z * 0.15) * 1.6);
    float outerBand = (1.0 - smoothstep(0.2, 2.4, waterDepth)) * smoothstep(0.26, 0.82, wavePhase * 0.5 + 0.5);
    float beachEdge = 1.0 - smoothstep(0.0, 0.68, waterDepth);
    float foam = clamp(outerBand * 0.78 + beachEdge * 0.92, 0.0, 1.0);
    waterCol = mix(waterCol, vec3(0.95, 0.98, 1.0), foam * 0.88);

    float dist = length(cameraPosition - vWorldPos);
    float fogFactor = smoothstep(380.0, 1280.0, dist);
    waterCol = mix(waterCol, uFogColor, fogFactor);

    float alpha = mix(0.88, 0.98, smoothstep(0.0, 2.2, waterDepth));
    alpha = max(alpha, foam * 0.96);
    gl_FragColor = vec4(waterCol, alpha);
  }
`;

export function createGerstnerOceanSystem() {
  const heightMap = bakeWaterDepthMap(256);
  const geo = new THREE.CircleGeometry(2800, 112);
  geo.rotateX(-Math.PI / 2);

  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.6, 0.4, -0.6).normalize() },
    uSunColor: { value: new THREE.Color(0xffd596) },
    uSkyHorizon: { value: new THREE.Color(0xf4a85e) },
    uFogColor: { value: new THREE.Color(0xe6b682) },
    uHeightMap: { value: heightMap },
    uWorldSize: { value: WORLD_CONFIG.size },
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
  mesh.name = 'SundialGerstnerOcean';

  return {
    mesh,
    updateOceanUniforms(elapsed, sunDir, preset) {
      uniforms.uTime.value = elapsed;
      uniforms.uSunDir.value.copy(sunDir);
      uniforms.uSunColor.value.setHex(preset.sunColor);
      uniforms.uSkyHorizon.value.setHex(preset.skyHorizon);
      uniforms.uFogColor.value.setHex(preset.fogColor);
    },
  };
}
