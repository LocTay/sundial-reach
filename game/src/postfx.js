// Custom MSAA + Golden Bloom + Cinematic Color-Grading Post-Processing Pipeline (pure Three.js, zero external imports).

import * as THREE from 'three';

const FULLSCREEN_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// Extracts bright sunlit highlights, glowing lanterns, relays, and sky horizon for soft golden bloom
const BRIGHT_BLUR_FRAG = `
  uniform sampler2D tDiffuse;
  uniform vec2 uTexel;
  uniform vec2 uDir;
  uniform float uThreshold;
  varying vec2 vUv;

  vec3 tapBright(vec2 uv) {
    vec3 c = texture2D(tDiffuse, uv).rgb;
    float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
    float knee = smoothstep(uThreshold, uThreshold + 0.55, luma);
    return c * knee;
  }

  void main() {
    // 9-tap Gaussian blur along uDir
    vec2 stepUv = uTexel * uDir;
    vec3 sum = vec3(0.0);
    sum += tapBright(vUv - stepUv * 4.0) * 0.051;
    sum += tapBright(vUv - stepUv * 3.0) * 0.091;
    sum += tapBright(vUv - stepUv * 2.0) * 0.122;
    sum += tapBright(vUv - stepUv * 1.0) * 0.153;
    sum += tapBright(vUv)                * 0.166;
    sum += tapBright(vUv + stepUv * 1.0) * 0.153;
    sum += tapBright(vUv + stepUv * 2.0) * 0.122;
    sum += tapBright(vUv + stepUv * 3.0) * 0.091;
    sum += tapBright(vUv + stepUv * 4.0) * 0.051;
    gl_FragColor = vec4(sum, 1.0);
  }
`;

const COMPOSITE_FRAG = `
  uniform sampler2D tScene;
  uniform sampler2D tBloom;
  uniform float uBloomStrength;
  varying vec2 vUv;

  vec3 acesFilm(vec3 x) {
    const float a = 2.51;
    const float b = 0.03;
    const float c = 2.43;
    const float d = 0.59;
    const float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  void main() {
    vec3 hdr = texture2D(tScene, vUv).rgb;
    vec3 bloom = texture2D(tBloom, vUv).rgb;

    vec3 combined = hdr + bloom * uBloomStrength;

    // Warm sunlit ACES tone mapping + subtle saturation lift
    vec3 mapped = acesFilm(combined * 1.04);
    float luma = dot(mapped, vec3(0.299, 0.587, 0.114));
    mapped = mix(vec3(luma), mapped, 1.12);

    // Gentle framing vignette so distant horizon & HUD pop cleanly
    vec2 centered = vUv - 0.5;
    float vig = 1.0 - dot(centered, centered) * 0.26;
    mapped *= clamp(vig, 0.82, 1.0);

    // Linear to sRGB output
    mapped = pow(max(mapped, vec3(0.0)), vec3(1.0 / 2.2));
    gl_FragColor = vec4(mapped, 1.0);
  }
`;

export function createPostProcessor(renderer) {
  const size = new THREE.Vector2();
  renderer.getDrawingBufferSize(size);
  const w = Math.max(2, size.x);
  const h = Math.max(2, size.y);

  const sceneTarget = new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType,
    samples: 4,
    depthBuffer: true,
  });

  const bloomW = Math.max(2, Math.floor(w * 0.35));
  const bloomH = Math.max(2, Math.floor(h * 0.35));
  const bloomTargetA = new THREE.WebGLRenderTarget(bloomW, bloomH, {
    type: THREE.HalfFloatType,
    depthBuffer: false,
  });
  const bloomTargetB = new THREE.WebGLRenderTarget(bloomW, bloomH, {
    type: THREE.HalfFloatType,
    depthBuffer: false,
  });

  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const blurUniforms = {
    tDiffuse: { value: null },
    uTexel: { value: new THREE.Vector2(1 / bloomW, 1 / bloomH) },
    uDir: { value: new THREE.Vector2(1, 0) },
    uThreshold: { value: 0.78 },
  };
  const blurMat = new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: BRIGHT_BLUR_FRAG,
    uniforms: blurUniforms,
    depthTest: false,
    depthWrite: false,
  });
  const blurScene = new THREE.Scene();
  blurScene.add(new THREE.Mesh(quadGeo, blurMat));

  const compUniforms = {
    tScene: { value: sceneTarget.texture },
    tBloom: { value: bloomTargetB.texture },
    uBloomStrength: { value: 0.36 },
  };
  const compMat = new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: COMPOSITE_FRAG,
    uniforms: compUniforms,
    depthTest: false,
    depthWrite: false,
  });
  const compScene = new THREE.Scene();
  compScene.add(new THREE.Mesh(quadGeo, compMat));

  function resize() {
    renderer.getDrawingBufferSize(size);
    const nw = Math.max(2, size.x);
    const nh = Math.max(2, size.y);
    sceneTarget.setSize(nw, nh);
    const bw = Math.max(2, Math.floor(nw * 0.35));
    const bh = Math.max(2, Math.floor(nh * 0.35));
    bloomTargetA.setSize(bw, bh);
    bloomTargetB.setSize(bw, bh);
    blurUniforms.uTexel.value.set(1 / bw, 1 / bh);
  }

  function render(scene, camera) {
    // 1. Render main 3D world into MSAA HalfFloat HDR target
    renderer.setRenderTarget(sceneTarget);
    renderer.clear();
    renderer.render(scene, camera);

    // 2. Horizontal HDR bright-pass (threshold > 1.05 so only true emissive & specular highlights bloom!)
    blurUniforms.tDiffuse.value = sceneTarget.texture;
    blurUniforms.uDir.value.set(1.5, 0);
    blurUniforms.uThreshold.value = 1.06;
    renderer.setRenderTarget(bloomTargetA);
    renderer.render(blurScene, orthoCam);

    // 3. Vertical Gaussian blur
    blurUniforms.tDiffuse.value = bloomTargetA.texture;
    blurUniforms.uDir.value.set(0, 1.6);
    blurUniforms.uThreshold.value = 0.0;
    renderer.setRenderTarget(bloomTargetB);
    renderer.render(blurScene, orthoCam);

    // 4. Composite HDR + Bloom + ACES tone map to screen
    renderer.setRenderTarget(null);
    renderer.render(compScene, orthoCam);
  }

  return { resize, render };
}
