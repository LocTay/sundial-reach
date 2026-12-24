// Painterly 2.5D Multi-Layer Parallax & Atmospheric Renderer: cross-fades regional concept-art vistas,
// animates water sparkles, sun-shafts, thermal rings, soaring seagulls, perspective route trails, diegetic landmark pins, and hero sprites.

import { LANDMARKS, TIME_PRESETS } from './config.js';
import { sampleRouteCurve } from './routes.js';
import { sampleVistaWeights } from './terrain.js';

// Calibrated screen anchors [0..1] of landmarks visible inside each painted regional vista
const VISTA_PINS = {
  harbor: [
    { id: 'sundial-spire', label: 'GREAT SUNDIAL SPIRE', u: 0.606, v: 0.285, primary: true },
    { id: 'saltglass-ridge', label: 'SALTGLASS MILLS', u: 0.118, v: 0.295, relay: true },
    { id: 'pine-observatory', label: 'PINE OBSERVATORY', u: 0.302, v: 0.322, relay: true },
    { id: 'lantern-harbor', label: 'WINDSKIFF PIER', u: 0.222, v: 0.595, dock: true },
  ],
  shoals: [
    { id: 'cedarwatch-lighthouse', label: 'CEDARWATCH LIGHTHOUSE', u: 0.408, v: 0.245, relay: true, primary: true },
    { id: 'sundial-spire', label: 'SUNDIAL SPIRE', u: 0.672, v: 0.365 },
    { id: 'tidal-sanctum', label: 'CORAL ARCH CHANNEL', u: 0.168, v: 0.495, relay: true },
  ],
  canyon: [
    { id: 'amber-viaduct', label: 'AMBER CANYON VIADUCT', u: 0.515, v: 0.395, relay: true, primary: true },
    { id: 'amber-shrine', label: 'CANYON SUN-RELAY', u: 0.204, v: 0.665, shrine: true },
    { id: 'pine-observatory', label: 'PINE OBSERVATORY', u: 0.318, v: 0.195, relay: true },
    { id: 'sundial-spire', label: 'SUNDIAL SPIRE', u: 0.593, v: 0.248 },
  ],
};

