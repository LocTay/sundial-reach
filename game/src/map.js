// Real-time terrain-baked circular Minimap and interactive full-screen Topographic World Atlas.

import { CAUSEWAYS, LANDMARKS, THERMAL_COLUMNS, WORLD_CONFIG } from './config.js';
import { sampleTerrainHeight } from './terrain.js';

function bakeTerrainChart(width, height) {
  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const ctx = off.getContext('2d');
  const img = ctx.createImageData(width, height);
  const half = WORLD_CONFIG.halfSize;
  const span = WORLD_CONFIG.size;

  for (let py = 0; py < height; py++) {
    const z = -half + (py / (height - 1)) * span;
    for (let px = 0; px < width; px++) {
      const x = -half + (px / (width - 1)) * span;
      const h = sampleTerrainHeight(x, z);
      const idx = (py * width + px) * 4;

      let r = 18; let g = 58; let b = 82;
      if (h < -4.2) {
        r = 16; g = 52; b = 78;
      } else if (h < 0) {
        // Turquoise shallow shoals
        r = 34; g = 128; b = 138;
      } else if (h < 2.4) {
        // Warm sandy coastline
        r = 228; g = 207; b = 160;
      } else {
        // Elevation-banded topographic land tones + subtle contour lines every 7m
        const t = Math.min(1, h / 44);
        r = Math.round(92 + t * 135);
        g = Math.round(145 + t * 62);
        b = Math.round(86 + t * 56);
        const contour = Math.abs((h % 7) - 3.5);
        if (contour > 3.15) {
          r = Math.round(r * 0.82);
          g = Math.round(g * 0.82);
          b = Math.round(b * 0.82);
        }
      }

      img.data[idx] = r;
      img.data[idx + 1] = g;
      img.data[idx + 2] = b;
      img.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);

  // Subtle nautical rhumb grid lines
  ctx.strokeStyle = 'rgba(244, 193, 93, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    const gx = (width * i) / 6;
    const gy = (height * i) / 6;
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, height); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(width, gy); ctx.stroke();
  }

  // Draw paved stone causeways directly on the baked chart
  ctx.strokeStyle = 'rgba(255, 240, 200, 0.72)';
  ctx.lineWidth = Math.max(2, width / 170);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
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

  const chartMini = bakeTerrainChart(256, 256);
  const chartFull = bakeTerrainChart(760, 540);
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

    // Zoomed world chart centered around the player (north-up)
    const viewSpan = 560;
    const scale = w / viewSpan;
    miniCtx.save();
    miniCtx.beginPath();
    miniCtx.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2);
    miniCtx.clip();

    miniCtx.fillStyle = '#10344e';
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

    // Dashed golden route line to active target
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

    // Landmark & relay icons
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

    // Windskiff marker
    if (!player.mounted) {
      const sp = toMini(skiff.x, skiff.z);
      miniCtx.fillStyle = '#4be3d6';
      miniCtx.beginPath();
      miniCtx.arc(sp.mx, sp.my, 4.2, 0, Math.PI * 2);
      miniCtx.fill();
    }

    // Directional player arrow at center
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

    // Small wind vector indicator in top-left of minimap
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

    // Draw thermal updraft zones
    for (const th of THERMAL_COLUMNS) {
      const p = worldToChart(th.x, th.z, w, h);
      atlasCtx.strokeStyle = 'rgba(255, 226, 138, 0.45)';
      atlasCtx.lineWidth = 1.4;
      atlasCtx.beginPath();
      atlasCtx.arc(p.cx, p.cy, 8, 0, Math.PI * 2);
      atlasCtx.stroke();
    }

    // Draw player's charted exploration trail
    if (trail.length > 1) {
      atlasCtx.save();
      atlasCtx.strokeStyle = 'rgba(255, 108, 92, 0.8)';
      atlasCtx.lineWidth = 2.6;
      atlasCtx.beginPath();
      trail.forEach((pt, idx) => {
        const p = worldToChart(pt.x, pt.z, w, h);
        if (idx === 0) atlasCtx.moveTo(p.cx, p.cy);
        else atlasCtx.lineTo(p.cx, p.cy);
      });
      atlasCtx.stroke();
      atlasCtx.restore();
    }

    // Draw active golden route line
    if (activeTarget) {
      const p0 = worldToChart(player.x, player.z, w, h);
      const p1 = worldToChart(activeTarget.x, activeTarget.z, w, h);
      atlasCtx.save();
      atlasCtx.setLineDash([8, 6]);
      atlasCtx.strokeStyle = '#ffe184';
      atlasCtx.lineWidth = 3;
      atlasCtx.beginPath();
      atlasCtx.moveTo(p0.cx, p0.cy);
      atlasCtx.lineTo(p1.cx, p1.cy);
      atlasCtx.stroke();
      atlasCtx.restore();

      atlasCtx.fillStyle = '#ffffff';
      atlasCtx.strokeStyle = '#f4c15d';
      atlasCtx.lineWidth = 3;
      atlasCtx.beginPath();
      atlasCtx.arc(p1.cx, p1.cy, 7, 0, Math.PI * 2);
      atlasCtx.fill();
      atlasCtx.stroke();
    }

    // Draw all 7 named landmarks & relay badges
    atlasCtx.font = '700 12px Segoe UI, system-ui, sans-serif';
    atlasCtx.textAlign = 'center';
    for (const lm of LANDMARKS) {
      const p = worldToChart(lm.x, lm.z, w, h);
      const relay = relays.find((r) => r.id === lm.id);
      atlasCtx.fillStyle = relay ? (relay.aligned ? '#65e892' : '#f4c15d') : '#ffffff';
      atlasCtx.strokeStyle = '#121a26';
      atlasCtx.lineWidth = 2.2;
      atlasCtx.beginPath();
      atlasCtx.arc(p.cx, p.cy, lm.id === 'sundial-spire' ? 8.5 : 6.5, 0, Math.PI * 2);
      atlasCtx.fill();
      atlasCtx.stroke();

      // Label pill (place below dot for Lantern Harbor so nearby Windskiff icon stays unobstructed)
      const label = lm.shortName;
      const tw = atlasCtx.measureText(label).width + 12;
      const labelY = lm.id === 'lantern-harbor' ? p.cy + 13 : p.cy - 26;
      atlasCtx.fillStyle = 'rgba(15, 22, 33, 0.86)';
      atlasCtx.fillRect(p.cx - tw / 2, labelY, tw, 17);
      atlasCtx.fillStyle = '#fff5dc';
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
    atlasCtx.arc(pp.cx, pp.cy, 7, 0, Math.PI * 2);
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
