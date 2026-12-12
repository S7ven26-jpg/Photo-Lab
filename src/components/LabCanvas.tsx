import { useEffect, useRef } from 'react';
import { LAB_SCENES, type LabScene, type RGB } from '../data/labScenes';
import type { SimParams, SimResult } from '../engine/simulate';

/**
 * Render de la escena simulada. Se dibuja en RGB lineal con 2 pasos de margen (÷4)
 * para conservar altas luces, y luego un pase por píxel aplica exposición, balance de
 * blancos, ruido de disparo y curva sRGB. El histograma se calcula de los píxeles finales.
 */
const W = 720;
const H = 450;
const HEADROOM = 4;

// sRGB <-> lineal
const S2L = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  S2L[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}
const L2S_N = 4096;
const L2S = new Uint8ClampedArray(L2S_N + 1);
for (let i = 0; i <= L2S_N; i++) {
  const l = i / L2S_N;
  const c = l <= 0.0031308 ? l * 12.92 : 1.055 * Math.pow(l, 1 / 2.4) - 0.055;
  L2S[i] = Math.round(c * 255);
}
function lin2s(l: number) {
  if (l <= 0) return 0;
  if (l >= 1) return 255;
  return L2S[(l * L2S_N) | 0];
}
function css(lin: RGB, k = 1): string {
  const f = (v: number) => {
    const l = Math.min(1, (v * k) / HEADROOM);
    const c = l <= 0.0031308 ? l * 12.92 : 1.055 * Math.pow(l, 1 / 2.4) - 0.055;
    return Math.round(c * 255);
  };
  return `rgb(${f(lin[0])},${f(lin[1])},${f(lin[2])})`;
}

// Ruido gaussiano fijo (patrón estable entre renders)
let NOISE: Float32Array | null = null;
function noiseTable() {
  if (NOISE) return NOISE;
  NOISE = new Float32Array(W * H);
  let seed = 1234567;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let i = 0; i < NOISE.length; i += 2) {
    const u = Math.max(1e-6, rnd());
    const v = rnd();
    const m = Math.sqrt(-2 * Math.log(u));
    NOISE[i] = m * Math.cos(2 * Math.PI * v);
    if (i + 1 < NOISE.length) NOISE[i + 1] = m * Math.sin(2 * Math.PI * v);
  }
  return NOISE;
}

function mk(w = W, h = H) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

const supportsFilter = (() => {
  try {
    const c = document.createElement('canvas').getContext('2d');
    return !!c && 'filter' in c && (c.filter = 'blur(1px)', c.filter === 'blur(1px)');
  } catch {
    return false;
  }
})();

// ---------- Fondos ----------
function palm(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, col: string, lean = 1) {
  ctx.strokeStyle = col;
  ctx.lineCap = 'round';
  ctx.lineWidth = h * 0.04;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + h * 0.04 * lean, y - h / 2, x + h * 0.12 * lean, y - h);
  ctx.stroke();
  const tx = x + h * 0.12 * lean;
  const ty = y - h;
  ctx.lineWidth = h * 0.03;
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI + (i / 6) * Math.PI;
    const ex = tx + Math.cos(a) * h * 0.38;
    const ey = ty + Math.sin(a) * h * 0.1 + h * 0.16;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo((tx + ex) / 2, ty - h * 0.1, ex, ey);
    ctx.stroke();
  }
}

