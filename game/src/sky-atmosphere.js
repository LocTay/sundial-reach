// GLSL Rayleigh/Mie atmospheric sky dome with procedural volumetric-lit FBM cumulus & cirrus clouds (zero sphere cotton-balls!).

import * as THREE from 'three';
import { sampleContinentalHeight } from './terrain-erosion.js';
import { THERMAL_COLUMNS, TIME_PRESETS } from './world-config.js';

const SKY_VERT = `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAG = `
  uniform float uTime;
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uCloudLight;
  uniform vec3 uCloudShadow;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  varying vec3 vDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = p * 2.04 + vec2(13.7, -9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 d = normalize(vDir);
    float h = clamp(d.y, 0.0, 1.0);
    vec3 L = normalize(uSunDir);

    // 1. Atmospheric gradient + warm horizon glow
    vec3 mid = mix(uHorizon, uZenith, 0.48);
    vec3 sky = mix(uHorizon, mid, smoothstep(0.0, 0.25, h));
    sky = mix(sky, uZenith, smoothstep(0.20, 0.86, h));

    float horizonBand = exp(-abs(d.y) * 8.0);
    sky = mix(sky, uHorizon * 1.16, horizonBand * 0.46);

    // 2. Solar Mie corona, crepuscular rays & warm golden scatter
    float sunDot = max(dot(d, L), 0.0);
    sky += uSunColor * pow(sunDot, 5.0) * 0.30;
    sky += uSunColor * pow(sunDot, 26.0) * 0.58;

    // Subtle painterly crepuscular sunbeams radiating across sky dome
    float rayAng = atan(d.y - L.y, dot(normalize(vec2(d.x, d.z) + vec2(0.0001)), normalize(vec2(-L.z, L.x) + vec2(0.0001))));
    float crepuscular = (0.5 + 0.5 * sin(rayAng * 9.0 + uTime * 0.08)) * pow(sunDot, 7.0) * smoothstep(-0.02, 0.25, d.y);
    sky += uSunColor * crepuscular * 0.20;

    // 3. Painterly volumetric-shaded FBM Cumulus & Cirrus Clouds projected onto sky dome!
    if (d.y > 0.02) {
      vec2 skyUv = d.xz / (d.y + 0.16);
      vec2 windDrift = vec2(uTime * 0.012, uTime * 0.008);

      // High wispy cirrus layer
      float cirrus = fbm(skyUv * 1.35 - windDrift * 0.6);
      float cirrusMask = smoothstep(0.56, 0.88, cirrus) * smoothstep(0.04, 0.34, d.y) * (1.0 - smoothstep(0.52, 0.95, d.y));
      sky = mix(sky, uCloudLight * 1.10, cirrusMask * 0.34);

      // Sculpted Miyazaki cumulus billows with directional sun rim-lighting & cool lavender-blue undersides!
      vec2 cumUv = skyUv * 0.72 + windDrift;
      float density = fbm(cumUv);
      float densityLit = fbm(cumUv + L.xz * 0.10);
      float cloudAlpha = smoothstep(0.47, 0.72, density) * smoothstep(0.02, 0.18, d.y) * (1.0 - smoothstep(0.54, 0.90, d.y));

      if (cloudAlpha > 0.005) {
        float lightGrad = clamp(0.48 + (density - densityLit) * 3.6 + d.y * 0.48, 0.0, 1.0);
        vec3 cloudCol = mix(uCloudShadow, uCloudLight, lightGrad);
        float silverLining = pow(sunDot, 7.0) * (1.0 - smoothstep(0.48, 0.76, density));
        cloudCol += uSunColor * silverLining * 0.95;
        sky = mix(sky, cloudCol, cloudAlpha * 0.94);
      }
    }

    // Crisp HDR solar core above clouds
    sky += vec3(1.4, 1.3, 1.1) * smoothstep(0.9964, 0.9991, sunDot);

    gl_FragColor = vec4(sky, 1.0);
  }
