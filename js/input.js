// =========================================================
//  INPUT HANDLING — Mouse, keyboard, and button events
// =========================================================

let cosmosDragging = false, cosmosDragStart = null;
let bbDragging = false, bbDragStart = null;

canvas.addEventListener('mousedown', e => {
    if (currentMode === 'cosmos') {
        const clickedBody = getBodyAtScreen(e.clientX, e.clientY);
        if (clickedBody) { cosmosSelected = clickedBody; updateInfoPanel(); return; }
        cosmosSelected = null; updateInfoPanel();
        cosmosDragging = true;
        cosmosDragStart = {x: e.clientX - cosmosPanX, y: e.clientY - cosmosPanY};
        canvas.style.cursor = 'grabbing';
    } else if (currentMode === 'bigbang') {
        bbDragging = true;
        bbDragStart = {x: e.clientX - bb.panX, y: e.clientY - bb.panY};
        canvas.style.cursor = 'grabbing';
    } else {
        dragging = true;
        dragStart = {x: e.clientX, y: e.clientY};
    }
});

canvas.addEventListener('mousemove', e => {
    if (currentMode === 'cosmos') {
        if (cosmosDragging && cosmosDragStart) {
            cosmosPanX = e.clientX - cosmosDragStart.x;
            cosmosPanY = e.clientY - cosmosDragStart.y;
        }
        cosmosMouseAU = screenToCosmos(e.clientX, e.clientY);
    } else if (currentMode === 'bigbang') {
        if (bbDragging && bbDragStart) {
            bb.panX = e.clientX - bbDragStart.x;
            bb.panY = e.clientY - bbDragStart.y;
        }
    } else {
        mousePos.x = e.clientX; mousePos.y = e.clientY;
        const r = Math.pow(currentMass, 0.4) * 0.8;
        preview.style.width = r*2+'px'; preview.style.height = r*2+'px';
        preview.style.left = e.clientX+'px'; preview.style.top = e.clientY+'px';
        preview.style.display = 'block';
    }
});

canvas.addEventListener('mouseup', e => {
    if (currentMode === 'cosmos') {
        cosmosDragging = false; cosmosDragStart = null; canvas.style.cursor = 'grab';
    } else if (currentMode === 'bigbang') {
        bbDragging = false; bbDragStart = null; canvas.style.cursor = 'grab';
    } else {
        if (!dragStart) return;
        addBody(dragStart.x, dragStart.y, currentMass, (dragStart.x-e.clientX)*0.05, (dragStart.y-e.clientY)*0.05);
        dragging = false; dragStart = null;
    }
});

canvas.addEventListener('wheel', e => {
    e.preventDefault();
    if (currentMode === 'cosmos') {
        const zf = e.deltaY < 0 ? 1.15 : 0.87;
        const mx = e.clientX, my = e.clientY;
        const beforeAU = screenToCosmos(mx, my);
        cosmosZoom *= zf; cosmosZoom = Math.max(0.01, Math.min(500, cosmosZoom));
        const after = cosmosToScreen(beforeAU.x, beforeAU.y);
        cosmosPanX += mx - after.x; cosmosPanY += my - after.y;
    } else if (currentMode === 'bigbang') {
        const zf = e.deltaY < 0 ? 1.12 : 0.89;
        bb.zoom *= zf;
        bb.zoom = Math.max(0.05, Math.min(20, bb.zoom));
    } else {
        currentMass *= e.deltaY < 0 ? 1.3 : 0.7;
        currentMass = Math.max(10, Math.min(50000, currentMass));
        massDisplay.textContent = `Masse: ${Math.round(currentMass)}`;
    }
}, {passive: false});

// =========================================================
//  KEYBOARD
// =========================================================
document.addEventListener('keydown', e => {
    if (e.code === 'Space') { e.preventDefault(); paused = !paused; }

    if (currentMode === 'cosmos') {
        if (e.code === 'Equal' || e.code === 'NumpadAdd') { cosmosTimeSpeed = Math.min(cosmosTimeSpeed*2, 1000000); document.getElementById('time-speed-label').textContent = cosmosTimeSpeed+'x'; }
        if (e.code === 'Minus' || e.code === 'NumpadSubtract') { cosmosTimeSpeed = Math.max(cosmosTimeSpeed/2, 1); document.getElementById('time-speed-label').textContent = cosmosTimeSpeed+'x'; }
        if (e.code === 'KeyR') { cosmosTimeOffset = 0; cosmosTimeSpeed = 1; document.getElementById('time-speed-label').textContent = '1x'; }
        if (e.code === 'KeyF') { showCosmosField = !showCosmosField; }
    } else if (currentMode === 'bigbang') {
        if (e.code === 'Equal' || e.code === 'NumpadAdd') { bb.speed = Math.min(bb.speed * 2, 64); document.getElementById('bb-speed-label').textContent = formatBBSpeed(bb.speed); }
        if (e.code === 'Minus' || e.code === 'NumpadSubtract') { bb.speed = Math.max(bb.speed / 2, 0.03125); document.getElementById('bb-speed-label').textContent = formatBBSpeed(bb.speed); }
        if (e.code === 'KeyR') { initBigBang(); }
        if (e.code === 'KeyF') { bb.showField = !bb.showField; }
    } else {
        if (e.code === 'KeyC') { bodies = []; countEl.textContent = 0; ctx.fillStyle = '#0a0a1a'; ctx.fillRect(0,0,W,H); }
    }
});

// =========================================================
//  BUTTON EVENTS
// =========================================================
document.getElementById('btn-cosmos').addEventListener('click', () => {
    setMode(currentMode === 'cosmos' ? 'playground' : 'cosmos');
});
document.getElementById('btn-bigbang').addEventListener('click', () => {
    setMode(currentMode === 'bigbang' ? 'playground' : 'bigbang');
});

document.getElementById('btn-slower').addEventListener('click', () => {
    cosmosTimeSpeed = Math.max(cosmosTimeSpeed/2, 1);
    document.getElementById('time-speed-label').textContent = cosmosTimeSpeed+'x';
});
document.getElementById('btn-faster').addEventListener('click', () => {
    cosmosTimeSpeed = Math.min(cosmosTimeSpeed*2, 1000000);
    document.getElementById('time-speed-label').textContent = cosmosTimeSpeed+'x';
});
document.getElementById('btn-realtime').addEventListener('click', () => {
    cosmosTimeOffset = 0; cosmosTimeSpeed = 1;
    document.getElementById('time-speed-label').textContent = '1x';
});

document.getElementById('btn-bb-slower').addEventListener('click', () => {
    bb.speed = Math.max(bb.speed / 2, 0.03125);
    document.getElementById('bb-speed-label').textContent = formatBBSpeed(bb.speed);
});
document.getElementById('btn-bb-faster').addEventListener('click', () => {
    bb.speed = Math.min(bb.speed * 2, 64);
    document.getElementById('bb-speed-label').textContent = formatBBSpeed(bb.speed);
});
document.getElementById('btn-bb-restart').addEventListener('click', () => { initBigBang(); });

function toggleBtn(id, getter, setter) {
    const btn = document.getElementById(id);
    btn.addEventListener('click', () => { setter(!getter()); btn.classList.toggle('active', getter()); });
}
toggleBtn('btn-trails', () => showTrails, v => { showTrails = v; if (!v) bodies.forEach(b => b.trail = []); });
toggleBtn('btn-merge', () => mergeEnabled, v => mergeEnabled = v);
toggleBtn('btn-grid', () => showGrid, v => showGrid = v);
