/* LentilHub: procedural "footage". Every video without a real mp4 is drawn here on <canvas>.
   Scenes draw in a 640×360 logical frame that is cover-fitted to any canvas size. */
(() => {
  'use strict';

  const W = 640;
  const H = 360;
  const TAU = Math.PI * 2;

  const mulberry32 = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const hash = (str) => {
    let h = 2166136261;
    for (const ch of String(str)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);
  const fract = (x) => x - Math.floor(x);
  const scatter = (rnd, n, fn) => Array.from({ length: n }, (_, i) => fn(rnd, i));
  const inDisk = (rnd) => { const a = rnd() * TAU, d = Math.sqrt(rnd()); return [Math.cos(a) * d, Math.sin(a) * d]; };

  const V = {
    red: { base: '#e0602b', light: '#ffa36a', dark: '#9c3514', gloss: 0.22 },
    green: { base: '#7c8a3c', light: '#c4ca78', dark: '#46501f', speck: '#4e4a22', speckN: 26, gloss: 0.2 },
    brown: { base: '#8d5b33', light: '#c99660', dark: '#4f2f18', speck: '#5a3519', speckN: 22, gloss: 0.18 },
    beluga: { base: '#1a1a1d', light: '#5f6168', dark: '#040405', gloss: 0.75 },
    puy: { base: '#3f4b3c', light: '#85947f', dark: '#1a221b', speck: '#25314a', speckN: 46, gloss: 0.32 },
    yellow: { base: '#e1a63a', light: '#ffda86', dark: '#9b6612', gloss: 0.2 },
    cooked: { base: '#b9612c', light: '#eba76f', dark: '#6b2d12', gloss: 0.5 },
  };

  /* ---------- sprites ---------- */
  const SP = 112;
  const SR = SP * 0.4;
  const canvasOf = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const spriteCache = new Map();

  function makeLentil(v, seed) {
    const c = canvasOf(SP), g = c.getContext('2d'), rnd = mulberry32(seed), r = SR;
    g.translate(SP / 2, SP / 2);
    g.save();
    g.shadowColor = 'rgba(0,0,0,.6)';
    g.shadowBlur = SP * 0.08;
    const grad = g.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.05, 0, 0, r);
    grad.addColorStop(0, v.light); grad.addColorStop(0.55, v.base); grad.addColorStop(1, v.dark);
    g.fillStyle = grad;
    g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
    g.restore();
    g.save();
    g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip();
    if (v.speck) {
      g.fillStyle = v.speck;
      for (let i = 0; i < v.speckN; i++) {
        const a = rnd() * TAU, d = Math.sqrt(rnd()) * r;
        g.globalAlpha = 0.2 + rnd() * 0.35;
        g.beginPath();
        g.ellipse(Math.cos(a) * d, Math.sin(a) * d, r * (0.04 + rnd() * 0.08), r * (0.03 + rnd() * 0.05), rnd() * TAU, 0, TAU);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    const hl = g.createRadialGradient(-r * 0.32, -r * 0.38, 0, -r * 0.32, -r * 0.38, r * 0.62);
    hl.addColorStop(0, `rgba(255,255,255,${v.gloss})`); hl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = hl; g.fillRect(-r, -r, 2 * r, 2 * r);
    g.restore();
    g.lineWidth = r * 0.06; g.strokeStyle = 'rgba(0,0,0,.3)';
    g.beginPath(); g.arc(0, 0, r * 0.97, 0, TAU); g.stroke();
    return c;
  }

  function makeRice(n) {
    const c = canvasOf(SP), g = c.getContext('2d');
    g.translate(SP / 2, SP / 2);
    g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = SP * 0.06;
    const grad = g.createLinearGradient(0, -SR * 0.3, 0, SR * 0.3);
    grad.addColorStop(0, '#fffdf4'); grad.addColorStop(0.6, '#eee4c8'); grad.addColorStop(1, '#b9ab86');
    g.fillStyle = grad;
    g.beginPath(); g.ellipse(0, 0, SR, SR * (0.27 + n * 0.03), 0, 0, TAU); g.fill();
    return c;
  }

  function sprite(name, n = 0) {
    const key = name + n;
    if (!spriteCache.has(key)) spriteCache.set(key, name === 'rice' ? makeRice(n) : makeLentil(V[name], hash(key)));
    return spriteCache.get(key);
  }

  /* ---------- drawing helpers ---------- */
  // Draw one lentil sprite; uses an absolute transform for speed. Call reset() afterwards.
  function put(ctx, vw, sp, x, y, r, rot = 0, sq = 1) {
    const c = Math.cos(rot) * vw.k, s = Math.sin(rot) * vw.k;
    ctx.setTransform(c, s, -s * sq, c * sq, vw.ox + x * vw.k, vw.oy + y * vw.k);
    const z = (r / SR) * SP;
    ctx.drawImage(sp, -z / 2, -z / 2, z, z);
  }
  const reset = (ctx, vw) => ctx.setTransform(vw.k, 0, 0, vw.k, vw.ox, vw.oy);
  // A view zoomed by z around (cx, cy), shifted by (dx, dy) logical px.
  const zoomView = (vw, z, cx, cy, dx = 0, dy = 0) => ({ k: vw.k * z, ox: vw.ox + vw.k * (cx * (1 - z) + dx), oy: vw.oy + vw.k * (cy * (1 - z) + dy) });

  function linear(ctx, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    return g;
  }
  const vLinear = (ctx, y0, y1, stops) => linear(ctx, 0, y0, 0, y1, stops);
  function radial(ctx, x, y, r0, r1, stops) {
    const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    return g;
  }
  function vignette(ctx, a) {
    ctx.fillStyle = radial(ctx, W / 2, H / 2, H * 0.3, W * 0.62, [[0, 'rgba(0,0,0,0)'], [1, `rgba(0,0,0,${a})`]]);
    ctx.fillRect(-W, -H, W * 3, H * 3);
  }
  let noiseCanvas = null;
  function grain(ctx, a, mode = 'overlay') {
    if (!noiseCanvas) {
      noiseCanvas = canvasOf(160);
      const g = noiseCanvas.getContext('2d'), img = g.createImageData(160, 160);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() * 255;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = a; ctx.globalCompositeOperation = mode;
    const ox = (Math.random() * 160) | 0, oy = (Math.random() * 160) | 0;
    ctx.translate(-ox, -oy);
    ctx.fillStyle = ctx.createPattern(noiseCanvas, 'repeat');
    ctx.fillRect(ox, oy, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
  }
  function glint(ctx, x, y, s, a) {
    if (a <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = a; ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(x - s, y);
    ctx.quadraticCurveTo(x, y, x, y - s); ctx.quadraticCurveTo(x, y, x + s, y);
    ctx.quadraticCurveTo(x, y, x, y + s); ctx.quadraticCurveTo(x, y, x - s, y);
    ctx.fill();
    ctx.restore();
  }
  function label(ctx, text, x, y, o = {}) {
    ctx.save();
    ctx.font = o.font || '700 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = o.color || 'rgba(255,255,255,.88)';
    if (o.shadow !== false) { ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 4; }
    ctx.fillText(text, x, y);
    ctx.restore();
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function tag(ctx, text, x, y, align = 'left', bg = 'rgba(0,0,0,.65)', fg = '#fff') {
    ctx.save();
    ctx.font = '800 14px Inter, Arial, sans-serif';
    const w = ctx.measureText(text).width + 18, x0 = align === 'right' ? x - w : x;
    ctx.fillStyle = bg; rr(ctx, x0, y, w, 26, 5); ctx.fill();
    ctx.fillStyle = fg; ctx.textBaseline = 'middle'; ctx.fillText(text, x0 + 9, y + 13.5);
    ctx.restore();
  }
  function blobPath(ctx, cx, cy, rx, ry, offs) {
    const pts = offs.map((o, i) => { const a = (i / offs.length) * TAU; return [cx + Math.cos(a) * rx * o, cy + Math.sin(a) * ry * o]; });
    const n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const m = mid(pts[n - 1], pts[0]);
    ctx.beginPath(); ctx.moveTo(m[0], m[1]);
    for (let i = 0; i < n; i++) { const p = pts[i], q = mid(p, pts[(i + 1) % n]); ctx.quadraticCurveTo(p[0], p[1], q[0], q[1]); }
    ctx.closePath();
  }
  // A single large, procedurally shaded lentil (for close-ups).
  function bigLentil(ctx, x, y, rx, ry, v, rot, hx, hy, specks) {
    const R = Math.max(rx, ry);
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot);
    const g = ctx.createRadialGradient(hx * rx, hy * ry, R * 0.04, 0, 0, R * 1.02);
    g.addColorStop(0, v.light); g.addColorStop(0.5, v.base); g.addColorStop(1, v.dark);
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.fillStyle = g; ctx.fill();
    ctx.save();
    ctx.clip();
    if (specks) {
      for (const s of specks) {
        ctx.globalAlpha = s.a; ctx.fillStyle = s.c || v.speck || v.dark;
        ctx.beginPath(); ctx.ellipse(s.x * rx, s.y * ry, s.r * rx + 0.3, s.r * ry * 0.7 + 0.3, s.o, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.save();
    ctx.scale(rx / R, ry / R);
    ctx.fillStyle = radial(ctx, 0, 0, R * 0.72, R, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.35)']]);
    ctx.fillRect(-R, -R, 2 * R, 2 * R);
    ctx.restore();
    ctx.fillStyle = radial(ctx, hx * rx, hy * ry, 0, R * 0.55, [[0, `rgba(255,255,255,${Math.min(0.9, v.gloss * 1.2)})`], [1, 'rgba(255,255,255,0)']]);
    ctx.fillRect(-rx, -ry, 2 * rx, 2 * ry);
    ctx.restore();
    ctx.lineWidth = Math.max(1, R * 0.03); ctx.strokeStyle = 'rgba(0,0,0,.35)';
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  function leaf(ctx, x, y, s, rot, color = '#2d5a1d') {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(-s, 0);
    ctx.quadraticCurveTo(0, -s * 0.55, s, 0); ctx.quadraticCurveTo(0, s * 0.55, -s, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(160,200,100,.7)'; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(-s * 0.9, 0); ctx.lineTo(s * 0.9, 0); ctx.stroke();
    ctx.restore();
  }
  function chili(ctx, x, y, len, rot) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = vLinear(ctx, -6, 6, [[0, '#d8432a'], [1, '#7a0e08']]);
    ctx.beginPath(); ctx.moveTo(-len / 2, -5);
    ctx.quadraticCurveTo(len * 0.1, -7, len / 2, 0); ctx.quadraticCurveTo(len * 0.1, 7, -len / 2, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4c6a22'; ctx.fillRect(-len / 2 - 6, -2.5, 7, 5);
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(-len * 0.35, -3.5, len * 0.5, 1.2);
    ctx.restore();
  }
  function steamWisps(ctx, t, wisps, y0, y1) {
    ctx.save();
    ctx.lineCap = 'round';
    const grad = vLinear(ctx, y0, y1, [[0, 'rgba(255,255,255,0)'], [0.15, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']]);
    for (const st of wisps) {
      for (const [w, a] of [[30, 0.025], [18, 0.035], [8, 0.05]]) {
        ctx.globalAlpha = a; ctx.strokeStyle = grad; ctx.lineWidth = w;
        ctx.beginPath();
        for (let y = y0; y >= y1; y -= 8) {
          const x = st.x + Math.sin((y + t * st.sp) * 0.035 + st.ph) * st.amp * (0.3 + (y0 - y) / (y0 - y1));
          if (y === y0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  // A ceramic bowl seen at 3/4: body, rim and the surface ellipse of its contents.
  function bowl3q(ctx, cx, cy, rx, ry, depth, body, rim) {
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(cx - rx, cy);
    ctx.bezierCurveTo(cx - rx * 0.95, cy + depth * 0.9, cx - rx * 0.5, cy + depth, cx, cy + depth);
    ctx.bezierCurveTo(cx + rx * 0.5, cy + depth, cx + rx * 0.95, cy + depth * 0.9, cx + rx, cy);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = rim;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.fill();
  }

  /* ---------- scenes ---------- */
  const SCENES = {
    pour: {
      init(r) {
        const pile = scatter(r, 240, () => { const [u, v] = inDisk(r); return { x: 320 + u * 165, y: 300 + v * 33, r: 5 + r() * 2.2, rot: r() * TAU, sq: 0.42 + r() * 0.3, sp: (r() * 3) | 0, at: r() }; })
          .sort((a, b) => a.y - b.y);
        const stream = scatter(r, 150, () => ({ p: r(), dx: (r() - 0.5) * 2, r: 5 + r() * 2, rot: r() * TAU, spin: (r() - 0.5) * 10, sp: (r() * 3) | 0 }));
        return { pile, stream };
      },
      draw(ctx, vw, t, s, o) {
        const kind = o.variety || 'red';
        ctx.fillStyle = vLinear(ctx, 0, H, [[0, '#22140b'], [1, '#060403']]); ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = radial(ctx, 330, 40, 10, 360, [[0, 'rgba(255,150,70,.3)'], [1, 'rgba(255,150,70,0)']]); ctx.fillRect(0, 0, W, H);
        const body = linear(ctx, 140, 0, 500, 0, [[0, '#1c1d20'], [0.3, '#7d828a'], [0.42, '#c9ced4'], [0.6, '#4a4e55'], [1, '#101113']]);
        ctx.fillStyle = body; ctx.fillRect(140, 300, 360, 70);
        ctx.fillStyle = radial(ctx, 320, 290, 10, 190, [[0, '#2a2523'], [1, '#080707']]);
        ctx.beginPath(); ctx.ellipse(320, 300, 180, 40, 0, 0, TAU); ctx.fill();
        const level = fract(t / 14), fill = 0.2 + 0.8 * level, lift = level * 10;
        ctx.save();
        ctx.beginPath(); ctx.ellipse(320, 300, 176, 37, 0, 0, TAU); ctx.clip();
        for (const p of s.pile) if (p.at < fill) put(ctx, vw, sprite(kind, p.sp), p.x, p.y - lift, p.r, p.rot, p.sq);
        reset(ctx, vw);
        ctx.restore();
        ctx.lineWidth = 7; ctx.strokeStyle = body;
        ctx.beginPath(); ctx.ellipse(320, 300, 180, 40, 0, 0, TAU); ctx.stroke();
        const top = 300 - lift - 8;
        for (const p of s.stream) {
          const u = fract(t * 0.5 + p.p), y = -24 + 340 * u * u;
          if (y > top) continue;
          const x = 320 + p.dx * (6 + 30 * u) + Math.sin(t * 1.7) * 5 * (1 - u);
          put(ctx, vw, sprite(kind, p.sp), x, y, p.r, p.rot + t * p.spin, 0.3 + 0.7 * Math.abs(Math.sin(t * 3 + p.p * 9)));
        }
        reset(ctx, vw);
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(320, 302, 181, 41, 0, 0.15, Math.PI - 0.15); ctx.stroke();
        vignette(ctx, 0.55);
      },
    },

    boil: {
      init(r) {
        return {
          lentils: scatter(r, 230, () => ({ rad: Math.sqrt(r()) * 150, a: r() * TAU, r: 4.6 + r() * 2, rot: r() * TAU, sq: 0.78 + r() * 0.22, sp: (r() * 3) | 0, ph: r() * TAU })),
          bubbles: scatter(r, 34, (_, i) => ({ off: r() * 6, per: 1 + r() * 1.8, i })),
        };
      },
      draw(ctx, vw, t, s, o) {
        const kind = o.variety || 'red', liquid = o.liquid || ['#a9521f', '#5a2710'];
        ctx.fillStyle = '#0b0a0a'; ctx.fillRect(0, 0, W, H);
        for (let i = 0; i < 28; i++) {
          const a = (i / 28) * TAU + t * 0.05, f = 0.7 + 0.3 * Math.sin(t * 9 + i * 2.3);
          const x = 320 + Math.cos(a) * 196, y = 180 + Math.sin(a) * 196;
          ctx.fillStyle = radial(ctx, x, y, 0, 16 * f, [[0, 'rgba(140,190,255,.9)'], [0.5, 'rgba(60,110,255,.45)'], [1, 'rgba(40,60,255,0)']]);
          ctx.beginPath(); ctx.arc(x, y, 16 * f, 0, TAU); ctx.fill();
        }
        ctx.fillStyle = radial(ctx, 300, 160, 150, 192, [[0, '#5b6067'], [0.5, '#c4c9cf'], [1, '#2a2d31']]);
        ctx.beginPath(); ctx.arc(320, 180, 190, 0, TAU); ctx.fill();
        ctx.fillStyle = radial(ctx, 300, 160, 20, 172, [[0, liquid[0]], [1, liquid[1]]]);
        ctx.beginPath(); ctx.arc(320, 180, 172, 0, TAU); ctx.fill();
        ctx.save();
        ctx.beginPath(); ctx.arc(320, 180, 170, 0, TAU); ctx.clip();
        for (const l of s.lentils) {
          const w = 0.25 + 0.55 * (1 - l.rad / 160), a = l.a + t * w, rad = l.rad + Math.sin(t * 2 + l.ph) * 3;
          put(ctx, vw, sprite(kind, l.sp), 320 + Math.cos(a) * rad, 180 + Math.sin(a) * rad, l.r, l.rot + t * w, l.sq);
        }
        reset(ctx, vw);
        ctx.lineWidth = 1.2;
        for (const b of s.bubbles) {
          const k = (t + b.off) / b.per, life = fract(k), rr2 = mulberry32(b.i * 7919 + Math.floor(k));
          const [u, v] = inDisk(rr2), x = 320 + u * 150, y = 180 + v * 150, R = 2 + life * 10, al = 1 - life;
          ctx.fillStyle = `rgba(255,215,175,${al * 0.14})`; ctx.strokeStyle = `rgba(255,236,214,${al * 0.75})`;
          ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill(); ctx.stroke();
        }
        for (let i = 0; i < 5; i++) {
          const x = 320 + Math.sin(t * 0.3 + i * 1.7) * 110, y = 180 + Math.cos(t * 0.23 + i * 2.1) * 80;
          ctx.fillStyle = radial(ctx, x, y, 0, 120, [[0, 'rgba(255,255,255,.09)'], [1, 'rgba(255,255,255,0)']]);
          ctx.fillRect(x - 120, y - 120, 240, 240);
        }
        ctx.restore();
        vignette(ctx, 0.6);
      },
    },

    solo: {
      init(r) {
        return {
          specks: scatter(r, 110, () => { const [x, y] = inDisk(r); return { x, y, r: 0.015 + r() * 0.05, a: 0.2 + r() * 0.4, o: r() * TAU }; }),
          dust: scatter(r, 36, () => ({ x: 230 + r() * 180, y: r() * 300, s: 0.6 + r() * 1.2, ph: r() * TAU })),
        };
      },
      draw(ctx, vw, t, s, o) {
        const v = V[o.variety || 'puy'];
        ctx.fillStyle = '#030303'; ctx.fillRect(-W, -H, W * 3, H * 3);
        ctx.fillStyle = vLinear(ctx, 0, 320, [[0, 'rgba(255,238,215,.13)'], [1, 'rgba(255,238,215,.02)']]);
        ctx.beginPath(); ctx.moveTo(285, -10); ctx.lineTo(355, -10); ctx.lineTo(480, 320); ctx.lineTo(160, 320); ctx.closePath(); ctx.fill();
        ctx.fillStyle = radial(ctx, 320, 305, 0, 200, [[0, 'rgba(255,238,215,.16)'], [1, 'rgba(255,238,215,0)']]);
        ctx.beginPath(); ctx.ellipse(320, 305, 200, 36, 0, 0, TAU); ctx.fill();
        const th = t * 0.9, c = Math.cos(th), y = 196 + Math.sin(t * 1.3) * 6;
        const rx = 76 * (0.22 + 0.78 * Math.abs(c)), ry = 76;
        ctx.fillStyle = 'rgba(0,0,0,.55)';
        ctx.beginPath(); ctx.ellipse(320, 304, rx * 0.9 + 10, 9, 0, 0, TAU); ctx.fill();
        bigLentil(ctx, 320, y, rx, ry, v, 0.12, -0.35 - 0.35 * Math.sin(th), -0.42, s.specks);
        for (const d of s.dust) {
          const yy = 300 - fract((d.y + t * 9) / 300) * 300, xx = d.x + Math.sin(t * 0.5 + d.ph) * 8;
          ctx.fillStyle = `rgba(255,240,220,${0.25 * Math.sin((yy / 300) * Math.PI)})`;
          ctx.beginPath(); ctx.arc(xx, yy, d.s, 0, TAU); ctx.fill();
        }
        glint(ctx, 320 - rx * 0.4, y - 34, 16, Math.pow(Math.max(0, Math.sin(t * 1.1)), 24));
        vignette(ctx, 0.7);
      },
    },

    beluga: {
      init(r) {
        const bowl = scatter(r, 190, () => { const [u, v] = inDisk(r); return { x: u * 145, y: v * 76, r: 4.2 + r() * 1.3, rot: r() * TAU, sq: 0.6 + r() * 0.35, sp: (r() * 3) | 0 }; }).sort((a, b) => a.y - b.y);
        const spill = scatter(r, 80, () => ({ x: r() * W, y: 250 + r() * 120, r: 4.4 + r() * 1.4, rot: r() * TAU, sq: 0.55 + r() * 0.3, sp: (r() * 3) | 0 })).sort((a, b) => a.y - b.y);
        return { bowl, spill, glints: scatter(r, 16, () => ({ i: (r() * 190) | 0, ph: r() * TAU, f: 0.8 + r() * 1.4 })) };
      },
      draw(ctx, vw, t, s) {
        const dx = Math.sin(t * 0.25) * 10, dy = Math.cos(t * 0.2) * 5;
        ctx.fillStyle = radial(ctx, 320, 120, 30, 520, [[0, '#24252a'], [1, '#060607']]); ctx.fillRect(0, 0, W, H);
        for (const p of s.spill) put(ctx, vw, sprite('beluga', p.sp), p.x + dx * 0.5, p.y + dy * 0.5, p.r, p.rot, p.sq);
        reset(ctx, vw);
        ctx.save();
        ctx.translate(320 + dx, 190 + dy); ctx.rotate(-0.1);
        ctx.strokeStyle = linear(ctx, 140, 0, 460, 0, [[0, '#8a6522'], [0.4, '#f1d38a'], [1, '#7a5818']]);
        ctx.lineCap = 'round'; ctx.lineWidth = 24;
        ctx.beginPath(); ctx.moveTo(150, -4); ctx.lineTo(470, -70); ctx.stroke();
        ctx.fillStyle = radial(ctx, -60, -40, 10, 200, [[0, '#fbe3a1'], [0.45, '#c9993f'], [1, '#5f4313']]);
        ctx.beginPath(); ctx.ellipse(0, 0, 168, 94, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = radial(ctx, 20, 20, 40, 170, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.35)']]);
        ctx.beginPath(); ctx.ellipse(0, 2, 156, 84, 0, 0, TAU); ctx.fill();
        ctx.restore();
        const c = Math.cos(-0.1), sn = Math.sin(-0.1), cx = 320 + dx, cy = 190 + dy;
        const pos = (p) => [cx + p.x * c - p.y * sn, cy + p.x * sn + p.y * c];
        for (const p of s.bowl) { const [x, y] = pos(p); put(ctx, vw, sprite('beluga', p.sp), x, y, p.r, p.rot, p.sq); }
        reset(ctx, vw);
        for (const g of s.glints) { const [x, y] = pos(s.bowl[g.i]); glint(ctx, x - 1.5, y - 2, 7, Math.pow(Math.max(0, Math.sin(t * g.f + g.ph)), 14)); }
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const bx = fract(t / 7) * 1100 - 250;
        ctx.fillStyle = linear(ctx, bx - 90, 0, bx + 90, 0, [[0, 'rgba(255,240,200,0)'], [0.5, 'rgba(255,240,200,.07)'], [1, 'rgba(255,240,200,0)']]);
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
        vignette(ctx, 0.6);
      },
    },

    sprout: {
      init(r) {
        const seeds = scatter(r, 44, () => ({
          x: 40 + r() * 560, y: 40 + r() * 290, r: 7.5 + r() * 2, rot: r() * TAU, sq: 0.8 + r() * 0.2, sp: (r() * 3) | 0,
          kind: r() < 0.6 ? 'green' : 'brown', a: r() * TAU, len: 40 + r() * 55, bend: (r() - 0.5) * 1.6, d: r(),
        })).sort((a, b) => a.y - b.y);
        return { seeds, damp: scatter(r, 9, () => ({ x: r() * W, y: r() * H, r: 50 + r() * 90 })) };
      },
      draw(ctx, vw, t, s) {
        const G = fract(t / 10), day = 1 + Math.min(2, Math.floor(G * 3));
        ctx.fillStyle = vLinear(ctx, 0, H, [[0, '#ddd6c6'], [1, '#c4bba7']]); ctx.fillRect(-W, -H, W * 3, H * 3);
        for (const d of s.damp) {
          ctx.fillStyle = radial(ctx, d.x, d.y, 0, d.r, [[0, 'rgba(110,98,76,.18)'], [1, 'rgba(110,98,76,0)']]);
          ctx.fillRect(d.x - d.r, d.y - d.r, d.r * 2, d.r * 2);
        }
        ctx.strokeStyle = 'rgba(80,70,55,.07)'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = -H; i < W; i += 26) { ctx.moveTo(i, 0); ctx.lineTo(i + H, H); ctx.moveTo(i + H, 0); ctx.lineTo(i, H); }
        ctx.stroke();
        ctx.lineCap = 'round';
        for (const p of s.seeds) {
          const g = clamp((G * 1.3 - p.d * 0.3) / 0.8);
          if (g > 0) {
            const dx = Math.cos(p.a), dy = Math.sin(p.a), L = p.len * smooth(g);
            const x0 = p.x + dx * p.r * 0.7, y0 = p.y + dy * p.r * 0.7;
            const x1 = x0 + dx * L - dy * p.bend * L * 0.35, y1 = y0 + dy * L + dx * p.bend * L * 0.35;
            const qx = x0 + dx * L * 0.5 + dy * p.bend * L * 0.3, qy = y0 + dy * L * 0.5 - dx * p.bend * L * 0.3;
            ctx.strokeStyle = 'rgba(120,105,70,.35)'; ctx.lineWidth = 4.2;
            ctx.beginPath(); ctx.moveTo(x0 + 1.5, y0 + 2); ctx.quadraticCurveTo(qx + 1.5, qy + 2, x1 + 1.5, y1 + 2); ctx.stroke();
            ctx.strokeStyle = '#f1ead0'; ctx.lineWidth = 3.4;
            ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(qx, qy, x1, y1); ctx.stroke();
            ctx.strokeStyle = '#fffbe9'; ctx.lineWidth = 1.2; ctx.stroke();
            if (g > 0.7) {
              const ls = ((g - 0.7) / 0.3) * 7, ang = Math.atan2(y1 - qy, x1 - qx);
              ctx.fillStyle = '#86b443';
              for (const side of [-0.7, 0.7]) {
                ctx.beginPath();
                ctx.ellipse(x1 + Math.cos(ang + side) * ls * 0.8, y1 + Math.sin(ang + side) * ls * 0.8, ls, ls * 0.45, ang + side, 0, TAU);
                ctx.fill();
              }
            }
          }
          put(ctx, vw, sprite(p.kind, p.sp), p.x, p.y, p.r * (1 + 0.14 * g), p.rot, p.sq);
          reset(ctx, vw);
        }
        ctx.fillStyle = `rgba(10,12,30,${0.16 * (0.5 - 0.5 * Math.cos(G * 3 * TAU))})`; ctx.fillRect(0, 0, W, H);
        label(ctx, `ДЕНЬ ${day} · ТАЙМЛАПС ×8640`, 16, 14, { color: 'rgba(30,25,20,.8)', shadow: false });
        vignette(ctx, 0.3);
      },
    },

    mix: {
      init(r) {
        const kinds = ['red', 'green', 'beluga', 'yellow', 'brown'];
        const items = scatter(r, 330, (_, i) => {
          const k = i % 5, wa = (k / 5) * TAU - TAU / 4 + (r() - 0.5) * (TAU / 5) * 0.9, wr = Math.sqrt(0.06 + r() * 0.94) * 122;
          const [u, v] = inDisk(r);
          return { kind: kinds[k], ax: Math.cos(wa) * wr, ay: Math.sin(wa) * wr, bx: u * 122, by: v * 122, r: 5.2 + r() * 1.4, rot: r() * TAU, sq: 0.84 + r() * 0.16, sp: (r() * 3) | 0, o: r() };
        }).sort((a, b) => a.o - b.o);
        const wood = scatter(r, 16, () => ({ y: r() * H, a: 4 + r() * 10, f: 0.006 + r() * 0.012, ph: r() * TAU, c: r() < 0.5 ? 'rgba(0,0,0,.18)' : 'rgba(255,210,160,.08)', w: 1 + r() * 3 }));
        return { items, wood };
      },
      draw(ctx, vw, t, s) {
        ctx.fillStyle = vLinear(ctx, 0, H, [[0, '#5a361d'], [1, '#3a2111']]); ctx.fillRect(-W, -H, W * 3, H * 3);
        for (const g of s.wood) {
          ctx.strokeStyle = g.c; ctx.lineWidth = g.w;
          ctx.beginPath();
          for (let x = -40; x <= W + 40; x += 16) { const y = g.y + Math.sin(x * g.f + g.ph) * g.a; if (x === -40) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
          ctx.stroke();
        }
        ctx.fillStyle = radial(ctx, 334, 196, 120, 180, [[0, 'rgba(0,0,0,.55)'], [1, 'rgba(0,0,0,0)']]);
        ctx.beginPath(); ctx.arc(334, 196, 180, 0, TAU); ctx.fill();
        ctx.fillStyle = radial(ctx, 290, 140, 20, 170, [[0, '#ffffff'], [1, '#c3c8cc']]);
        ctx.beginPath(); ctx.arc(320, 180, 160, 0, TAU); ctx.fill();
        ctx.fillStyle = radial(ctx, 350, 210, 10, 140, [[0, '#f4f6f7'], [1, '#aab1b6']]);
        ctx.beginPath(); ctx.arc(320, 180, 137, 0, TAU); ctx.fill();
        const p = smooth(0.5 - 0.5 * Math.cos(t * 0.5)), sw = p * 0.9, c = Math.cos(sw), sn = Math.sin(sw);
        for (const it of s.items) {
          const x = lerp(it.ax, it.bx, p), y = lerp(it.ay, it.by, p);
          put(ctx, vw, sprite(it.kind, it.sp), 320 + x * c - y * sn, 180 + x * sn + y * c, it.r, it.rot + sw, it.sq);
        }
        reset(ctx, vw);
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(320, 180, 155, Math.PI * 1.05, Math.PI * 1.45); ctx.stroke();
        vignette(ctx, 0.45);
      },
    },

    soup: {
      init(r) {
        return {
          bokeh: scatter(r, 14, () => ({ x: r() * W, y: r() * 200, r: 18 + r() * 40, a: 0.08 + r() * 0.14, ph: r() * TAU, c: r() < 0.5 ? '255,170,80' : '255,220,150' })),
          herbs: scatter(r, 36, () => { const [u, v] = inDisk(r); return { u: u * 0.85, v: v * 0.85, s: 1.5 + r() * 2.5, rot: r() * TAU, g: r() < 0.6 }; }),
          steam: scatter(r, 7, (_, i) => ({ x: 200 + i * 40 + r() * 20, ph: r() * TAU, amp: 10 + r() * 14, sp: 35 + r() * 20 })),
        };
      },
      draw(ctx, vw, t, s) {
        ctx.fillStyle = '#120c09'; ctx.fillRect(-W, -H, W * 3, H * 3);
        for (const b of s.bokeh) {
          const x = b.x + Math.sin(t * 0.1 + b.ph) * 12, a = b.a * (0.6 + 0.4 * Math.sin(t * 0.6 + b.ph));
          ctx.fillStyle = radial(ctx, x, b.y, 0, b.r, [[0, `rgba(${b.c},${a})`], [0.8, `rgba(${b.c},${a * 0.7})`], [1, `rgba(${b.c},0)`]]);
          ctx.beginPath(); ctx.arc(x, b.y, b.r, 0, TAU); ctx.fill();
        }
        ctx.fillStyle = vLinear(ctx, 290, H, [[0, '#2c1b10'], [1, '#120a05']]); ctx.fillRect(-W, 290, W * 3, 100);
        ctx.fillStyle = 'rgba(255,190,120,.12)'; ctx.fillRect(-W, 290, W * 3, 1.5);
        ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.ellipse(322, 328, 160, 14, 0, 0, TAU); ctx.fill();
        bowl3q(ctx, 320, 210, 190, 40, 120,
          linear(ctx, 130, 0, 510, 0, [[0, '#142024'], [0.3, '#3f6068'], [0.45, '#5d8690'], [0.7, '#1e3036'], [1, '#0b1214']]), '#6f9099');
        ctx.fillStyle = radial(ctx, 300, 205, 10, 180, [[0, '#f39445'], [0.6, '#d96a28'], [1, '#a4461a']]);
        ctx.beginPath(); ctx.ellipse(320, 212, 177, 34, 0, 0, TAU); ctx.fill();
        ctx.save();
        ctx.beginPath(); ctx.ellipse(320, 212, 177, 34, 0, 0, TAU); ctx.clip();
        ctx.translate(320, 212); ctx.scale(1, 34 / 177); ctx.rotate(t * 0.15);
        ctx.strokeStyle = 'rgba(255,240,215,.6)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath();
        for (let a = 0; a < 4 * Math.PI; a += 0.1) { const rad = 6 + a * 10; if (a === 0) ctx.moveTo(rad, 0); else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); }
        ctx.stroke();
        for (const h of s.herbs) {
          ctx.fillStyle = h.g ? '#3f7a2a' : '#8a3a14';
          ctx.beginPath(); ctx.ellipse(h.u * 177, h.v * 177, h.s * 1.6, h.s, h.rot, 0, TAU); ctx.fill();
        }
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(320, 210, 190, 40, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
        steamWisps(ctx, t, s.steam, 200, 10);
        vignette(ctx, 0.5);
      },
    },

    asmr: {
      init(r) {
        const drops = scatter(r, 110, (_, i) => ({ u: 0.06 + r() * 0.88, v: 0.08 + r() * 0.86, t0: i * 0.105 + r() * 0.05, r: 5.2 + r() * 1.3, rot: r() * TAU, sp: (r() * 3) | 0, kind: r() < 0.85 ? 'brown' : 'green' }));
        return { drops, order: drops.slice().sort((a, b) => a.v - b.v), C: 12.6 };
      },
      draw(ctx, vw, t, s) {
        const tc = t % s.C, FALL = 0.5;
        ctx.fillStyle = vLinear(ctx, 0, H, [[0, '#0c0d0f'], [1, '#1b1d20']]); ctx.fillRect(-W, -H, W * 3, H * 3);
        ctx.fillStyle = vLinear(ctx, 170, 330, [[0, '#4b4f55'], [1, '#8a9097']]);
        ctx.beginPath(); ctx.moveTo(130, 170); ctx.lineTo(510, 170); ctx.lineTo(585, 328); ctx.lineTo(55, 328); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#a9afb6'; ctx.lineWidth = 4; ctx.stroke();
        ctx.fillStyle = '#25282c'; ctx.fillRect(55, 330, 530, 14);
        ctx.fillStyle = 'rgba(255,255,255,.05)';
        for (let i = 0; i < 4; i++) {
          ctx.beginPath(); ctx.moveTo(180 + i * 90, 172); ctx.lineTo(210 + i * 90, 172); ctx.lineTo(150 + i * 120, 326); ctx.lineTo(110 + i * 120, 326); ctx.fill();
        }
        const proj = (d) => { const y = 176 + d.v * 146; return [lerp(lerp(134, 62, d.v), lerp(506, 578, d.v), d.u), y, lerp(0.7, 1, d.v)]; };
        let energy = 0;
        for (const d of s.order) {
          if (tc < d.t0) continue;
          const [x, y, sc] = proj(d), land = d.t0 + FALL;
          if (tc < land) {
            const u = (tc - d.t0) / FALL;
            put(ctx, vw, sprite(d.kind, d.sp), x, y - 260 * (1 - u * u), d.r * sc, d.rot + u * 6, 0.5 + 0.4 * Math.abs(Math.sin(u * 9)));
            continue;
          }
          const age = tc - land, hop = Math.abs(Math.sin(age * 16)) * 7 * Math.exp(-age * 7);
          put(ctx, vw, sprite(d.kind, d.sp), x, y - hop, d.r * sc, d.rot, 0.62);
          if (age < 0.9) energy += Math.exp(-age * 5);
        }
        reset(ctx, vw);
        ctx.lineWidth = 1.5;
        for (const d of s.drops) {
          const age = tc - d.t0 - FALL;
          if (age < 0 || age > 0.9) continue;
          const [x, y, sc] = proj(d), R = (8 + age * 70) * sc;
          ctx.strokeStyle = `rgba(255,190,120,${(1 - age / 0.9) * 0.55})`;
          ctx.beginPath(); ctx.ellipse(x, y, R, R * 0.3, 0, 0, TAU); ctx.stroke();
        }
        for (let i = 0; i < 48; i++) {
          const n = 0.5 + 0.5 * Math.sin(i * 1.7 + t * 9 + Math.sin(i * 0.3 + t * 3) * 2);
          const h = 3 + Math.min(1.6, energy) * (8 + 26 * n);
          ctx.fillStyle = `rgba(247,149,33,${0.5 + 0.4 * n})`; ctx.fillRect(8 + i * 13.1, 356 - h, 8, h);
        }
        vignette(ctx, 0.5);
      },
    },

    split: {
      init(r) {
        return { items: scatter(r, 360, () => ({ x: -10 + r() * 660, y: -10 + r() * 380, r: 10 + r() * 2.5, rot: r() * TAU, sq: 0.72 + r() * 0.28, sp: (r() * 3) | 0 })).sort((a, b) => a.y - b.y) };
      },
      draw(ctx, vw, t, s) {
        ctx.fillStyle = '#140d09'; ctx.fillRect(-W, -H, W * 3, H * 3);
        const xd = 320 + Math.sin(t * 0.8) * 150;
        for (const p of s.items) put(ctx, vw, sprite('brown', p.sp), p.x, p.y, p.r, p.rot, p.sq);
        reset(ctx, vw);
        ctx.save();
        ctx.beginPath(); ctx.rect(xd, -H, W * 2, H * 3); ctx.clip();
        ctx.fillStyle = '#1a0c06'; ctx.fillRect(xd, -H, W * 2, H * 3);
        for (const p of s.items) put(ctx, vw, sprite('red', p.sp), p.x, p.y, p.r * 0.94, p.rot, p.sq * 0.92);
        reset(ctx, vw);
        ctx.restore();
        vignette(ctx, 0.35);
        ctx.fillStyle = '#fff'; ctx.fillRect(xd - 1.5, -H, 3, H * 3);
        ctx.beginPath(); ctx.arc(xd, 180, 19, 0, TAU); ctx.fill();
        ctx.fillStyle = '#111';
        ctx.beginPath();
        ctx.moveTo(xd - 4, 172); ctx.lineTo(xd - 12, 180); ctx.lineTo(xd - 4, 188);
        ctx.moveTo(xd + 4, 172); ctx.lineTo(xd + 12, 180); ctx.lineTo(xd + 4, 188);
        ctx.fill();
        tag(ctx, 'В ШЕЛУХЕ', 16, 16, 'left');
        tag(ctx, 'БЕЗ ШЕЛУХИ', W - 16, 16, 'right');
      },
    },

    rice: {
      init(r) {
        const items = scatter(r, 400, (_, i) => {
          const isRice = i % 7 < 4, [u, v] = inDisk(r);
          return { rice: isRice, rad: Math.hypot(u, v) * 168, a: Math.atan2(v, u), r: isRice ? 7 + r() * 1.5 : 5 + r() * 1.3, rot: r() * TAU, sq: isRice ? 1 : 0.85 + r() * 0.15, sp: (r() * 3) | 0, o: r() };
        }).sort((a, b) => a.o - b.o);
        const onions = scatter(r, 30, () => { const [u, v] = inDisk(r); return { rad: Math.hypot(u, v) * 150, a: Math.atan2(v, u), R: 6 + r() * 9, rot: r() * TAU, span: 1.2 + r() * 1.6 }; });
        return { items, onions };
      },
      draw(ctx, vw0, t, s) {
        // handheld phone footage: slight shake
        const vw = zoomView(vw0, 1.04, 320, 180, Math.sin(t * 2.3) * 3 + Math.sin(t * 5.1), Math.cos(t * 1.9) * 3);
        reset(ctx, vw);
        ctx.fillStyle = '#0a0a0b'; ctx.fillRect(-W, -H, W * 3, H * 3);
        ctx.fillStyle = radial(ctx, 290, 150, 120, 196, [[0, '#3a3a3c'], [0.7, '#6d7075'], [1, '#151516']]);
        ctx.beginPath(); ctx.arc(320, 185, 196, 0, TAU); ctx.fill();
        ctx.fillStyle = radial(ctx, 300, 165, 10, 182, [[0, '#2a2725'], [1, '#0f0e0d']]);
        ctx.beginPath(); ctx.arc(320, 185, 182, 0, TAU); ctx.fill();
        const spin = (rad) => t * (0.18 + 0.22 * (1 - rad / 170));
        for (const it of s.items) {
          const a = it.a + spin(it.rad);
          put(ctx, vw, sprite(it.rice ? 'rice' : 'brown', it.sp), 320 + Math.cos(a) * it.rad, 185 + Math.sin(a) * it.rad, it.r, it.rot + spin(it.rad), it.sq);
        }
        reset(ctx, vw);
        ctx.lineCap = 'round';
        for (const o of s.onions) {
          const a = o.a + spin(o.rad), x = 320 + Math.cos(a) * o.rad, y = 185 + Math.sin(a) * o.rad, r0 = o.rot + a;
          ctx.strokeStyle = '#6b300c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, o.R, r0, r0 + o.span); ctx.stroke();
          ctx.strokeStyle = 'rgba(214,130,60,.85)'; ctx.lineWidth = 1.4; ctx.stroke();
        }
        const sa = t * 0.8, hx = 320 + Math.cos(sa) * 92, hy = 185 + Math.sin(sa) * 92, dir = sa + 0.5;
        const ex = hx + Math.cos(dir) * 420, ey = hy + Math.sin(dir) * 420;
        for (const shadow of [true, false]) {
          ctx.save();
          if (shadow) ctx.translate(8, 10);
          const wood = shadow ? 'rgba(0,0,0,.35)' : linear(ctx, hx, hy, ex, ey, [[0, '#d7a86d'], [1, '#7d5428']]);
          ctx.strokeStyle = wood; ctx.lineWidth = 13;
          ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(ex, ey); ctx.stroke();
          ctx.fillStyle = wood; ctx.beginPath(); ctx.ellipse(hx, hy, 34, 22, dir, 0, TAU); ctx.fill();
          ctx.restore();
        }
        reset(ctx, vw0);
        grain(ctx, 0.1);
        vignette(ctx, 0.5);
        label(ctx, '● REC  VID_20261201_2314.mp4', 16, 14);
      },
    },

    slowmo: {
      init(r) {
        return {
          drops: scatter(r, 24, () => ({ vx: (r() - 0.5) * 2.4, vy: 1.4 + r() * 2.4, s: 1.6 + r() * 2.6 })),
          specks: scatter(r, 40, () => { const [x, y] = inDisk(r); return { x, y, r: 0.03 + r() * 0.06, a: 0.25, o: r() * TAU }; }),
        };
      },
      draw(ctx, vw, t, s) {
        const C = 6, ph = fract(t / C), HIT = 0.4, SY = 235, age = (ph - HIT) * C, v = V.red;
        ctx.fillStyle = vLinear(ctx, 0, SY, [[0, '#03060a'], [1, '#0e1c26']]); ctx.fillRect(-W, -H, W * 3, H + SY);
        ctx.fillStyle = radial(ctx, 320, SY, 0, 300, [[0, 'rgba(120,190,255,.14)'], [1, 'rgba(120,190,255,0)']]); ctx.fillRect(0, 0, W, SY);
        let lx = 320, ly, ry, rot;
        const rx = 17;
        if (ph < HIT) { const u = ph / HIT; ly = -30 + (SY + 26) * u * u; ry = 17 * (0.25 + 0.75 * Math.abs(Math.cos(u * 6))); rot = u * 2.2; }
        else { ly = SY + 80 * (1 - Math.exp(-age * 1.1)); lx = 320 + Math.sin(age) * 8; ry = 17 * (0.3 + 0.7 * Math.abs(Math.cos(age * 0.8))); rot = 2.2 + age * 0.4; }
        if (ph >= HIT) bigLentil(ctx, lx, ly, rx, ry, v, rot, -0.3, -0.4, s.specks);
        ctx.fillStyle = vLinear(ctx, SY, H, [[0, 'rgba(12,44,62,.78)'], [1, 'rgba(2,8,13,.95)']]); ctx.fillRect(-W, SY, W * 3, H);
        ctx.strokeStyle = 'rgba(170,215,245,.55)'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let x = -40; x <= W + 40; x += 4) {
          let d = 0;
          if (age > 0) {
            const dist = Math.abs(x - 320);
            for (let j = 0; j < 3; j++) {
              const R = (age - j * 0.3) * 150;
              if (R <= 0) continue;
              const z = (dist - R) / 14;
              d += Math.sin((dist - R) * 0.4) * 5 * Math.exp(-z * z) * Math.exp(-age * 0.8);
            }
          }
          if (x === -40) ctx.moveTo(x, SY + d); else ctx.lineTo(x, SY + d);
        }
        ctx.stroke();
        if (age > 0) {
          for (let j = 0; j < 3; j++) {
            const R = (age - j * 0.3) * 150;
            if (R <= 0) continue;
            ctx.strokeStyle = `rgba(170,215,245,${0.35 * Math.exp(-age * 0.7)})`;
            ctx.beginPath(); ctx.ellipse(320, SY, R, R * 0.12, 0, 0, TAU); ctx.stroke();
          }
          if (age < 1.3) {
            const h = Math.sin((age / 1.3) * Math.PI) * 42, cr = 18 + age * 34;
            ctx.fillStyle = 'rgba(150,205,240,.28)'; ctx.strokeStyle = 'rgba(210,240,255,.7)'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(320 - cr, SY);
            for (let i = 0; i <= 10; i++) {
              const x = 320 + Math.cos(Math.PI + (i / 10) * Math.PI) * cr, tip = h * (0.75 + 0.25 * Math.sin(i * 2.7));
              ctx.lineTo(x - 3, SY - tip * 0.55); ctx.lineTo(x, SY - tip); ctx.lineTo(x + 3, SY - tip * 0.55);
            }
            ctx.lineTo(320 + cr, SY); ctx.closePath(); ctx.fill(); ctx.stroke();
          }
          if (age > 0.7 && age < 2) {
            const hh = Math.sin(((age - 0.7) / 1.3) * Math.PI) * 75;
            ctx.fillStyle = vLinear(ctx, SY - hh, SY, [[0, 'rgba(220,245,255,.85)'], [1, 'rgba(120,180,220,.4)']]);
            rr(ctx, 316.5, SY - hh, 7, hh, 3.5); ctx.fill();
            ctx.fillStyle = 'rgba(220,245,255,.9)'; ctx.beginPath(); ctx.arc(320, SY - hh - 7, 4.5, 0, TAU); ctx.fill();
          }
          for (const d of s.drops) {
            const x = 320 + d.vx * age * 55, y = SY - (d.vy * 60 * age - 162 * age * age);
            if (y > SY || age > 3) continue;
            ctx.fillStyle = 'rgba(190,228,255,.85)'; ctx.beginPath(); ctx.arc(x, y, d.s, 0, TAU); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - d.s * 0.35, y - d.s * 0.35, d.s * 0.3, 0, TAU); ctx.fill();
          }
        }
        if (ph < HIT) bigLentil(ctx, lx, ly, rx, ry, v, rot, -0.3, -0.4, s.specks);
        label(ctx, `×0.01 · T+${(ph * C * 0.01).toFixed(3)} с`, 16, 330);
        vignette(ctx, 0.55);
      },
    },

    macro: {
      init(r) {
        const bg = canvasOf(96, 54), g = bg.getContext('2d'), bvw = { k: 96 / W, ox: 0, oy: 0 };
        g.fillStyle = '#1b2019'; g.fillRect(0, 0, 96, 54);
        const kinds = ['puy', 'green', 'brown'];
        for (let i = 0; i < 60; i++) put(g, bvw, sprite(kinds[i % 3], i % 3), r() * W, r() * H, 22 + r() * 40, r() * TAU, 0.7 + r() * 0.3);
        const colors = ['#22304a', '#18201a', '#5d6e55', '#2b3a2c'];
        const specks = scatter(r, 300, () => { const [x, y] = inDisk(r); return { x, y, r: 0.01 + r() * 0.045, a: 0.25 + r() * 0.45, o: r() * TAU, c: colors[(r() * 4) | 0] }; });
        return { bg, specks };
      },
      draw(ctx, vw, t, s) {
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(s.bg, -40 + Math.sin(t * 0.2) * 12, -24, W + 80, H + 48);
        ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(-W, -H, W * 3, H * 3);
        const z = 1 + 0.035 * Math.sin(t * 0.6), x = 350 + Math.sin(t * 0.2) * 10, y = 186 + Math.cos(t * 0.17) * 6;
        ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(x + 18, y + 24, 172 * z, 150 * z, 0.2, 0, TAU); ctx.fill();
        bigLentil(ctx, x, y, 176 * z, 152 * z, V.puy, 0.2, -0.35, -0.45, s.specks);
        const dx = x - 40 * z, dy = y - 30 * z, dr = 16 * z;
        ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(dx + 3, dy + 5, dr, dr * 0.8, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = radial(ctx, dx, dy, 0, dr, [[0, 'rgba(220,240,230,.10)'], [0.75, 'rgba(200,230,215,.22)'], [1, 'rgba(255,255,255,.5)']]);
        ctx.beginPath(); ctx.arc(dx, dy, dr, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.ellipse(dx - dr * 0.38, dy - dr * 0.42, dr * 0.28, dr * 0.16, -0.6, 0, TAU); ctx.fill();
        grain(ctx, 0.07);
        vignette(ctx, 0.6);
      },
    },

    tadka: {
      init(r) {
        const at = (rad) => { const [u, v] = inDisk(r); return [320 + u * rad, 182 + v * rad]; };
        return {
          blobs: scatter(r, 50, () => { const [x, y] = at(150); return { x, y, r: 8 + r() * 22, l: r() < 0.5 }; }),
          cumin: scatter(r, 60, () => { const [x, y] = at(140); return { x, y, rot: r() * TAU }; }),
          mustard: scatter(r, 80, () => { const [x, y] = at(140); return { x, y, ph: r() * 10, per: 1.5 + r() * 3 }; }),
          chilies: scatter(r, 5, () => { const [x, y] = at(100); return { x, y, rot: r() * TAU, len: 34 + r() * 16 }; }),
          leaves: scatter(r, 10, () => { const [x, y] = at(125); return { x, y, rot: r() * TAU, s: 14 + r() * 6 }; }),
          sizzle: scatter(r, 70, () => { const [x, y] = at(150); return { x, y, ph: r() * 5, per: 0.4 + r() * 0.8 }; }),
        };
      },
      draw(ctx, vw, t, s) {
        ctx.fillStyle = '#0a0806'; ctx.fillRect(-W, -H, W * 3, H * 3);
        ctx.fillStyle = radial(ctx, 300, 160, 140, 196, [[0, '#2b2b2d'], [0.6, '#55575c'], [1, '#121213']]);
        ctx.beginPath(); ctx.arc(320, 182, 194, 0, TAU); ctx.fill();
        ctx.fillStyle = radial(ctx, 300, 165, 10, 172, [[0, '#f6c04c'], [0.7, '#e0961f'], [1, '#a8620f']]);
        ctx.beginPath(); ctx.arc(320, 182, 174, 0, TAU); ctx.fill();
        ctx.save();
        ctx.beginPath(); ctx.arc(320, 182, 172, 0, TAU); ctx.clip();
        for (const b of s.blobs) { ctx.fillStyle = b.l ? 'rgba(255,232,150,.22)' : 'rgba(150,80,10,.14)'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill(); }
        ctx.globalCompositeOperation = 'lighter';
        const gx = 280 + Math.sin(t * 0.7) * 30, gy = 150 + Math.cos(t * 0.5) * 20;
        ctx.fillStyle = radial(ctx, gx, gy, 0, 120, [[0, 'rgba(255,220,120,.22)'], [1, 'rgba(255,220,120,0)']]); ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#5b3a18';
        for (const c of s.cumin) { ctx.beginPath(); ctx.ellipse(c.x, c.y, 3.2, 1.2, c.rot, 0, TAU); ctx.fill(); }
        for (const l of s.leaves) leaf(ctx, l.x, l.y, l.s, l.rot + Math.sin(t * 3 + l.x) * 0.03);
        for (const c of s.chilies) chili(ctx, c.x, c.y, c.len, c.rot);
        for (const m of s.mustard) {
          const cyc = fract((t + m.ph) / m.per), j = cyc < 0.14 ? Math.sin((cyc / 0.14) * Math.PI) : 0;
          if (j) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.arc(m.x + 2, m.y + 2, 2, 0, TAU); ctx.fill(); }
          const y = m.y - j * 16, R = 2.3 * (1 + j * 0.4);
          ctx.fillStyle = '#2b1a10'; ctx.beginPath(); ctx.arc(m.x, y, R, 0, TAU); ctx.fill();
          ctx.fillStyle = 'rgba(255,230,200,.5)'; ctx.beginPath(); ctx.arc(m.x - 0.7, y - 0.8, 0.7, 0, TAU); ctx.fill();
        }
        ctx.lineWidth = 0.9;
        for (const z of s.sizzle) {
          const life = fract((t + z.ph) / z.per);
          ctx.strokeStyle = `rgba(255,245,215,${(1 - life) * 0.7})`;
          ctx.beginPath(); ctx.arc(z.x, z.y, 1 + life * 3.2, 0, TAU); ctx.stroke();
        }
        ctx.restore();
        for (let i = 0; i < 4; i++) {
          const x = 260 + i * 45 + Math.sin(t * 0.6 + i) * 20, y = 130 - fract(t * 0.12 + i * 0.25) * 140;
          ctx.fillStyle = radial(ctx, x, y, 0, 70, [[0, 'rgba(230,230,230,.07)'], [1, 'rgba(230,230,230,0)']]);
          ctx.fillRect(x - 70, y - 70, 140, 140);
        }
        vignette(ctx, 0.55);
      },
    },

    plated: {
      init(r) {
        return {
          offs: scatter(r, 16, () => 0.88 + r() * 0.2),
          dal: scatter(r, 150, () => { const [u, v] = inDisk(r); return { x: -25 + u * 72, y: 20 + v * 68, r: 5 + r() * 1.6, rot: r() * TAU, sq: 0.8 + r() * 0.2, sp: (r() * 3) | 0 }; }),
          rice: scatter(r, 110, () => { const [u, v] = inDisk(r); return { x: 58 + u * 40, y: -52 + v * 34, r: 6 + r() * 1.2, rot: r() * TAU, sp: (r() * 3) | 0 }; }),
          herbs: scatter(r, 12, () => { const [u, v] = inDisk(r); return { x: -25 + u * 60, y: 20 + v * 55, s: 5 + r() * 3, rot: r() * TAU }; }),
          steam: scatter(r, 8, () => ({ x: (r() - 0.5) * 200, y: (r() - 0.5) * 120, ph: r(), s: 50 + r() * 60 })),
        };
      },
      draw(ctx, vw, t, s) {
        const rot = t * 0.06, cx = 300, cy = 185, c = Math.cos(rot), sn = Math.sin(rot);
        const P = (x, y) => [cx + x * c - y * sn, cy + x * sn + y * c];
        ctx.fillStyle = vLinear(ctx, 0, H, [[0, '#1d2023'], [1, '#0e0f11']]); ctx.fillRect(-W, -H, W * 3, H * 3);
        ctx.fillStyle = radial(ctx, 120, 40, 0, 420, [[0, 'rgba(255,190,120,.16)'], [1, 'rgba(255,190,120,0)']]); ctx.fillRect(0, 0, W, H);
        // cutlery
        ctx.fillStyle = linear(ctx, 500, 0, 530, 0, [[0, '#8d949b'], [0.5, '#eef1f3'], [1, '#7b8288']]);
        rr(ctx, 508, 90, 12, 230, 6); ctx.fill();
        ctx.beginPath(); ctx.ellipse(514, 78, 20, 32, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.arc(cx + 10, cy + 14, 168, 0, TAU); ctx.fill();
        ctx.fillStyle = radial(ctx, cx - 50, cy - 60, 20, 190, [[0, '#ffffff'], [1, '#c9cdd1']]);
        ctx.beginPath(); ctx.arc(cx, cy, 162, 0, TAU); ctx.fill();
        ctx.fillStyle = radial(ctx, cx + 30, cy + 30, 10, 130, [[0, '#f5f6f7'], [1, '#d6dadd']]);
        ctx.beginPath(); ctx.arc(cx, cy, 122, 0, TAU); ctx.fill();
        ctx.save();
        ctx.translate(cx, cy); ctx.rotate(rot);
        blobPath(ctx, -25, 20, 84, 80, s.offs);
        ctx.fillStyle = radial(ctx, -40, 0, 5, 95, [[0, '#c8682c'], [1, '#7a300f']]); ctx.fill();
        ctx.restore();
        for (const p of s.dal) { const [x, y] = P(p.x, p.y); put(ctx, vw, sprite('cooked', p.sp), x, y, p.r, p.rot + rot, p.sq); }
        for (const p of s.rice) { const [x, y] = P(p.x, p.y); put(ctx, vw, sprite('rice', p.sp), x, y, p.r, p.rot + rot, 1); }
        reset(ctx, vw);
        ctx.save();
        ctx.translate(cx, cy); ctx.rotate(rot);
        ctx.strokeStyle = 'rgba(255,246,228,.8)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath();
        for (let a = 0; a < 3 * Math.PI; a += 0.12) { const rad = 4 + a * 5; const x = -25 + Math.cos(a) * rad, y = 20 + Math.sin(a) * rad; if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
        ctx.stroke();
        for (const h of s.herbs) leaf(ctx, h.x, h.y, h.s, h.rot, '#3f8a2a');
        ctx.fillStyle = '#f7d54a';
        ctx.beginPath(); ctx.moveTo(70, 50); ctx.arc(70, 50, 30, 0.3, 0.3 + Math.PI); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#fff6c2'; ctx.lineWidth = 1.3;
        for (let i = 1; i < 4; i++) { const a = 0.3 + (i / 4) * Math.PI; ctx.beginPath(); ctx.moveTo(70, 50); ctx.lineTo(70 + Math.cos(a) * 26, 50 + Math.sin(a) * 26); ctx.stroke(); }
        ctx.restore();
        for (const st of s.steam) {
          const life = fract(t * 0.18 + st.ph), x = cx + st.x + Math.sin(t + st.ph * 6) * 10, y = cy + st.y - life * 80;
          ctx.fillStyle = radial(ctx, x, y, 0, st.s, [[0, `rgba(255,255,255,${0.09 * Math.sin(life * Math.PI)})`], [1, 'rgba(255,255,255,0)']]);
          ctx.fillRect(x - st.s, y - st.s, st.s * 2, st.s * 2);
        }
        vignette(ctx, 0.5);
      },
    },

    boom: {
      init(r) {
        return {
          parts: scatter(r, 240, () => ({ a: -Math.PI / 2 + (r() - 0.5) * 2.6, v: 160 + r() * 420, r: 4.5 + r() * 2.2, rot: r() * TAU, spin: (r() - 0.5) * 18, sp: (r() * 3) | 0, kind: r() < 0.75 ? 'cooked' : 'red', y0: (r() - 0.5) * 10, rest: 336 + r() * 18 })),
          smoke: scatter(r, 14, () => ({ a: -Math.PI / 2 + (r() - 0.5) * 2.2, v: 40 + r() * 90, s: 30 + r() * 50 })),
          puffs: scatter(r, 10, () => ({ ph: r(), dx: (r() - 0.5) * 20 })),
        };
      },
      draw(ctx, vw0, t, s) {
        const C = 7.5, tc = t % C, T0 = 3, pre = Math.min(tc, T0) / T0, after = Math.max(0, tc - T0) * 0.4, blown = tc >= T0;
        const amp = blown ? 9 * Math.exp(-(tc - T0) * 3) : pre * pre * pre * 3;
        const vw = zoomView(vw0, 1, 320, 180, Math.sin(t * 90) * amp, Math.cos(t * 77) * amp);
        reset(ctx, vw);
        ctx.fillStyle = vLinear(ctx, 0, H, [[0, '#1d1712'], [1, '#0b0806']]); ctx.fillRect(-W, -H, W * 3, H * 3);
        ctx.strokeStyle = 'rgba(255,255,255,.035)'; ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = -40; x <= W + 40; x += 40) { ctx.moveTo(x, -20); ctx.lineTo(x, 300); }
        for (let y = 0; y <= 300; y += 40) { ctx.moveTo(-40, y); ctx.lineTo(W + 40, y); }
        ctx.stroke();
        ctx.fillStyle = '#141414'; ctx.fillRect(-W, 300, W * 3, H);
        ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fillRect(-W, 300, W * 3, 2);
        for (let i = 0; i < 9; i++) {
          const x = 250 + i * 17.5, f = 0.7 + 0.3 * Math.sin(t * 13 + i * 2);
          ctx.fillStyle = radial(ctx, x, 322, 0, 12 * f, [[0, 'rgba(150,200,255,.9)'], [1, 'rgba(50,90,255,0)']]);
          ctx.beginPath(); ctx.arc(x, 322, 12 * f, 0, TAU); ctx.fill();
        }
        ctx.fillStyle = linear(ctx, 220, 0, 420, 0, [[0, '#2a2d31'], [0.35, '#b9bfc6'], [0.5, '#e8ecef'], [0.75, '#555a61'], [1, '#1d1f22']]);
        rr(ctx, 222, 218, 196, 96, 16); ctx.fill();
        ctx.fillStyle = '#1b1b1b'; rr(ctx, 180, 236, 46, 12, 6); ctx.fill(); rr(ctx, 414, 236, 46, 12, 6); ctx.fill();
        if (!blown) {
          const jig = Math.pow(pre, 4) * 4 * Math.abs(Math.sin(t * 40));
          ctx.fillStyle = linear(ctx, 220, 0, 420, 0, [[0, '#3a3e43'], [0.45, '#dfe3e7'], [1, '#2a2d31']]);
          ctx.beginPath(); ctx.ellipse(320, 218 - jig, 104, 20, 0, Math.PI, TAU); ctx.fill();
          ctx.fillStyle = '#1b1b1b'; rr(ctx, 308, 186 - jig, 24, 16, 4); ctx.fill();
          for (const p of s.puffs) {
            const life = fract(t * 1.5 + p.ph);
            ctx.fillStyle = `rgba(240,240,240,${(1 - life) * 0.35 * pre})`;
            ctx.beginPath(); ctx.arc(320 + p.dx * life, 180 - life * 90 * (0.5 + pre), 6 + life * 24 * pre, 0, TAU); ctx.fill();
          }
        } else {
          ctx.fillStyle = '#0d0b0a'; ctx.beginPath(); ctx.ellipse(320, 218, 96, 16, 0, 0, TAU); ctx.fill();
          const ly = 200 - after * 800, lr = after * 9;
          if (ly > -80) {
            ctx.save(); ctx.translate(320 + after * 120, ly); ctx.rotate(lr);
            ctx.fillStyle = linear(ctx, -104, 0, 104, 0, [[0, '#3a3e43'], [0.45, '#dfe3e7'], [1, '#2a2d31']]);
            ctx.beginPath(); ctx.ellipse(0, 0, 104, 20, 0, 0, TAU); ctx.fill();
            ctx.restore();
          }
          for (const p of s.smoke) {
            const x = 320 + Math.cos(p.a) * p.v * after, y = 210 + Math.sin(p.a) * p.v * after, R = p.s * (0.4 + after * 1.5);
            ctx.fillStyle = radial(ctx, x, y, 0, R, [[0, `rgba(200,200,200,${0.28 * Math.exp(-after * 0.8)})`], [1, 'rgba(200,200,200,0)']]);
            ctx.fillRect(x - R, y - R, R * 2, R * 2);
          }
          for (const p of s.parts) {
            let x = 320 + Math.cos(p.a) * p.v * after, y = 218 + p.y0 + Math.sin(p.a) * p.v * after + 250 * after * after;
            let rot = p.rot + p.spin * after, sq = 0.4 + 0.6 * Math.abs(Math.sin(rot));
            if (y > p.rest && after > 0.3) { y = p.rest; rot = p.rot; sq = 0.5; }
            if (x < -40 || x > W + 40 || y < -40) continue;
            put(ctx, vw, sprite(p.kind, p.sp), x, y, p.r, rot, sq);
          }
          reset(ctx, vw);
          const R = after * 900;
          ctx.strokeStyle = `rgba(255,220,180,${0.5 * Math.exp(-after * 4)})`; ctx.lineWidth = 6;
          ctx.beginPath(); ctx.ellipse(320, 218, R, R * 0.5, 0, 0, TAU); ctx.stroke();
          const fl = Math.exp(-(tc - T0) * 5);
          ctx.fillStyle = `rgba(255,244,225,${fl})`; ctx.fillRect(-W, -H, W * 3, H * 3);
          if (tc - T0 < 1.3) {
            const pop = 1 + 0.4 * Math.exp(-(tc - T0) * 8);
            ctx.save();
            ctx.translate(320, 100); ctx.rotate(-0.1); ctx.scale(pop, pop);
            ctx.font = '900 64px Inter, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.lineWidth = 10; ctx.strokeStyle = '#141414'; ctx.strokeText('БА-БАХ!', 0, 0);
            ctx.fillStyle = '#f79521'; ctx.fillText('БА-БАХ!', 0, 0);
            ctx.restore();
          }
        }
        reset(ctx, vw0);
        vignette(ctx, 0.55);
      },
    },

    mash: {
      init(r) {
        const holes = [];
        for (let i = -3; i <= 3; i++) for (let j = -1; j <= 1; j++) holes.push([i * 22 + (j % 2 ? 11 : 0), j * 7]);
        return {
          lentils: scatter(r, 170, () => { const [u, v] = inDisk(r); return { x: 320 + u * 180, y: 238 + v * 44, r: 5.2 + r() * 1.5, rot: r() * TAU, sq: 0.45 + r() * 0.2, sp: (r() * 3) | 0 }; }).sort((a, b) => a.y - b.y),
          splats: scatter(r, 16, () => ({ a: Math.PI + r() * Math.PI, v: 60 + r() * 120, s: 2 + r() * 3.5, side: r() < 0.5 ? -1 : 1 })),
          holes,
        };
      },
      draw(ctx, vw, t, s) {
        const P = 1.8, u = fract(t / P);
        const d = u < 0.3 ? smooth(u / 0.3) : u < 0.5 ? 1 : 1 - smooth((u - 0.5) / 0.5);
        const m = clamp(fract(t / 20) * 1.25), plateY = lerp(150, 230, d);
        ctx.fillStyle = vLinear(ctx, 0, H, [[0, '#24180f'], [1, '#0d0907']]); ctx.fillRect(-W, -H, W * 3, H * 3);
        ctx.fillStyle = vLinear(ctx, 300, H, [[0, '#3a2414'], [1, '#1b0f07']]); ctx.fillRect(-W, 300, W * 3, H);
        ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.ellipse(324, 345, 170, 14, 0, 0, TAU); ctx.fill();
        bowl3q(ctx, 320, 236, 220, 58, 110, linear(ctx, 100, 0, 540, 0, [[0, '#8b857a'], [0.35, '#efe9de'], [0.6, '#c9c2b5'], [1, '#6f695f']]), '#f3eee4');
        ctx.fillStyle = radial(ctx, 300, 230, 10, 200, [[0, '#c76d35'], [1, '#7a3816']]);
        ctx.beginPath(); ctx.ellipse(320, 238, 202, 50, 0, 0, TAU); ctx.fill();
        ctx.save();
        ctx.beginPath(); ctx.ellipse(320, 238, 202, 50, 0, 0, TAU); ctx.clip();
        ctx.globalAlpha = 1 - m * 0.85;
        for (const p of s.lentils) put(ctx, vw, sprite('cooked', p.sp), p.x, p.y, p.r * (1 + m * 0.3), p.rot, p.sq * (1 - 0.5 * m));
        reset(ctx, vw);
        ctx.globalAlpha = m * 0.7;
        ctx.strokeStyle = 'rgba(240,170,110,.6)'; ctx.lineWidth = 2;
        for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(320 + Math.sin(i * 2.1) * 30, 238, 40 + i * 18, 10 + i * 4.5, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); }
        ctx.globalAlpha = 1;
        ctx.fillStyle = `rgba(0,0,0,${0.15 + 0.3 * d})`;
        ctx.beginPath(); ctx.ellipse(320, 240, 95 * (0.75 + 0.25 * d), 25, 0, 0, TAU); ctx.fill();
        ctx.restore();
        ctx.fillStyle = linear(ctx, 312, 0, 328, 0, [[0, '#6f757c'], [0.5, '#e3e7eb'], [1, '#5c6168']]);
        ctx.fillRect(313, -H, 14, plateY + H);
        ctx.fillStyle = linear(ctx, 228, 0, 412, 0, [[0, '#7a7f85'], [0.4, '#eef1f4'], [1, '#62676d']]);
        ctx.beginPath(); ctx.ellipse(320, plateY, 92, 24, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#2b2f33';
        for (const [hx, hy] of s.holes) { ctx.beginPath(); ctx.ellipse(320 + hx, plateY + hy, 5, 2.2, 0, 0, TAU); ctx.fill(); }
        if (d > 0.75) {
          const e = (d - 0.75) / 0.25;
          for (const [hx, hy] of s.holes) {
            ctx.fillStyle = '#b35a27'; rr(ctx, 320 + hx - 3.5, plateY + hy - 11 * e, 7, 11 * e + 1, 3.5); ctx.fill();
            ctx.fillStyle = 'rgba(255,200,150,.5)'; ctx.fillRect(320 + hx - 2, plateY + hy - 11 * e + 1, 1.4, 11 * e - 2);
          }
        }
        if (u > 0.28 && u < 0.75) {
          const age = (u - 0.28) * P;
          for (const p of s.splats) {
            const x = 320 + p.side * 92 + Math.cos(p.a) * p.v * age * 0.6 * p.side, y = 236 + Math.sin(p.a) * p.v * age + 260 * age * age;
            ctx.fillStyle = `rgba(181,96,44,${1 - age / 0.85})`;
            ctx.beginPath(); ctx.arc(x, y, p.s, 0, TAU); ctx.fill();
          }
        }
        vignette(ctx, 0.5);
      },
    },

    chef: {
      init(r) {
        return {
          bowl: scatter(r, 150, () => { const [u, v] = inDisk(r); return { x: 410 + u * 126, y: 263 + v * 30, r: 5.2 + r() * 1.4, rot: r() * TAU, sq: 0.5 + r() * 0.25, sp: (r() * 3) | 0, at: r() }; }).sort((a, b) => a.y - b.y),
          scoop: scatter(r, 8, () => ({ x: (r() - 0.5) * 26, y: (r() - 0.5) * 8, rot: r() * TAU, sp: (r() * 3) | 0 })),
        };
      },
      draw(ctx, vw, t, s) {
        const C = 3.2, u = fract(t / C), eaten = fract(t / 26);
        ctx.fillStyle = '#140e0a'; ctx.fillRect(-W, -H, W * 3, H * 3);
        // kitchen doorway in the back
        ctx.fillStyle = vLinear(ctx, 40, 290, [[0, '#ffd690'], [1, '#d07a2c']]); ctx.fillRect(60, 40, 150, 250);
        ctx.fillStyle = 'rgba(80,40,10,.55)';
        for (const [x, rad] of [[95, 14], [135, 18], [175, 12]]) {
          ctx.fillRect(x - 1, 40, 2, 30);
          ctx.beginPath(); ctx.arc(x, 70 + rad, rad, 0, TAU); ctx.fill();
        }
        // the chef, peeking
        const spoonOut = u > 0.45 && u < 0.85, lean = (0.5 + 0.5 * Math.sin(t * 0.5)) * 8 + (spoonOut ? 8 : 0);
        const bx = 164 + lean, by = 0;
        ctx.fillStyle = '#0c0b0b';
        rr(ctx, bx - 46, 150 + by, 92, 160, 30); ctx.fill();
        ctx.beginPath(); ctx.arc(bx, 124 + by, 25, 0, TAU); ctx.fill();
        ctx.fillStyle = '#f3efe6';
        rr(ctx, bx - 22, 88 + by, 44, 16, 3); ctx.fill();
        for (const [ox, oy, rad] of [[-12, 82, 15], [2, 72, 18], [15, 82, 15]]) { ctx.beginPath(); ctx.arc(bx + ox, oy + by, rad, 0, TAU); ctx.fill(); }
        const sx = u < 0.3 ? lerp(320, 420, smooth(u / 0.3)) : u < 0.45 ? 420 : lerp(420, 320, smooth((u - 0.45) / 0.35));
        const look = clamp((sx - bx) / 300, -1, 1);
        for (const ex of [-8, 8]) {
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(bx + ex, 122 + by, 4.5, 3.2, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(bx + ex + look * 2.5, 123 + by, 1.8, 0, TAU); ctx.fill();
        }
        if (eaten > 0.45) {
          const ty = fract(t * 0.6) * 26;
          ctx.fillStyle = `rgba(140,200,255,${1 - ty / 26})`;
          ctx.beginPath(); ctx.ellipse(bx - 9, 130 + by + ty, 2, 3, 0, 0, TAU); ctx.fill();
        }
        // wall and jamb hide half of him
        ctx.fillStyle = vLinear(ctx, 0, 300, [[0, '#2a1d15'], [1, '#1a120d']]); ctx.fillRect(214, -H, W * 2, 300 + H);
        ctx.fillStyle = '#3b2a1e'; ctx.fillRect(206, 30, 12, 270); ctx.fillRect(48, 30, 170, 12); ctx.fillRect(48, 30, 12, 270);
        ctx.fillStyle = '#0f0a07'; ctx.fillRect(-W, 30, W + 48, 270);
        // table
        ctx.fillStyle = vLinear(ctx, 292, H, [[0, '#4a2c18'], [1, '#22140a']]); ctx.fillRect(-W, 292, W * 3, H);
        ctx.fillStyle = 'rgba(255,200,150,.12)'; ctx.fillRect(-W, 292, W * 3, 2);
        ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.ellipse(414, 336, 120, 12, 0, 0, TAU); ctx.fill();
        bowl3q(ctx, 410, 262, 140, 36, 74, linear(ctx, 270, 0, 550, 0, [[0, '#8f8a80'], [0.4, '#f4efe6'], [1, '#77716a']]), '#f2ede4');
        ctx.fillStyle = radial(ctx, 390, 258, 5, 130, [[0, '#c4672f'], [1, '#7c3514']]);
        ctx.beginPath(); ctx.ellipse(410, 264, 128, 30, 0, 0, TAU); ctx.fill();
        ctx.save();
        ctx.beginPath(); ctx.ellipse(410, 264, 128, 30, 0, 0, TAU); ctx.clip();
        for (const p of s.bowl) if (p.at > eaten * 0.95) put(ctx, vw, sprite('cooked', p.sp), p.x, p.y, p.r, p.rot, p.sq);
        reset(ctx, vw);
        ctx.restore();
        // the spoon of whoever is eating (the viewer)
        let sxp, syp, sc;
        if (u < 0.3) { const k = smooth(u / 0.3); sxp = lerp(320, 420, k); syp = lerp(430, 258, k); sc = lerp(2.2, 1, k); }
        else if (u < 0.45) { sxp = 420; syp = 258 + Math.sin(((u - 0.3) / 0.15) * Math.PI) * 6; sc = 1; }
        else if (u < 0.85) { const k = smooth((u - 0.45) / 0.4); sxp = lerp(420, 320, k); syp = lerp(258, 440, k); sc = lerp(1, 2.4, k); }
        if (sxp !== undefined) {
          ctx.save();
          ctx.translate(sxp, syp); ctx.scale(sc, sc);
          ctx.strokeStyle = linear(ctx, 0, 0, -60, 220, [[0, '#e9edf0'], [1, '#7d848b']]); ctx.lineWidth = 7; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(-10, 10); ctx.lineTo(-70, 230); ctx.stroke();
          ctx.fillStyle = radial(ctx, -6, -4, 2, 30, [[0, '#ffffff'], [1, '#8a9198']]);
          ctx.beginPath(); ctx.ellipse(0, 0, 24, 12, -0.25, 0, TAU); ctx.fill();
          ctx.restore();
          if (u > 0.4) {
            for (const q of s.scoop) put(ctx, vw, sprite('cooked', q.sp), sxp + q.x * sc * 0.7, syp - 3 * sc + q.y * sc * 0.6, 5.2 * sc, q.rot, 0.6);
            reset(ctx, vw);
          }
        }
        vignette(ctx, 0.55);
      },
    },

    pov: {
      init(r) {
        return {
          items: scatter(r, 330, () => { const [u, v] = inDisk(r); return { x: 330 + u * 150, y: 190 + v * 150, r: 5 + r() * 1.6, rot: r() * TAU, sq: 0.8 + r() * 0.2, sp: (r() * 3) | 0 }; }),
          herbs: scatter(r, 18, () => { const [u, v] = inDisk(r); return { x: 330 + u * 130, y: 190 + v * 130, s: 5 + r() * 3, rot: r() * TAU }; }),
        };
      },
      draw(ctx, vw, t, s) {
        const C = 6, u = fract(t / C), z = 1 + 2.6 * smooth(clamp(u / 0.85));
        const zv = zoomView(vw, z, 330, 190, Math.sin(t * 2.1) * 4, Math.cos(t * 1.7) * 3);
        ctx.fillStyle = '#0c0a08'; ctx.fillRect(-W, -H, W * 3, H * 3);
        reset(ctx, zv);
        ctx.fillStyle = radial(ctx, 310, 170, 120, 175, [[0, '#2d4a63'], [1, '#132332']]);
        ctx.beginPath(); ctx.arc(330, 190, 172, 0, TAU); ctx.fill();
        ctx.fillStyle = radial(ctx, 320, 180, 10, 156, [[0, '#a8521f'], [1, '#5e2a0e']]);
        ctx.beginPath(); ctx.arc(330, 190, 156, 0, TAU); ctx.fill();
        for (const p of s.items) put(ctx, zv, sprite('cooked', p.sp), p.x, p.y, p.r, p.rot, p.sq);
        reset(ctx, zv);
        for (const h of s.herbs) leaf(ctx, h.x, h.y, h.s, h.rot, '#3f8a2a');
        reset(ctx, vw);
        const sb = Math.sin(t * 2.1) * -3;
        ctx.fillStyle = linear(ctx, 170, 0, 470, 0, [[0, '#7d848b'], [0.4, '#f2f4f6'], [0.6, '#c9ced3'], [1, '#6a7178']]);
        ctx.beginPath(); ctx.ellipse(320 + sb, 420, 160, 92, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(200,100,40,.25)'; ctx.beginPath(); ctx.ellipse(300 + sb, 345, 70, 12, 0, 0, TAU); ctx.fill();
        let fade = 0;
        if (u > 0.85) fade = (u - 0.85) / 0.15; else if (u < 0.08) fade = 1 - u / 0.08;
        if (fade > 0) { ctx.fillStyle = `rgba(0,0,0,${fade})`; ctx.fillRect(-W, -H, W * 3, H * 3); }
        vignette(ctx, 0.6);
      },
    },

    soak: {
      init(r) {
        return {
          pile: scatter(r, 85, () => ({ x: 262 + r() * 116, y: 282 + Math.pow(r(), 0.7) * 36, r: 5.4 + r() * 1.4, rot: r() * TAU, sq: 0.55 + r() * 0.4, sp: (r() * 3) | 0, kind: r() < 0.7 ? 'green' : 'brown' })).sort((a, b) => a.y - b.y),
          bubbles: scatter(r, 22, () => ({ x: 268 + r() * 104, ph: r() * 6, per: 2.4 + r() * 3.5, w: r() * TAU })),
          bokeh: scatter(r, 9, () => ({ x: r() * W, y: 20 + r() * 180, r: 20 + r() * 40 })),
        };
      },
      draw(ctx, vw, t, s) {
        ctx.fillStyle = vLinear(ctx, 0, H, [[0, '#3b342d'], [1, '#141210']]); ctx.fillRect(-W, -H, W * 3, H * 3);
        for (const b of s.bokeh) {
          ctx.fillStyle = radial(ctx, b.x, b.y, 0, b.r, [[0, 'rgba(255,200,130,.14)'], [1, 'rgba(255,200,130,0)']]);
          ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill();
        }
        ctx.fillStyle = '#231e19'; ctx.fillRect(-W, 322, W * 3, H);
        ctx.fillStyle = 'rgba(255,220,180,.1)'; ctx.fillRect(-W, 322, W * 3, 1.5);
        ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(330, 326, 92, 8, 0, 0, TAU); ctx.fill();
        const top = 118 + Math.sin(t * 1.2) * 1.5;
        ctx.fillStyle = 'rgba(190,225,245,.05)'; rr(ctx, 252, 56, 136, 270, 10); ctx.fill();
        ctx.fillStyle = vLinear(ctx, top, 322, [[0, 'rgba(130,180,210,.2)'], [1, 'rgba(70,110,140,.38)']]); ctx.fillRect(254, top, 132, 322 - top);
        const sw = 1 + 0.12 * (0.5 - 0.5 * Math.cos(t * 0.15));
        ctx.save();
        rr(ctx, 254, 56, 132, 266, 9); ctx.clip();
        for (const p of s.pile) put(ctx, vw, sprite(p.kind, p.sp), p.x, p.y - (sw - 1) * 20, p.r * sw, p.rot, p.sq);
        reset(ctx, vw);
        ctx.fillStyle = 'rgba(90,140,170,.16)'; ctx.fillRect(254, top, 132, 322 - top);
        ctx.lineWidth = 1;
        for (const b of s.bubbles) {
          const life = fract((t + b.ph) / b.per), y = 300 - life * (300 - top), x = b.x + Math.sin(life * 12 + b.w) * 3;
          ctx.strokeStyle = `rgba(235,248,255,${0.75 - life * 0.3})`;
          ctx.beginPath(); ctx.arc(x, y, 1.4 + life * 2.2, 0, TAU); ctx.stroke();
        }
        ctx.restore();
        ctx.fillStyle = 'rgba(170,215,240,.16)'; ctx.strokeStyle = 'rgba(230,245,255,.5)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(320, top, 66, 6, 0, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.38)'; ctx.lineWidth = 2.5; rr(ctx, 252, 56, 136, 270, 10); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(264, 70, 7, 240); ctx.fillRect(276, 70, 2.5, 240);
        grain(ctx, 0.12);
        vignette(ctx, 0.55);
        label(ctx, 'webcam_kitchen_02 · 720p', 16, 14);
      },
    },

    conveyor: {
      init(r) {
        return { items: scatter(r, 130, () => ({ u: r(), v: r(), r: 5.6 + r() * 1.4, rot: r() * TAU, sq: 0.8 + r() * 0.2, sp: (r() * 3) | 0, bad: r() < 0.06 })) };
      },
      draw(ctx, vw, t, s) {
        const SPD = 55, NZ = 440;
        ctx.fillStyle = vLinear(ctx, 0, H, [[0, '#15191d'], [1, '#0a0c0e']]); ctx.fillRect(-W, -H, W * 3, H * 3);
        ctx.fillStyle = '#23272b'; ctx.fillRect(-W, 118, W * 3, 164);
        ctx.strokeStyle = 'rgba(255,255,255,.05)'; ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 18; i++) { const x = fract(i / 18 + (t * SPD) / 720) * 720 - 40; ctx.moveTo(x, 122); ctx.lineTo(x, 278); }
        ctx.stroke();
        for (const y of [106, 280]) {
          ctx.fillStyle = vLinear(ctx, y, y + 16, [[0, '#a4abb3'], [1, '#3d4247']]); ctx.fillRect(-W, y, W * 3, 16);
          ctx.fillStyle = '#2a2e32';
          for (let x = 16; x < W; x += 64) { ctx.beginPath(); ctx.arc(x, y + 8, 2.5, 0, TAU); ctx.fill(); }
        }
        let jet = false;
        for (const it of s.items) {
          const x = fract(it.u + (t * SPD) / 700) * 700 - 30;
          let y = 134 + it.v * 132;
          if (it.bad && x > NZ) { const d = x - NZ; y -= d * 1.6; if (d < 60) jet = true; if (y < 60) continue; }
          put(ctx, vw, sprite(it.bad ? 'beluga' : 'brown', it.sp), x, y, it.r, it.rot + x * 0.01, it.sq);
        }
        reset(ctx, vw);
        const fl = 0.6 + 0.4 * Math.sin(t * 40);
        ctx.fillStyle = `rgba(255,40,40,${0.18 * fl})`; ctx.fillRect(236, 118, 14, 164);
        ctx.fillStyle = `rgba(255,90,90,${0.8 * fl})`; ctx.fillRect(242, 118, 2, 164);
        ctx.fillStyle = '#5b6168'; ctx.fillRect(NZ - 10, 70, 20, 40);
        ctx.fillStyle = '#3a3e43'; ctx.fillRect(NZ - 16, 62, 32, 12);
        if (jet) {
          for (let i = 0; i < 6; i++) {
            const a = fract(t * 3 + i / 6);
            ctx.fillStyle = `rgba(230,235,240,${(1 - a) * 0.3})`;
            ctx.beginPath(); ctx.arc(NZ + a * 30, 112 - a * 30, 6 + a * 14, 0, TAU); ctx.fill();
          }
        }
        label(ctx, jet ? 'КАСТИНГ: НЕ ПРОШЛА ✕' : 'КАСТИНГ: ПРОШЛА ✓', NZ + 22, 76, { color: jet ? '#ff5a4f' : '#5be38a' });
        label(ctx, 'CAM 07 · САСКАЧЕВАН · ЛИНИЯ 3', 16, 14);
        label(ctx, 'ОТОБРАНО: ' + Math.floor(1284000 + t * 41).toLocaleString('ru-RU'), W - 16, 14, { align: 'right' });
        grain(ctx, 0.08);
        vignette(ctx, 0.5);
      },
    },

    nightcam: {
      init(r) {
        return {
          jar: scatter(r, 210, () => ({ x: 258 + r() * 124, y: 150 + r() * 148, r: 5.5 + r() * 1.3, rot: r() * TAU, sq: 0.6 + r() * 0.4, sp: (r() * 3) | 0 })).sort((a, b) => a.y - b.y),
          scoop: scatter(r, 7, () => ({ x: (r() - 0.5) * 30, y: (r() - 0.5) * 12, rot: r() * TAU, sp: (r() * 3) | 0 })),
        };
      },
      draw(ctx, vw, t, s) {
        const cc = t % 12;
        ctx.fillStyle = vLinear(ctx, 0, H, [[0, '#3a3a3a'], [1, '#1d1d1d']]); ctx.fillRect(-W, -H, W * 3, H * 3);
        ctx.fillStyle = '#4a4a4a'; ctx.fillRect(140, 168, 78, 132);
        ctx.fillStyle = '#6a6a6a'; ctx.fillRect(150, 200, 58, 40);
        ctx.fillStyle = '#555'; ctx.fillRect(440, 222, 66, 78);
        ctx.fillStyle = '#777'; ctx.beginPath(); ctx.ellipse(473, 222, 33, 6, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = vLinear(ctx, 300, 320, [[0, '#7a7a7a'], [1, '#3a3a3a']]); ctx.fillRect(-W, 300, W * 3, 18);
        ctx.save();
        rr(ctx, 252, 122, 136, 178, 14); ctx.clip();
        ctx.fillStyle = 'rgba(255,255,255,.04)'; ctx.fillRect(252, 122, 136, 178);
        for (const p of s.jar) put(ctx, vw, sprite('brown', p.sp), p.x, p.y, p.r, p.rot, p.sq);
        reset(ctx, vw);
        ctx.restore();
        const vis = smooth(clamp((cc - 4.4) / 1.2)) * (1 - smooth(clamp((cc - 7.4) / 1.2)));
        const dip = Math.sin(clamp((cc - 5.6) / 1.8) * Math.PI);
        if (vis > 0.001) {
          const hx = lerp(720, 330, vis), hy = 70 + dip * 95;
          ctx.strokeStyle = '#8c8c8c'; ctx.lineWidth = 9; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(hx + 20, hy - 6); ctx.lineTo(hx + 320, hy - 140); ctx.stroke();
          ctx.fillStyle = '#9a9a9a'; ctx.beginPath(); ctx.ellipse(hx, hy, 26, 13, -0.35, 0, TAU); ctx.fill();
          if (cc > 6.5) {
            for (const q of s.scoop) put(ctx, vw, sprite('brown', q.sp), hx + q.x * 0.7, hy - 4 + q.y * 0.6, 5.5, q.rot, 0.6);
            reset(ctx, vw);
          }
        }
        const lift = smooth(clamp((cc - 3) / 1.2)) * (1 - smooth(clamp((cc - 9) / 1.2)));
        ctx.save();
        ctx.translate(320 + lift * 70, 112 - lift * 34); ctx.rotate(lift * 0.6);
        ctx.fillStyle = '#6e6e6e'; rr(ctx, -66, -12, 132, 22, 5); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(-60, -9, 120, 3);
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 2.5; rr(ctx, 252, 122, 136, 178, 14); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(264, 136, 6, 150);
        ctx.save();
        ctx.globalCompositeOperation = 'color'; ctx.fillStyle = '#3cff64'; ctx.fillRect(-W, -H, W * 3, H * 3);
        ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = 'rgba(20,70,30,.35)'; ctx.fillRect(-W, -H, W * 3, H * 3);
        ctx.restore();
        ctx.fillStyle = 'rgba(0,0,0,.18)';
        for (let y = 0; y < H; y += 3) ctx.fillRect(-W, y, W * 3, 1);
        grain(ctx, 0.22);
        vignette(ctx, 0.85);
        if (fract(t) < 0.55) { ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(W - 70, 22, 6, 0, TAU); ctx.fill(); }
        label(ctx, 'REC', W - 56, 15, { color: '#fff' });
        label(ctx, 'CAM 02 · КЛАДОВКА · IR', 16, 15);
        const sec = 3 * 3600 + 14 * 60 + Math.floor(t);
        const p2 = (n) => String(n).padStart(2, '0');
        label(ctx, `01.12.2026  ${p2(Math.floor(sec / 3600) % 24)}:${p2(Math.floor(sec / 60) % 60)}:${p2(sec % 60)}`, W - 16, 330, { align: 'right' });
      },
    },

    compilation: {
      init() {
        const list = [['boom', 2.6], ['boil', 1], ['split', 0.6], ['slowmo', 2.1], ['chef', 1.2], ['mash', 0.2], ['beluga', 1], ['plated', 1]];
        return { list, states: list.map(([n]) => SCENES[n].init(mulberry32(hash('comp-' + n)), {})) };
      },
      draw(ctx, vw, t, s, o, env) {
        const SEG = 2.4, i = Math.floor(t / SEG) % s.list.length, lt = t % SEG, [name, off] = s.list[i];
        ctx.save();
        SCENES[name].draw(ctx, vw, lt + off, s.states[i], {}, env);
        ctx.restore();
        reset(ctx, vw);
        const f = Math.exp(-lt * 9);
        if (f > 0.01) { ctx.fillStyle = `rgba(255,255,255,${f * 0.8})`; ctx.fillRect(-W, -H, W * 3, H * 3); }
        tag(ctx, `ЛУЧШЕЕ ЗА НЕДЕЛЮ · ${i + 1}/${s.list.length}`, 16, 16, 'left', 'rgba(247,149,33,.92)', '#141414');
      },
    },
  };

  /* ---------- public API ---------- */
  function create(name, opts = {}, seed = name) {
    const sc = SCENES[name];
    if (!sc) throw new Error(`Unknown scene: ${name}`);
    const state = sc.init(mulberry32(hash(seed)), opts);
    let failed = false;
    return {
      name,
      draw(canvas, t, env) {
        const cw = canvas.width, ch = canvas.height;
        if (!cw || !ch || failed) return;
        const ctx = canvas.getContext('2d');
        const k = Math.max(cw / W, ch / H), vw = { k, ox: (cw - W * k) / 2, oy: (ch - H * k) / 2 };
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        reset(ctx, vw);
        try { sc.draw(ctx, vw, t, state, opts, env || {}); }
        catch (err) { failed = true; console.error(`scene ${name}:`, err); }
        ctx.restore();
      },
    };
  }

  window.LentilFootage = { create, scenes: Object.keys(SCENES) };
})();
