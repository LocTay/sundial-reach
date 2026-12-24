// Atmospheric gradient sky dome, directional sun lighting, drifting clouds, wind ribbons, and thermal columns.

import * as THREE from 'three';
import { THERMAL_COLUMNS, TIME_PRESETS } from './config.js';
import { sampleTerrainHeight } from './terrain.js';

const SKY_VERTEX = `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAGMENT = `
  uniform vec3 uTopColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  varying vec3 vDir;

  void main() {
    vec3 d = normalize(vDir);
    float h = clamp(d.y, 0.0, 1.0);
    vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.56));

    // Warm horizon glow band
    float band = exp(-abs(d.y) * 9.0);
    col = mix(col, uHorizonColor * 1.12, band * 0.45);

    // Sun halo & crisp solar disc
    float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
    col += uSunColor * pow(sunDot, 12.0) * 0.42;
    col += vec3(1.0, 0.96, 0.86) * smoothstep(0.9965, 0.9992, sunDot) * 1.4;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createSkyAndAtmosphere(scene) {
  const group = new THREE.Group();
  group.name = 'SkyAndAtmosphere';

  // Sky Dome
  const skyUniforms = {
    uTopColor: { value: new THREE.Color(TIME_PRESETS[0].skyTop) },
    uHorizonColor: { value: new THREE.Color(TIME_PRESETS[0].skyHorizon) },
    uSunDir: { value: new THREE.Vector3(0.5, 0.4, -0.7).normalize() },
    uSunColor: { value: new THREE.Color(TIME_PRESETS[0].sunColor) },
  };
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(1250, 32, 20),
    new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
    })
  );
  group.add(skyDome);

  // Lighting rig
  const hemiLight = new THREE.HemisphereLight(
    TIME_PRESETS[0].hemiSky,
    TIME_PRESETS[0].hemiGround,
    TIME_PRESETS[0].hemiIntensity
  );
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(TIME_PRESETS[0].sunColor, TIME_PRESETS[0].sunIntensity);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 20;
  sunLight.shadow.camera.far = 900;
  const sc = 360;
  sunLight.shadow.camera.left = -sc;
  sunLight.shadow.camera.right = sc;
  sunLight.shadow.camera.top = sc;
  sunLight.shadow.camera.bottom = -sc;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Stylized drifting cloud clusters across the upper sky
  const cloudGroup = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xfff6ea,
    roughness: 0.95,
    metalness: 0.0,
    emissive: 0x3b2a1c,
    emissiveIntensity: 0.16,
  });
  const clouds = [];
  for (let i = 0; i < 24; i++) {
    const cluster = new THREE.Group();
    const ang = (i / 24) * Math.PI * 2 + (i % 3) * 0.25;
    const dist = 210 + (i % 5) * 115;
    const y = 118 + (i % 4) * 26;
    cluster.position.set(Math.cos(ang) * dist, y, Math.sin(ang) * dist);
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(14 + (p % 2) * 8, 1), cloudMat);
      puff.scale.set(1.6, 0.55, 1.15);
      puff.position.set((p - 1) * 15, (p % 2) * 3.5, (p % 3 - 1) * 7);
      cluster.add(puff);
    }
    cloudGroup.add(cluster);
    clouds.push({ mesh: cluster, speed: 2.2 + (i % 4) * 0.7 });
  }
  group.add(cloudGroup);

  // Visible flowing wind ribbons showing wind direction for Windskiff boosts
  const windRibbons = [];
  const ribbonMat = new THREE.MeshBasicMaterial({
    color: 0xfff0c8,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 28; i++) {
    const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(18, 0.65), ribbonMat);
    ribbon.rotation.x = -Math.PI / 2;
    const rx = ((i * 137) % 860) - 430;
    const rz = ((i * 251) % 860) - 430;
    const ry = 8 + (i % 6) * 9;
    ribbon.position.set(rx, ry, rz);
    group.add(ribbon);
    windRibbons.push({ mesh: ribbon, baseY: ry, phase: i * 0.7 });
  }

  // Rising golden thermal updraft rings for Wind-Glider shortcuts
  const thermalVisuals = [];
  const thermalMat = new THREE.MeshBasicMaterial({
    color: 0xffdf88,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
  });
  for (const col of THERMAL_COLUMNS) {
    const baseY = Math.max(2, sampleTerrainHeight(col.x, col.z));
    const rings = [];
    for (let r = 0; r < 5; r++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(col.radius * (0.45 + r * 0.08), 0.32, 6, 28), thermalMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(col.x, baseY + r * 12, col.z);
      group.add(ring);
      rings.push(ring);
    }
    thermalVisuals.push({ col, baseY, rings });
  }

  scene.add(group);

  let presetIndex = 0;
  let windAngle = Math.PI * 0.22; // Wind blowing gently NE
  const sunDir = new THREE.Vector3();

  function applyPreset(index) {
    presetIndex = ((index % TIME_PRESETS.length) + TIME_PRESETS.length) % TIME_PRESETS.length;
    const p = TIME_PRESETS[presetIndex];
    skyUniforms.uTopColor.value.setHex(p.skyTop);
    skyUniforms.uHorizonColor.value.setHex(p.skyHorizon);
    skyUniforms.uSunColor.value.setHex(p.sunColor);

    const elev = p.sunElevation;
    const azim = p.sunAzimuth;
    sunDir.set(
      Math.cos(elev) * Math.cos(azim),
      Math.sin(elev),
      Math.cos(elev) * Math.sin(azim)
    ).normalize();
    skyUniforms.uSunDir.value.copy(sunDir);

    sunLight.color.setHex(p.sunColor);
    sunLight.intensity = p.sunIntensity;
    hemiLight.color.setHex(p.hemiSky);
    hemiLight.groundColor.setHex(p.hemiGround);
    hemiLight.intensity = p.hemiIntensity;
    scene.fog = new THREE.FogExp2(p.fogColor, 0.00095);
    return p;
  }

  applyPreset(0);

  return {
    sunDir,
    getPreset: () => TIME_PRESETS[presetIndex],
    cycleTimePreset() {
      return applyPreset(presetIndex + 1);
    },
    setTimePreset(idx) {
      return applyPreset(idx);
    },
    getWindVector() {
      return { x: Math.cos(windAngle), z: Math.sin(windAngle), angle: windAngle, knots: 14 };
    },
    update(dt, elapsed, focusPos) {
      // Gently meander the trade wind over time
      windAngle = Math.PI * 0.22 + Math.sin(elapsed * 0.04) * 0.35;
      const wx = Math.cos(windAngle);
      const wz = Math.sin(windAngle);

      // Keep shadow frustum centered near player for razor-sharp shadows
      sunLight.position.set(
        focusPos.x + sunDir.x * 340,
        focusPos.y + sunDir.y * 340,
        focusPos.z + sunDir.z * 340
      );
      sunLight.target.position.set(focusPos.x, focusPos.y, focusPos.z);

      // Drift clouds
      for (const c of clouds) {
        c.mesh.position.x += wx * c.speed * dt;
        c.mesh.position.z += wz * c.speed * dt;
        if (c.mesh.position.x > 640) c.mesh.position.x = -640;
        if (c.mesh.position.x < -640) c.mesh.position.x = 640;
        if (c.mesh.position.z > 640) c.mesh.position.z = -640;
        if (c.mesh.position.z < -640) c.mesh.position.z = 640;
      }

      // Move wind ribbons along the wind vector
      for (const r of windRibbons) {
        r.mesh.position.x += wx * 28 * dt;
        r.mesh.position.z += wz * 28 * dt;
        r.mesh.position.y = r.baseY + Math.sin(elapsed * 2 + r.phase) * 1.4;
        r.mesh.rotation.z = -windAngle;
        if (r.mesh.position.x > 460) r.mesh.position.x = -460;
        if (r.mesh.position.x < -460) r.mesh.position.x = 460;
        if (r.mesh.position.z > 460) r.mesh.position.z = -460;
        if (r.mesh.position.z < -460) r.mesh.position.z = 460;
      }

      // Animate rising thermal rings
      for (const tv of thermalVisuals) {
        const span = tv.col.topY - tv.baseY;
        tv.rings.forEach((ring, idx) => {
          const prog = ((elapsed * 0.24 + idx / tv.rings.length) % 1);
          ring.position.y = tv.baseY + prog * span;
          ring.rotation.z = elapsed * 1.4 + idx;
          const s = 0.72 + Math.sin(prog * Math.PI) * 0.42;
          ring.scale.set(s, s, 1);
        });
      }
    },
  };
}