function drawBackground(ctx: CanvasRenderingContext2D, sc: LabScene) {
  const p = sc.palette;
  const hz = H * 0.58;
  if (sc.id === 'beach') {
    const g = ctx.createLinearGradient(0, 0, 0, hz);
    g.addColorStop(0, css(p.skyTop));
    g.addColorStop(1, css(p.skyLow));
    ctx.fillStyle = g;
    ctx.fillRect(-W, -H, W * 3, hz + H);
    ctx.fillStyle = css(p.cloud);
    for (const [x, y, r] of [[120, 90, 40], [170, 80, 55], [230, 95, 38], [520, 60, 30], [560, 55, 42], [610, 68, 30]]) {
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = css(p.sea);
    ctx.fillRect(-W, hz, W * 3, H * 0.14);
    ctx.fillStyle = css(p.seaLight);
    for (let i = 0; i < 12; i++) ctx.fillRect(-W + i * 190, hz + 10 + (i % 3) * 14, 90, 3);
    ctx.fillStyle = css(p.foam);
    ctx.fillRect(-W, hz + H * 0.14 - 6, W * 3, 8);
    ctx.fillStyle = css(p.sand);
    ctx.fillRect(-W, hz + H * 0.14, W * 3, H);
    palm(ctx, 80, hz + 40, 260, css(p.palm), 1);
    palm(ctx, 650, hz + 30, 220, css(p.palm), -1);
  } else if (sc.id === 'sunset') {
    const g = ctx.createLinearGradient(0, 0, 0, hz);
    g.addColorStop(0, css(p.skyTop));
    g.addColorStop(0.65, css(p.skyMid));
    g.addColorStop(1, css(p.glow));
    ctx.fillStyle = g;
    ctx.fillRect(-W, -H, W * 3, hz + H);
    const sx = W * 0.62;
    const rg = ctx.createRadialGradient(sx, hz - 30, 10, sx, hz - 30, 160);
    rg.addColorStop(0, css(p.glow));
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(sx - 170, hz - 200, 340, 200);
    ctx.fillStyle = css(p.sun);
    ctx.beginPath(); ctx.arc(sx, hz - 30, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = css(p.sea);
    ctx.fillRect(-W, hz, W * 3, H);
    ctx.fillStyle = css(p.seaGlow);
    for (let i = 0; i < 10; i++) ctx.fillRect(sx - 40 + (i % 3) * 10, hz + 8 + i * 9, 80 - i * 6, 3);
    ctx.fillStyle = css(p.pier);
    ctx.beginPath();
    ctx.moveTo(-W, hz - 6); ctx.lineTo(W * 0.45, hz - 4); ctx.lineTo(W * 0.45, hz + 2); ctx.lineTo(-W, hz + 8); ctx.fill();
    for (let i = 0; i < 9; i++) ctx.fillRect(i * 38, hz - 2, 4, 30 - i * 2);
  } else if (sc.id === 'park') {
    const g = ctx.createLinearGradient(0, 0, 0, hz);
    g.addColorStop(0, css(p.skyTop));
    g.addColorStop(1, css(p.skyLow));
    ctx.fillStyle = g;
    ctx.fillRect(-W, -H, W * 3, hz + H);
    for (let i = -4; i < 14; i++) {
      const x = i * 80 + (i % 2) * 20;
      ctx.fillStyle = css(p.tree);
      ctx.beginPath(); ctx.arc(x, hz - 40 - (i % 3) * 15, 60, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = css(p.treeLit);
      ctx.beginPath(); ctx.arc(x + 25, hz - 70 - (i % 3) * 15, 22, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = css(p.grass);
    ctx.fillRect(-W, hz, W * 3, H);
    ctx.fillStyle = css(p.grassLit);
    for (let i = -6; i < 16; i++) ctx.fillRect(i * 70, hz + 20 + (i % 4) * 30, 60, 10);
  } else {
    ctx.fillStyle = css(p.wall);
    ctx.fillRect(-W, -H, W * 3, H * 3);
    ctx.fillStyle = css(p.wallDark);
    ctx.fillRect(-W, -H, W * 0.9, H * 3);
    ctx.fillStyle = css(p.window);
    ctx.fillRect(470, 60, 150, 190);
    ctx.fillStyle = css(p.wallDark);
    ctx.fillRect(542, 60, 6, 190);
    ctx.fillRect(470, 152, 150, 6);
    const rg = ctx.createRadialGradient(170, 170, 5, 170, 170, 150);
    rg.addColorStop(0, css(p.lampGlow));
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(20, 20, 300, 300);
    ctx.fillStyle = css(p.lamp);
    ctx.beginPath(); ctx.arc(170, 170, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = css(p.wallDark);
    ctx.fillRect(166, 184, 8, 150);
    ctx.fillStyle = css(p.sofa);
    ctx.fillRect(260, 260, 360, 110);
    ctx.fillStyle = css(p.floor);
    ctx.fillRect(-W, 370, W * 3, H);
  }
}

// ---------- Sujetos ----------
function drawSubject(ctx: CanvasRenderingContext2D, sc: LabScene, hPx: number) {
  const p = sc.palette;
  if (sc.subject === 'dog') {
    const s = hPx / 60;
    ctx.save();
    ctx.scale(s, s);
    ctx.fillStyle = css(p.dog);
    ctx.beginPath();
    ctx.ellipse(0, -34, 34, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath(); ctx.ellipse(36, -50, 12, 10, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = css(p.dogDark);
    ctx.beginPath(); ctx.ellipse(32, -58, 5, 8, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(44, -50, 8, 5);
    ctx.fillStyle = css(p.dog);
    ctx.lineCap = 'round';
    ctx.strokeStyle = css(p.dog);
    ctx.lineWidth = 6;
    for (const [x0, a] of [[-24, -0.6], [-16, 0.5], [18, -0.5], [26, 0.6]] as [number, number][]) {
      ctx.beginPath(); ctx.moveTo(x0, -30); ctx.lineTo(x0 + Math.sin(a) * 24, -30 + Math.cos(a) * 26); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(-32, -38); ctx.quadraticCurveTo(-46, -50, -52, -44); ctx.stroke();
    ctx.restore();
    return;
  }
  const s = hPx / 170;
  ctx.save();
  ctx.scale(s, s);
  ctx.fillStyle = css(p.shorts);
  ctx.fillRect(-16, -80, 13, 80);
  ctx.fillRect(3, -80, 13, 80);
  ctx.fillStyle = css(p.shirt);
  ctx.beginPath();
  ctx.moveTo(-22, -142); ctx.quadraticCurveTo(0, -150, 22, -142); ctx.lineTo(24, -78); ctx.lineTo(-24, -78); ctx.closePath(); ctx.fill();
  ctx.fillStyle = css(p.skin);
  ctx.fillRect(-30, -138, 8, 50);
  ctx.fillRect(22, -138, 8, 50);
  ctx.beginPath(); ctx.ellipse(0, -160, 12, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = css(p.hair);
  ctx.beginPath(); ctx.ellipse(0, -168, 13, 9, 0, Math.PI, 0); ctx.fill();
  ctx.restore();
}

export interface LabRenderOut {
  histogram: { r: Uint32Array; g: Uint32Array; b: Uint32Array; l: Uint32Array };
}

export default function LabCanvas({ params, result, onHistogram }: { params: SimParams; result: SimResult; onHistogram?: (h: LabRenderOut['histogram']) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const raf = useRef(0);

  useEffect(() => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const out = ref.current;
      if (!out) return;
      const sc = LAB_SCENES[params.scene];
      const focal = params.focal;

      // 1. Fondo con escala según focal y distancia (tamaño ∝ f / distancia)
      const bg = mk();
      const bctx = bg.getContext('2d')!;
      const refScale = sc.ref.focal / (sc.ref.subjectM + sc.ref.backgroundM);
      const bgScale = Math.min(2.5, Math.max(0.6, focal / (params.subjectM + params.backgroundM) / refScale));
      bctx.translate(W / 2, H * 0.58);
      bctx.scale(bgScale, bgScale);
      bctx.translate(-W / 2, -H * 0.58);
      drawBackground(bctx, sc);

      // 2. Desenfoque del fondo
      const comp = mk();
      const c = comp.getContext('2d')!;
      const blurPx = (result.bgBlurPct / 100) * W;
      if (blurPx > 0.6) {
        if (supportsFilter) {
          c.filter = `blur(${(blurPx / 2.4).toFixed(2)}px)`;
          c.drawImage(bg, 0, 0);
          c.filter = 'none';
        } else {
          const k = Math.max(1, blurPx / 2.2);
          const small = mk(Math.max(2, Math.round(W / k)), Math.max(2, Math.round(H / k)));
          const sctx = small.getContext('2d')!;
          sctx.imageSmoothingQuality = 'high';
          sctx.drawImage(bg, 0, 0, small.width, small.height);
          c.imageSmoothingQuality = 'high';
          c.drawImage(small, 0, 0, W, H);
        }
      } else c.drawImage(bg, 0, 0);

      // 3. Sujeto (enfocado) con desenfoque de movimiento
      const subj = mk();
      const sj = subj.getContext('2d')!;
      const hPx = Math.min(H * 1.3, (result.subjectHeightPct / 100) * H);
      sj.translate(sc.subject === 'dog' ? W * 0.45 : W * 0.42, H * 0.95);
      drawSubject(sj, sc, hPx);
      const motionPx = (result.motionPct / 100) * W;
      if (motionPx > 0.8) {
        const n = Math.min(48, Math.ceil(motionPx / 1.2));
        const acc = mk();
        const a = acc.getContext('2d')!;
        a.globalCompositeOperation = 'lighter';
        a.globalAlpha = 1 / n;
        for (let i = 0; i < n; i++) a.drawImage(subj, -motionPx / 2 + (i / Math.max(1, n - 1)) * motionPx, 0);
        c.drawImage(acc, 0, 0);
      } else c.drawImage(subj, 0, 0);

      // 4. Trepidación (toda la imagen)
      const shakePx = (result.shakePct / 100) * W;
      let frame = comp;
      if (shakePx > 0.8) {
        const n = Math.min(32, Math.ceil(shakePx / 1.2));
        const acc = mk();
        const a = acc.getContext('2d')!;
        a.globalCompositeOperation = 'lighter';
        a.globalAlpha = 1 / n;
        for (let i = 0; i < n; i++) {
          const t = i / Math.max(1, n - 1) - 0.5;
          a.drawImage(comp, t * shakePx, t * shakePx * 0.6);
        }
        frame = acc;
      }

      // 5. Pase por píxel: exposición, WB, ruido, sRGB e histograma
      const octx = out.getContext('2d', { willReadFrequently: true })!;
      octx.globalCompositeOperation = 'copy';
      octx.drawImage(frame, 0, 0);
      const img = octx.getImageData(0, 0, W, H);
      const d = img.data;
      const G = Math.pow(2, result.exposure) * HEADROOM;
      const [gr, gg, gb] = result.wbGains;
      const photonsMid = 4000 * Math.pow(2, result.captured);
      const noise = noiseTable();
      const hr = new Uint32Array(256), hg = new Uint32Array(256), hb = new Uint32Array(256), hl = new Uint32Array(256);
      for (let i = 0, px = 0; i < d.length; i += 4, px++) {
        const lr = S2L[d[i]], lg = S2L[d[i + 1]], lb = S2L[d[i + 2]];
        // ruido de disparo: σ relativa = 1/√fotones del píxel
        const sig = (lr + lg + lb) * HEADROOM / 3;
        const rel = 1 / Math.sqrt(Math.max(1, photonsMid * (sig / 0.18)));
        const n0 = noise[px] * rel;
        const n1 = noise[(px * 7 + 13) % noise.length] * rel;
        const n2 = noise[(px * 13 + 7) % noise.length] * rel;
        const r = lin2s(lr * G * gr * (1 + n0) + n0 * 0.002 * G);
        const g = lin2s(lg * G * gg * (1 + n1) + n1 * 0.002 * G);
        const b = lin2s(lb * G * gb * (1 + n2) + n2 * 0.002 * G);
        d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
        hr[r]++; hg[g]++; hb[b]++;
        hl[(r * 54 + g * 183 + b * 19) >> 8]++;
      }
      octx.putImageData(img, 0, 0);
      onHistogram?.({ r: hr, g: hg, b: hb, l: hl });
    });
    return () => cancelAnimationFrame(raf.current);
  }, [params, result, onHistogram]);

  return <canvas ref={ref} width={W} height={H} className="lab-canvas" role="img" aria-label="Escena simulada que reacciona a los ajustes" />;
}

export function Histogram({ data }: { data: LabRenderOut['histogram'] | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv || !data) return;
    const ctx = cv.getContext('2d')!;
    const w = cv.width, h = cv.height;
    ctx.clearRect(0, 0, w, h);
    // ignora los extremos para la escala (si no, un recorte aplana todo)
    let max = 1;
    for (let i = 2; i < 254; i++) max = Math.max(max, data.r[i], data.g[i], data.b[i], data.l[i]);
    const draw = (arr: Uint32Array, col: string) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let i = 0; i < 256; i++) ctx.lineTo((i / 255) * w, h - Math.min(1, arr[i] / max) * (h - 4));
      ctx.lineTo(w, h);
      ctx.fill();
    };
    ctx.globalCompositeOperation = 'lighter';
    draw(data.r, 'rgba(230,70,60,0.55)');
    draw(data.g, 'rgba(80,200,90,0.5)');
    draw(data.b, 'rgba(70,120,240,0.55)');
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 256; i++) {
      const y = h - Math.min(1, data.l[i] / max) * (h - 4);
      if (i === 0) ctx.moveTo(0, y); else ctx.lineTo((i / 255) * w, y);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    for (const x of [0.25, 0.5, 0.75]) { ctx.beginPath(); ctx.moveTo(x * w, 0); ctx.lineTo(x * w, h); ctx.stroke(); }
  }, [data]);
  return <canvas ref={ref} width={512} height={130} className="hist-canvas" role="img" aria-label="Histograma de la imagen simulada" />;
}
