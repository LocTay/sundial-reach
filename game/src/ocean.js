// Stylized GLSL ocean shader with underwater coral caustics, Gerstner swells, lacy surf foam, and golden sun glitter.

import * as THREE from 'three';
import { WORLD_CONFIG } from './config.js';
import { sampleTerrainHeight } from './terrain.js';

function createTerrainHeightTexture(resolution = 256) {
  const data = new Uint8Array(resolution * resolution * 4);
  const half = WORLD_CONFIG.halfSize;
  const span = WORLD_CONFIG.size;

  for (let iy = 0; iy < resolution; iy++) {
    const z = -half + (iy / (resolution - 1)) * span;
    for (let ix = 0; ix < resolution; ix++) {
      const x = -half + (ix / (resolution - 1)) * span;
      const h = sampleTerrainHeight(x, z);
      const encoded = Math.max(0, Math.min(255, Math.round(((h + 12) / 60) * 255)));
      const idx = (iy * resolution + ix) * 4;
      data[idx] = encoded;
      data[idx + 1] = encoded;
      data[idx + 2] = encoded;
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, resolution, resolution, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

const OCEAN_VERTEX = `
  uniform float uTime;
  varying vec3 vWorldPos;

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    float w1 = sin(wp.x * 0.052 + uTime * 1.45) * 0.24;
    float w2 = cos(wp.z * 0.064 - uTime * 1.18) * 0.19;
    float w3 = sin((wp.x * 0.7 + wp.z * 0.9) * 0.036 + uTime * 0.9) * 0.16;
    wp.y += w1 + w2 + w3;
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const OCEAN_FRAGMENT = `
  uniform float uTime;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uSkyHorizon;
  uniform vec3 uFogColor;
  uniform sampler2D uHeightMap;
  uniform float uWorldSize;

  varying vec3 vWorldPos;

  // Procedural shimmering underwater sun-caustic network
  float causticPattern(vec2 p, float t) {
    vec2 uv1 = p * 0.22 + vec2(t * 0.18, -t * 0.14);
    vec2 uv2 = p * 0.29 + vec2(-t * 0.15, t * 0.21);
    float a = abs(sin(uv1.x + sin(uv1.y * 1.3)) + cos(uv1.y + cos(uv1.x * 1.2)));
    float b = abs(sin(uv2.x - cos(uv2.y * 1.4)) + cos(uv2.y - sin(uv2.x * 1.1)));
    float c = pow(clamp(1.0 - min(a, b) * 0.55, 0.0, 1.0), 3.2);
    return c;
  }

  void main() {
    vec2 mapUv = (vWorldPos.xz + uWorldSize * 0.5) / uWorldSize;
    float inBounds = step(0.0, mapUv.x) * step(mapUv.x, 1.0) * step(0.0, mapUv.y) * step(mapUv.y, 1.0);
    float hSample = texture2D(uHeightMap, clamp(mapUv, 0.0, 1.0)).r;
    float terrainH = mix(-12.0, hSample * 60.0 - 12.0, inBounds);
    float waterDepth = max(0.0, vWorldPos.y - terrainH);

    // Multi-layered wave normal for crisp sun-path sparkles
    float nx = cos(vWorldPos.x * 0.11 + uTime * 1.7) * 0.12
             + cos((vWorldPos.x - vWorldPos.z) * 0.21 + uTime * 1.3) * 0.07
             + sin(vWorldPos.x * 0.42 - uTime * 2.3) * 0.035;
    float nz = -sin(vWorldPos.z * 0.12 - uTime * 1.4) * 0.12
             + sin((vWorldPos.x + vWorldPos.z) * 0.19 + uTime * 1.0) * 0.07
             + cos(vWorldPos.z * 0.39 + uTime * 2.1) * 0.035;
    vec3 N = normalize(vec3(-nx, 1.0, -nz));
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);

    // Crystal turquoise reef shallows -> vibrant Mediterranean azure -> deep sapphire (converted to Linear HDR!)
    vec3 reefSand   = pow(vec3(0.28, 0.84, 0.76), vec3(2.2));
    vec3 turquoise  = pow(vec3(0.08, 0.58, 0.70), vec3(2.2));
    vec3 azureMid   = pow(vec3(0.05, 0.34, 0.58), vec3(2.2));
    vec3 deepCobalt = pow(vec3(0.02, 0.16, 0.36), vec3(2.2));

    vec3 waterCol = mix(reefSand, turquoise, smoothstep(0.0, 2.4, waterDepth));
    waterCol = mix(waterCol, azureMid, smoothstep(2.0, 6.2, waterDepth));
    waterCol = mix(waterCol, deepCobalt, smoothstep(5.5, 13.0, waterDepth));

    // Underwater dancing sun caustics in shallow lagoons & canyon channels
    float shallowMask = 1.0 - smoothstep(0.4, 6.0, waterDepth);
    if (shallowMask > 0.01) {
      float caust = causticPattern(vWorldPos.xz + N.xz * 2.5, uTime);
      waterCol += vec3(0.48, 0.94, 0.88) * caust * shallowMask * 0.45;
    }

    // Subsurface turquoise wave-crest glow toward sun
    float sss = pow(clamp(dot(V, -L + N * 0.6), 0.0, 1.0), 3.0) * 0.22;
    waterCol += vec3(0.14, 0.72, 0.68) * sss;

    // Fresnel sky reflection
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.6);
    waterCol = mix(waterCol, uSkyHorizon * 0.96, fresnel * 0.58);

    // Crisp sun specular path + diamond water glitter
    vec3 H = normalize(L + V);
    float specSharp = pow(max(dot(N, H), 0.0), 150.0) * 2.1;
    float specSoft  = pow(max(dot(N, H), 0.0), 22.0) * 0.22;
    waterCol += uSunColor * (specSharp + specSoft);

    // Double-band lacy shoreline surf foam
    float wavePhase = sin(waterDepth * 4.4 - uTime * 3.1 + sin(vWorldPos.x * 0.18 + vWorldPos.z * 0.15) * 1.6);
    float outerBand = (1.0 - smoothstep(0.2, 2.5, waterDepth)) * smoothstep(0.25, 0.82, wavePhase * 0.5 + 0.5);
    float beachEdge = 1.0 - smoothstep(0.0, 0.68, waterDepth);
    float foam = clamp(outerBand * 0.78 + beachEdge * 0.92, 0.0, 1.0);
    waterCol = mix(waterCol, vec3(0.98, 0.99, 1.0), foam * 0.9);

    // Smooth atmospheric horizon blend
    float dist = length(cameraPosition - vWorldPos);
    float fogFactor = smoothstep(280.0, 940.0, dist);
    waterCol = mix(waterCol, uFogColor, fogFactor);

    float alpha = mix(0.88, 0.98, smoothstep(0.0, 2.2, waterDepth));
    alpha = max(alpha, foam * 0.96);
    gl_FragColor = vec4(waterCol, alpha);
  }
`;

export function createOceanSystem() {
  const heightMap = createTerrainHeightTexture(256);
  const geo = new THREE.CircleGeometry(2400, 112);
  geo.rotateX(-Math.PI / 2);

  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.6, 0.4, -0.6).normalize() },
    uSunColor: { value: new THREE.Color(0xffd599) },
    uSkyHorizon: { value: new THREE.Color(0xf4b678) },
    uFogColor: { value: new THREE.Color(0xebd0a8) },
    uHeightMap: { value: heightMap },
    uWorldSize: { value: WORLD_CONFIG.size },
  };

  const mat = new THREE.ShaderMaterial({
    vertexShader: OCEAN_VERTEX,
    fragmentShader: OCEAN_FRAGMENT,
    uniforms,
    transparent: true,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = WORLD_CONFIG.seaLevel;
  mesh.name = 'SundialOcean';

  return {
    mesh,
    uniforms,
    update(dt, elapsed, sunDir, preset) {
      uniforms.uTime.value = elapsed;
      uniforms.uSunDir.value.copy(sunDir);
      uniforms.uSunColor.value.setHex(preset.sunColor);
      uniforms.uSkyHorizon.value.setHex(preset.skyHorizon);
      uniforms.uFogColor.value.setHex(preset.fogColor);
    },
  };
}
