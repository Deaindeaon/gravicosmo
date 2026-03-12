// =========================================================
//  PLAYGROUND MODE — N-body gravity sandbox
// =========================================================

class Body {
    constructor(x, y, mass, vx = 0, vy = 0) {
        this.x = x; this.y = y; this.mass = mass; this.vx = vx; this.vy = vy;
        this.radius = Math.pow(mass, 0.4) * 0.8;
        this.color = COLORS[Math.floor(Math.random() * COLORS.length)];
        this.trail = []; this.alive = true;
    }
}

function addBody(x, y, mass, vx, vy) {
    bodies.push(new Body(x, y, mass, vx, vy));
    countEl.textContent = bodies.length;
}

function updatePlayground(dt) {
    if (paused) return;
    for (let i = 0; i < bodies.length; i++) {
        if (!bodies[i].alive) continue;
        for (let j = i + 1; j < bodies.length; j++) {
            if (!bodies[j].alive) continue;
            const a = bodies[i], b = bodies[j];
            const dx = b.x - a.x, dy = b.y - a.y;
            const distSq = dx*dx + dy*dy + SOFTENING*SOFTENING;
            const dist = Math.sqrt(distSq);
            const force = G * a.mass * b.mass / distSq;
            const fx = force * dx / dist, fy = force * dy / dist;
            a.vx += fx/a.mass*dt; a.vy += fy/a.mass*dt;
            b.vx -= fx/b.mass*dt; b.vy -= fy/b.mass*dt;
            if (mergeEnabled && dist < a.radius + b.radius) {
                const totalMass = a.mass + b.mass;
                a.x = (a.x*a.mass + b.x*b.mass)/totalMass; a.y = (a.y*a.mass + b.y*b.mass)/totalMass;
                a.vx = (a.vx*a.mass + b.vx*b.mass)/totalMass; a.vy = (a.vy*a.mass + b.vy*b.mass)/totalMass;
                a.mass = totalMass; a.radius = Math.pow(totalMass, 0.4)*0.8; b.alive = false;
            }
        }
    }
    bodies = bodies.filter(b => b.alive);
    for (const b of bodies) {
        b.x += b.vx*dt; b.y += b.vy*dt;
        if (showTrails) { b.trail.push({x:b.x,y:b.y}); if (b.trail.length > 120) b.trail.shift(); }
    }
    countEl.textContent = bodies.length;
}

function drawGrid() {
    ctx.strokeStyle = 'rgba(255,255,255,0.03)'; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 80) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,H); ctx.stroke(); }
    for (let y = 0; y < H; y += 80) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke(); }
}

function drawGravityField() {
    if (!showGrid || bodies.length === 0) return;
    for (let x = 40; x < W; x += 40) for (let y = 40; y < H; y += 40) {
        let fx = 0, fy = 0;
        for (const b of bodies) { const dx=b.x-x, dy=b.y-y, ds=dx*dx+dy*dy+100, d=Math.sqrt(ds), f=G*b.mass/ds; fx+=f*dx/d; fy+=f*dy/d; }
        const mag = Math.sqrt(fx*fx+fy*fy), len = Math.min(mag*800, 15); if (len<1) continue;
        ctx.strokeStyle = `rgba(100,200,255,${Math.min(mag*200,0.4)})`; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+fx/mag*len, y+fy/mag*len); ctx.stroke();
    }
}

function drawPlayground() {
    ctx.fillStyle = 'rgba(10,10,26,0.15)'; ctx.fillRect(0,0,W,H);
    if (showGrid) drawGrid(); drawGravityField();
    for (const b of bodies) {
        if (showTrails && b.trail.length > 1) {
            ctx.beginPath(); ctx.moveTo(b.trail[0].x, b.trail[0].y);
            for (let i=1;i<b.trail.length;i++) ctx.lineTo(b.trail[i].x, b.trail[i].y);
            ctx.strokeStyle = b.color+'40'; ctx.lineWidth = Math.max(1, b.radius*0.4); ctx.stroke();
        }
        const gr = ctx.createRadialGradient(b.x,b.y,0,b.x,b.y,b.radius*3);
        gr.addColorStop(0, b.color+'60'); gr.addColorStop(1, 'transparent');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(b.x,b.y,b.radius*3,0,Math.PI*2); ctx.fill();
        ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.x,b.y,b.radius,0,Math.PI*2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(b.x-b.radius*0.3,b.y-b.radius*0.3,b.radius*0.3,0,Math.PI*2); ctx.fill();
    }
    if (dragging && dragStart) {
        ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2; ctx.setLineDash([5,5]);
        ctx.beginPath(); ctx.moveTo(dragStart.x,dragStart.y); ctx.lineTo(mousePos.x,mousePos.y); ctx.stroke(); ctx.setLineDash([]);
    }
}
