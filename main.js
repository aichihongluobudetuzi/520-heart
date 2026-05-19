const c = document.getElementById('c');
const ctx = c.getContext('2d');

let W = window.innerWidth;
let H = window.innerHeight;
c.width = W;
c.height = H;

const particles = [];
let time = 0;
const MAX_PARTICLES = 650;

// 记录点击生成的粒子组
const clickHistory = [];

// 获取"520"文字的像素位置
function getTextPoints() {
    const fs = Math.min(W / 4, 90);
    const off = document.createElement('canvas');
    off.width = W;
    off.height = H;
    const oc = off.getContext('2d');
    oc.font = `bold ${fs}px "Arial Black", sans-serif`;
    oc.fillStyle = '#fff';
    oc.textAlign = 'center';
    oc.textBaseline = 'middle';
    oc.fillText('520', W / 2, H * 0.35);

    const data = oc.getImageData(0, 0, W, H).data;
    const pts = [];
    const gap = 5;

    for (let y = 0; y < H; y += gap) {
        for (let x = 0; x < W; x += gap) {
            if (data[(y * W + x) * 4 + 3] > 128) {
                pts.push({ x, y });
            }
        }
    }
    return pts;
}

const heartPool = [];
function initHeartPool() {
    heartPool.length = 0;
    const count = 60;
    const scale = 1.2;
    for (let i = 0; i < count; i++) {
        const t = Math.random() * Math.PI * 2;
        const r = 0.8 + Math.random() * 0.4;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        heartPool.push({
            dx: hx * scale * r,
            dy: hy * scale * r
        });
    }
}

function init() {
    initHeartPool();
    const textPts = getTextPoints();
    const totalParticles = Math.min(500, textPts.length + 150);

    for (let i = 0; i < totalParticles; i++) {
        const hasTarget = i < textPts.length;
        const target = hasTarget ? textPts[i] : null;

        // 颜色范围：粉色/玫瑰色 (Hue: 320-360)
        const hue = 330 + Math.random() * 40; 
        const sat = 80 + Math.random() * 20;
        const light = 60 + Math.random() * 20;

        particles.push({
            x: Math.random() * W,
            y: hasTarget ? -Math.random() * H : Math.random() * H,
            vx: (Math.random() - 0.5) * 0.5,
            vy: Math.random() * 1.2 + 0.4,
            tx: target ? target.x : null,
            ty: target ? target.y : null,
            r: Math.random() * 2.5 + 1,
            hue: hue,
            sat: sat,
            light: light,
            alpha: Math.random() * 0.4 + 0.6,
            ox: 0, oy: 0,
            phase: 'falling',
            gatherDelay: Math.random() * 1500 + 500,
            wobble: Math.random() * Math.PI * 2
        });
    }
    
    for(const p of particles) {
        p.ox = p.x;
        p.oy = p.y;
    }
}

window.addEventListener('resize', () => {
    W = window.innerWidth;
    H = window.innerHeight;
    c.width = W;
    c.height = H;
    particles.length = 0;
    time = 0;
    clickHistory.length = 0;
    init();
});

window.addEventListener('touchstart', e => {
    e.preventDefault();
    if (particles.length < MAX_PARTICLES) {
        createHeartBurst(e.touches[0].clientX, e.touches[0].clientY);
    }
}, { passive: false });

function createHeartBurst(cx, cy) {
    const currentGroup = [];
    const count = 35; 
    
    for (let i = 0; i < count && particles.length < MAX_PARTICLES; i++) {
        const hp = heartPool[i % heartPool.length];
        const newP = {
            x: cx, y: cy,
            tx: cx + hp.dx,
            ty: cy + hp.dy,
            r: Math.random() * 2.5 + 1.5,
            hue: 330 + Math.random() * 40,
            sat: 90 + Math.random() * 10,
            light: 65 + Math.random() * 15,
            alpha: 1,
            phase: 'burst',
            life: 1,
            decay: 0.008 + Math.random() * 0.004,
            burstTime: time,
            ox: cx, oy: cy
        };
        particles.push(newP);
        currentGroup.push(newP);
    }

    // 记录本次点击的粒子
    clickHistory.push(currentGroup);

    // 控制逻辑：最多保留 5 组点击粒子
    // 当第 6 组加入时（长度变为 6），移除第 1 组
    if (clickHistory.length >= 6) {
        const expiredGroup = clickHistory.shift();
        for (const p of expiredGroup) {
            p.life = 0; // 标记立即死亡，下一帧会被自动清理
        }
    }
}

