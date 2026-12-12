import { useId } from 'react';
import { blurDiscMm, FF } from '../engine/lenslab';

/**
 * Vista proyectada con perspectiva real (cámara estenopeica a 1,5 m de altura).
 * Los objetos se dibujan con su tamaño real en metros y se proyectan según focal y distancia:
 * así la perspectiva y la “compresión” salen de la geometría, no de un efecto.
 */
const W = 360;
const H = 240;
const CAM_H = 1.5;

interface Props {
  focal: number;
  subjectM: number;
  bgBehindM: number;
  aperture?: number; // si se indica, se desenfoca el fondo
  crop?: number;
  label?: string;
  showGuide?: { focal: number } | null; // dibuja el recuadro que vería otra focal desde aquí
  subject?: 'person' | 'heron';
}

function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

export default function LensView({ focal, subjectM, bgBehindM, aperture, crop = 1, label, showGuide, subject = 'person' }: Props) {
  const uid = useId().replace(/:/g, '');
  const sensorW = FF.w / crop;
  const k = W / sensorW; // px por mm de sensor
  const px = (X: number, D: number) => W / 2 + ((X * focal) / D) * k;
  const py = (Y: number, D: number) => H / 2 - (((Y - CAM_H) * focal) / D) * k;
  const len = (m: number, D: number) => ((m * focal) / D) * k;

  const Dp = subjectM + bgBehindM; // palmeras
  const Dc = Dp + 350; // ciudad lejana
  const Dsea = Dp + 25; // orilla
  const blurPx = (D: number) => (aperture ? (blurDiscMm(focal, aperture, subjectM, D) / sensorW) * W : 0);
  const bP = blurPx(Dp) / 2.4;
  const bC = blurPx(Dc) / 2.4;

  const r = rng(42);
  const buildings: { x: number; w: number; h: number; c: number }[] = [];
  for (let x = -700; x < 700; x += 22 + r() * 30) buildings.push({ x, w: 16 + r() * 22, h: 25 + r() * 110, c: r() });
  const palms: number[] = [];
  for (let x = -120; x <= 120; x += 7) palms.push(x + 1.5);

  const yH = H / 2; // horizonte a la altura de la cámara
  const ySea = Math.min(H + 10, py(0, Dsea));
  const groundP = py(0, Dp);
  const subjH = subject === 'heron' ? 1.0 : 1.7;
  const subjTop = py(subjH, subjectM);
  const subjBase = py(0, subjectM);
  const sh = subjBase - subjTop;
  const sx = px(-0.25, subjectM);

  // Recuadro guía: qué parte vería otra focal desde el mismo sitio
  let guide = null as null | { x: number; y: number; w: number; h: number };
  if (showGuide && showGuide.focal > focal) {
    const f = focal / showGuide.focal;
    guide = { w: W * f, h: H * f, x: (W - W * f) / 2, y: (H - H * f) / 2 };
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="lens-view" role="img" aria-label={label ?? `Vista a ${focal} mm con el sujeto a ${subjectM.toFixed(1)} m`}>
      <defs>
        <linearGradient id={`sk${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a0f4a" />
          <stop offset="0.7" stopColor="#c2426e" />
          <stop offset="1" stopColor="#ffb36b" />
        </linearGradient>
        <filter id={`bc${uid}`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={bC.toFixed(2)} /></filter>
        <filter id={`bp${uid}`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={bP.toFixed(2)} /></filter>
      </defs>
      <rect width={W} height={yH} fill={`url(#sk${uid})`} />
      <circle cx={W * 0.72} cy={yH - len(30, Dc + 4000)} r={Math.max(4, len(60, Dc + 6000))} fill="#ffd27a" opacity={0.9} />
      <g filter={bC > 0.3 ? `url(#bc${uid})` : undefined}>
        {buildings.map((b, i) => {
          const x = px(b.x, Dc);
          const w = len(b.w, Dc);
          if (x + w < -10 || x > W + 10) return null;
          return <rect key={i} x={x} y={py(b.h, Dc)} width={w} height={py(0, Dc) - py(b.h, Dc) + 1} fill={b.c > 0.5 ? '#3b1d5c' : '#2c1648'} />;
        })}
      </g>
      <rect y={yH} width={W} height={ySea - yH} fill="#1b1036" />
      <rect y={ySea} width={W} height={H - ySea + 2} fill="#d9a77c" />
      <g filter={bP > 0.3 ? `url(#bp${uid})` : undefined} stroke="#130a1f" fill="none" strokeLinecap="round">
        {palms.map((x, i) => {
          const bx = px(x, Dp);
          const hh = len(9, Dp);
          if (bx < -hh || bx > W + hh) return null;
          const tx = bx + hh * 0.12 * (i % 2 ? 1 : -1);
          const ty = groundP - hh;
          return (
            <g key={i} strokeWidth={Math.max(0.8, hh * 0.04)}>
              <path d={`M${bx} ${groundP} Q${bx} ${groundP - hh * 0.5} ${tx} ${ty}`} />
              {[-160, -120, -60, -20, 20].map((a) => {
                const rad = (a * Math.PI) / 180;
                const ex = tx + Math.cos(rad) * hh * 0.4;
                const ey = ty + Math.sin(rad) * hh * 0.12 + hh * 0.16;
                return <path key={a} d={`M${tx} ${ty} Q${(tx + ex) / 2} ${ty - hh * 0.1} ${ex} ${ey}`} strokeWidth={Math.max(0.6, hh * 0.025)} />;
              })}
            </g>
          );
        })}
      </g>
      {subject === 'heron' ? (
        <g transform={`translate(${sx} ${subjBase}) scale(${sh / 100})`} fill="#f4f1ea">
          <ellipse cx="0" cy="1" rx="18" ry="3" fill="rgba(0,0,0,0.25)" />
          <path d="M-2 0 L-1 -38 M4 0 L3 -38" stroke="#1d1d1d" strokeWidth="2.5" />
          <path d="M-22 -44 Q-6 -62 14 -50 Q18 -46 10 -40 Q-6 -34 -22 -44Z" />
          <path d="M10 -50 Q6 -70 12 -86 Q16 -96 24 -94" fill="none" stroke="#f4f1ea" strokeWidth="5" strokeLinecap="round" />
          <path d="M24 -96 L42 -92 L24 -91Z" fill="#e0b13a" />
        </g>
      ) : (
        <g transform={`translate(${sx} ${subjBase}) scale(${sh / 170})`}>
        <ellipse cx="0" cy="2" rx="30" ry="5" fill="rgba(0,0,0,0.25)" />
        <rect x="-15" y="-80" width="12" height="80" fill="#1e2a55" />
        <rect x="3" y="-80" width="12" height="80" fill="#1e2a55" />
        <path d="M-22 -142 Q0 -150 22 -142 L24 -78 L-24 -78 Z" fill="#e63e6d" />
        <rect x="-30" y="-138" width="8" height="48" fill="#c98b66" />
        <rect x="22" y="-138" width="8" height="48" fill="#c98b66" />
        <ellipse cx="0" cy="-160" rx="12" ry="15" fill="#c98b66" />
        <path d="M-13 -164 Q0 -182 13 -164 Q8 -172 0 -172 Q-8 -172 -13 -164Z" fill="#2a1408" />
      </g>
      )}
      {guide && (
        <g>
          <rect x={guide.x} y={guide.y} width={guide.w} height={guide.h} fill="none" stroke="#2ee6ff" strokeWidth="1.5" strokeDasharray="5 4" />
          <text x={guide.x + 4} y={guide.y + 12} fill="#2ee6ff" fontSize="10" fontFamily="system-ui">{showGuide!.focal} mm</text>
        </g>
      )}
      {label && (
        <text x={8} y={18} fill="#fff" fontSize="13" fontWeight="700" fontFamily="system-ui" style={{ paintOrder: 'stroke' }} stroke="rgba(0,0,0,0.6)" strokeWidth="3">{label}</text>
      )}
    </svg>
  );
}
