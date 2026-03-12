// =========================================================
//  COSMOS MODE — Real-time solar system (NASA/Astronomy Engine)
// =========================================================

function getCosmosTime() { return new Date(Date.now() + cosmosTimeOffset); }

function computeCosmosPositions() {
    const date = getCosmosTime();
    const astroDate = new Astronomy.AstroTime(date);
    for (const key of ALL_BODY_KEYS) {
        if (key === 'Sun') { cosmosBodies[key] = { x: 0, y: 0, z: 0 }; continue; }
        if (key === 'Moon') {
            const moonGeo = Astronomy.GeoVector(Astronomy.Body[key], astroDate, true);
            const earthHelio = Astronomy.HelioVector(Astronomy.Body.Earth, astroDate);
            cosmosBodies[key] = { x: earthHelio.x + moonGeo.x, y: earthHelio.y + moonGeo.y, z: earthHelio.z + moonGeo.z };
            continue;
        }
        const state = Astronomy.HelioVector(Astronomy.Body[key], astroDate);
        cosmosBodies[key] = { x: state.x, y: state.y, z: state.z };
    }
}

function cosmosToScreen(auX, auY) {
    const scale = AU_PX * cosmosZoom;
    return { x: W / 2 + auX * scale + cosmosPanX, y: H / 2 + auY * scale + cosmosPanY };
}
function screenToCosmos(sx, sy) {
    const scale = AU_PX * cosmosZoom;
    return { x: (sx - W / 2 - cosmosPanX) / scale, y: (sy - H / 2 - cosmosPanY) / scale };
}

function computeGravityAt(auX, auY) {
    const AU_KM = 1.496e8;
    let gx = 0, gy = 0;
    for (const key of ALL_BODY_KEYS) {
        const b = cosmosBodies[key]; if (!b) continue;
        const data = NASA_BODIES[key];
        const dx = (b.x - auX) * AU_KM, dy = (b.y - auY) * AU_KM;
        const r2 = dx * dx + dy * dy;
        if (r2 < 1e6) continue;
        const r = Math.sqrt(r2);
        const g = data.gm / r2;
        gx += g * dx / r; gy += g * dy / r;
    }
    return { gx: gx * 1000, gy: gy * 1000 };
}

function drawCosmos() {
    ctx.fillStyle = '#050510';
    ctx.fillRect(0, 0, W, H);
    if (!drawCosmos._stars) {
        drawCosmos._stars = [];
        for (let i = 0; i < 400; i++) drawCosmos._stars.push({ x: Math.random()*4000-2000, y: Math.random()*4000-2000, r: Math.random()*1.2+0.3, a: Math.random()*0.5+0.2 });
    }
    for (const s of drawCosmos._stars) {
        const sx = W/2 + s.x + cosmosPanX*0.05, sy = H/2 + s.y + cosmosPanY*0.05;
        if (sx < -10 || sx > W+10 || sy < -10 || sy > H+10) continue;
        ctx.fillStyle = `rgba(200,210,255,${s.a})`; ctx.beginPath(); ctx.arc(sx, sy, s.r, 0, Math.PI*2); ctx.fill();
    }
    for (const key of PLANET_KEYS) {
        const trail = cosmosTrails[key]; if (!trail || trail.length < 2) continue;
        ctx.beginPath(); const first = cosmosToScreen(trail[0].x, trail[0].y); ctx.moveTo(first.x, first.y);
        for (let i = 1; i < trail.length; i++) { const p = cosmosToScreen(trail[i].x, trail[i].y); ctx.lineTo(p.x, p.y); }
        ctx.strokeStyle = NASA_BODIES[key].color + '20'; ctx.lineWidth = 1; ctx.stroke();
    }
    if (showCosmosField) {
        const step = 60;
        for (let sx = step; sx < W; sx += step) for (let sy = step; sy < H; sy += step) {
            const au = screenToCosmos(sx, sy); const g = computeGravityAt(au.x, au.y);
            const mag = Math.sqrt(g.gx*g.gx + g.gy*g.gy); if (mag < 1e-9) continue;
            const len = Math.min(Math.log10(mag+1e-10)*3+15, 20); if (len < 2) continue;
            const alpha = Math.min(Math.log10(mag+1e-10)*0.1+0.5, 0.5); if (alpha < 0.05) continue;
            ctx.strokeStyle = `rgba(255,150,50,${alpha})`; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + g.gx/mag*len, sy + g.gy/mag*len); ctx.stroke();
        }
    }
    for (const key of ALL_BODY_KEYS) {
        const b = cosmosBodies[key]; if (!b) continue; const data = NASA_BODIES[key]; const pos = cosmosToScreen(b.x, b.y);
        if (pos.x < -50 || pos.x > W+50 || pos.y < -50 || pos.y > H+50) {
            const angle = Math.atan2(pos.y - H/2, pos.x - W/2);
            const edgeX = Math.max(30, Math.min(W-30, W/2 + Math.cos(angle)*(W/2-30)));
            const edgeY = Math.max(30, Math.min(H-30, H/2 + Math.sin(angle)*(H/2-30)));
            ctx.fillStyle = data.color+'80'; ctx.font = '10px Segoe UI'; ctx.textAlign = 'center';
            ctx.fillText(data.name+' →', edgeX, edgeY); continue;
        }
        const r = data.displayRadius * (data.isStar ? Math.min(cosmosZoom*0.3, 1.2) : Math.max(0.6, Math.min(cosmosZoom*0.15, 1.5)));
        const glow = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, r*(data.isStar?6:4));
        glow.addColorStop(0, data.color + (data.isStar?'50':'30')); glow.addColorStop(1, 'transparent');
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(pos.x, pos.y, r*(data.isStar?6:4), 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = data.color; ctx.beginPath(); ctx.arc(pos.x, pos.y, r, 0, Math.PI*2); ctx.fill();
        if (data.rings) { ctx.strokeStyle = data.color+'60'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(pos.x, pos.y, r*2.2, r*0.7, -0.4, 0, Math.PI*2); ctx.stroke(); }
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(pos.x-r*0.25, pos.y-r*0.25, r*0.35, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = data.color+'CC'; ctx.font = '11px Segoe UI'; ctx.textAlign = 'center'; ctx.fillText(data.name, pos.x, pos.y+r+14);
        if (cosmosSelected === key) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.setLineDash([3,3]); ctx.beginPath(); ctx.arc(pos.x, pos.y, r+6, 0, Math.PI*2); ctx.stroke(); ctx.setLineDash([]); }
    }
    if (cosmosMouseAU) {
        const g = computeGravityAt(cosmosMouseAU.x, cosmosMouseAU.y);
        const mag = Math.sqrt(g.gx*g.gx + g.gy*g.gy);
        const pos = cosmosToScreen(cosmosMouseAU.x, cosmosMouseAU.y);
        ctx.fillStyle = 'rgba(255,200,100,0.7)'; ctx.font = '11px monospace'; ctx.textAlign = 'left';
        ctx.fillText(`g = ${mag.toExponential(2)} m/s²`, pos.x+15, pos.y-5);
    }
}