// 预生成星星数据
const bgStars = [];
for (let i = 0; i < 100; i++) {
    bgStars.push({
        x: Math.random(),
        y: Math.random(),
        r: Math.random() * 1.5 + 0.5,
        speed: Math.random() * 0.5 + 0.2,
        phase: Math.random() * Math.PI * 2
    });
}

function tick() {
    time += 16;
    const now = time * 0.001;

    // 1. 绘制背景
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#050a14');
    bgGrad.addColorStop(0.5, '#0b162b');
    bgGrad.addColorStop(1, '#152342');
    
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 2. 绘制背景星星
    for (let i = 0; i < bgStars.length; i++) {
        const s = bgStars[i];
        const alpha = 0.4 + 0.6 * Math.abs(Math.sin(now * s.speed + s.phase));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#c8e0ff';
        ctx.beginPath();
        ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
        ctx.fill();
    }

    // 3. 粒子混合模式
    ctx.globalCompositeOperation = 'lighter';

    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.ox = p.x;
        p.oy = p.y;

        // 清理死亡粒子
        if (p.life <= 0) {
            particles.splice(i, 1);
            continue;
        }

        if (p.phase === 'burst') {
            const age = time - p.burstTime;
            // 先扩散后汇聚
            if (age > 800) {
                p.x += (p.tx - p.x) * 0.12;
                p.y += (p.ty - p.y) * 0.12;
            } else {
                p.x += (p.tx - p.x) * 0.15;
                p.y += (p.ty - p.y) * 0.15;
            }
            
            p.life -= p.decay;
            if (p.life <= 0) continue; // 上面已经处理了 splice，这里 continue 防止绘制
            
            const a = Math.min(1, p.life * 1.2);
            ctx.globalAlpha = a;
            ctx.fillStyle = `hsl(${p.hue}, ${p.sat}%, ${p.light}%)`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.globalAlpha = a * 0.6;
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * 0.4, 0, Math.PI * 2);
            ctx.fill();
            continue;
        }

        // 飘落逻辑
        if (p.phase === 'falling') {
            p.x += p.vx + Math.sin(now * 2 + p.wobble) * 0.4;
            p.y += p.vy;
            if (time > p.gatherDelay && p.tx !== null) {
                p.phase = 'gathering';
            }
            if (p.y > H + 20) {
                p.y = -20;
                p.x = Math.random() * W;
                p.ox = p.x;
                p.oy = -20;
            }
        } else if (p.phase === 'gathering') {
            p.x += (p.tx - p.x) * 0.05;
            p.y += (p.ty - p.y) * 0.05;
            if (Math.abs(p.tx - p.x) < 1 && Math.abs(p.ty - p.y) < 1) {
                p.phase = 'staying';
                p.x = p.tx;
                p.y = p.ty;
            }
        } else {
            p.x = p.tx + Math.sin(now * 1.5 + p.wobble) * 0.8;
            p.y = p.ty + Math.cos(now * 1.2 + p.wobble) * 0.8;
        }

        // 绘制粒子拖尾 (线条)
        const dx = p.x - p.ox;
        const dy = p.y - p.oy;
        const dist = Math.sqrt(dx*dx + dy*dy);
        
        if (dist > 1) {
            ctx.globalAlpha = p.alpha * 0.3;
            ctx.strokeStyle = `hsl(${p.hue}, ${p.sat}%, ${p.light}%)`;
            ctx.lineWidth = p.r * 0.8; 
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(p.ox, p.oy);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
        }

        // 绘制主体
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = `hsl(${p.hue}, ${p.sat}%, ${p.light}%)`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.globalAlpha = p.alpha * 0.7;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 0.35, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    requestAnimationFrame(tick);
}

init();
tick();