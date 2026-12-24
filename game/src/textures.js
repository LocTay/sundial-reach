// Procedural high-resolution Canvas PBR textures & PMREM sky environment map (100% offline, zero external assets).

import * as THREE from 'three';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvasTexture(size, drawFn, repeatX = 1, repeatY = 1, srgb = true) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(renderer) {
  // 1. Painterly Meadow Grass & Wildflower Albedo
  const grassMap = makeCanvasTexture(256, (ctx, S) => {
    const rnd = seeded(101);
    ctx.fillStyle = '#5e8c46';
    ctx.fillRect(0, 0, S, S);

    // Dappled clover & sunlit grass patches
    for (let i = 0; i < 420; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      const r = 4 + rnd() * 14;
      const tone = rnd();
      ctx.fillStyle =
        tone < 0.35 ? 'rgba(74, 118, 52, 0.35)' : tone < 0.75 ? 'rgba(116, 158, 68, 0.32)' : 'rgba(154, 178, 78, 0.25)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Painterly blade strokes (wrapped across edges)
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 1600; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      const h = 4 + rnd() * 7;
      const lean = (rnd() - 0.5) * 4;
      ctx.strokeStyle = rnd() > 0.45 ? 'rgba(138, 182, 82, 0.55)' : 'rgba(54, 92, 40, 0.48)';
      for (const ox of [0, -S, S]) {
        ctx.beginPath();
        ctx.moveTo(x + ox, y);
        ctx.lineTo(x + ox + lean, y - h);
        ctx.stroke();
      }
    }

    // Tiny wildflower flecks
    for (let i = 0; i < 95; i++) {
      ctx.fillStyle = rnd() > 0.4 ? 'rgba(255, 232, 138, 0.75)' : 'rgba(245, 156, 122, 0.7)';
      ctx.fillRect(rnd() * S, rnd() * S, 2, 2);
    }
  });

  // 2. Stratified Limestone & Canyon Rock Texture
  const cliffMap = makeCanvasTexture(256, (ctx, S) => {
    const rnd = seeded(202);
    ctx.fillStyle = '#b9a689';
    ctx.fillRect(0, 0, S, S);

    // Horizontal sedimentary rock strata
    let y = 0;
    while (y < S) {
      const h = 4 + rnd() * 14;
      const v = Math.round(150 + (rnd() - 0.5) * 52);
      ctx.fillStyle = `rgb(${v + 18}, ${v + 6}, ${v - 14})`;
      ctx.fillRect(0, y, S, h);
      ctx.fillStyle = 'rgba(72, 56, 42, 0.28)';
      ctx.fillRect(0, y + h - 1.5, S, 1.5);
      y += h;
    }

    // Vertical weathering fractures & mineral pockets
    ctx.strokeStyle = 'rgba(68, 52, 38, 0.32)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 65; i++) {
      let cx = rnd() * S;
      let cy = rnd() * S;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        cx += (rnd() - 0.5) * 10;
        cy += 6 + rnd() * 12;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }
  });

  // 3. Hand-Laid Sandstone Cobblestone Paving
  const cobbleMap = makeCanvasTexture(256, (ctx, S) => {
    const rnd = seeded(303);
    ctx.fillStyle = '#7e705c';
    ctx.fillRect(0, 0, S, S);

    const rows = 8;
    const cols = 8;
    const cellW = S / cols;
    const cellH = S / rows;

    for (let r = 0; r < rows; r++) {
      const shift = (r % 2) * (cellW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * cellW + shift + 2;
        const y = r * cellH + 2;
        const w = cellW - 4;
        const h = cellH - 4;
        const shade = 196 + Math.round((rnd() - 0.5) * 34);
        ctx.fillStyle = `rgb(${shade + 12}, ${shade + 2}, ${shade - 18})`;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 5);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 248, 228, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }
  });

  // 4. Cut Ashlar Masonry Stonework (for Spire, Viaduct, Lighthouse, Walls)
  const stoneMasonry = makeCanvasTexture(256, (ctx, S) => {
    const rnd = seeded(404);
    ctx.fillStyle = '#cabba0';
    ctx.fillRect(0, 0, S, S);

    const rows = 8;
    const rowH = S / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 4;
      const colW = S / cols;
      const off = (r % 2) * (colW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const v = 212 + Math.round((rnd() - 0.5) * 26);
        ctx.fillStyle = `rgb(${v + 10}, ${v + 3}, ${v - 12})`;
        ctx.fillRect(c * colW + off + 1.5, r * rowH + 1.5, colW - 3, rowH - 3);
      }
    }
    // Subtle plaster speckle
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(70,55,40,0.09)';
      ctx.fillRect(rnd() * S, rnd() * S, 2, 2);
    }
  }, 3, 3);

  // 5. Mediterranean Barrel-Tile Terracotta Roof
  const roofTile = makeCanvasTexture(256, (ctx, S) => {
    const rnd = seeded(505);
    ctx.fillStyle = '#b94e32';
    ctx.fillRect(0, 0, S, S);
    const cols = 12;
    const rows = 8;
    const cw = S / cols;
    const rh = S / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw;
        const y = r * rh;
        const grad = ctx.createLinearGradient(x, y, x + cw, y);
        const tint = Math.round((rnd() - 0.5) * 22);
        grad.addColorStop(0, `rgb(${156 + tint}, ${62 + tint}, ${38 + tint})`);
        grad.addColorStop(0.5, `rgb(${216 + tint}, ${96 + tint}, ${62 + tint})`);
        grad.addColorStop(1, `rgb(${135 + tint}, ${50 + tint}, ${30 + tint})`);
        ctx.fillStyle = grad;
        ctx.fillRect(x, y + 1, cw - 1, rh - 2);
      }
      ctx.fillStyle = 'rgba(58, 20, 12, 0.38)';
      ctx.fillRect(0, (r + 1) * rh - 2, S, 2);
    }
  }, 3, 3);

  // 6. Planked Mahogany Deck & Timber Texture
  const woodPlanks = makeCanvasTexture(256, (ctx, S) => {
    const rnd = seeded(606);
    ctx.fillStyle = '#7c502e';
    ctx.fillRect(0, 0, S, S);
    const planks = 8;
    const pw = S / planks;
    for (let p = 0; p < planks; p++) {
      const base = 112 + Math.round((rnd() - 0.5) * 26);
      ctx.fillStyle = `rgb(${base + 24}, ${base - 8}, ${base - 36})`;
      ctx.fillRect(p * pw + 1, 0, pw - 2, S);
      // Wood grain lines
      ctx.strokeStyle = 'rgba(48, 28, 14, 0.25)';
      for (let g = 0; g < 10; g++) {
        const gx = p * pw + 3 + rnd() * (pw - 6);
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx + (rnd() - 0.5) * 4, S);
        ctx.stroke();
      }
    }
  }, 2, 2);

  // 7. Emblazoned Golden Sun-Compass Sail Canvas
  const sailEmblem = makeCanvasTexture(256, (ctx, S) => {
    ctx.fillStyle = '#fbf2dc';
    ctx.fillRect(0, 0, S, S);

    // Subtle woven canvas threads
    ctx.strokeStyle = 'rgba(198, 176, 138, 0.22)';
    ctx.lineWidth = 1;
    for (let i = 0; i < S; i += 8) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, S); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(S, i); ctx.stroke();
    }

    // Crimson heritage border bands
    ctx.fillStyle = '#d44838';
    ctx.fillRect(0, S * 0.14, S, S * 0.08);
    ctx.fillRect(0, S * 0.80, S, S * 0.06);

    // Golden Sundial Compass Rose emblem in center
    const cx = S * 0.5;
    const cy = S * 0.49;
    ctx.strokeStyle = '#d9982c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, 46, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#e4a334';
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const len = i % 2 === 0 ? 56 : 36;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, -len);
      ctx.lineTo(10, 0);
      ctx.lineTo(0, 12);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = '#d44838';
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fill();
  }, 1, 1);

  // 8. Live PMREM Environment Map for gleaming metallic brass, copper, glass & water bounce
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSky = new THREE.Mesh(
    new THREE.SphereGeometry(40, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        varying vec3 vP;
        void main() {
          float y = vP.y;
          vec3 sky = mix(vec3(0.96, 0.72, 0.46), vec3(0.14, 0.42, 0.74), clamp(y, 0.0, 1.0));
          vec3 ground = vec3(0.18, 0.46, 0.52);
          vec3 col = y >= 0.0 ? sky : mix(vec3(0.88, 0.68, 0.48), ground, clamp(-y * 2.0, 0.0, 1.0));
          float sun = pow(max(dot(normalize(vP), normalize(vec3(0.6, 0.36, 0.65))), 0.0), 32.0);
          col += vec3(1.0, 0.88, 0.62) * sun * 2.5;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  envScene.add(envSky);
  const envMap = pmrem.fromScene(envScene).texture;
  pmrem.dispose();

  return {
    grassMap,
    cliffMap,
    cobbleMap,
    stoneMasonry,
    roofTile,
    woodPlanks,
    sailEmblem,
    envMap,
  };
}
