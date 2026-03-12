// =========================================================
//  BIG BANG MODE — Cosmological simulation
// =========================================================

function initBigBang() {
    bb.time = 0;
    bb.currentEra = 0;
    bb.lastEraShown = -1;
    bb.zoom = 1;
    bb.panX = 0;
    bb.panY = 0;
    bb.speed = 1;
    bb.clusterCount = 0;
    bb.maxRadius = 0;
    bb.stars = [];

    // All particles start at the singularity (center) with tiny quantum fluctuations
    const N = BB_PARTICLE_COUNT;
    bb.particles = new Float64Array(N * 6);
    for (let i = 0; i < N; i++) {
        const idx = i * 6;
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * 0.5;
        bb.particles[idx]     = W/2 + Math.cos(angle) * dist;
        bb.particles[idx + 1] = H/2 + Math.sin(angle) * dist;
        bb.particles[idx + 2] = 0;
        bb.particles[idx + 3] = 0;
        bb.particles[idx + 4] = 0.5 + Math.random() * 1.5;
        bb.particles[idx + 5] = Math.random() < 0.75 ? 0 : (Math.random() < 0.8 ? 1 : 2);
    }

    // Dark matter particles — invisible but gravitationally active
    const ND = BB_DARK_MATTER_COUNT;
    bb.darkMatter = new Float64Array(ND * 5);
    for (let i = 0; i < ND; i++) {
        const idx = i * 5;
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * 0.3;
        bb.darkMatter[idx]     = W/2 + Math.cos(angle) * dist;
        bb.darkMatter[idx + 1] = H/2 + Math.sin(angle) * dist;
        bb.darkMatter[idx + 2] = 0;
        bb.darkMatter[idx + 3] = 0;
        bb.darkMatter[idx + 4] = 3 + Math.random() * 5;
    }

    document.getElementById('bb-speed-label').textContent = '1x';
}

function formatBBSpeed(s) {
    if (s >= 1) return s + 'x';
    const frac = Math.round(1 / s);
    return '1/' + frac + 'x';
}