`;

export function createAtmosphericSkyShader(scene) {
  const group = new THREE.Group();
  group.name = 'AtmosphericSkyRig';

  const p0 = TIME_PRESETS[0];
  const skyUniforms = {
    uTime: { value: 0 },
    uZenith: { value: new THREE.Color(p0.skyZenith) },
    uHorizon: { value: new THREE.Color(p0.skyHorizon) },
    uCloudLight: { value: new THREE.Color(p0.cloudLight) },
    uCloudShadow: { value: new THREE.Color(p0.cloudShadow) },
    uSunDir: { value: new THREE.Vector3(0.5, 0.35, -0.7).normalize() },
    uSunColor: { value: new THREE.Color(p0.sunColor) },
  };

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(1650, 40, 24),
    new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
    })
  );
  group.add(skyDome);

  const hemiLight = new THREE.HemisphereLight(p0.hemiSky, p0.hemiGround, p0.hemiIntensity);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(p0.sunColor, p0.sunIntensity);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 15;
  sunLight.shadow.camera.far = 950;
  const sc = 340;
  sunLight.shadow.camera.left = -sc;
  sunLight.shadow.camera.right = sc;
  sunLight.shadow.camera.top = sc;
  sunLight.shadow.camera.bottom = -sc;
  sunLight.shadow.bias = -0.0004;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Soft feathered sinuous trade-wind breeze ribbons across the sky (zero rigid flat bars!)
  const windRibbons = [];
  const wCanvas = document.createElement('canvas');
  wCanvas.width = 128;
  wCanvas.height = 16;
  const wCtx = wCanvas.getContext('2d');
  const wGrad = wCtx.createLinearGradient(0, 0, 128, 0);
  wGrad.addColorStop(0, 'rgba(255, 246, 218, 0.0)');
  wGrad.addColorStop(0.25, 'rgba(255, 246, 218, 0.55)');
  wGrad.addColorStop(0.65, 'rgba(255, 246, 218, 0.85)');
  wGrad.addColorStop(1, 'rgba(255, 246, 218, 0.0)');
  wCtx.fillStyle = wGrad;
  wCtx.fillRect(0, 3, 128, 10);
  const windTex = new THREE.CanvasTexture(wCanvas);

  const ribbonGeo = new THREE.PlaneGeometry(18, 0.42, 12, 1);
  const rPos = ribbonGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const x = rPos.getX(i);
    rPos.setZ(i, Math.sin((x / 18) * Math.PI * 2.0) * 0.55);
  }
  ribbonGeo.rotateX(-Math.PI / 2);

  const ribbonMat = new THREE.MeshBasicMaterial({
    map: windTex,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 24; i++) {
    const ribbon = new THREE.Mesh(ribbonGeo, ribbonMat);
    const rx = ((i * 157) % 980) - 490;
    const rz = ((i * 263) % 980) - 490;
    const ry = 18 + (i % 6) * 11;
    ribbon.position.set(rx, ry, rz);
    group.add(ribbon);
    windRibbons.push({ mesh: ribbon, baseY: ry, phase: i * 0.7 });
  }

  // Rising golden thermal updraft rings
  const thermalVisuals = [];
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffe28a,
    transparent: true,
    opacity: 0.46,
    side: THREE.DoubleSide,
  });
  for (const col of THERMAL_COLUMNS) {
    const baseY = Math.max(1.5, sampleContinentalHeight(col.x, col.z));
    const rings = [];
    for (let r = 0; r < 5; r++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(col.radius * (0.4 + r * 0.07), 0.25, 6, 28), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(col.x, baseY + r * 14, col.z);
      group.add(ring);
      rings.push(ring);
    }
    thermalVisuals.push({ col, baseY, rings });
  }

  scene.add(group);

  let presetIndex = 0;
  let windAngle = Math.PI * 0.22;
  const sunDir = new THREE.Vector3();

  function applyPreset(idx) {
    presetIndex = ((idx % TIME_PRESETS.length) + TIME_PRESETS.length) % TIME_PRESETS.length;
    const p = TIME_PRESETS[presetIndex];
    skyUniforms.uZenith.value.setHex(p.skyZenith);
    skyUniforms.uHorizon.value.setHex(p.skyHorizon);
    skyUniforms.uCloudLight.value.setHex(p.cloudLight);
    skyUniforms.uCloudShadow.value.setHex(p.cloudShadow);
    skyUniforms.uSunColor.value.setHex(p.sunColor);

    sunDir.set(
      Math.cos(p.sunElevation) * Math.cos(p.sunAzimuth),
      Math.sin(p.sunElevation),
      Math.cos(p.sunElevation) * Math.sin(p.sunAzimuth)
    ).normalize();
    skyUniforms.uSunDir.value.copy(sunDir);

    sunLight.color.setHex(p.sunColor);
    sunLight.intensity = p.sunIntensity;
    hemiLight.color.setHex(p.hemiSky);
    hemiLight.groundColor.setHex(p.hemiGround);
    hemiLight.intensity = p.hemiIntensity;
    scene.fog = new THREE.FogExp2(p.fogColor, 0.00046);
    return p;
  }

  applyPreset(0);

  return {
    sunDir,
    getPreset: () => TIME_PRESETS[presetIndex],
    cycleTimePreset: () => applyPreset(presetIndex + 1),
    setTimePreset: (idx) => applyPreset(idx),
    getWindVector: () => ({ x: Math.cos(windAngle), z: Math.sin(windAngle), angle: windAngle, knots: 15, cardinal: 'NE' }),
    updateDayNightAndWeather(dt, elapsed, focusPos, shadowTide = null) {
      skyUniforms.uTime.value = elapsed;
      windAngle = Math.PI * 0.22 + Math.sin(elapsed * 0.04) * 0.3;
      const wx = Math.cos(windAngle);
      const wz = Math.sin(windAngle);

      sunLight.position.set(
        focusPos.x + sunDir.x * 340,
        focusPos.y + sunDir.y * 340,
        focusPos.z + sunDir.z * 340
      );
      sunLight.target.position.set(focusPos.x, focusPos.y, focusPos.z);

      for (const r of windRibbons) {
        r.mesh.position.x += wx * 28 * dt;
        r.mesh.position.z += wz * 28 * dt;
        r.mesh.position.y = r.baseY + Math.sin(elapsed * 2 + r.phase) * 1.4;
        r.mesh.rotation.z = -windAngle;
        if (r.mesh.position.x > 500) r.mesh.position.x = -500;
        if (r.mesh.position.x < -500) r.mesh.position.x = 500;
        if (r.mesh.position.z > 500) r.mesh.position.z = -500;
        if (r.mesh.position.z < -500) r.mesh.position.z = 500;
      }

      for (const tv of thermalVisuals) {
        const shaded = shadowTide ? shadowTide.isInShadow(tv.col.x, tv.col.z) : false;
        const span = tv.col.topY - tv.baseY;
        tv.rings.forEach((ring, idx) => {
          const speed = shaded ? 0.08 : 0.28;
          const prog = (elapsed * speed + idx / tv.rings.length) % 1;
          ring.position.y = tv.baseY + prog * span;
          ring.rotation.z = elapsed * (shaded ? 0.5 : 1.5) + idx;
          const s = (shaded ? 0.48 : 0.76) + Math.sin(prog * Math.PI) * (shaded ? 0.16 : 0.42);
          ring.scale.set(s, s, 1);
          ring.visible = !shaded || idx % 2 === 0;
        });
      }
    },
  };
}
