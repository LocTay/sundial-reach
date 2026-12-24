// Stylized GLSL ocean shader with shoreline depth foam, animated swells, Fresnel reflection, and sun glitter.

import * as THREE from 'three';
import { WORLD_CONFIG } from './config.js';
import { sampleTerrainHeight } from './terrain.js';

function createTerrainHeightTexture(resolution = 192) {
  const data = new Uint8Array(resolution * resolution * 4);
  const half = WORLD_CONFIG.halfSize;
  const span = WORLD_CONFIG.size;

  for (let iy = 0; iy < resolution; iy++) {
    const z = -half + (iy / (resolution - 1)) * span;
    for (let ix = 0; ix < resolution; ix++) {
      const x = -half + (ix / (resolution - 1)) * span;
      const h = sampleTerrainHeight(x, z);
      // Map height [-12, 48] into [0, 255]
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
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    float w1 = sin(wp.x * 0.055 + uTime * 1.45) * 0.22;
    float w2 = cos(wp.z * 0.068 - uTime * 1.15) * 0.18;
    float w3 = sin((wp.x + wp.z) * 0.032 + uTime * 0.85) * 0.14;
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
  varying vec2 vUv;

  void main() {
    vec2 mapUv = (vWorldPos.xz + uWorldSize * 0.5) / uWorldSize;
    float hSample = texture2D(uHeightMap, clamp(mapUv, 0.0, 1.0)).r;
    float terrainH = hSample * 60.0 - 12.0;
    float waterDepth = max(0.0, vWorldPos.y - terrainH);

    // Analytic wave normal for shimmering highlights
    float nx = cos(vWorldPos.x * 0.09 + uTime * 1.6) * 0.11 + cos((vWorldPos.x - vWorldPos.z) * 0.14 + uTime * 1.2) * 0.06;
    float nz = -sin(vWorldPos.z * 0.10 - uTime * 1.35) * 0.11 + sin((vWorldPos.x + vWorldPos.z) * 0.12 + uTime * 0.9) * 0.06;
    vec3 N = normalize(vec3(-nx, 1.0, -nz));
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);

    // Shallow turquoise shoals blending into deep Mediterranean cobalt
    vec3 shallowCol = vec3(0.20, 0.78, 0.76);
    vec3 midCol     = vec3(0.08, 0.45, 0.64);
    vec3 deepCol    = vec3(0.04, 0.22, 0.40);

    float tShallow = smoothstep(0.0, 4.8, waterDepth);
    float tDeep = smoothstep(3.5, 11.5, waterDepth);
    vec3 waterCol = mix(shallowCol, midCol, tShallow);
    waterCol = mix(waterCol, deepCol, tDeep);

    // Fresnel sky bounce
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);
    waterCol = mix(waterCol, uSkyHorizon * 0.95, fresnel * 0.62);

    // Golden sun specular sparkle
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 96.0);
    float broadSpec = pow(max(dot(N, H), 0.0), 18.0) * 0.18;
    waterCol += uSunColor * (spec * 1.35 + broadSpec);

    // Animated shoreline whitecap foam rings around islands & causeways
    float ripple = sin(waterDepth * 3.8 - uTime * 2.8 + sin(vWorldPos.x * 0.15) * 1.4);
    float shoreFoam = (1.0 - smoothstep(0.15, 2.3, waterDepth)) * smoothstep(0.15, 0.85, ripple * 0.5 + 0.55);
    float innerEdge = 1.0 - smoothstep(0.0, 0.65, waterDepth);
    float foam = clamp(shoreFoam * 0.72 + innerEdge * 0.85, 0.0, 1.0);
    waterCol = mix(waterCol, vec3(0.95, 0.98, 0.98), foam * 0.85);

    // Atmospheric distance fog dissolving cleanly into horizon before ocean disc edge
    float dist = length(cameraPosition - vWorldPos);
    float fogFactor = smoothstep(260.0, 920.0, dist);
    waterCol = mix(waterCol, uFogColor, fogFactor);

    gl_FragColor = vec4(waterCol, 0.95);
  }
`;

export function createOceanSystem() {
  const heightMap = createTerrainHeightTexture(192);
  const geo = new THREE.CircleGeometry(2400, 96);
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