function updateBigBang(dt) {
    if (paused) return;

    const simDt = dt * bb.speed * 0.5;
    bb.time += simDt;

    // Determine current era
    for (let i = BB_ERAS.length - 1; i >= 0; i--) {
        if (bb.time >= BB_ERAS[i].t) { bb.currentEra = i; break; }
    }

    // Show era announcement
    if (bb.currentEra !== bb.lastEraShown) {
        bb.lastEraShown = bb.currentEra;
        showEraAnnouncement(BB_ERAS[bb.currentEra]);
    }

    const N = BB_PARTICLE_COUNT;
    const ND = BB_DARK_MATTER_COUNT;
    const t = bb.time;
    const p = bb.particles;
    const dm = bb.darkMatter;

    // === PHASE PHYSICS ===

    // 1. INFLATION (t < 90): Progressive expansion from singularity
    if (t < 90) {
        let inflationForce;
        if (t < 20)       inflationForce = 0.05 + t * 0.005;
        else if (t < 50)  inflationForce = 0.15 + (t - 20) * 0.05;
        else if (t < 60)  inflationForce = 1.5 + (t - 50) * 1.4;
        else if (t < 75)  inflationForce = 15 - (t - 60) * 0.8;
        else              inflationForce = 3 - (t - 75) * 0.17;

        inflationForce = Math.max(0.02, inflationForce);
        const cx = W/2, cy = H/2;
        for (let i = 0; i < N; i++) {
            const idx = i * 6;
            const dx = p[idx] - cx, dy = p[idx+1] - cy;
            const dist = Math.sqrt(dx*dx + dy*dy) + 0.01;
            const push = inflationForce / (1 + dist * 0.01);
            const fluctuation = (Math.random() - 0.5) * inflationForce * 0.5;
            p[idx+2] += (dx / dist * push + fluctuation) * simDt;
            p[idx+3] += (dy / dist * push + fluctuation) * simDt;
        }
        for (let i = 0; i < ND; i++) {
            const idx = i * 5;
            const dx = dm[idx] - cx, dy = dm[idx+1] - cy;
            const dist = Math.sqrt(dx*dx + dy*dy) + 0.01;
            const push = inflationForce * 1.2 / (1 + dist * 0.01);
            const fluctuation = (Math.random() - 0.5) * inflationForce * 0.4;
            dm[idx+2] += (dx / dist * push + fluctuation) * simDt;
            dm[idx+3] += (dy / dist * push + fluctuation) * simDt;
        }
    }

    // 2. HUBBLE EXPANSION (after inflation, v ∝ distance)
    if (t >= 40) {
        const cx = W/2, cy = H/2;
        const hubbleBase = t < 270 ? 0.4 : (t < 600 ? 0.15 : 0.35);
        for (let i = 0; i < N; i++) {
            const idx = i * 6;
            const dx = p[idx] - cx, dy = p[idx+1] - cy;
            p[idx+2] += dx * hubbleBase * simDt * 0.002;
            p[idx+3] += dy * hubbleBase * simDt * 0.002;
        }
        for (let i = 0; i < ND; i++) {
            const idx = i * 5;
            const dx = dm[idx] - cx, dy = dm[idx+1] - cy;
            dm[idx+2] += dx * hubbleBase * simDt * 0.002;
            dm[idx+3] += dy * hubbleBase * simDt * 0.002;
        }
    }

    // 3. GRAVITY (after inflation settles, pulls matter into clumps)
    if (t >= 100) {
        const gravStr = t < 200 ? 0.6 : (t < 370 ? 1.5 : 2.0);
        const softening = 20;

        // Spatial hashing for efficient N-body gravity
        const cellSize = 80;
        const grid = new Map();

        for (let i = 0; i < ND; i++) {
            const idx = i * 5;
            const gx = Math.floor(dm[idx] / cellSize);
            const gy = Math.floor(dm[idx+1] / cellSize);
            const key = gx + ',' + gy;
            if (!grid.has(key)) grid.set(key, { mx: 0, my: 0, totalMass: 0 });
            const cell = grid.get(key);
            cell.mx += dm[idx] * dm[idx+4];
            cell.my += dm[idx+1] * dm[idx+4];
            cell.totalMass += dm[idx+4];
        }
        for (let i = 0; i < N; i++) {
            const idx = i * 6;
            const gx = Math.floor(p[idx] / cellSize);
            const gy = Math.floor(p[idx+1] / cellSize);
            const key = gx + ',' + gy;
            if (!grid.has(key)) grid.set(key, { mx: 0, my: 0, totalMass: 0 });
            const cell = grid.get(key);
            cell.mx += p[idx] * p[idx+4];
            cell.my += p[idx+1] * p[idx+4];
            cell.totalMass += p[idx+4];
        }
        for (const cell of grid.values()) {
            if (cell.totalMass > 0) {
                cell.mx /= cell.totalMass;
                cell.my /= cell.totalMass;
            }
        }

        for (let i = 0; i < N; i++) {
            const idx = i * 6;
            const pcx = Math.floor(p[idx] / cellSize);
            const pcy = Math.floor(p[idx+1] / cellSize);
            let ax = 0, ay = 0;
            for (let dcx = -2; dcx <= 2; dcx++) {
                for (let dcy = -2; dcy <= 2; dcy++) {
                    const key = (pcx+dcx) + ',' + (pcy+dcy);
                    const cell = grid.get(key);
                    if (!cell || cell.totalMass < 0.1) continue;
                    const dx = cell.mx - p[idx];
                    const dy = cell.my - p[idx+1];
                    const r2 = dx*dx + dy*dy + softening*softening;
                    const r = Math.sqrt(r2);
                    const force = gravStr * cell.totalMass / r2;
                    ax += force * dx / r;
                    ay += force * dy / r;
                }
            }
            p[idx+2] += ax * simDt;
            p[idx+3] += ay * simDt;
        }
        for (let i = 0; i < ND; i++) {
            const idx = i * 5;
            const pcx = Math.floor(dm[idx] / cellSize);
            const pcy = Math.floor(dm[idx+1] / cellSize);
            let ax = 0, ay = 0;
            for (let dcx = -2; dcx <= 2; dcx++) {
                for (let dcy = -2; dcy <= 2; dcy++) {
                    const key = (pcx+dcx) + ',' + (pcy+dcy);
                    const cell = grid.get(key);
                    if (!cell || cell.totalMass < 0.1) continue;
                    const dx = cell.mx - dm[idx];
                    const dy = cell.my - dm[idx+1];
                    const r2 = dx*dx + dy*dy + softening*softening;
                    const r = Math.sqrt(r2);
                    const force = gravStr * cell.totalMass / r2;
                    ax += force * dx / r;
                    ay += force * dy / r;
                }
            }
            dm[idx+2] += ax * simDt;
            dm[idx+3] += ay * simDt;
        }
    }

    // 4. DAMPING (radiation pressure / viscosity)
    const damping = t < 140 ? 0.9995 : (t < 270 ? 0.9998 : 0.9999);

    // 5. UPDATE POSITIONS
    let maxR = 0;
    const cx = W/2, cy = H/2;
    for (let i = 0; i < N; i++) {
        const idx = i * 6;
        p[idx+2] *= damping;
        p[idx+3] *= damping;
        p[idx]   += p[idx+2] * simDt;
        p[idx+1] += p[idx+3] * simDt;
        const dx = p[idx] - cx, dy = p[idx+1] - cy;
        const r = Math.sqrt(dx*dx + dy*dy);
        if (r > maxR) maxR = r;

        // Star formation in dense, slow regions
        if (t > 380 && p[idx+5] < 3) {
            const speed2 = p[idx+2]*p[idx+2] + p[idx+3]*p[idx+3];
            if (speed2 < 1.0 && Math.random() < 0.0008) {
                p[idx+5] = 3;
                p[idx+4] *= 3;
            }
        }
    }

    for (let i = 0; i < ND; i++) {
        const idx = i * 5;
        dm[idx+2] *= damping;
        dm[idx+3] *= damping;
        dm[idx]   += dm[idx+2] * simDt;
        dm[idx+1] += dm[idx+3] * simDt;
    }

    bb.maxRadius = maxR;

    // Count clusters
    if (t > 270) {
        const clusterGrid = new Map();
        const cs = 60;
        let clusters = 0;
        for (let i = 0; i < N; i++) {
            const idx = i * 6;
            const key = Math.floor(p[idx]/cs) + ',' + Math.floor(p[idx+1]/cs);
            clusterGrid.set(key, (clusterGrid.get(key) || 0) + 1);
        }
        for (const count of clusterGrid.values()) {
            if (count >= 8) clusters++;
        }
        bb.clusterCount = clusters;
    }

    // Auto-zoom out as universe expands
    if (t > 30 && maxR > 0) {
        const targetZoom = Math.min(1, (Math.min(W, H) * 0.45) / maxR);
        const zoomSmooth = t < 90 ? 0.015 : 0.005;
        bb.zoom += (targetZoom - bb.zoom) * zoomSmooth;
        bb.zoom = Math.max(0.02, bb.zoom);
    }

    updateBBInfo();
}

