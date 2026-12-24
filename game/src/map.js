// Live Illustrated Mini-Chart & Full-Screen Interactive Illustrated World Atlas rendering over atlas-chart.webp.

import { LANDMARKS } from './config.js';
import { sampleRouteCurve } from './routes.js';
import { atlasUVToWorld, worldToAtlasUV } from './terrain.js';

export function createMapSystem(atlasImage, callbacks) {
  const miniCanvas = document.getElementById('minimap-canvas');
  const miniCtx = miniCanvas.getContext('2d');
  const miniCard = document.getElementById('minichart-card');
  const miniProgress = document.getElementById('minichart-progress');

  const atlasCanvas = document.getElementById('atlas-canvas');
  const atlasCtx = atlasCanvas.getContext('2d');
  const atlasOverlay = document.getElementById('atlas-overlay');
  const closeBtn = document.getElementById('atlas-close-btn');
  const statusEl = document.getElementById('atlas-route-status');

  let isAtlasOpen = false;

  miniCard.addEventListener('click', () => setAtlasOpen(true));
  closeBtn.addEventListener('click', () => setAtlasOpen(false));

  atlasCanvas.addEventListener('click', (ev) => {
    const rect = atlasCanvas.getBoundingClientRect();
    const u = Math.max(0.04, Math.min(0.96, (ev.clientX - rect.left) / rect.width));
    const v = Math.max(0.06, Math.min(0.94, (ev.clientY - rect.top) / rect.height));
    const hit = atlasUVToWorld(u, v);
    callbacks.onSetWaypoint?.(
      hit.x,
      hit.z,
      hit.matchedLandmark ? hit.matchedLandmark.name : 'Charted Sea Waypoint',
      hit.matchedLandmark || { id: 'custom-pin', atlasU: u, atlasV: v, shortName: 'Custom Pin', name: 'Charted Waypoint' }
    );
  });

  function setAtlasOpen(open) {
    isAtlasOpen = open;
    atlasOverlay.classList.toggle('hidden', !open);
  }

  function toggleAtlas() {
    setAtlasOpen(!isAtlasOpen);
    return isAtlasOpen;
  }

  function getTargetUV(activeTarget) {
    if (!activeTarget) return { u: 0.495, v: 0.455 };
    if (typeof activeTarget.atlasU === 'number' && typeof activeTarget.atlasV === 'number') {
      return { u: activeTarget.atlasU, v: activeTarget.atlasV };
    }
    return worldToAtlasUV(activeTarget.x, activeTarget.z);
  }

  function drawMiniChart(player, skiff, relays, questState) {
    const w = miniCanvas.width;
    const h = miniCanvas.height;
    miniCtx.clearRect(0, 0, w, h);
    miniCtx.drawImage(atlasImage, 0, 0, w, h);

    // Subtle dark vignette around edges for pin contrast
    const grad = miniCtx.createRadialGradient(w * 0.5, h * 0.5, w * 0.22, w * 0.5, h * 0.5, w * 0.62);
    grad.addColorStop(0, 'rgba(8, 20, 22, 0)');
    grad.addColorStop(1, 'rgba(6, 18, 20, 0.36)');
    miniCtx.fillStyle = grad;
    miniCtx.fillRect(0, 0, w, h);

    const spireX = LANDMARKS[0].atlasU * w;
    const spireY = LANDMARKS[0].atlasV * h;

    // Aligned relay ley-lines into Spire
    for (const r of relays) {
      if (!r.aligned) continue;
      miniCtx.strokeStyle = 'rgba(102, 242, 178, 0.78)';
      miniCtx.lineWidth = 1.6;
      miniCtx.beginPath();
      miniCtx.moveTo(r.atlasU * w, r.atlasV * h);
      miniCtx.lineTo(spireX, spireY);
      miniCtx.stroke();
    }

    const pUV = worldToAtlasUV(player.x, player.z);
    const px = pUV.u * w;
    const py = pUV.v * h;

    // Active plotted route curve
    if (questState.activeTarget && questState.activeRoute) {
      const tUV = getTargetUV(questState.activeTarget);
      const pts = sampleRouteCurve({ x: px, y: py }, { x: tUV.u * w, y: tUV.v * h }, questState.activeRoute.curveBias, 14);
      miniCtx.save();
      miniCtx.setLineDash([4, 3]);
      miniCtx.strokeStyle = questState.activeRoute.color;
      miniCtx.lineWidth = 2;
      miniCtx.beginPath();
      pts.forEach((pt, idx) => (idx === 0 ? miniCtx.moveTo(pt.x, pt.y) : miniCtx.lineTo(pt.x, pt.y)));
      miniCtx.stroke();
      miniCtx.restore();
    }

    // Landmark pins
    for (const lm of LANDMARKS) {
      const lx = lm.atlasU * w;
      const ly = lm.atlasV * h;
      const rel = relays.find((r) => r.id === lm.id);
      miniCtx.fillStyle = rel ? (rel.aligned ? '#64f0a8' : '#f3c464') : '#fff6dc';
      miniCtx.beginPath();
      miniCtx.arc(lx, ly, lm.id === 'sundial-spire' ? 4.2 : 3.2, 0, Math.PI * 2);
      miniCtx.fill();
    }

    // Player glowing dot
    miniCtx.fillStyle = '#ff624f';
    miniCtx.strokeStyle = '#ffffff';
    miniCtx.lineWidth = 1.5;
    miniCtx.beginPath();
    miniCtx.arc(px, py, 4.4, 0, Math.PI * 2);
    miniCtx.fill();
    miniCtx.stroke();

    miniProgress.textContent = `${questState.alignedRelays}/${relays.length} lit`;
  }

  function drawFullAtlas(elapsed, player, skiff, relays, trail, questState) {
    const w = atlasCanvas.width;
    const h = atlasCanvas.height;
    atlasCtx.clearRect(0, 0, w, h);
    atlasCtx.drawImage(atlasImage, 0, 0, w, h);

    // Subtle atmospheric contrast glaze so golden ley-lines & pins gleam
    atlasCtx.fillStyle = 'rgba(6, 18, 22, 0.14)';
    atlasCtx.fillRect(0, 0, w, h);

    const spireX = LANDMARKS[0].atlasU * w;
    const spireY = LANDMARKS[0].atlasV * h;

    // 1. Glowing emerald alignment beams from aligned Sun-Relays to Great Sundial Spire
    for (const r of relays) {
      if (!r.aligned) continue;
      const rx = r.atlasU * w;
      const ry = r.atlasV * h;
      atlasCtx.save();
      atlasCtx.shadowColor = '#58f2b0';
      atlasCtx.shadowBlur = 12;
      atlasCtx.strokeStyle = 'rgba(112, 248, 186, 0.88)';
      atlasCtx.lineWidth = 3.0;
      atlasCtx.beginPath();
      atlasCtx.moveTo(rx, ry);
      atlasCtx.lineTo(spireX, spireY);
      atlasCtx.stroke();
      atlasCtx.restore();
    }

    // 2. Player exploration trail
    if (trail.length > 1) {
      atlasCtx.save();
      atlasCtx.strokeStyle = 'rgba(255, 118, 96, 0.82)';
      atlasCtx.lineWidth = 2.4;
      atlasCtx.beginPath();
      trail.forEach((pt, idx) => {
        const uv = worldToAtlasUV(pt.x, pt.z);
        if (idx === 0) atlasCtx.moveTo(uv.u * w, uv.v * h);
        else atlasCtx.lineTo(uv.u * w, uv.v * h);
      });
      atlasCtx.stroke();
      atlasCtx.restore();
    }

    // 3. All 3 tactical routes previewed + active selected route highlighted!
    const pUV = worldToAtlasUV(player.x, player.z);
    const px = pUV.u * w;
    const py = pUV.v * h;

    if (questState.activeTarget) {
      const tUV = getTargetUV(questState.activeTarget);
      const tx = tUV.u * w;
      const ty = tUV.v * h;

      for (const rt of questState.availableRoutes) {
        const isSel = questState.activeRoute && rt.index === questState.activeRoute.index;
        const pts = sampleRouteCurve({ x: px, y: py }, { x: tx, y: ty }, rt.curveBias, 24);
        atlasCtx.save();
        atlasCtx.setLineDash(isSel ? [9, 6] : [4, 6]);
        atlasCtx.strokeStyle = isSel ? rt.color : 'rgba(255, 234, 178, 0.28)';
        atlasCtx.lineWidth = isSel ? 3.4 : 1.5;
        if (isSel) {
          atlasCtx.shadowColor = rt.color;
          atlasCtx.shadowBlur = 10;
        }
        atlasCtx.beginPath();
        pts.forEach((pt, idx) => (idx === 0 ? atlasCtx.moveTo(pt.x, pt.y) : atlasCtx.lineTo(pt.x, pt.y)));
        atlasCtx.stroke();
        atlasCtx.restore();
      }
    }

    // 4. Crisp Illustrated Landmark Pins & Shadowed Labels matching the painted islands 1:1
    atlasCtx.textAlign = 'center';
    for (const lm of LANDMARKS) {
      const lx = lm.atlasU * w;
      const ly = lm.atlasV * h;
      const rel = relays.find((r) => r.id === lm.id);
      const isSpire = lm.id === 'sundial-spire';
      const pinCol = rel ? (rel.aligned ? '#64f0a8' : '#f4c562') : '#fff5d6';

      // Soft pulsing halo
      const haloR = (isSpire ? 18 : 13) + Math.sin(elapsed * 2.5 + lx) * 2;
      const hGrad = atlasCtx.createRadialGradient(lx, ly, 2, lx, ly, haloR);
      hGrad.addColorStop(0, pinCol);
      hGrad.addColorStop(1, 'rgba(244, 197, 98, 0)');
      atlasCtx.fillStyle = hGrad;
      atlasCtx.beginPath();
      atlasCtx.arc(lx, ly, haloR, 0, Math.PI * 2);
      atlasCtx.fill();

      atlasCtx.fillStyle = pinCol;
      atlasCtx.strokeStyle = '#0a1c1e';
      atlasCtx.lineWidth = 2.2;
      atlasCtx.beginPath();
      atlasCtx.arc(lx, ly, isSpire ? 7.5 : 5.8, 0, Math.PI * 2);
      atlasCtx.fill();
      atlasCtx.stroke();

      // Label pill above/below pin
      const label = lm.shortName;
      atlasCtx.font = '700 13px Georgia, serif';
      const tw = atlasCtx.measureText(label).width + 18;
      const labelY = lm.id === 'pine-observatory' ? ly + 13 : ly - 31;

      atlasCtx.fillStyle = 'rgba(8, 25, 25, 0.86)';
      atlasCtx.strokeStyle = rel?.aligned ? 'rgba(100, 240, 168, 0.65)' : 'rgba(243, 196, 100, 0.55)';
      atlasCtx.lineWidth = 1.2;
      atlasCtx.beginPath();
      atlasCtx.roundRect(lx - tw * 0.5, labelY, tw, 21, 6);
      atlasCtx.fill();
      atlasCtx.stroke();

      atlasCtx.fillStyle = '#fff9ea';
      atlasCtx.fillText(label, lx, labelY + 15);
    }

    // 5. Windskiff & Cartographer markers
    if (!player.mounted) {
      const sUV = worldToAtlasUV(skiff.x, skiff.z);
      atlasCtx.fillStyle = '#4ce8d8';
      atlasCtx.strokeStyle = '#092024';
      atlasCtx.lineWidth = 2;
      atlasCtx.beginPath();
      atlasCtx.arc(sUV.u * w, sUV.v * h, 6, 0, Math.PI * 2);
      atlasCtx.fill();
      atlasCtx.stroke();
    }

    atlasCtx.fillStyle = '#ff624f';
    atlasCtx.strokeStyle = '#ffffff';
    atlasCtx.lineWidth = 2.5;
    atlasCtx.beginPath();
    atlasCtx.arc(px, py, 7.2, 0, Math.PI * 2);
    atlasCtx.fill();
    atlasCtx.stroke();

    if (questState.activeTarget && questState.activeRoute) {
      const dist = Math.round(Math.hypot(questState.activeTarget.x - player.x, questState.activeTarget.z - player.z));
      statusEl.textContent = `Active route: [${questState.activeRoute.index}] ${questState.activeRoute.name} → ${questState.activeTarget.shortName} (${dist}m)`;
    }
  }

  return {
    isAtlasOpen: () => isAtlasOpen,
    setAtlasOpen,
    toggleAtlas,
    update(elapsed, player, skiff, relays, trail, questState) {
      drawMiniChart(player, skiff, relays, questState);
      if (isAtlasOpen) {
        drawFullAtlas(elapsed, player, skiff, relays, trail, questState);
      }
    },
  };
}