export function createPainterlyRenderer(canvas, assets) {
  const ctx = canvas.getContext('2d');

  // Ambient floating golden sun-dust & firefly motes
  const motes = Array.from({ length: 85 }, (_, i) => ({
    u: ((i * 73) % 100) / 100,
    v: ((i * 41) % 86) / 100 + 0.08,
    r: 1.4 + (i % 4) * 0.85,
    speed: 0.008 + (i % 5) * 0.003,
    phase: i * 0.9,
  }));

  // Animated soaring white seagulls adding sky life
  const birds = Array.from({ length: 7 }, (_, i) => ({
    u: 0.18 + ((i * 19) % 68) / 100,
    v: 0.16 + (i % 4) * 0.065,
    scale: 0.7 + (i % 3) * 0.25,
    speed: 0.011 + (i % 3) * 0.004,
    phase: i * 1.3,
  }));

  let camPanX = 0;
  let camPanY = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
  }
  resize();

  function drawCoverVista(img, alpha, panX, panY, W, H) {
    if (alpha <= 0.01) return;
    const overscan = 1.09;
    const imgAspect = img.width / img.height;
    const viewAspect = W / H;
    let drawW;
    let drawH;
    if (viewAspect > imgAspect) {
      drawW = W * overscan;
      drawH = drawW / imgAspect;
    } else {
      drawH = H * overscan;
      drawW = drawH * imgAspect;
    }

    const maxShiftX = (drawW - W) * 0.48;
    const maxShiftY = (drawH - H) * 0.48;
    const dx = (W - drawW) * 0.5 - panX * maxShiftX;
    const dy = (H - drawH) * 0.5 - panY * maxShiftY;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, dx, dy, drawW, drawH);
    ctx.restore();
    return { dx, dy, drawW, drawH };
  }

  function drawVolumetricSunRays(W, H, elapsed, preset, dominantVista) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const sunOriginX = dominantVista === 'shoals' ? W * 0.66 : dominantVista === 'canyon' ? W * 0.36 : W * 0.26;
    const sunOriginY = -H * 0.08;

    for (let i = 0; i < 4; i++) {
      const sway = Math.sin(elapsed * 0.35 + i * 1.2) * W * 0.03;
      const targetX = sunOriginX + (i - 1.2) * W * 0.22 + sway;
      const grad = ctx.createLinearGradient(sunOriginX, sunOriginY, targetX, H * 0.85);
      grad.addColorStop(0, preset.rayColor);
      grad.addColorStop(1, 'rgba(255, 220, 140, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(sunOriginX - W * 0.03, sunOriginY);
      ctx.lineTo(sunOriginX + W * 0.05, sunOriginY);
      ctx.lineTo(targetX + W * 0.12, H * 0.92);
      ctx.lineTo(targetX - W * 0.08, H * 0.92);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawWaterSparklesAndThermals(W, H, elapsed, preset, dominantVista) {
    // Shimmering diamond water glints across lagoon/sea channels
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const waterMinV = dominantVista === 'canyon' ? 0.56 : 0.52;
    for (let i = 0; i < 38; i++) {
      const u = ((i * 61 + Math.sin(elapsed * 0.3 + i) * 3) % 92 + 4) / 100;
      const v = waterMinV + ((i * 29) % 36) / 100;
      if (dominantVista === 'harbor' && u < 0.38 && v > 0.65) continue;
      if (dominantVista === 'canyon' && (u < 0.34 || u > 0.72)) continue;

      const pulse = Math.max(0, Math.sin(elapsed * 3.1 + i * 1.7));
      if (pulse < 0.35) continue;
      const sx = u * W;
      const sy = v * H;
      const len = (4 + (i % 4) * 3.5) * pulse;

      ctx.strokeStyle = preset.waterSparkle;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sx - len, sy);
      ctx.lineTo(sx + len, sy);
      ctx.stroke();
    }

    // Rising golden thermal updraft rings in glider / bay air-streams
    const thermalSpots =
      dominantVista === 'canyon'
        ? [{ u: 0.45, baseV: 0.78, spanV: 0.34, rx: 38 }]
        : dominantVista === 'harbor'
          ? [{ u: 0.76, baseV: 0.64, spanV: 0.24, rx: 24 }]
          : [{ u: 0.28, baseV: 0.68, spanV: 0.24, rx: 26 }];

    for (const th of thermalSpots) {
      for (let r = 0; r < 4; r++) {
        const prog = (elapsed * 0.26 + r * 0.25) % 1;
        const cx = th.u * W + Math.sin(elapsed * 1.5 + r) * 5;
        const cy = (th.baseV - prog * th.spanV) * H;
        const alpha = Math.sin(prog * Math.PI) * 0.46;
        const rx = th.rx * (0.75 + prog * 0.45);
        ctx.strokeStyle = `rgba(255, 226, 142, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, rx * 0.26, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawSoaringBirds(W, H, elapsed) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 250, 238, 0.82)';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    for (const b of birds) {
      const u = (b.u + elapsed * b.speed) % 1.08 - 0.04;
      const v = b.v + Math.sin(elapsed * 1.1 + b.phase) * 0.012;
      const x = u * W;
      const y = v * H;
      const flap = Math.sin(elapsed * 6.4 + b.phase) * 5.5 * b.scale;
      const span = 8.5 * b.scale;

      ctx.beginPath();
      ctx.moveTo(x - span, y - flap);
      ctx.quadraticCurveTo(x - span * 0.4, y - 3 * b.scale, x, y);
      ctx.quadraticCurveTo(x + span * 0.4, y - 3 * b.scale, x + span, y - flap);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawLandmarkPinsAndRoute(W, H, elapsed, dominantVista, frameRect, heroAnchor, player, relays, activeRoute, activeTarget) {
    const pins = VISTA_PINS[dominantVista] || VISTA_PINS.harbor;
    const toScreen = (u, v) => ({
      x: frameRect.dx + u * frameRect.drawW,
      y: frameRect.dy + v * frameRect.drawH,
    });

    // Pick destination pin in current vista matching activeTarget (or primary vista landmark)
    let targetPin =
      pins.find((p) => activeTarget && p.id === activeTarget.id) ||
      pins.find((p) => p.primary) ||
      pins[0];

    // 1. Perspective glowing dotted route curve from Hero to Target Landmark!
    if (targetPin && activeRoute) {
      const destPt = toScreen(targetPin.u, targetPin.v + 0.045);
      const startPt = { x: heroAnchor.x + 18, y: heroAnchor.y - 16 };
      const curve = sampleRouteCurve(startPt, destPt, activeRoute.curveBias, 24);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 1; i < curve.length - 1; i++) {
        const pt = curve[i];
        const pulse = 0.65 + 0.35 * Math.sin(elapsed * 4.2 - i * 0.45);
        const perspectiveR = (4.6 - pt.t * 2.5) * pulse;
        const grad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, perspectiveR * 3.1);
        grad.addColorStop(0, activeRoute.color);
        grad.addColorStop(0.45, 'rgba(255, 214, 112, 0.45)');
        grad.addColorStop(1, 'rgba(255, 214, 112, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, perspectiveR * 3.1, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fff9e2';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, Math.max(1.4, perspectiveR * 0.72), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. Diegetic RPG World Landmark Callouts (rings + distance labels)
    ctx.save();
    ctx.textAlign = 'center';
    for (const pin of pins) {
      // Avoid HUD edges so pins never clip or overlap panels
      const sp = toScreen(pin.u, pin.v);
      if (sp.x < 72 || sp.x > W - 312) continue;
      if (sp.x < 416 && sp.y < 142) continue;

      const lm = LANDMARKS.find((l) => l.id === pin.id);
      const relayObj = relays.find((r) => r.id === pin.id || (pin.shrine && r.id === 'amber-viaduct'));
      const aligned = Boolean(relayObj?.aligned);
      const dist = lm ? Math.max(18, Math.round(Math.hypot(lm.x - player.x, lm.z - player.z))) : 85;
      const accent = aligned ? '#66f2b2' : pin.primary ? '#ffe294' : '#74efe0';

      // Glowing target reticle ring
      const ringR = (pin.primary ? 15 : 12) + Math.sin(elapsed * 2.6 + pin.u * 9) * 1.6;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, ringR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Clean shadowed serif label above ring
      ctx.font = '700 11.5px Georgia, serif';
      ctx.shadowColor = 'rgba(4, 12, 14, 0.95)';
      ctx.shadowBlur = 7;
      ctx.fillStyle = '#fff8e6';
      ctx.fillText(pin.label, sp.x, sp.y - ringR - 14);

      ctx.font = '700 10.5px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = accent;
      const subText = aligned ? 'RELAY ALIGNED ✓' : pin.dock ? 'PRESS [E] SAIL' : `${dist}m`;
      ctx.fillText(subText, sp.x, sp.y - ringR - 2);
    }
    ctx.restore();
  }

  function drawHeroRig(W, H, elapsed, player, skiff, dominantVista, viewOverride) {
    // Compute responsive screen offset from player movement within current vista
    const normX = Math.max(-0.22, Math.min(0.20, (player.vx || 0) * 0.0022));
    const normY = Math.max(-0.08, Math.min(0.08, (player.vz || 0) * 0.0015));

    if (player.gliding) {
      const sprite = assets.heroGlider;
      const anchorX = W * (viewOverride === 'glider' ? 0.35 : 0.38 + normX);
      const anchorY = H * (viewOverride === 'glider' ? 0.43 : 0.44 + normY) + Math.sin(elapsed * 2.1) * 7;
      const targetW = Math.min(340, W * 0.255);
      const targetH = targetW * (sprite.height / sprite.width);
      const bank = Math.sin(elapsed * 1.4) * 0.045 + (player.vx || 0) * 0.002;

      // Translucent golden wingtip air-stream ribbons trailing behind glider
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const tipOffset of [
        { dx: -targetW * 0.46, dy: -targetH * 0.26 },
        { dx: targetW * 0.45, dy: targetH * 0.14 },
      ]) {
        const tx = anchorX + tipOffset.dx;
        const ty = anchorY + tipOffset.dy;
        const grad = ctx.createLinearGradient(tx, ty, tx - 95, ty + 28);
        grad.addColorStop(0, 'rgba(255, 232, 156, 0.58)');
        grad.addColorStop(1, 'rgba(255, 232, 156, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.quadraticCurveTo(tx - 46, ty + 8 + Math.sin(elapsed * 4) * 6, tx - 96, ty + 26);
        ctx.stroke();
      }
      ctx.restore();

      ctx.save();
      ctx.translate(anchorX, anchorY);
      ctx.rotate(bank);
      if (!player.facingRight && !viewOverride) ctx.scale(-1, 1);
      ctx.shadowColor = 'rgba(8, 16, 22, 0.45)';
      ctx.shadowBlur = 18;
      ctx.drawImage(sprite, -targetW * 0.5, -targetH * 0.5, targetW, targetH);
      ctx.restore();

      drawHeroCaption(anchorX, anchorY + targetH * 0.52, 'CARTOGRAPHER · GULL-WING GLIDER');
      return { x: anchorX, y: anchorY };
    }

    if (player.mounted) {
      const sprite = assets.heroWindskiff;
      const anchorX = W * (viewOverride === 'skiff' ? 0.42 : 0.42 + normX);
      const anchorY = H * (viewOverride === 'skiff' ? 0.67 : 0.68 + normY) + Math.sin(elapsed * 2.5) * 4.5;
      const targetH = Math.min(355, H * 0.475);
      const targetW = targetH * (sprite.width / sprite.height);

      // Foaming turquoise-and-white V-shaped water wake + shimmering hull water reflection
      ctx.save();
      const wakeY = anchorY + targetH * 0.34;
      const reflGrad = ctx.createRadialGradient(anchorX, wakeY + 6, 6, anchorX, wakeY + 6, targetW * 0.55);
      reflGrad.addColorStop(0, 'rgba(18, 64, 72, 0.42)');
      reflGrad.addColorStop(1, 'rgba(18, 64, 72, 0)');
      ctx.fillStyle = reflGrad;
      ctx.beginPath();
      ctx.ellipse(anchorX, wakeY + 8, targetW * 0.54, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      // Animated lacy white foam wake trailing behind stern & twin outriggers
      ctx.globalCompositeOperation = 'lighter';
      for (let w = 0; w < 7; w++) {
        const t = ((elapsed * 0.85 + w / 7) % 1);
        const wx = anchorX - targetW * (0.18 + t * 0.58);
        const wy = wakeY + 4 + t * 28;
        const alpha = (1 - t) * 0.46;
        ctx.strokeStyle = `rgba(225, 252, 255, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 2.4 - t * 1.4;
        ctx.beginPath();
        ctx.ellipse(wx, wy, 22 + t * 54, 6 + t * 13, -0.18, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Draw Windskiff sprite with gentle wave rocking
      ctx.save();
      ctx.translate(anchorX, anchorY);
      ctx.rotate(Math.sin(elapsed * 2.2) * 0.025);
      if (!player.facingRight && !viewOverride) ctx.scale(-1, 1);
      ctx.drawImage(sprite, -targetW * 0.5, -targetH * 0.5, targetW, targetH);

      // Warm pulsing golden glow around stern brass lantern
      ctx.globalCompositeOperation = 'lighter';
      const lx = -targetW * 0.255;
      const ly = targetH * 0.145;
      const lGrad = ctx.createRadialGradient(lx, ly, 2, lx, ly, 46);
      lGrad.addColorStop(0, 'rgba(255, 224, 132, 0.58)');
      lGrad.addColorStop(1, 'rgba(255, 176, 64, 0)');
      ctx.fillStyle = lGrad;
      ctx.beginPath();
      ctx.arc(lx, ly, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      drawHeroCaption(anchorX, anchorY + targetH * 0.49, 'SUN-COMPASS WINDSKIFF · TAILWIND');
      return { x: anchorX, y: anchorY };
    }

    // On Foot: Cartographer striding along cobblestone / island trail
    const sprite = assets.heroCartographer;
    const strideBob = player.speed > 1.5 ? Math.abs(Math.sin(elapsed * 8.5)) * 6 : Math.sin(elapsed * 2.0) * 2;
    const anchorX = W * (viewOverride === 'vista' ? 0.285 : 0.31 + normX);
    const footY = H * (viewOverride === 'vista' ? 0.905 : 0.895 + normY);
    const targetH = Math.min(285, H * 0.385);
    const targetW = targetH * (sprite.width / sprite.height);
    const centerY = footY - targetH * 0.48 - strideBob;

    // Grounded cobblestone contact shadow beneath boots
    ctx.save();
    const shGrad = ctx.createRadialGradient(anchorX, footY - 4, 4, anchorX, footY - 4, targetW * 0.42);
    shGrad.addColorStop(0, 'rgba(18, 16, 14, 0.56)');
    shGrad.addColorStop(1, 'rgba(18, 16, 14, 0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(anchorX, footY - 4, targetW * 0.42, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(anchorX, centerY);
    if (!player.facingRight && !viewOverride) ctx.scale(-1, 1);
    ctx.drawImage(sprite, -targetW * 0.5, -targetH * 0.5, targetW, targetH);

    // Warm pulsing amber halo around the held lantern in Cartographer's right hand!
    ctx.globalCompositeOperation = 'lighter';
    const lx = targetW * 0.41;
    const ly = -targetH * 0.20;
    const pulseR = 54 + Math.sin(elapsed * 4.2) * 5;
    const lGrad = ctx.createRadialGradient(lx, ly, 2, lx, ly, pulseR);
    lGrad.addColorStop(0, 'rgba(255, 228, 142, 0.62)');
    lGrad.addColorStop(0.45, 'rgba(255, 184, 72, 0.22)');
    lGrad.addColorStop(1, 'rgba(255, 160, 48, 0)');
    ctx.fillStyle = lGrad;
    ctx.beginPath();
    ctx.arc(lx, ly, pulseR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawHeroCaption(anchorX, footY + 12, 'THE CARTOGRAPHER · LANTERN BEARER');
    return { x: anchorX, y: centerY };
  }

  function drawHeroCaption(x, y, text) {
    ctx.save();
    ctx.font = '700 10.5px Georgia, serif';
    ctx.letterSpacing = '0.1em';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(4, 10, 12, 0.95)';
    ctx.shadowBlur = 6;
    ctx.fillStyle = 'rgba(255, 244, 214, 0.92)';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawForegroundSunMotes(W, H, elapsed) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const m of motes) {
      const u = (m.u + Math.sin(elapsed * 0.4 + m.phase) * 0.025 + 1) % 1;
      const v = (m.v - elapsed * m.speed + 1) % 1;
      const x = u * W;
      const y = v * H;
      const alpha = 0.28 + 0.35 * Math.max(0, Math.sin(elapsed * 2.3 + m.phase));
      const grad = ctx.createRadialGradient(x, y, 0, x, y, m.r * 3.4);
      grad.addColorStop(0, `rgba(255, 238, 170, ${alpha.toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255, 200, 96, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, m.r * 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function render(dt, elapsed, state) {
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const { player, skiff, relays, activeRoute, activeTarget, timePresetIndex, lookPan, viewOverride } = state;
    const preset = TIME_PRESETS[timePresetIndex] || TIME_PRESETS[0];

    // Smooth camera parallax pan driven by player world coords + mouse drag
    const targetPanX = viewOverride ? 0 : Math.max(-0.85, Math.min(0.85, player.x / 420 + lookPan.x));
    const targetPanY = viewOverride ? 0 : Math.max(-0.75, Math.min(0.75, player.z / 420 + lookPan.y));
    camPanX += (targetPanX - camPanX) * Math.min(1, dt * 5);
    camPanY += (targetPanY - camPanY) * Math.min(1, dt * 5);

    // Determine regional vista blend weights
    let weights = sampleVistaWeights(player.x, player.z);
    if (viewOverride === 'vista' || viewOverride === 'atlas') weights = { harbor: 1, shoals: 0, canyon: 0 };
    else if (viewOverride === 'skiff') weights = { harbor: 0, shoals: 1, canyon: 0 };
    else if (viewOverride === 'glider') weights = { harbor: 0, shoals: 0, canyon: 1 };

    let dominantVista = 'harbor';
    if (weights.shoals >= weights.harbor && weights.shoals >= weights.canyon) dominantVista = 'shoals';
    else if (weights.canyon >= weights.harbor && weights.canyon >= weights.shoals) dominantVista = 'canyon';

    // 1. Render seamless cross-faded painterly world vistas with 2.5D overscan parallax
    let domRect = null;
    const rHarbor = drawCoverVista(assets.vistaHarbor, weights.harbor, camPanX, camPanY, W, H);
    const rShoals = drawCoverVista(assets.vistaShoals, weights.shoals, camPanX, camPanY, W, H);
    const rCanyon = drawCoverVista(assets.vistaCanyon, weights.canyon, camPanX, camPanY, W, H);
    domRect = dominantVista === 'shoals' ? rShoals : dominantVista === 'canyon' ? rCanyon : rHarbor;

    // 2. Time-of-day atmospheric color glaze & volumetric sun-rays
    ctx.fillStyle = preset.tint;
    ctx.fillRect(0, 0, W, H);
    drawVolumetricSunRays(W, H, elapsed, preset, dominantVista);

    // 3. Animated water sparkles, rising golden thermals & soaring seagulls
    drawWaterSparklesAndThermals(W, H, elapsed, preset, dominantVista);
    drawSoaringBirds(W, H, elapsed);

    // 4. Hero Sprite Rig (Cartographer on foot, Sun-Compass Windskiff, or Gull-Wing Wind-Glider)
    const heroAnchor = drawHeroRig(W, H, elapsed, player, skiff, dominantVista, viewOverride);

    // 5. Perspective Golden Route Trail & Diegetic RPG World Landmark Callouts
    if (domRect) {
      drawLandmarkPinsAndRoute(
        W,
        H,
        elapsed,
        dominantVista,
        domRect,
        heroAnchor,
        player,
        relays,
        activeRoute,
        activeTarget
      );
    }

    // 6. Foreground drifting sun-motes & subtle cinematic framing vignette
    drawForegroundSunMotes(W, H, elapsed);
  }

  return { resize, render };
}