function showEraAnnouncement(era) {
    const el = document.getElementById('bb-era');
    el.innerHTML = era.name + `<span class="sub">${era.sub}</span>`;
    el.style.opacity = 1;
    el.style.transform = 'translate(-50%, -50%) scale(1)';
    const displayMs = bb.currentEra < 3 ? 4000 : 3500;
    clearTimeout(showEraAnnouncement._timer);
    showEraAnnouncement._timer = setTimeout(() => {
        el.style.opacity = 0;
        el.style.transform = 'translate(-50%, -50%) scale(1.05)';
    }, displayMs);
}

function getCosmicTemp() {
    const era = BB_ERAS[bb.currentEra];
    const nextEra = BB_ERAS[bb.currentEra + 1];
    if (!nextEra) return era.tempK;
    const progress = (bb.time - era.t) / (nextEra.t - era.t);
    const logT = Math.log10(era.tempK) * (1 - progress) + Math.log10(nextEra.tempK) * progress;
    return Math.pow(10, logT);
}

function tempToColor(tempK) {
    if (tempK > 1e10) return { r: 255, g: 255, b: 255 };
    if (tempK > 1e6)  return { r: 200, g: 220, b: 255 };
    if (tempK > 30000) return { r: 155, g: 176, b: 255 };
    if (tempK > 10000) return { r: 200, g: 210, b: 255 };
    if (tempK > 6000)  return { r: 255, g: 255, b: 240 };
    if (tempK > 4000)  return { r: 255, g: 220, b: 180 };
    if (tempK > 3000)  return { r: 255, g: 180, b: 100 };
    if (tempK > 1000)  return { r: 255, g: 100, b: 50 };
    if (tempK > 100)   return { r: 180, g: 50, b: 30 };
    if (tempK > 10)    return { r: 60, g: 20, b: 40 };
    return { r: 20, g: 10, b: 30 };
}

