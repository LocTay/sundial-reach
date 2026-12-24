// Shaded-relief illustrated Topographic & Nautical World Atlas + real-time circular Minimap.

import { CAUSEWAYS, LANDMARKS, THERMAL_COLUMNS, WORLD_CONFIG } from './config.js';
import { sampleTerrainHeight, sampleTerrainNormal } from './terrain.js';

function drawCompassRose(ctx, cx, cy, radius) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(244, 193, 93, 0.42)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const len = i % 2 === 0 ? radius * 1.12 : radius * 0.68;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = i === 0 ? 'rgba(232, 92, 74, 0.75)' : 'rgba(244, 193, 93, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.lineTo(radius * 0.16, 0);
    ctx.lineTo(0, radius * 0.18);
    ctx.lineTo(-radius * 0.16, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = 'rgba(255, 238, 190, 0.8)';
  ctx.font = '800 11px Segoe UI, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -radius * 1.24);
  ctx.restore();
}

function bakeTerrainChart(width, height, withCompass = false) {
  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const ctx = off.getContext('2d');
  const img = ctx.createImageData(width, height);
  const half = WORLD_CONFIG.halfSize;
  const span = WORLD_CONFIG.size;

  // Sun direction for 3D cartographic relief hillshading!
  const sunX = -0.62;
  const sunY = 0.56;
  const sunZ = -0.55;

  for (let py = 0; py < height; py++) {
    const z = -half + (py / (height - 1)) * span;
    for (let px = 0; px < width; px++) {
      const x = -half + (px / (width - 1)) * span;
      const h = sampleTerrainHeight(x, z);
      const idx = (py * width + px) * 4;

      let r = 16;
      let g = 52;
      let b = 78;

      if (h < -5.8) {
        // Deep sapphire bathymetry with subtle depth contour bands
        const band = Math.abs((h % 2.5) + 1.25) > 1.08 ? 0.92 : 1.0;
        r = Math.round(15 * band);
        g = Math.round(49 * band);
        b = Math.round(76 * band);
      } else if (h < -2.2) {
        r = 22; g = 82; b = 108;
      } else if (h < 0.0) {
        // Vibrant turquoise coral lagoon shallows
        const t = (h + 2.2) / 2.2;
        r = Math.round(28 + t * 44);
        g = Math.round(118 + t * 58);
        b = Math.round(134 + t * 32);
      } else if (h < 2.4) {
        // Warm golden shoreline sand + crisp dark coastal ink outline
        const coastLine = h < 0.45 ? 0.72 : 1.0;
        r = Math.round(236 * coastLine);
        g = Math.round(214 * coastLine);
        b = Math.round(164 * coastLine);
      } else {
        // Directional 3D hillshaded topographic elevation relief!
        const n = sampleTerrainNormal(x, z);
        const shade = Math.max(0.58, Math.min(1.32, 0.72 + (n.x * sunX + n.y * sunY + n.z * sunZ) * 0.62));
        const t = Math.min(1, h / 42);
        let lr = 96 + t * 128;
        let lg = 148 + t * 56;
        let lb = 84 + t * 58;

        // Crisp hypsometric elevation contour lines every 6.5m
        const contour = Math.abs((h % 6.5) - 3.25);
        if (contour > 2.95) {
          lr *= 0.80;
          lg *= 0.80;
          lb *= 0.80;
        }

        r = Math.min(255, Math.round(lr * shade));
        g = Math.min(255, Math.round(lg * shade));
        b = Math.min(255, Math.round(lb * shade));
      }

      img.data[idx] = r;
      img.data[idx + 1] = g;
      img.data[idx + 2] = b;
      img.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);

  // Nautical rhumb lines & chart grid
  ctx.strokeStyle = 'rgba(244, 193, 93, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    const gx = (width * i) / 6;
    const gy = (height * i) / 6;
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, height); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(width, gy); ctx.stroke();
  }

  // Radiating compass rhumb lines from center Sundial Spire
  if (withCompass) {
    ctx.strokeStyle = 'rgba(244, 193, 93, 0.08)';
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      ctx.beginPath();
      ctx.moveTo(width * 0.5, height * 0.5);
      ctx.lineTo(width * 0.5 + Math.cos(a) * width, height * 0.5 + Math.sin(a) * width);
      ctx.stroke();
    }
    drawCompassRose(ctx, width - 64, 68, 34);
  }

  // Paved stone causeways with dark border casing
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const pass of [0, 1]) {
    ctx.strokeStyle = pass === 0 ? 'rgba(32, 26, 18, 0.65)' : 'rgba(255, 242, 204, 0.92)';
    ctx.lineWidth = pass === 0 ? Math.max(4, width / 115) : Math.max(2.2, width / 190);
    for (const road of CAUSEWAYS) {
      ctx.beginPath();
      road.points.forEach(([rx, rz], idx) => {
        const cx = ((rx + half) / span) * width;
        const cy = ((rz + half) / span) * height;
        if (idx === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      });
      ctx.stroke();
    }
  }

  return off;
}

