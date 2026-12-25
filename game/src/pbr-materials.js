// High-resolution procedural PBR Albedo + Bump/Micro-Relief Maps & PMREM Environment Cubemap (100% real-time, zero external assets).

import * as THREE from 'three';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createCanvasPair(size, drawFn, repX = 1, repY = 1) {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;

  drawFn(colorCanvas.getContext('2d'), bumpCanvas.getContext('2d'), size);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repX, repY);
  map.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repX, repY);
  bumpMap.anisotropy = 8;

  return { map, bumpMap };
}

export function createProceduralNormalAndAlbedoMaps(renderer) {
  // 1. Lush Meadow Grass + Micro-Blade Relief Bump
  const grass = createCanvasPair(256, (ctx, bCtx, S) => {
    const rnd = seeded(1101);
    ctx.fillStyle = '#588a3e';
    ctx.fillRect(0, 0, S, S);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, S, S);

    for (let i = 0; i < 480; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      const r = 5 + rnd() * 15;
      ctx.fillStyle = rnd() < 0.5 ? 'rgba(118, 164, 64, 0.32)' : 'rgba(62, 106, 44, 0.32)';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }

    ctx.lineWidth = 1.5;
    bCtx.lineWidth = 1.5;
    for (let i = 0; i < 2000; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      const h = 4 + rnd() * 8;
      const lean = (rnd() - 0.5) * 4.5;
      const bright = rnd() > 0.42;
      ctx.strokeStyle = bright ? 'rgba(148, 192, 84, 0.56)' : 'rgba(48, 86, 36, 0.5)';
      bCtx.strokeStyle = bright ? 'rgba(225, 225, 225, 0.65)' : 'rgba(45, 45, 45, 0.55)';
      for (const ox of [0, -S, S]) {
        ctx.beginPath(); ctx.moveTo(x + ox, y); ctx.lineTo(x + ox + lean, y - h); ctx.stroke();
        bCtx.beginPath(); bCtx.moveTo(x + ox, y); bCtx.lineTo(x + ox + lean, y - h); bCtx.stroke();
      }
    }

    for (let i = 0; i < 120; i++) {
      const fx = rnd() * S;
      const fy = rnd() * S;
      ctx.fillStyle = rnd() > 0.45 ? '#ffe680' : '#f48c6c';
      ctx.fillRect(fx, fy, 2.2, 2.2);
    }
  });

  // 2. Luminous Sun-Warmed Mediterranean Limestone Karst + Organic Geological Strata Bump
  const cliff = createCanvasPair(256, (ctx, bCtx, S) => {
    const rnd = seeded(2202);
    ctx.fillStyle = '#ddd0b8';
    ctx.fillRect(0, 0, S, S);
    bCtx.fillStyle = '#8e8e8e';
    bCtx.fillRect(0, 0, S, S);

    // Subtle organic karst limestone strata (warm ivory, pale travertine, honey-ochre)
    let y = 0;
    while (y < S) {
      const h = 8 + rnd() * 18;
      const v = Math.round(196 + (rnd() - 0.5) * 34);
      ctx.fillStyle = `rgb(${Math.min(242, v + 18)}, ${Math.min(232, v + 8)}, ${Math.max(130, v - 14)})`;
      ctx.fillRect(0, y, S, h);

      const bv = Math.round(142 + (rnd() - 0.5) * 58);
      bCtx.fillStyle = `rgb(${bv}, ${bv}, ${bv})`;
      bCtx.fillRect(0, y, S, h);

      // Soft recessed bedding seam (never harsh black!)
      ctx.fillStyle = 'rgba(116, 94, 68, 0.22)';
      ctx.fillRect(0, y + h - 1.5, S, 1.5);
      bCtx.fillStyle = '#484848';
      bCtx.fillRect(0, y + h - 1.5, S, 1.5);
      y += h;
    }

    // Painterly weathered limestone blotches & sea-salt mottling
    for (let i = 0; i < 220; i++) {
      const x = rnd() * S;
      const py = rnd() * S;
      const rx = 4 + rnd() * 14;
      const ry = 2 + rnd() * 6;
      ctx.fillStyle = rnd() > 0.45 ? 'rgba(246, 238, 222, 0.22)' : 'rgba(156, 132, 102, 0.16)';
      ctx.beginPath();
      ctx.ellipse(x, py, rx, ry, (rnd() - 0.5) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Delicate diagonal natural fractures
    ctx.strokeStyle = 'rgba(104, 84, 62, 0.24)';
    bCtx.strokeStyle = '#3c3c3c';
    ctx.lineWidth = 1.2;
    bCtx.lineWidth = 1.5;
    for (let i = 0; i < 48; i++) {
      let cx = rnd() * S;
      let cy = rnd() * S;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      bCtx.beginPath(); bCtx.moveTo(cx, cy);
      for (let s = 0; s < 4; s++) {
        cx += (rnd() - 0.5) * 14;
        cy += 6 + rnd() * 12;
        ctx.lineTo(cx, cy);
        bCtx.lineTo(cx, cy);
      }
      ctx.stroke();
      bCtx.stroke();
    }
  });

  // 3. Sunlit Mediterranean Travertine Flagstone Paving + Soft Sandy Mortar & Moss Flecks
  const cobble = createCanvasPair(256, (ctx, bCtx, S) => {
    const rnd = seeded(3303);
    ctx.fillStyle = '#b4a182';
    ctx.fillRect(0, 0, S, S);
    bCtx.fillStyle = '#505050';
    bCtx.fillRect(0, 0, S, S);

    const rows = 10;
    const ch = S / rows;

    for (let r = 0; r < rows; r++) {
      const cols = r % 2 === 0 ? 7 : 6;
      const cw = S / cols;
      const shift = ((r * 37) % 100) * 0.01 * cw;
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + shift + 1.4;
        const y = r * ch + 1.4;
        const w = cw - 2.8;
        const h = ch - 2.8;
        const shade = 212 + Math.round((rnd() - 0.5) * 28);
        const warm = Math.round((rnd() - 0.5) * 12);
        ctx.fillStyle = `rgb(${Math.min(248, shade + 14 + warm)}, ${Math.min(240, shade + 6)}, ${Math.max(150, shade - 14)})`;
        ctx.beginPath(); ctx.roundRect(x, y, w, h, 3.2); ctx.fill();

        // Subtle stone speckle
        ctx.fillStyle = 'rgba(135, 118, 92, 0.14)';
        ctx.fillRect(x + 2, y + h - 3, w - 4, 2);

        const bShade = 196 + Math.round((rnd() - 0.5) * 32);
        bCtx.fillStyle = `rgb(${bShade}, ${bShade}, ${bShade})`;
        bCtx.beginPath(); bCtx.roundRect(x, y, w, h, 3.2); bCtx.fill();
      }
    }

    // Tiny sunlit thyme/moss tufts nestled occasionally in flagstone seams
    for (let i = 0; i < 55; i++) {
      ctx.fillStyle = 'rgba(110, 146, 72, 0.34)';
      ctx.beginPath();
      ctx.arc(rnd() * S, Math.floor(rnd() * rows) * ch, 1.2 + rnd() * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 4. Finely Dressed Warm Honey-Limestone Ashlar Masonry + Soft Recessed Mortar
  const masonry = createCanvasPair(256, (ctx, bCtx, S) => {
    const rnd = seeded(4404);
    ctx.fillStyle = '#b9a68a';
    ctx.fillRect(0, 0, S, S);
    bCtx.fillStyle = '#565656';
    bCtx.fillRect(0, 0, S, S);

    const rows = 10;
    const rh = S / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 5;
      const cw = S / cols;
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const v = 222 + Math.round((rnd() - 0.5) * 24);
        ctx.fillStyle = `rgb(${Math.min(248, v + 12)}, ${Math.min(240, v + 4)}, ${Math.max(162, v - 12)})`;
        ctx.fillRect(c * cw + off + 1.5, r * rh + 1.5, cw - 3, rh - 3);

        const bv = 198 + Math.round((rnd() - 0.5) * 28);
        bCtx.fillStyle = `rgb(${bv}, ${bv}, ${bv})`;
        bCtx.fillRect(c * cw + off + 1.5, r * rh + 1.5, cw - 3, rh - 3);
      }
    }
  }, 3, 3);

  // 5. Mediterranean Terracotta Barrel-Tile Roof + Deep Ridge Bump
  const roof = createCanvasPair(256, (ctx, bCtx, S) => {
    const rnd = seeded(5505);
    ctx.fillStyle = '#b4492e';
    ctx.fillRect(0, 0, S, S);
    bCtx.fillStyle = '#303030';
    bCtx.fillRect(0, 0, S, S);

    const cols = 12;
    const rows = 8;
    const cw = S / cols;
    const rh = S / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw;
        const y = r * rh;
        const tint = Math.round((rnd() - 0.5) * 24);
        const grad = ctx.createLinearGradient(x, y, x + cw, y);
        grad.addColorStop(0, `rgb(${152 + tint}, ${58 + tint}, ${35 + tint})`);
        grad.addColorStop(0.5, `rgb(${222 + tint}, ${98 + tint}, ${62 + tint})`);
        grad.addColorStop(1, `rgb(${132 + tint}, ${48 + tint}, ${28 + tint})`);
        ctx.fillStyle = grad;
        ctx.fillRect(x, y + 1, cw - 1, rh - 2);

        const bGrad = bCtx.createLinearGradient(x, y, x + cw, y);
        bGrad.addColorStop(0, '#555555');
        bGrad.addColorStop(0.5, '#f0f0f0');
        bGrad.addColorStop(1, '#444444');
        bCtx.fillStyle = bGrad;
        bCtx.fillRect(x, y + 1, cw - 1, rh - 2);
      }
    }
  }, 3, 3);

  // 6. Mahogany Timber Planks + Woodgrain Bump
  const timber = createCanvasPair(256, (ctx, bCtx, S) => {
    const rnd = seeded(6606);
    ctx.fillStyle = '#58371e';
    ctx.fillRect(0, 0, S, S);
    bCtx.fillStyle = '#242424';
    bCtx.fillRect(0, 0, S, S);

    const planks = 8;
    const pw = S / planks;
    for (let p = 0; p < planks; p++) {
      const base = 116 + Math.round((rnd() - 0.5) * 26);
      ctx.fillStyle = `rgb(${base + 26}, ${base - 6}, ${base - 34})`;
      ctx.fillRect(p * pw + 1.5, 0, pw - 3, S);
      bCtx.fillStyle = '#c8c8c8';
      bCtx.fillRect(p * pw + 1.5, 0, pw - 3, S);

      ctx.strokeStyle = 'rgba(42, 24, 10, 0.3)';
      bCtx.strokeStyle = '#787878';
      for (let g = 0; g < 12; g++) {
        const gx = p * pw + 3 + rnd() * (pw - 6);
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx + (rnd() - 0.5) * 4, S); ctx.stroke();
        bCtx.beginPath(); bCtx.moveTo(gx, 0); bCtx.lineTo(gx + (rnd() - 0.5) * 4, S); bCtx.stroke();
      }
    }
  }, 2, 2);

  // 7. Emblazoned Golden Sun-Compass Sail Canvas
  const sail = createCanvasPair(256, (ctx, bCtx, S) => {
    ctx.fillStyle = '#fcf3de';
    ctx.fillRect(0, 0, S, S);
    bCtx.fillStyle = '#b0b0b0';
    bCtx.fillRect(0, 0, S, S);

    ctx.fillStyle = '#cf4334';
    ctx.fillRect(0, S * 0.12, S, S * 0.085);
    ctx.fillRect(0, S * 0.80, S, S * 0.065);

    const cx = S * 0.5;
    const cy = S * 0.49;
    ctx.strokeStyle = '#d89628';
    ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.arc(cx, cy, 48, 0, Math.PI * 2); ctx.stroke();

    ctx.fillStyle = '#e6a632';
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const len = i % 2 === 0 ? 60 : 38;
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
    ctx.fillStyle = '#cf4334';
    ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2); ctx.fill();
  });

  // 8. Woven Crimson Cartographer Cloak with Embroidered Golden Sundial Compass Crest
  const cloak = createCanvasPair(256, (ctx, bCtx, S) => {
    const rnd = seeded(7707);
    const grad = ctx.createLinearGradient(0, 0, 0, S);
    grad.addColorStop(0, '#c63b2d');
    grad.addColorStop(0.75, '#a82c24');
    grad.addColorStop(1, '#841e1b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, S, S);

    // Subtle woven wool fabric crosshatch grain
    ctx.strokeStyle = 'rgba(255, 224, 180, 0.08)';
    bCtx.strokeStyle = '#9a9a9a';
    ctx.lineWidth = 1;
    for (let i = 0; i < S; i += 4) {
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(S, i); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, S); ctx.stroke();
      if (i % 8 === 0) {
        bCtx.beginPath(); bCtx.moveTo(0, i); bCtx.lineTo(S, i); bCtx.stroke();
      }
    }

    // Ornate gilded Greek-key & diamond embroidered border along cloak hem
    ctx.fillStyle = '#f2c155';
    ctx.fillRect(0, S - 28, S, 6);
    ctx.fillRect(0, S - 10, S, 5);
    for (let x = 8; x < S; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, S - 20);
      ctx.lineTo(x + 6, S - 15);
      ctx.lineTo(x, S - 11);
      ctx.lineTo(x - 6, S - 15);
      ctx.closePath();
      ctx.fill();
    }

    // Embroidered Golden Sun-Astrolabe Emblem centered on the Explorer's back
    const cx = S * 0.5;
    const cy = S * 0.44;
    ctx.strokeStyle = '#f8d274';
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 22, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#f8d274';
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const len = i % 2 === 0 ? 44 : 28;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, -len);
      ctx.lineTo(5, -8);
      ctx.lineTo(0, 0);
      ctx.lineTo(-5, -8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    bCtx.strokeStyle = '#ececec';
    bCtx.lineWidth = 4;
    bCtx.beginPath(); bCtx.arc(cx, cy, 34, 0, Math.PI * 2); bCtx.stroke();
    // Subtle sun-fade noise
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = 'rgba(255, 220, 170, 0.04)';
      ctx.fillRect(rnd() * S, rnd() * S, 8, 8);
    }
  });

  // 9. Braided Golden Mediterranean Straw Weave (for Explorer & Keeper sunhats)
  const straw = createCanvasPair(128, (ctx, bCtx, S) => {
    const rnd = seeded(8808);
    ctx.fillStyle = '#e7c57c';
    ctx.fillRect(0, 0, S, S);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, S, S);
    for (let r = 0; r < S; r += 6) {
      const shade = 216 + Math.round((rnd() - 0.5) * 26);
      ctx.fillStyle = `rgb(${shade + 18}, ${shade - 8}, ${shade - 72})`;
      ctx.fillRect(0, r, S, 4);
      ctx.fillStyle = 'rgba(130, 88, 34, 0.25)';
      ctx.fillRect(0, r + 4, S, 2);
      bCtx.fillStyle = '#d4d4d4';
      bCtx.fillRect(0, r, S, 4);
      bCtx.fillStyle = '#404040';
      bCtx.fillRect(0, r + 4, S, 2);
    }
  }, 2, 2);

  // 10. PMREM Metallic Sky/Sun Reflection Environment Cubemap
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(40, 24, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `
          varying vec3 vP;
          void main() {
            float y = vP.y;
            vec3 sky = mix(vec3(0.95, 0.70, 0.44), vec3(0.12, 0.40, 0.74), clamp(y, 0.0, 1.0));
            vec3 ground = vec3(0.16, 0.44, 0.52);
            vec3 col = y >= 0.0 ? sky : mix(vec3(0.88, 0.66, 0.46), ground, clamp(-y * 2.0, 0.0, 1.0));
            float sun = pow(max(dot(normalize(vP), normalize(vec3(0.58, 0.34, 0.68))), 0.0), 32.0);
            col += vec3(1.0, 0.88, 0.62) * sun * 2.6;
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      })
    )
  );
  const envMap = pmrem.fromScene(envScene).texture;
  pmrem.dispose();

  return { grass, cliff, cobble, masonry, roof, timber, sail, cloak, straw, envMap };
}