function formatTemp(k) {
    if (k >= 1e30) return '~∞ K';
    if (k >= 1e12) return (k/1e12).toFixed(1) + ' × 10¹² K';
    if (k >= 1e9) return (k/1e9).toFixed(1) + ' × 10⁹ K';
    if (k >= 1e6) return (k/1e6).toFixed(1) + ' × 10⁶ K';
    if (k >= 1000) return Math.round(k).toLocaleString() + ' K';
    return k.toFixed(1) + ' K';
}

function formatAge(t) {
    if (t < 20) return 't = 0 (Singularité)';
    if (t < 50) return 't ≈ 10⁻⁴³ s';
    if (t < 90) return 't ≈ 10⁻³⁶ à 10⁻³² s';
    if (t < 140) return 't ≈ 10⁻¹² s';
    if (t < 200) return 't ≈ 10⁻⁶ s à 3 min';
    if (t < 270) return 't ≈ 3 min à 20 min';
    if (t < 350) return 't ≈ 380 000 ans';
    if (t < 440) return 't ≈ 100 M années';
    if (t < 540) return 't ≈ 500 M années';
    if (t < 650) return 't ≈ 1-5 Mrd années';
    if (t < 770) return 't ≈ 5-10 Mrd années';
    return 't ≈ 13.8 Mrd années';
}

function updateBBInfo() {
    const temp = getCosmicTemp();
    document.getElementById('bb-age').textContent = formatAge(bb.time);
    document.getElementById('bb-temp').textContent = formatTemp(temp);
    document.getElementById('bb-era-name').textContent = BB_ERAS[bb.currentEra].name;
    document.getElementById('bb-particles').textContent = BB_PARTICLE_COUNT.toLocaleString();
    document.getElementById('bb-clusters').textContent = bb.clusterCount;
    document.getElementById('bb-radius').textContent = bb.maxRadius < 1 ? '< 10⁻³⁵ m' :
        bb.maxRadius < 100 ? (bb.maxRadius * 0.01).toFixed(2) + ' m' :
        bb.maxRadius < 10000 ? (bb.maxRadius * 0.01 / 1000).toFixed(1) + ' km' :
        (bb.maxRadius * 1e-6).toExponential(1) + ' Mpc';
    const density = BB_PARTICLE_COUNT / (Math.PI * Math.max(1, bb.maxRadius * bb.maxRadius));
    document.getElementById('bb-density').textContent = density > 100 ? '∞' : density.toExponential(1) + ' /u²';
    const hubble = bb.time < 40 ? '—' : (bb.time < 600 ? '↓ décélère' : '↑ accélère (Λ)');
    document.getElementById('bb-hubble').textContent = hubble;
}