function updateInfoPanel() {
    const timeEl = document.getElementById('sim-time');
    const listEl = document.getElementById('planet-list');
    const date = getCosmosTime();
    timeEl.textContent = `⏱ ${date.toUTCString()} | Vitesse: ${cosmosTimeSpeed}x`;
    let html = '';
    for (const key of PLANET_KEYS) {
        const b = cosmosBodies[key]; if (!b) continue; const data = NASA_BODIES[key];
        const dist = Math.sqrt(b.x*b.x + b.y*b.y);
        html += `<div class="planet-row"><span class="planet-name" style="color:${data.color}">${data.name}</span><span class="planet-data">${dist.toFixed(3)} UA</span></div>`;
    }
    listEl.innerHTML = html;
    const selDiv = document.getElementById('cosmos-selected');
    if (cosmosSelected && NASA_BODIES[cosmosSelected]) {
        selDiv.style.display = 'block';
        document.getElementById('sel-name').textContent = NASA_BODIES[cosmosSelected].name;
        const d = NASA_BODIES[cosmosSelected]; const b = cosmosBodies[cosmosSelected];
        const distSun = b ? Math.sqrt(b.x*b.x + b.y*b.y) : 0;
        const surfaceG = d.gm / (d.radius * d.radius) * 1000;
        let details = `<div class="planet-row"><span>Masse</span><span class="planet-data">${d.mass.toExponential(3)} kg</span></div>
            <div class="planet-row"><span>GM (NASA)</span><span class="planet-data">${d.gm.toFixed(1)} km³/s²</span></div>
            <div class="planet-row"><span>Rayon</span><span class="planet-data">${d.radius.toFixed(0)} km</span></div>
            <div class="planet-row"><span>g surface</span><span class="planet-data">${surfaceG.toFixed(2)} m/s²</span></div>
            <div class="planet-row"><span>Distance Soleil</span><span class="planet-data">${distSun.toFixed(4)} UA</span></div>
            <div class="planet-row"><span>Distance Soleil</span><span class="planet-data">${(distSun*149597870.7).toFixed(0)} km</span></div>`;
        if (cosmosSelected !== 'Earth' && cosmosBodies.Earth && b) {
            const dx = (b.x - cosmosBodies.Earth.x)*1.496e8, dy = (b.y - cosmosBodies.Earth.y)*1.496e8;
            const gAtEarth = d.gm / (dx*dx + dy*dy) * 1000;
            details += `<div class="planet-row"><span>g à la Terre</span><span class="planet-data">${gAtEarth.toExponential(2)} m/s²</span></div>`;
        }
        document.getElementById('sel-details').innerHTML = details;
    } else { selDiv.style.display = 'none'; }
}

function prefillTrails() {
    const now = Date.now() + cosmosTimeOffset;
    const yearMs = 365.25*24*3600*1000;
    for (const key of PLANET_KEYS) cosmosTrails[key] = [];
    for (let i = 0; i < 300; i++) {
        const t = new Date(now - 170*yearMs + (170*yearMs/300)*i);
        const astroDate = new Astronomy.AstroTime(t);
        for (const key of PLANET_KEYS) {
            const state = Astronomy.HelioVector(Astronomy.Body[key], astroDate);
            cosmosTrails[key].push({x:state.x, y:state.y});
        }
    }
}

function getBodyAtScreen(sx, sy) {
    let closest = null, closestDist = Infinity;
    for (const key of ALL_BODY_KEYS) {
        const b = cosmosBodies[key]; if (!b) continue;
        const pos = cosmosToScreen(b.x, b.y);
        const r = NASA_BODIES[key].displayRadius * 2 + 10;
        const dx = pos.x-sx, dy = pos.y-sy, dist = Math.sqrt(dx*dx+dy*dy);
        if (dist < r && dist < closestDist) { closest = key; closestDist = dist; }
    }
    return closest;
}