export function createMapSystem(onSetWaypoint) {
  const miniCanvas = document.getElementById('minimap-canvas');
  const miniCtx = miniCanvas.getContext('2d');
  const atlasCanvas = document.getElementById('atlas-canvas');
  const atlasCtx = atlasCanvas.getContext('2d');
  const atlasOverlay = document.getElementById('atlas-overlay');
  const atlasList = document.getElementById('atlas-landmark-list');
  const atlasRouteInfo = document.getElementById('atlas-route-info');
  const closeBtn = document.getElementById('atlas-close-btn');
  const coordsEl = document.getElementById('minimap-coords');

  const chartMini = bakeTerrainChart(256, 256, false);
  const chartFull = bakeTerrainChart(760, 540, true);
  const half = WORLD_CONFIG.halfSize;
  const span = WORLD_CONFIG.size;

  let isAtlasOpen = false;

  function worldToChart(x, z, w, h) {
    return {
      cx: ((x + half) / span) * w,
      cy: ((z + half) / span) * h,
    };
  }

  function chartToWorld(cx, cy, w, h) {
    return {
      x: (cx / w) * span - half,
      z: (cy / h) * span - half,
    };
  }

  atlasCanvas.addEventListener('click', (ev) => {
    const rect = atlasCanvas.getBoundingClientRect();
    const cx = ((ev.clientX - rect.left) / rect.width) * atlasCanvas.width;
    const cy = ((ev.clientY - rect.top) / rect.height) * atlasCanvas.height;
    const wp = chartToWorld(cx, cy, atlasCanvas.width, atlasCanvas.height);
    onSetWaypoint(wp.x, wp.z, 'Charted Route Pin');
  });

  closeBtn.addEventListener('click', () => setAtlasOpen(false));

  function setAtlasOpen(open) {
    isAtlasOpen = open;
    atlasOverlay.classList.toggle('hidden', !open);
  }

  function toggleAtlas() {
    setAtlasOpen(!isAtlasOpen);
    return isAtlasOpen;
  }

  function updateLandmarkSidebar(relays, player, activeTarget) {
    atlasList.innerHTML = '';
    for (const lm of LANDMARKS) {
      const relayObj = relays.find((r) => r.id === lm.id);
      const dist = Math.round(Math.hypot(lm.x - player.x, lm.z - player.z));
      const li = document.createElement('li');
      li.className = 'landmark-item';
      const statusText = relayObj ? (relayObj.aligned ? 'ALIGNED' : `${dist}m`) : `${dist}m`;
      const doneClass = relayObj?.aligned ? ' done' : '';
      li.innerHTML = `<span>${lm.shortName}</span><span class="landmark-status${doneClass}">${statusText}</span>`;
      li.addEventListener('click', () => onSetWaypoint(lm.x, lm.z, lm.name));
      atlasList.appendChild(li);
    }
    if (activeTarget) {
      const d = Math.round(Math.hypot(activeTarget.x - player.x, activeTarget.z - player.z));
      atlasRouteInfo.textContent = `Active route: ${activeTarget.label} (${d}m)`;
    }
  }

  function drawMinimap(player, skiff, relays, activeTarget, wind) {
    const w = miniCanvas.width;
    const h = miniCanvas.height;
    miniCtx.clearRect(0, 0, w, h);

    const viewSpan = 560;
    const scale = w / viewSpan;
    miniCtx.save();
    miniCtx.beginPath();
    miniCtx.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2);
    miniCtx.clip();

    miniCtx.fillStyle = '#0f314d';
    miniCtx.fillRect(0, 0, w, h);

    const sx = ((player.x - viewSpan / 2 + half) / span) * chartMini.width;
    const sy = ((player.z - viewSpan / 2 + half) / span) * chartMini.height;
    const sw = (viewSpan / span) * chartMini.width;
    const sh = (viewSpan / span) * chartMini.height;
    miniCtx.drawImage(chartMini, sx, sy, sw, sh, 0, 0, w, h);

    const toMini = (wx, wz) => ({
      mx: w / 2 + (wx - player.x) * scale,
      my: h / 2 + (wz - player.z) * scale,
    });

    if (activeTarget) {
      const tp = toMini(activeTarget.x, activeTarget.z);
      miniCtx.save();
      miniCtx.setLineDash([5, 4]);
      miniCtx.strokeStyle = '#ffe184';
      miniCtx.lineWidth = 2.4;
      miniCtx.beginPath();
      miniCtx.moveTo(w / 2, h / 2);
      miniCtx.lineTo(tp.mx, tp.my);
      miniCtx.stroke();
      miniCtx.restore();

      miniCtx.fillStyle = '#ffe184';
      miniCtx.beginPath();
      miniCtx.arc(tp.mx, tp.my, 5, 0, Math.PI * 2);
      miniCtx.fill();
    }

    for (const lm of LANDMARKS) {
      const p = toMini(lm.x, lm.z);
      const relay = relays.find((r) => r.id === lm.id);
      miniCtx.fillStyle = relay ? (relay.aligned ? '#65e892' : '#f4c15d') : '#ffffff';
      miniCtx.beginPath();
      miniCtx.arc(p.mx, p.my, relay ? 4.4 : 3.6, 0, Math.PI * 2);
      miniCtx.fill();
      miniCtx.strokeStyle = '#141d28';
      miniCtx.lineWidth = 1.4;
      miniCtx.stroke();
    }

    if (!player.mounted) {
      const sp = toMini(skiff.x, skiff.z);
      miniCtx.fillStyle = '#4be3d6';
      miniCtx.beginPath();
      miniCtx.arc(sp.mx, sp.my, 4.2, 0, Math.PI * 2);
      miniCtx.fill();
    }

    miniCtx.save();
    miniCtx.translate(w / 2, h / 2);
    miniCtx.rotate(-player.yaw + Math.PI);
    miniCtx.fillStyle = '#ff5b4d';
    miniCtx.strokeStyle = '#ffffff';
    miniCtx.lineWidth = 1.6;
    miniCtx.beginPath();
    miniCtx.moveTo(0, -8);
    miniCtx.lineTo(6, 6);
    miniCtx.lineTo(0, 3);
    miniCtx.lineTo(-6, 6);
    miniCtx.closePath();
    miniCtx.fill();
    miniCtx.stroke();
    miniCtx.restore();

    miniCtx.save();
    miniCtx.translate(34, 34);
    miniCtx.rotate(Math.atan2(wind.z, wind.x));
    miniCtx.strokeStyle = 'rgba(255, 226, 138, 0.85)';
    miniCtx.lineWidth = 2;
    miniCtx.beginPath();
    miniCtx.moveTo(-8, 0);
    miniCtx.lineTo(8, 0);
    miniCtx.lineTo(3, -4);
    miniCtx.moveTo(8, 0);
    miniCtx.lineTo(3, 4);
    miniCtx.stroke();
    miniCtx.restore();

    miniCtx.restore();

    const ew = player.x < 0 ? `${Math.round(-player.x)}W` : `${Math.round(player.x)}E`;
    const ns = player.z < 0 ? `${Math.round(-player.z)}N` : `${Math.round(player.z)}S`;
    coordsEl.textContent = `${ew} · ${ns}`;
  }

  function drawFullAtlas(player, skiff, relays, trail, activeTarget) {
    const w = atlasCanvas.width;
    const h = atlasCanvas.height;
    atlasCtx.clearRect(0, 0, w, h);
    atlasCtx.drawImage(chartFull, 0, 0, w, h);

    // Ornate double-lined brass nautical chart border
    atlasCtx.strokeStyle = 'rgba(244, 193, 93, 0.5)';
    atlasCtx.lineWidth = 2;
    atlasCtx.strokeRect(8, 8, w - 16, h - 16);

    // Golden energy alignment ley-lines connecting aligned relays to the Sundial Spire!
    const spirePt = worldToChart(0, 0, w, h);
    for (const r of relays) {
      if (!r.aligned) continue;
      const rp = worldToChart(r.x, r.z, w, h);
      atlasCtx.save();
      atlasCtx.strokeStyle = 'rgba(101, 232, 172, 0.62)';
      atlasCtx.lineWidth = 2.6;
      atlasCtx.beginPath();
      atlasCtx.moveTo(rp.cx, rp.cy);
      atlasCtx.lineTo(spirePt.cx, spirePt.cy);
      atlasCtx.stroke();
      atlasCtx.restore();
    }

    // Thermal updraft vortex icons
    for (const th of THERMAL_COLUMNS) {
      const p = worldToChart(th.x, th.z, w, h);
      atlasCtx.strokeStyle = 'rgba(255, 226, 138, 0.52)';
      atlasCtx.lineWidth = 1.5;
      atlasCtx.beginPath();
      atlasCtx.arc(p.cx, p.cy, 8, 0, Math.PI * 2);
      atlasCtx.stroke();
    }

    // Player's charted exploration trail
    if (trail.length > 1) {
      atlasCtx.save();
      atlasCtx.strokeStyle = 'rgba(255, 108, 92, 0.88)';
      atlasCtx.lineWidth = 2.8;
      atlasCtx.beginPath();
      trail.forEach((pt, idx) => {
        const p = worldToChart(pt.x, pt.z, w, h);
        if (idx === 0) atlasCtx.moveTo(p.cx, p.cy);
        else atlasCtx.lineTo(p.cx, p.cy);
      });
      atlasCtx.stroke();
      atlasCtx.restore();
    }

    // Active golden route line
    if (activeTarget) {
      const p0 = worldToChart(player.x, player.z, w, h);
      const p1 = worldToChart(activeTarget.x, activeTarget.z, w, h);
      atlasCtx.save();
      atlasCtx.setLineDash([8, 6]);
      atlasCtx.strokeStyle = '#ffe184';
      atlasCtx.lineWidth = 3.2;
      atlasCtx.beginPath();
      atlasCtx.moveTo(p0.cx, p0.cy);
      atlasCtx.lineTo(p1.cx, p1.cy);
      atlasCtx.stroke();
      atlasCtx.restore();

      atlasCtx.fillStyle = '#ffffff';
      atlasCtx.strokeStyle = '#f4c15d';
      atlasCtx.lineWidth = 3;
      atlasCtx.beginPath();
      atlasCtx.arc(p1.cx, p1.cy, 7.5, 0, Math.PI * 2);
      atlasCtx.fill();
      atlasCtx.stroke();
    }

    // Landmark medallions & crisp pill banners
    atlasCtx.font = '700 12px Segoe UI, system-ui, sans-serif';
    atlasCtx.textAlign = 'center';
    for (const lm of LANDMARKS) {
      const p = worldToChart(lm.x, lm.z, w, h);
      const relay = relays.find((r) => r.id === lm.id);
      atlasCtx.fillStyle = relay ? (relay.aligned ? '#65e892' : '#f4c15d') : '#ffffff';
      atlasCtx.strokeStyle = '#121a26';
      atlasCtx.lineWidth = 2.2;
      atlasCtx.beginPath();
      atlasCtx.arc(p.cx, p.cy, lm.id === 'sundial-spire' ? 8.8 : 6.6, 0, Math.PI * 2);
      atlasCtx.fill();
      atlasCtx.stroke();

      const label = lm.shortName;
      const tw = atlasCtx.measureText(label).width + 14;
      const labelY = lm.id === 'lantern-harbor' ? p.cy + 13 : p.cy - 27;
      atlasCtx.fillStyle = 'rgba(14, 21, 31, 0.88)';
      atlasCtx.strokeStyle = 'rgba(244, 193, 93, 0.42)';
      atlasCtx.lineWidth = 1;
      atlasCtx.beginPath();
      atlasCtx.roundRect(p.cx - tw / 2, labelY, tw, 18, 5);
      atlasCtx.fill();
      atlasCtx.stroke();
      atlasCtx.fillStyle = '#fff6df';
      atlasCtx.fillText(label, p.cx, labelY + 13);
    }

    // Windskiff icon
    const sp = worldToChart(skiff.x, skiff.z, w, h);
    atlasCtx.fillStyle = '#4be3d6';
    atlasCtx.strokeStyle = '#10202b';
    atlasCtx.lineWidth = 2;
    atlasCtx.beginPath();
    atlasCtx.arc(sp.cx, sp.cy, 6, 0, Math.PI * 2);
    atlasCtx.fill();
    atlasCtx.stroke();

    // Player icon
    const pp = worldToChart(player.x, player.z, w, h);
    atlasCtx.fillStyle = '#ff5b4d';
    atlasCtx.strokeStyle = '#ffffff';
    atlasCtx.lineWidth = 2.4;
    atlasCtx.beginPath();
    atlasCtx.arc(pp.cx, pp.cy, 7.2, 0, Math.PI * 2);
    atlasCtx.fill();
    atlasCtx.stroke();

    updateLandmarkSidebar(relays, player, activeTarget);
  }

  return {
    isAtlasOpen: () => isAtlasOpen,
    setAtlasOpen,
    toggleAtlas,
    update(player, skiff, relays, trail, activeTarget, wind) {
      drawMinimap(player, skiff, relays, activeTarget, wind);
      if (isAtlasOpen) {
        drawFullAtlas(player, skiff, relays, trail, activeTarget);
      }
    },
  };
}
