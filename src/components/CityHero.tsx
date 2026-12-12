import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

/**
 * Hero cinematográfico: ciudad costera de neón en capas con parallax 3D.
 * Ilustración original (SVG), sin marcas ni personajes de terceros.
 * Respeta prefers-reduced-motion (sin parallax ni animaciones).
 */
const W = 1200;
const H = 620;

function rand(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

function Skyline({ seed, base, minH, maxH, count, cls, windows }: { seed: number; base: number; minH: number; maxH: number; count: number; cls: string; windows?: boolean }) {
  const r = rand(seed);
  const blocks: ReactNode[] = [];
  let x = -40;
  for (let i = 0; i < count && x < W + 40; i++) {
    const w = 40 + r() * 70;
    const h = minH + r() * (maxH - minH);
    const y = base - h;
    blocks.push(<rect key={`b${i}`} x={x} y={y} width={w} height={h + 200} className={cls} />);
    if (r() > 0.6) blocks.push(<rect key={`a${i}`} x={x + w / 2 - 1.5} y={y - 26} width={3} height={26} className={cls} />);
    if (r() > 0.75) blocks.push(<circle key={`l${i}`} cx={x + w / 2} cy={y - 28} r={3} className="ch-beacon" style={{ animationDelay: `${r() * 3}s` }} />);
    if (windows) {
      const cols = Math.floor(w / 12);
      const rows = Math.floor(h / 16);
      for (let rr = 0; rr < rows; rr++)
        for (let cc = 0; cc < cols; cc++) {
          const v = r();
          if (v > 0.72) {
            blocks.push(
              <rect key={`w${i}-${rr}-${cc}`} x={x + 5 + cc * 12} y={y + 8 + rr * 16} width={5} height={7}
                className={v > 0.95 ? 'ch-win ch-win-blink' : v > 0.86 ? 'ch-win ch-win-cyan' : 'ch-win'}
                style={v > 0.95 ? { animationDelay: `${(v * 37) % 6}s` } : undefined} />
            );
          }
        }
    }
    x += w + 2 + r() * 8;
  }
  return <g>{blocks}</g>;
}

function Palm({ x, y, h, flip = 1 }: { x: number; y: number; h: number; flip?: number }) {
  const tx = x + h * 0.14 * flip;
  const ty = y - h;
  const fronds = [-170, -140, -110, -70, -40, -10, 15];
  return (
    <g className="ch-palm">
      <path d={`M${x} ${y} Q${x + h * 0.02 * flip} ${y - h * 0.55} ${tx} ${ty}`} strokeWidth={h * 0.045} fill="none" />
      {fronds.map((a, i) => {
        const rad = (a * Math.PI) / 180;
        const len = h * (0.42 + (i % 2) * 0.08);
        const ex = tx + Math.cos(rad) * len;
        const ey = ty + Math.sin(rad) * len * 0.35 + h * 0.18;
        return <path key={i} d={`M${tx} ${ty} Q${(tx + ex) / 2} ${ty - h * 0.12} ${ex} ${ey}`} strokeWidth={h * 0.028} fill="none" />;
      })}
    </g>
  );
}

const Layer = ({ depth, children, className = '' }: { depth: number; children: ReactNode; className?: string }) => (
  <svg className={`ch-layer ${className}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" style={{ ['--d' as string]: depth }} aria-hidden>
    {children}
  </svg>
);

export default function CityHero({ children, compact = false }: { children?: ReactNode; compact?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    let tx = 0, ty = 0, cx = 0, cy = 0;
    const loop = () => {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      el.style.setProperty('--mx', cx.toFixed(4));
      el.style.setProperty('--my', cy.toFixed(4));
      if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) raf = requestAnimationFrame(loop);
      else raf = 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
    const onMove = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      tx = ((e.clientX - b.left) / b.width) * 2 - 1;
      ty = ((e.clientY - b.top) / b.height) * 2 - 1;
      kick();
    };
    const onLeave = () => { tx = 0; ty = 0; kick(); };
    const onScroll = () => {
      const b = el.getBoundingClientRect();
      el.style.setProperty('--sy', Math.max(0, Math.min(1, -b.top / b.height)).toFixed(3));
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const r = rand(7);
  const stars = Array.from({ length: 60 }, (_, i) => ({ x: r() * W, y: r() * 260, s: r() * 1.4 + 0.3, d: (i * 0.37) % 4 }));

  return (
    <section ref={ref} className={`city-hero ${compact ? 'compact' : ''}`}>
      <div className="ch-stage">
        <Layer depth={0.2}>
          <defs>
            <linearGradient id="chSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" className="ch-sky-0" />
              <stop offset="0.55" className="ch-sky-1" />
              <stop offset="0.78" className="ch-sky-2" />
              <stop offset="1" className="ch-sky-3" />
            </linearGradient>
          </defs>
          <rect width={W} height={H} fill="url(#chSky)" />
          {stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.s} className="ch-star" style={{ animationDelay: `${s.d}s` }} />)}
        </Layer>
        <Layer depth={0.5} className="ch-sun-layer">
          <defs>
            <linearGradient id="chSun" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffe07a" />
              <stop offset="0.6" stopColor="#ff7a59" />
              <stop offset="1" stopColor="#ff3d9a" />
            </linearGradient>
            <clipPath id="chSunClip">
              <rect x={0} y={0} width={W} height={318} />
              {[0, 1, 2, 3, 4, 5].map((i) => {
                const y = 318 + i * 22 + 3 + i * 1.6;
                return <rect key={i} x={0} y={y} width={W} height={22 - 3 - i * 1.6} />;
              })}
            </clipPath>
          </defs>
          <circle cx={W * 0.62} cy={330} r={210} className="ch-sun-glow" />
          <g className="ch-sun"><g clipPath="url(#chSunClip)"><circle cx={W * 0.62} cy={330} r={160} fill="url(#chSun)" /></g></g>
        </Layer>
        <Layer depth={1}>
          <Skyline seed={11} base={470} minH={50} maxH={150} count={40} cls="ch-far" />
        </Layer>
        <Layer depth={1.8}>
          <Skyline seed={29} base={478} minH={60} maxH={210} count={26} cls="ch-mid" windows />
          <g className="ch-sign">
            <rect x={930} y={236} width={150} height={34} rx={6} />
            <text x={1005} y={260} textAnchor="middle">PHOTOLAB</text>
          </g>
        </Layer>
        <Layer depth={2.6}>
          <rect y={478} width={W} height={H - 478} className="ch-water" />
          {Array.from({ length: 14 }).map((_, i) => (
            <rect key={i} x={W * 0.62 - 90 + (i % 4) * 14} y={490 + i * 8} width={180 - i * 10} height={2.5} className="ch-reflect" style={{ animationDelay: `${i * 0.18}s` }} />
          ))}
          <path d={`M-20 520 L${W + 20} 500`} className="ch-bridge" />
          <path d={`M-20 520 L${W + 20} 500`} className="ch-trail ch-trail-w" />
          <path d={`M${W + 20} 504 L-20 524`} className="ch-trail ch-trail-r" />
          {Array.from({ length: 22 }).map((_, i) => <rect key={i} x={i * 56} y={520 - i * 1.0} width={4} height={60} className="ch-pylon" />)}
        </Layer>
        <Layer depth={3.6} className="ch-front">
          <Palm x={90} y={640} h={360} flip={1} />
          <Palm x={190} y={660} h={250} flip={-0.6} />
          <Palm x={1110} y={650} h={330} flip={-1} />
          <g className="ch-shooter" transform="translate(960 640)">
            <circle cx="0" cy="-150" r="15" />
            <path d="M-20 -132 Q0 -138 22 -132 L26 -60 L16 -60 L14 0 L4 0 L0 -56 L-4 0 L-14 0 L-16 -60 L-26 -60 Z" />
            <path d="M18 -120 L-12 -142 L-20 -150" strokeWidth="9" className="ch-arm" />
            <rect x="-36" y="-162" width="26" height="18" rx="3" />
            <circle cx="-38" cy="-153" r="6" className="ch-lens" />
          </g>
        </Layer>
      </div>
      <div className="ch-haze" />
      <div className="ch-grain" />
      <div className="ch-bars" />
      {children && <div className="ch-content">{children}</div>}
    </section>
  );
}
