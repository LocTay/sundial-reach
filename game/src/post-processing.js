// Linear-HDR MSAA Render Target + Soft HDR Bloom Pass + ACES Filmic Tone Mapping & Single-Pass sRGB Output.

import * as THREE from 'three';

const QUAD_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const BLOOM_EXTRACT_BLUR_FRAG = `
  uniform sampler2D tHdr;
  uniform vec2 uTexel;
  uniform float uThreshold;
  varying vec2 vUv;

  vec3 extractBright(vec3 c) {
    float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
    float soft = clamp((lum - uThreshold + 0.35) / 0.70, 0.0, 1.0);
    float contrib = max(lum - uThreshold, 0.0) + soft * soft * 0.28;
    return c * (contrib / max(lum, 0.0001));
  }

  void main() {
    // 13-tap wide tent filter in Linear HDR space (only highlights > uThreshold bloom!)
    vec3 sum = extractBright(texture2D(tHdr, vUv).rgb) * 0.22;
    vec2 r1 = uTexel * 2.2;
    vec2 r2 = uTexel * 5.0;

    sum += extractBright(texture2D(tHdr, vUv + vec2( r1.x,  r1.y)).rgb) * 0.11;
    sum += extractBright(texture2D(tHdr, vUv + vec2(-r1.x,  r1.y)).rgb) * 0.11;
    sum += extractBright(texture2D(tHdr, vUv + vec2( r1.x, -r1.y)).rgb) * 0.11;
    sum += extractBright(texture2D(tHdr, vUv + vec2(-r1.x, -r1.y)).rgb) * 0.11;

    sum += extractBright(texture2D(tHdr, vUv + vec2( r2.x,  0.0)).rgb) * 0.085;
    sum += extractBright(texture2D(tHdr, vUv + vec2(-r2.x,  0.0)).rgb) * 0.085;
    sum += extractBright(texture2D(tHdr, vUv + vec2( 0.0,  r2.y)).rgb) * 0.085;
    sum += extractBright(texture2D(tHdr, vUv + vec2( 0.0, -r2.y)).rgb) * 0.085;

    gl_FragColor = vec4(sum, 1.0);
  }
`;

const COMPOSITE_ACES_FRAG = `
  uniform sampler2D tHdr;
  uniform sampler2D tBloom;
  uniform float uBloomStrength;
  uniform float uExposure;
  varying vec2 vUv;

  vec3 acesFilmic(vec3 x) {
    const float a = 2.51;
    const float b = 0.03;
    const float c = 2.43;
    const float d = 0.59;
    const float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  void main() {
    vec3 hdr = texture2D(tHdr, vUv).rgb;
    vec3 bloom = texture2D(tBloom, vUv).rgb;
    vec3 combined = (hdr + bloom * uBloomStrength) * uExposure;

    // Painterly Studio Ghibli sunlit saturation lift, warm-highlight / cool-teal shadow split-tone & subtle vignette
    vec3 mapped = acesFilmic(combined);
    float luma = dot(mapped, vec3(0.2126, 0.7152, 0.0722));
    mapped = mix(vec3(luma), mapped, 1.13);

    // Subtle filmic split-toning: warm sunlit gold highlights + crisp Mediterranean turquoise-slate shadows
    vec3 shadowLift = vec3(-0.008, 0.006, 0.014) * (1.0 - smoothstep(0.05, 0.45, luma));
    vec3 highlightWarm = vec3(0.016, 0.008, -0.006) * smoothstep(0.50, 0.95, luma);
    mapped = clamp(mapped + shadowLift + highlightWarm, 0.0, 1.0);

    vec2 centered = vUv - 0.5;
    float vig = 1.0 - dot(centered, centered) * 0.20;
    mapped *= vig;

    // Single Linear -> sRGB encoding to display framebuffer
    vec3 srgb = pow(clamp(mapped, 0.0, 1.0), vec3(1.0 / 2.2));
    gl_FragColor = vec4(srgb, 1.0);
  }
`;

export function createHdrPostProcessor(renderer) {
  const size = new THREE.Vector2();
  renderer.getDrawingBufferSize(size);
  const w = Math.max(2, size.x);
  const h = Math.max(2, size.y);

  const hdrTarget = new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    samples: 4,
    depthBuffer: true,
  });

  const bloomTarget = new THREE.WebGLRenderTarget(Math.max(2, Math.floor(w * 0.5)), Math.max(2, Math.floor(h * 0.5)), {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
  });

  const orthoScene = new THREE.Scene();
  const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = new THREE.PlaneGeometry(2, 2);

  const bloomMat = new THREE.ShaderMaterial({
    vertexShader: QUAD_VERT,
    fragmentShader: BLOOM_EXTRACT_BLUR_FRAG,
    uniforms: {
      tHdr: { value: hdrTarget.texture },
      uTexel: { value: new THREE.Vector2(1 / bloomTarget.width, 1 / bloomTarget.height) },
      uThreshold: { value: 1.02 },
    },
    depthTest: false,
    depthWrite: false,
  });

  const compositeMat = new THREE.ShaderMaterial({
    vertexShader: QUAD_VERT,
    fragmentShader: COMPOSITE_ACES_FRAG,
    uniforms: {
      tHdr: { value: hdrTarget.texture },
      tBloom: { value: bloomTarget.texture },
      uBloomStrength: { value: 0.32 },
      uExposure: { value: 1.07 },
    },
    depthTest: false,
    depthWrite: false,
  });

  const quad = new THREE.Mesh(quadGeo, bloomMat);
  orthoScene.add(quad);

  return {
    resize(pixelW, pixelH) {
      const pw = Math.max(2, pixelW);
      const ph = Math.max(2, pixelH);
      hdrTarget.setSize(pw, ph);
      const bw = Math.max(2, Math.floor(pw * 0.5));
      const bh = Math.max(2, Math.floor(ph * 0.5));
      bloomTarget.setSize(bw, bh);
      bloomMat.uniforms.uTexel.value.set(1 / bw, 1 / bh);
    },
    renderFrame(scene, camera) {
      renderer.setRenderTarget(hdrTarget);
      renderer.clear();
      renderer.render(scene, camera);

      quad.material = bloomMat;
      renderer.setRenderTarget(bloomTarget);
      renderer.render(orthoScene, orthoCam);

      quad.material = compositeMat;
      renderer.setRenderTarget(null);
      renderer.render(orthoScene, orthoCam);
    },
  };
}