function bbToScreen(x, y) {
    const cx = W/2, cy = H/2;
    return {
        x: cx + (x - cx) * bb.zoom + bb.panX,
        y: cy + (y - cy) * bb.zoom + bb.panY
    };
}

function drawBigBang() {
    const t = bb.time;
    const temp = getCosmicTemp();
    const tc = tempToColor(temp);
    const p = bb.particles;
    const dm = bb.darkMatter;
    const N = BB_PARTICLE_COUNT;
    const ND = BB_DARK_MATTER_COUNT;

    // Background — temperature-dependent
    if (t < 50) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, W, H);
    } else if (t < 270) {
        const bgAlpha = Math.max(0, 0.3 - t * 0.001);
        ctx.fillStyle = `rgba(${Math.floor(tc.r*0.1)},${Math.floor(tc.g*0.05)},${Math.floor(tc.b*0.08)},${0.9 + bgAlpha})`;
        ctx.fillRect(0, 0, W, H);
    } else {
        ctx.fillStyle = 'rgba(2,2,8,0.92)';
        ctx.fillRect(0, 0, W, H);
    }

    // CMB glow during recombination era
    if (t > 240 && t < 400) {
        const cmbAlpha = t < 290 ? (t - 240) / 50 * 0.15 : Math.max(0, 0.15 - (t - 290) / 110 * 0.15);
        if (cmbAlpha > 0.001) {
            const cmbGrad = ctx.createRadialGradient(W/2, H/2, 0, W/2, H/2, Math.max(W, H));
            cmbGrad.addColorStop(0, `rgba(255,200,150,${cmbAlpha})`);
            cmbGrad.addColorStop(0.5, `rgba(200,100,50,${cmbAlpha * 0.5})`);
            cmbGrad.addColorStop(1, 'transparent');
            ctx.fillStyle = cmbGrad;
            ctx.fillRect(0, 0, W, H);
        }
    }

    // Background stars (appear after dark ages)
    if (t > 370) {
        if (bb.stars.length === 0) {
            for (let i = 0; i < 300; i++) {
                bb.stars.push({
                    x: Math.random() * W, y: Math.random() * H,
                    r: Math.random() * 0.8 + 0.2,
                    a: Math.random() * 0.3 + 0.1,
                    twinkle: Math.random() * Math.PI * 2
                });
            }
        }
        for (const s of bb.stars) {
            const flicker = 0.5 + 0.5 * Math.sin(s.twinkle + t * 0.01);
            ctx.fillStyle = `rgba(200,210,255,${s.a * flicker})`;
            ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
        }
    }

    // SINGULARITY EFFECT (t < 20)
    if (t < 20) {
        const intensity = 1 - t / 20;
        const pulseR = Math.max(0.1, 2 + Math.sin(t * 3) * 1.5 + Math.sin(t * 5) * 0.8);
        const singGrad = ctx.createRadialGradient(W/2, H/2, 0, W/2, H/2, 80 * (1 - intensity * 0.8));
        singGrad.addColorStop(0, `rgba(255,255,255,${intensity})`);
        singGrad.addColorStop(0.1, `rgba(255,240,200,${intensity * 0.8})`);
        singGrad.addColorStop(0.3, `rgba(255,150,50,${intensity * 0.5})`);
        singGrad.addColorStop(0.6, `rgba(255,50,20,${intensity * 0.2})`);
        singGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = singGrad;
        ctx.beginPath(); ctx.arc(W/2, H/2, 80, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = `rgba(255,255,255,${intensity})`;
        ctx.beginPath(); ctx.arc(W/2, H/2, pulseR, 0, Math.PI * 2); ctx.fill();
        return;
    }

    // INFLATION SHOCKWAVE (t 50-100)
    if (t >= 50 && t < 100) {
        const shockProgress = (t - 50) / 40;
        const shockR = shockProgress * Math.max(W, H) * 0.8;
        const shockAlpha = Math.max(0, 0.4 - shockProgress * 0.4);
        ctx.strokeStyle = `rgba(255,200,100,${shockAlpha})`;
        ctx.lineWidth = 3 - shockProgress * 2;
        ctx.beginPath(); ctx.arc(W/2, H/2, shockR, 0, Math.PI * 2); ctx.stroke();
        if (shockAlpha > 0.05) {
            const swGrad = ctx.createRadialGradient(W/2, H/2, shockR * 0.8, W/2, H/2, shockR);
            swGrad.addColorStop(0, 'transparent');
            swGrad.addColorStop(1, `rgba(255,180,80,${shockAlpha * 0.3})`);
            ctx.fillStyle = swGrad;
            ctx.beginPath(); ctx.arc(W/2, H/2, shockR, 0, Math.PI * 2); ctx.fill();
        }
    }

    // Draw dark matter (subtle purple haze)
    if (t > 80) {
        const dmAlpha = Math.min(0.15, t * 0.001);
        for (let i = 0; i < ND; i++) {
            const idx = i * 5;
            const pos = bbToScreen(dm[idx], dm[idx+1]);
            if (pos.x < -20 || pos.x > W+20 || pos.y < -20 || pos.y > H+20) continue;
            const r = 3 + dm[idx+4] * 0.5;
            ctx.fillStyle = `rgba(80,40,120,${dmAlpha})`;
            ctx.beginPath(); ctx.arc(pos.x, pos.y, r * bb.zoom, 0, Math.PI * 2); ctx.fill();
        }
    }

    // Draw regular particles
    const particleAlpha = t < 30 ? (t - 20) / 10 : Math.min(1, 0.5 + t * 0.002);
    if (t >= 20) {
        for (let i = 0; i < N; i++) {
            const idx = i * 6;
            const pos = bbToScreen(p[idx], p[idx+1]);
            if (pos.x < -10 || pos.x > W+10 || pos.y < -10 || pos.y > H+10) continue;

            const type = p[idx + 5];
            const mass = p[idx + 4];
            let r, color;

            if (type === 3) {
                r = (2 + mass * 0.3) * bb.zoom;
                const starTemp = 3000 + Math.random() * 30000;
                const sc = tempToColor(starTemp);
                color = `rgba(${sc.r},${sc.g},${sc.b},${Math.min(1, particleAlpha * 1.5)})`;

                const glowR = r * 4;
                const glow = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, glowR);
                glow.addColorStop(0, `rgba(${sc.r},${sc.g},${sc.b},0.3)`);
                glow.addColorStop(1, 'transparent');
                ctx.fillStyle = glow;
                ctx.beginPath(); ctx.arc(pos.x, pos.y, glowR, 0, Math.PI * 2); ctx.fill();
            } else if (type === 0) {
                r = (0.8 + mass * 0.3) * bb.zoom;
                if (t < 200) {
                    color = `rgba(${tc.r},${tc.g},${tc.b},${Math.min(0.8, particleAlpha * 0.6)})`;
                } else {
                    color = `rgba(100,150,255,${Math.min(0.7, particleAlpha * 0.4)})`;
                }
            } else if (type === 1) {
                r = (1 + mass * 0.3) * bb.zoom;
                if (t < 200) {
                    color = `rgba(${tc.r},${tc.g},${tc.b},${Math.min(0.8, particleAlpha * 0.7)})`;
                } else {
                    color = `rgba(255,230,150,${Math.min(0.7, particleAlpha * 0.5)})`;
                }
            } else {
                r = (1.2 + mass * 0.4) * bb.zoom;
                color = `rgba(255,120,80,${Math.min(0.8, particleAlpha * 0.5)})`;
            }

            r = Math.max(0.3, Math.min(r, 8));
            ctx.fillStyle = color;
            ctx.beginPath(); ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2); ctx.fill();
        }
    }

    // Gravity field visualization
    if (bb.showField && t > 120) {
        const step = 50;
        for (let sx = step; sx < W; sx += step) {
            for (let sy = step; sy < H; sy += step) {
                const simX = W/2 + (sx - W/2 - bb.panX) / bb.zoom;
                const simY = H/2 + (sy - H/2 - bb.panY) / bb.zoom;
                let gx = 0, gy = 0;

                for (let j = 0; j < ND; j += 4) {
                    const jdx = j * 5;
                    const dx = dm[jdx] - simX, dy = dm[jdx+1] - simY;
                    const r2 = dx*dx + dy*dy + 400;
                    const r = Math.sqrt(r2);
                    const f = dm[jdx+4] / r2;
                    gx += f * dx / r; gy += f * dy / r;
                }
                const mag = Math.sqrt(gx*gx + gy*gy);
                if (mag < 0.0001) continue;
                const len = Math.min(mag * 5000, 15);
                const alpha = Math.min(mag * 2000, 0.35);
                if (alpha < 0.02) continue;
                ctx.strokeStyle = `rgba(180,100,255,${alpha})`;
                ctx.lineWidth = 1;
                ctx.beginPath(); ctx.moveTo(sx, sy);
                ctx.lineTo(sx + gx/mag * len, sy + gy/mag * len); ctx.stroke();
            }
        }
    }

    // Draw filaments connecting dense regions (cosmic web, t > 580)
    if (t > 580) {
        const filCellSize = 100;
        const filGrid = new Map();
        for (let i = 0; i < N; i += 3) {
            const idx = i * 6;
            const key = Math.floor(p[idx]/filCellSize) + ',' + Math.floor(p[idx+1]/filCellSize);
            if (!filGrid.has(key)) filGrid.set(key, { x: 0, y: 0, count: 0 });
            const c = filGrid.get(key);
            c.x += p[idx]; c.y += p[idx+1]; c.count++;
        }
        const denseCells = [];
        for (const cell of filGrid.values()) {
            if (cell.count >= 5) {
                cell.x /= cell.count; cell.y /= cell.count;
                denseCells.push(cell);
            }
        }
        const filAlpha = Math.min(0.12, (t - 580) * 0.0004);
        for (let i = 0; i < denseCells.length; i++) {
            for (let j = i + 1; j < denseCells.length; j++) {
                const a = denseCells[i], b = denseCells[j];
                const dx = a.x - b.x, dy = a.y - b.y;
                const dist = Math.sqrt(dx*dx + dy*dy);
                if (dist < filCellSize * 2.5) {
                    const pa = bbToScreen(a.x, a.y);
                    const pb = bbToScreen(b.x, b.y);
                    ctx.strokeStyle = `rgba(100,80,200,${filAlpha})`;
                    ctx.lineWidth = 0.5;
                    ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
                }
            }
        }
    }

    // Overlay temperature glow at edges during hot phases
    if (t > 50 && t < 220) {
        const edgeAlpha = Math.max(0, 0.2 - t * 0.001);
        if (edgeAlpha > 0.01) {
            const edgeGrad = ctx.createRadialGradient(W/2, H/2, Math.min(W,H)*0.2, W/2, H/2, Math.max(W,H)*0.7);
            edgeGrad.addColorStop(0, 'transparent');
            edgeGrad.addColorStop(1, `rgba(${tc.r},${Math.floor(tc.g*0.5)},${Math.floor(tc.b*0.3)},${edgeAlpha})`);
            ctx.fillStyle = edgeGrad;
            ctx.fillRect(0, 0, W, H);
        }
    }
}
