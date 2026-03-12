// =========================================================
//  MAIN LOOP & MODE SWITCHING
// =========================================================

let lastTime = performance.now();
let trailTimer = 0;

function loop(time) {
    const rawDt = Math.min((time - lastTime) / 16, 3);
    lastTime = time;

    if (currentMode === 'cosmos') {
        if (!paused) {
            cosmosTimeOffset += rawDt * 16 * (cosmosTimeSpeed - 1);
        }
        computeCosmosPositions();
        trailTimer += rawDt;
        if (trailTimer > 2) {
            trailTimer = 0;
            for (const key of PLANET_KEYS) {
                if (!cosmosTrails[key]) cosmosTrails[key] = [];
                const b = cosmosBodies[key];
                if (b) { cosmosTrails[key].push({x:b.x,y:b.y}); if (cosmosTrails[key].length > 500) cosmosTrails[key].shift(); }
            }
        }
        drawCosmos();
        if (Math.random() < 0.05) updateInfoPanel();
    } else if (currentMode === 'bigbang') {
        updateBigBang(rawDt);
        drawBigBang();
    } else {
        updatePlayground(rawDt);
        drawPlayground();
    }

    requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// =========================================================
//  MODE SWITCHING
// =========================================================
function setMode(mode) {
    currentMode = mode;
    document.getElementById('btn-cosmos').classList.toggle('active', mode === 'cosmos');
    document.getElementById('btn-bigbang').classList.toggle('active', mode === 'bigbang');
    document.getElementById('ui-playground').style.display = mode === 'playground' ? 'block' : 'none';
    document.getElementById('ui-cosmos').style.display = mode === 'cosmos' ? 'block' : 'none';
    document.getElementById('ui-bigbang').style.display = mode === 'bigbang' ? 'block' : 'none';
    document.getElementById('playground-controls').style.display = mode === 'playground' ? 'inline-flex' : 'none';
    document.getElementById('speed-control').style.display = mode === 'cosmos' ? 'flex' : 'none';
    document.getElementById('bb-speed-control').style.display = mode === 'bigbang' ? 'flex' : 'none';
    document.getElementById('info-panel').style.display = mode === 'cosmos' ? 'block' : 'none';
    document.getElementById('bb-info').style.display = mode === 'bigbang' ? 'block' : 'none';
    document.getElementById('bb-overlay').style.display = mode === 'bigbang' ? 'block' : 'none';
    preview.style.display = mode === 'playground' ? '' : 'none';
    canvas.style.cursor = mode === 'playground' ? 'crosshair' : 'grab';

    if (mode === 'cosmos') {
        cosmosTimeOffset = 0; cosmosTimeSpeed = 1; cosmosTrails = {};
        computeCosmosPositions(); prefillTrails(); updateInfoPanel();
        ctx.fillStyle = '#050510'; ctx.fillRect(0,0,W,H);
    } else if (mode === 'bigbang') {
        initBigBang();
        ctx.fillStyle = '#000'; ctx.fillRect(0,0,W,H);
    } else {
        ctx.fillStyle = '#0a0a1a'; ctx.fillRect(0,0,W,H);
        document.getElementById('bb-era').style.opacity = 0;
    }
}

// =========================================================
//  DEMO SCENE (playground)
// =========================================================
addBody(W/2, H/2, 8000, 0, 0);
const orbitR = 200, speed = 2.5;
for (let i = 0; i < 4; i++) {
    const angle = (Math.PI*2/4)*i;
    addBody(W/2+Math.cos(angle)*orbitR, H/2+Math.sin(angle)*orbitR, 200, -Math.sin(angle)*speed, Math.cos(angle)*speed);
}
