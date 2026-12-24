// Painterly atmospheric sky dome, distant horizon mountain silhouettes, sun shafts, clouds, wind ribbons, and thermals.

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

    // Rich three-stop painterly sky gradient
    vec3 midSky = mix(uHorizonColor, uTopColor, 0.52);
    vec3 col = mix(uHorizonColor, midSky, smoothstep(0.0, 0.28, h));
    col = mix(col, uTopColor, smoothstep(0.22, 0.88, h));

    // Subtle high-altitude wispy cirrus streaks
    float cirrus = sin(d.x * 9.0 + d.z * 5.0) * cos(d.z * 7.0 - d.x * 4.0);
    float cirrusMask = smoothstep(0.18, 0.55, h) * (1.0 - smoothstep(0.55, 0.92, h));
    col += uHorizonColor * max(0.0, cirrus) * cirrusMask * 0.09;

    // Warm atmospheric horizon glow band
    float band = exp(-abs(d.y) * 8.5);
    col = mix(col, uHorizonColor * 1.15, band * 0.48);

    // Golden solar corona, atmospheric scatter & crisp sun disc
    float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
    col += uSunColor * pow(sunDot, 7.0) * 0.28;
    col += uSunColor * pow(sunDot, 28.0) * 0.52;
    col += vec3(1.0, 0.98, 0.90) * smoothstep(0.9962, 0.9990, sunDot) * 1.65;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createSkyAndAtmosphere(scene) {
  const group = new THREE.Group();
  group.name = 'SkyAndAtmosphere';

  const skyUniforms = {
    uTopColor: { value: new THREE.Color(TIME_PRESETS[0].skyTop) },
    uHorizonColor: { value: new THREE.Color(TIME_PRESETS[0].skyHorizon) },
    uSunDir: { value: new THREE.Vector3(0.5, 0.4, -0.7).normalize() },
    uSunColor: { value: new THREE.Color(TIME_PRESETS[0].sunColor) },
  };
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(1350, 36, 24),
    new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
    })
  );
  group.add(skyDome);

  // Distant misty archipelago mountain silhouettes ringing the outer horizon (massive sense of world scale!)
  const silhouetteMat = new THREE.MeshBasicMaterial({
    color: 0xdab894,
    transparent: true,
    opacity: 0.42,
    fog: false,
  });
  const horizonRing = new THREE.Group();
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + (i % 2) * 0.06;
    const dist = 1020 + (i % 3) * 75;
    const peakH = 55 + ((i * 37) % 68);
    const width = 95 + ((i * 53) % 85);
    const mt = new THREE.Mesh(new THREE.ConeGeometry(width, peakH, 5), silhouetteMat);
    mt.scale.set(1.35, 1, 0.55);
    mt.position.set(Math.cos(a) * dist, peakH * 0.36 - 8, Math.sin(a) * dist);
    mt.rotation.y = -a + Math.PI * 0.5;
    horizonRing.add(mt);
  }
  group.add(horizonRing);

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
  const sc = 340;
  sunLight.shadow.camera.left = -sc;
  sunLight.shadow.camera.right = sc;
  sunLight.shadow.camera.top = sc;
  sunLight.shadow.camera.bottom = -sc;
  sunLight.shadow.bias = -0.0004;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Painterly rim-lit cumulus cloud ships
  const cloudGroup = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xfff8ee,
    roughness: 0.92,
    metalness: 0.0,
    emissive: 0x7c5438,
    emissiveIntensity: 0.24,
  });
  const clouds = [];
  for (let i = 0; i < 26; i++) {
    const cluster = new THREE.Group();
    const ang = (i / 26) * Math.PI * 2 + (i % 3) * 0.22;
    const dist = 240 + (i % 5) * 120;
    const y = 132 + (i % 4) * 24;
    cluster.position.set(Math.cos(ang) * dist, y, Math.sin(ang) * dist);
    const puffs = 4 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(12 + (p % 3) * 6, 12, 10), cloudMat);
      puff.scale.set(1.75, 0.58, 1.12);
      puff.position.set((p - 1.5) * 13, (p % 2) * 3.8, ((p % 3) - 1) * 6);
      cluster.add(puff);
    }
    cloudGroup.add(cluster);
    clouds.push({ mesh: cluster, speed: 2.0 + (i % 4) * 0.65 });
  }
  group.add(cloudGroup);

  // Flowing golden wind ribbons
  const windRibbons = [];
  const ribbonMat = new THREE.MeshBasicMaterial({
    color: 0xfff2cc,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 30; i++) {
    const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(20, 0.55), ribbonMat);
    ribbon.rotation.x = -Math.PI / 2;
    const rx = ((i * 137) % 860) - 430;
    const rz = ((i * 251) % 860) - 430;
    const ry = 9 + (i % 6) * 9;
    ribbon.position.set(rx, ry, rz);
    group.add(ribbon);
    windRibbons.push({ mesh: ribbon, baseY: ry, phase: i * 0.7 });
  }

  // Rising golden thermal updraft vortices + subtle warm air shimmer
  const thermalVisuals = [];
  const thermalRingMat = new THREE.MeshBasicMaterial({
    color: 0xffdf85,
    transparent: true,
    opacity: 0.46,
    side: THREE.DoubleSide,
  });
  const thermalShaftMat = new THREE.MeshBasicMaterial({
    color: 0xffd978,
    transparent: true,
    opacity: 0.035,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  for (const col of THERMAL_COLUMNS) {
    const baseY = Math.max(1.5, sampleTerrainHeight(col.x, col.z));
    const shaftH = col.topY - baseY;
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(col.radius * 0.62, col.radius * 0.42, shaftH, 16, 1, true),
      thermalShaftMat
    );
    shaft.position.set(col.x, baseY + shaftH * 0.5, col.z);
    group.add(shaft);

    const rings = [];
    for (let r = 0; r < 5; r++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(col.radius * (0.42 + r * 0.07), 0.28, 6, 28), thermalRingMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(col.x, baseY + r * 12, col.z);
      group.add(ring);
      rings.push(ring);
    }
    thermalVisuals.push({ col, baseY, rings });
  }

  scene.add(group);

  let presetIndex = 0;
  let windAngle = Math.PI * 0.22;
  const sunDir = new THREE.Vector3();

  function applyPreset(index) {
    presetIndex = ((index % TIME_PRESETS.length) + TIME_PRESETS.length) % TIME_PRESETS.length;
    const p = TIME_PRESETS[presetIndex];
    skyUniforms.uTopColor.value.setHex(p.skyTop);
    skyUniforms.uHorizonColor.value.setHex(p.skyHorizon);
    skyUniforms.uSunColor.value.setHex(p.sunColor);
    silhouetteMat.color.setHex(p.fogColor).lerp(new THREE.Color(p.skyTop), 0.28);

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
    scene.fog = new THREE.FogExp2(p.fogColor, 0.00056);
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
      windAngle = Math.PI * 0.22 + Math.sin(elapsed * 0.04) * 0.35;
      const wx = Math.cos(windAngle);
      const wz = Math.sin(windAngle);

      sunLight.position.set(
        focusPos.x + sunDir.x * 340,
        focusPos.y + sunDir.y * 340,
        focusPos.z + sunDir.z * 340
      );
      sunLight.target.position.set(focusPos.x, focusPos.y, focusPos.z);

      for (const c of clouds) {
        c.mesh.position.x += wx * c.speed * dt;
        c.mesh.position.z += wz * c.speed * dt;
        if (c.mesh.position.x > 660) c.mesh.position.x = -660;
        if (c.mesh.position.x < -660) c.mesh.position.x = 660;
        if (c.mesh.position.z > 660) c.mesh.position.z = -660;
        if (c.mesh.position.z < -660) c.mesh.position.z = 660;
      }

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

      for (const tv of thermalVisuals) {
        const span = tv.col.topY - tv.baseY;
        tv.rings.forEach((ring, idx) => {
          const prog = (elapsed * 0.24 + idx / tv.rings.length) % 1;
          ring.position.y = tv.baseY + prog * span;
          ring.rotation.z = elapsed * 1.4 + idx;
          const s = 0.72 + Math.sin(prog * Math.PI) * 0.42;
          ring.scale.set(s, s, 1);
        });
      }
    },
  };
}
