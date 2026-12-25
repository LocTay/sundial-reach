// 1:1 Real-Time Baked 3D Hillshaded & Contour-Lined Topographic World Atlas + Regional Mini-Chart (zero static map images).

import { ARCHIPELAGO_KEEPERS } from './island-settlements-and-npc-quests.js';
import { CITADEL_PIVOT } from './sundial-shadow-tide.js';
import { sampleContinentalHeight, sampleTerrainNormal } from './terrain-erosion.js';
import { LANDMARK_DISTRICTS, ROAD_NETWORK, THERMAL_COLUMNS } from './world-config.js';

const MAP_BOUNDS = {
  minX: -465,
  maxX: 435,
  minZ: -415,
  maxZ: 385,
};

function worldToUv(x, z) {
  return {
    u: (x - MAP_BOUNDS.minX) / (MAP_BOUNDS.maxX - MAP_BOUNDS.minX),
    v: (z - MAP_BOUNDS.minZ) / (MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ),
  };
}

function uvToWorld(u, v) {
  return {
    x: MAP_BOUNDS.minX + u * (MAP_BOUNDS.maxX - MAP_BOUNDS.minX),
    z: MAP_BOUNDS.minZ + v * (MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ),
  };
}

export function createTopographicWorldAtlas(onSelectDistrict, onRotateSundial) {
  const miniCanvas = document.getElementById('minimap-canvas');
  const atlasCanvas = document.getElementById('atlas-canvas');
  const atlasOverlay = document.getElementById('atlas-overlay');
  const atlasCloseBtn = document.getElementById('atlas-close-btn');
  const atlasRotateBtn = document.getElementById('atlas-rotate-btn');
  const minichartCard = document.getElementById('minichart-card');
  const routeStatusEl = document.getElementById('atlas-route-status');

  // Bake high-detail 540x302 hillshaded bathymetric + topographic relief map directly from 3D heightfield!
  const baked = document.createElement('canvas');
  baked.width = 540;
  baked.height = 302;
  const bCtx = baked.getContext('2d');

  (function bakeReliefChart() {
    const W = baked.width;
    const H = baked.height;
    const img = bCtx.createImageData(W, H);
    const data = img.data;
    const sunX = -0.62;
    const sunY = 0.56;
    const sunZ = -0.55;

    for (let py = 0; py < H; py++) {
      const v = py / (H - 1);
      for (let px = 0; px < W; px++) {
        const u = px / (W - 1);
        const { x, z } = uvToWorld(u, v);
        const h = sampleContinentalHeight(x, z);
        const idx = (py * W + px) * 4;

        let r = 14;
        let g = 56;
        let b = 88;

        if (h < 0.0) {
          // Bathymetric ocean & reef shoals
          const depthT = Math.max(0, Math.min(1, (h + 9.5) / 9.5));
          r = Math.round(11 + depthT * 42);
          g = Math.round(42 + depthT * 124);
          b = Math.round(74 + depthT * 98);
          // Shallow reef ring line
          if (Math.abs(h + 1.4) < 0.24 || Math.abs(h + 4.5) < 0.22) {
            r = Math.min(255, r + 26);
            g = Math.min(255, g + 34);
            b = Math.min(255, b + 30);
          }
        } else {
          // Directional 3D hillshade + biome elevation palette
          const n = sampleTerrainNormal(x, z);
          const shade = Math.max(0.42, Math.min(1.28, (n.x * sunX + n.y * sunY + n.z * sunZ) * 1.15 + 0.35));

          if (h < 2.6) {
            // Warm sandy beach
            r = 224; g = 202; b = 152;
          } else if (h > 56) {
            // Alpine snowcap
            r = 236; g = 244; b = 248;
          } else if (x > 110 && z < -40) {
            // Amber Red-Rock Canyon biome
            r = 196; g = 116; b = 76;
          } else if (x < -195 && z < 15 && z > -210) {
            // Saltglass Golden Wheat Terrace
            r = 186; g = 172; b = 92;
          } else if (z < -200) {
            // Frostpeak Cedar Ridge
            r = 76; g = 136; b = 92;
          } else {
            // Mediterranean Meadow Emerald
            r = 98; g = 158; b = 82;
          }

          r = Math.max(0, Math.min(255, Math.round(r * shade)));
          g = Math.max(0, Math.min(255, Math.round(g * shade)));
          b = Math.max(0, Math.min(255, Math.round(b * shade)));

          // Crisp topographic elevation contour lines every 11m
          const contourMod = ((h % 11) + 11) % 11;
          if (h < 1.0 || contourMod < 0.55) {
            r = Math.round(r * 0.68);
            g = Math.round(g * 0.66);
            b = Math.round(b * 0.62);
          }
        }

        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
      }
    }
    bCtx.putImageData(img, 0, 0);

    // Museum-grade Portolan nautical rhumb-line star rays radiating from Great Sundial Citadel + subtle latitude/longitude grid!
    const citUv = worldToUv(CITADEL_PIVOT.x, CITADEL_PIVOT.z);
    bCtx.strokeStyle = 'rgba(243, 196, 100, 0.11)';
    bCtx.lineWidth = 0.85;
    for (let r = 0; r < 16; r++) {
      const a = (r / 16) * Math.PI * 2;
      bCtx.beginPath();
      bCtx.moveTo(citUv.u * W, citUv.v * H);
      bCtx.lineTo(citUv.u * W + Math.cos(a) * W, citUv.v * H + Math.sin(a) * W);
      bCtx.stroke();
    }
    bCtx.strokeStyle = 'rgba(243, 196, 100, 0.14)';
    bCtx.lineWidth = 1;
    for (let gx = 1; gx < 8; gx++) {
      bCtx.beginPath();
      bCtx.moveTo((W * gx) / 8, 0);
      bCtx.lineTo((W * gx) / 8, H);
      bCtx.stroke();
    }
    for (let gy = 1; gy < 5; gy++) {
      bCtx.beginPath();
      bCtx.moveTo(0, (H * gy) / 5);
      bCtx.lineTo(W, (H * gy) / 5);
      bCtx.stroke();
    }

    // Draw paved road network
    bCtx.strokeStyle = 'rgba(248, 224, 174, 0.78)';
    bCtx.lineWidth = 2.2;
    bCtx.setLineDash([4, 3]);
    for (const road of ROAD_NETWORK) {
      bCtx.beginPath();
      road.points.forEach(([rx, rz], i) => {
        const { u, v } = worldToUv(rx, rz);
        if (i === 0) bCtx.moveTo(u * W, v * H);
        else bCtx.lineTo(u * W, v * H);
      });
      bCtx.stroke();
    }
    bCtx.setLineDash([]);
  })();

  let isOpen = false;

  function setOpen(open) {
    isOpen = open;
    atlasOverlay.classList.toggle('hidden', !isOpen);
  }

  function toggleOpen() {
    setOpen(!isOpen);
    return isOpen;
  }

  if (atlasCloseBtn) {
    atlasCloseBtn.addEventListener('click', () => setOpen(false));
  }
  if (atlasRotateBtn) {
    atlasRotateBtn.addEventListener('click', () => onRotateSundial && onRotateSundial(1));
  }
  if (minichartCard) {
    minichartCard.addEventListener('click', () => setOpen(true));
  }
  if (atlasCanvas) {
    atlasCanvas.addEventListener('click', (ev) => {
      const rect = atlasCanvas.getBoundingClientRect();
      const u = (ev.clientX - rect.left) / rect.width;
      const v = (ev.clientY - rect.top) / rect.height;
      const { x, z } = uvToWorld(u, v);

      let nearest = null;
      let bestDist = 135;
      for (const lm of LANDMARK_DISTRICTS) {
        const d = Math.hypot(lm.x - x, lm.z - z);
        if (d < bestDist) {
          bestDist = d;
          nearest = lm;
        }
      }
      if (nearest && onSelectDistrict) {
        onSelectDistrict(nearest.id);
        if (routeStatusEl) {
          routeStatusEl.textContent = `Plotted 3 routes to ${nearest.name} · press [1] Land, [2] Skiff, or [3] Thermal Sky`;
        }
      }
    });
  }

  function drawRoutePolylines(ctx, W, H, mapFn, routes, activeIdx, lineScale = 1) {
    routes.forEach((rt, idx) => {
      const isAct = idx === activeIdx;
      ctx.save();
      ctx.strokeStyle = rt.cssColor;
      ctx.globalAlpha = isAct ? 0.96 : 0.42;
      ctx.lineWidth = (isAct ? 3.2 : 1.7) * lineScale;
      if (!isAct) ctx.setLineDash([5 * lineScale, 4 * lineScale]);
      ctx.beginPath();
      rt.points.forEach((pt, pIdx) => {
        const { px, py } = mapFn(pt[0], pt[2]);
        if (pIdx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
    });
  }

  function drawShadowTideOverlay(ctx, mapFn, shadowTideState, fullScale = true) {
    if (!shadowTideState) return;
    const { angle, halfWidth, causeways, moonRelics, exposedId } = shadowTideState;

    // 1. Live Rotating Great Sundial Gnomon Shadow Sector Wedge radiating from Citadel (0, -15)
    ctx.save();
    const cPt = mapFn(CITADEL_PIVOT.x, CITADEL_PIVOT.z);
    ctx.beginPath();
    ctx.moveTo(cPt.px, cPt.py);
    const steps = 20;
    const radius = 470;
    for (let i = 0; i <= steps; i++) {
      const a = angle - halfWidth + (i / steps) * (halfWidth * 2);
      const p = mapFn(CITADEL_PIVOT.x + Math.sin(a) * radius, CITADEL_PIVOT.z + Math.cos(a) * radius);
      ctx.lineTo(p.px, p.py);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(7, 26, 48, 0.44)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(98, 245, 230, 0.72)';
    ctx.lineWidth = fullScale ? 2.0 : 1.2;
    ctx.stroke();

    // 2. All 4 Sunken Marble Causeways (glowing bioluminescent cyan when PARTED & WALKABLE!)
    for (const cw of causeways) {
      const isExposed = cw.id === exposedId;
      ctx.save();
      ctx.strokeStyle = isExposed ? '#6ef7e8' : 'rgba(116, 206, 224, 0.36)';
      ctx.lineWidth = isExposed ? (fullScale ? 5.2 : 3.2) : (fullScale ? 2.0 : 1.2);
      if (!isExposed) ctx.setLineDash([4, 4]);
      ctx.beginPath();
      cw.points.forEach(([wx, wz], idx) => {
        const pt = mapFn(wx, wz);
        if (idx === 0) ctx.moveTo(pt.px, pt.py);
        else ctx.lineTo(pt.px, pt.py);
      });
      ctx.stroke();

      if (isExposed && fullScale) {
        const mid = cw.points[Math.floor(cw.points.length * 0.5)];
        const mp = mapFn(mid[0], mid[2] ?? mid[1]);
        const tag = '☾ PARTED · WALKABLE';
        ctx.font = 'bold 10px "Segoe UI", sans-serif';
        const tw = ctx.measureText(tag).width;
        ctx.fillStyle = 'rgba(8, 30, 38, 0.90)';
        ctx.strokeStyle = '#6ef7e8';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(mp.px - tw * 0.5 - 6, mp.py - 22, tw + 12, 16, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#9bfcf2';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tag, mp.px, mp.py - 14);
      }
      ctx.restore();
    }

    // 3. Exposed Moon-Relics glowing cyan diamonds
    for (const mr of moonRelics) {
      if (mr.collected || !mr.exposed) continue;
      const mp = mapFn(mr.x, mr.z);
      ctx.fillStyle = '#8efdf4';
      ctx.strokeStyle = '#082028';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(mp.px, mp.py - (fullScale ? 5.5 : 3.2));
      ctx.lineTo(mp.px + (fullScale ? 4.5 : 2.6), mp.py);
      ctx.lineTo(mp.px, mp.py + (fullScale ? 5.5 : 3.2));
      ctx.lineTo(mp.px - (fullScale ? 4.5 : 2.6), mp.py);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function renderMiniChart(state) {
    if (!miniCanvas) return;
    const ctx = miniCanvas.getContext('2d');
    const W = miniCanvas.width;
    const H = miniCanvas.height;

    // Zoomed regional window centered around player
    const { u: pu, v: pv } = worldToUv(state.player.x, state.player.z);
    const spanU = 0.46;
    const spanV = 0.46;
    const u0 = Math.max(0, Math.min(1 - spanU, pu - spanU * 0.5));
    const v0 = Math.max(0, Math.min(1 - spanV, pv - spanV * 0.5));

    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(
      baked,
      u0 * baked.width,
      v0 * baked.height,
      spanU * baked.width,
      spanV * baked.height,
      0,
      0,
      W,
      H
    );

    const toMini = (wx, wz) => {
      const { u, v } = worldToUv(wx, wz);
      return {
        px: ((u - u0) / spanU) * W,
        py: ((v - v0) / spanV) * H,
      };
    };

    drawShadowTideOverlay(ctx, toMini, state.shadowTide, false);
    drawRoutePolylines(ctx, W, H, toMini, state.routes, state.activeRouteIndex, 0.85);

    // Relay & Landmark dots
    for (const lm of LANDMARK_DISTRICTS) {
      const { px, py } = toMini(lm.x, lm.z);
      if (px < -10 || px > W + 10 || py < -10 || py > H + 10) continue;
      const relay = state.relays.find((r) => r.id === lm.id);
      ctx.fillStyle = relay ? (relay.aligned ? '#64f0a8' : '#f3c464') : '#fff3d6';
      ctx.beginPath();
      ctx.arc(px, py, relay ? 4.2 : 3.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Windskiff diamond
    const sk = toMini(state.boat.x, state.boat.z);
    ctx.fillStyle = '#4ce8d8';
    ctx.beginPath();
    ctx.arc(sk.px, sk.py, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Player directional chevron
    const pl = toMini(state.player.x, state.player.z);
    ctx.save();
    ctx.translate(pl.px, pl.py);
    // World (+X right, +Z down): forward = (sin(yaw), cos(yaw)) -> canvas angle = atan2(sin(yaw), -cos(yaw))?
    // Wait: at yaw=0, forward=(0, +1) -> +Z (down on map, +Y on canvas). Standard rotation of (0, 1) by -yaw? Let's use direct vector!
    const fx = Math.sin(state.player.yaw);
    const fz = Math.cos(state.player.yaw);
    const rx = -fz;
    const rz = fx;

    // Subtle view cone
    ctx.fillStyle = 'rgba(255, 240, 180, 0.20)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo((fx * 22 + rx * 11), (fz * 22 + rz * 11));
    ctx.lineTo((fx * 22 - rx * 11), (fz * 22 - rz * 11));
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ff624f';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(fx * 7, fz * 7);
    ctx.lineTo(-fx * 4.5 + rx * 4.5, -fz * 4.5 + rz * 4.5);
    ctx.lineTo(-fx * 2.2, -fz * 2.2);
    ctx.lineTo(-fx * 4.5 - rx * 4.5, -fz * 4.5 - rz * 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function renderFullAtlas(state) {
    if (!isOpen || !atlasCanvas) return;
    const ctx = atlasCanvas.getContext('2d');
    const W = atlasCanvas.width;
    const H = atlasCanvas.height;

    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(baked, 0, 0, W, H);

    const toAtlas = (wx, wz) => {
      const { u, v } = worldToUv(wx, wz);
      return { px: u * W, py: v * H };
    };

    // Live Rotating Great Sundial Shadow-Tide Wedge + Parted Sunken Marble Causeways
    drawShadowTideOverlay(ctx, toAtlas, state.shadowTide, true);

    // Glowing Slipstream Boost Gates (Sea Current Rings & Aerial Solar Rings) with twin concentric markers
    if (state.slipstreamGates) {
      for (const g of state.slipstreamGates) {
        const gp = toAtlas(g.x, g.z);
        ctx.strokeStyle = g.kind === 'sea' ? 'rgba(95, 247, 230, 0.92)' : 'rgba(255, 224, 128, 0.92)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(gp.px, gp.py, 6.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.arc(gp.px, gp.py, 9.2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 5 Named Archipelago Keepers plotted as gilded lilac-gold diamonds!
    for (const kp of ARCHIPELAGO_KEEPERS) {
      const { px, py } = toAtlas(kp.x, kp.z);
      ctx.fillStyle = '#e5a8ff';
      ctx.strokeStyle = '#0a1e20';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px, py - 5.2);
      ctx.lineTo(px + 4.4, py);
      ctx.lineTo(px, py + 5.2);
      ctx.lineTo(px - 4.4, py);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Thermal updraft rings on chart (bright gold when sunlit, dimmed when shaded)
    ctx.lineWidth = 1.6;
    for (const col of THERMAL_COLUMNS) {
      const { px, py } = toAtlas(col.x, col.z);
      const shaded = state.shadowTide?.isInShadow?.(col.x, col.z);
      ctx.strokeStyle = shaded ? 'rgba(130, 170, 210, 0.30)' : 'rgba(255, 224, 140, 0.78)';
      ctx.beginPath();
      ctx.arc(px, py, 10, 0, Math.PI * 2);
      ctx.stroke();
    }

    // All 3 tactical routes to target district + numbered badges
    drawRoutePolylines(ctx, W, H, toAtlas, state.routes, state.activeRouteIndex, 1.25);
    state.routes.forEach((rt, idx) => {
      const sampleIdx = idx === 1 ? Math.max(1, Math.floor(rt.points.length * 0.35)) : Math.floor(rt.points.length * 0.5);
      const midPt = rt.points[sampleIdx];
      const { px, py } = toAtlas(midPt[0], midPt[2]);
      ctx.fillStyle = idx === state.activeRouteIndex ? '#0c2220' : 'rgba(10, 26, 25, 0.82)';
      ctx.strokeStyle = rt.cssColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(rt.keyNum, px, py);
    });

    // Uncollected Sun-Shards
    ctx.fillStyle = 'rgba(255, 228, 132, 0.82)';
    for (const s of state.shards) {
      if (s.collected) continue;
      const { px, py } = toAtlas(s.x, s.z);
      ctx.fillRect(px - 2, py - 2, 4, 4);
    }

    // 7 Monument Districts & Labels
    for (const lm of LANDMARK_DISTRICTS) {
      const { px, py } = toAtlas(lm.x, lm.z);
      const relay = state.relays.find((r) => r.id === lm.id);
      const isTarget = state.targetDistrict && state.targetDistrict.id === lm.id;

      if (isTarget) {
        ctx.strokeStyle = '#ffe59e';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(px, py, 15, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = relay ? (relay.aligned ? '#64f0a8' : '#f3c464') : '#fff6df';
      ctx.strokeStyle = '#091c1b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(px, py, relay ? 7.5 : 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Readable dark pill behind district title (placed below dot for southern districts to keep icons clear)
      ctx.font = 'bold 12px Georgia, serif';
      const label = lm.name.toUpperCase();
      const tw = ctx.measureText(label).width;
      const below = lm.id === 'lantern-harbor' || lm.id === 'tidal-sanctum';
      const ly = below ? py + 20 : py - 19;
      ctx.fillStyle = 'rgba(8, 24, 24, 0.84)';
      ctx.strokeStyle = isTarget ? '#ffe294' : 'rgba(243, 196, 100, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(px - tw * 0.5 - 7, ly - 9, tw + 14, 18, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isTarget ? '#ffe59e' : '#f8f2e4';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, px, ly);
    }

    // Windskiff Marker
    const sk = toAtlas(state.boat.x, state.boat.z);
    ctx.fillStyle = '#4ce8d8';
    ctx.strokeStyle = '#082020';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sk.px, sk.py, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Explorer Marker
    const pl = toAtlas(state.player.x, state.player.z);
    const fx = Math.sin(state.player.yaw);
    const fz = Math.cos(state.player.yaw);
    const rx = -fz;
    const rz = fx;
    ctx.fillStyle = '#ff624f';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pl.px + fx * 11, pl.py + fz * 11);
    ctx.lineTo(pl.px - fx * 7 + rx * 7, pl.py - fz * 7 + rz * 7);
    ctx.lineTo(pl.px - fx * 3.5, pl.py - fz * 3.5);
    ctx.lineTo(pl.px - fx * 7 - rx * 7, pl.py - fz * 7 - rz * 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Museum-Grade Ornate 8-Point Gilded Portolan Wind-Rose + Degree-Ticked Map Frame!
    ctx.save();
    ctx.strokeStyle = 'rgba(243, 196, 100, 0.48)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(8, 8, W - 16, H - 16);
    ctx.strokeStyle = 'rgba(243, 196, 100, 0.28)';
    ctx.lineWidth = 1;
    for (let tx = 28; tx < W - 20; tx += 36) {
      ctx.beginPath(); ctx.moveTo(tx, 8); ctx.lineTo(tx, 14); ctx.moveTo(tx, H - 8); ctx.lineTo(tx, H - 14); ctx.stroke();
    }
    for (let ty = 28; ty < H - 20; ty += 36) {
      ctx.beginPath(); ctx.moveTo(8, ty); ctx.lineTo(14, ty); ctx.moveTo(W - 8, ty); ctx.lineTo(W - 14, ty); ctx.stroke();
    }
    ctx.restore();

    const cx = 64;
    const cy = H - 60;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(8, 24, 24, 0.86)';
    ctx.strokeStyle = '#f3c464';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(243, 196, 100, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 29, 0, Math.PI * 2);
    ctx.stroke();

    // 4 minor diagonal intercardinal points
    ctx.save();
    ctx.rotate(Math.PI / 4);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = 'rgba(243, 196, 100, 0.55)';
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(3.6, -4);
      ctx.lineTo(-3.6, -4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 4 major cardinal points
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = i === 3 ? '#ff624f' : '#ffe294';
      ctx.beginPath();
      ctx.moveTo(0, -26);
      ctx.lineTo(5.2, -5);
      ctx.lineTo(-5.2, -5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#ffe59e';
    ctx.font = 'bold 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', 0, -43);
    ctx.fillStyle = 'rgba(243, 196, 100, 0.85)';
    ctx.font = 'bold 8.5px Georgia, serif';
    ctx.fillText('E', 43, 0);
    ctx.fillText('W', -43, 0);
    ctx.fillText('S', 0, 43);
    ctx.restore();
  }

  return {
    isOpen: () => isOpen,
    setOpen,
    toggleOpen,
    renderMaps(state) {
      renderMiniChart(state);
      renderFullAtlas(state);
    },
  };
}
