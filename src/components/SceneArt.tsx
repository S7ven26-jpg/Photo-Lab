import { useId } from 'react';
import type { ArtKind } from '../types/content';

/**
 * Ilustraciones vectoriales generadas para PhotoLab (no son fotografías).
 * Evitan dependencias de imágenes externas y funcionan sin conexión.
 */

type Sky = [string, string, string];
const SKIES: Record<string, Sky> = {
  sunset: ['#2b1a3d', '#c0504d', '#f6b25b'],
  sunrise: ['#3b4a7a', '#e58c8a', '#ffd59a'],
  golden: ['#4a3a6a', '#e48a47', '#ffd08a'],
  day: ['#3f86c9', '#7fb8e6', '#cfe8f7'],
  overcast: ['#6d7580', '#9aa3ad', '#c9ced3'],
  blue: ['#0d1b3d', '#24457e', '#5b7fb8'],
  night: ['#05070d', '#0f1424', '#1d2238'],
  storm: ['#1d2229', '#3a434d', '#7a8591'],
  indoor: ['#2a2420', '#4a3d33', '#6b5848'],
  studio: ['#efeae2', '#f7f3ec', '#ffffff'],
  dark: ['#060606', '#0c0c0c', '#151515']
};

interface Cfg {
  sky: keyof typeof SKIES;
  sun?: { x: number; y: number; r: number; color: string; glow?: boolean };
  water?: boolean;
  sand?: boolean;
  ground?: string;
  bw?: boolean;
}

const CFG: Record<ArtKind, Cfg> = {
  portrait: { sky: 'golden', ground: '#2e3b2a' },
  family: { sky: 'sunset', sun: { x: 330, y: 150, r: 26, color: '#ffd27a', glow: true }, water: true, sand: true },
  kids: { sky: 'day', ground: '#4e7d3a', sun: { x: 340, y: 50, r: 18, color: '#fff3c4' } },
  beach: { sky: 'day', sun: { x: 320, y: 45, r: 18, color: '#fffbe6' }, water: true, sand: true },
  sunset: { sky: 'sunset', sun: { x: 200, y: 160, r: 30, color: '#ffcf6e', glow: true }, water: true },
  sunrise: { sky: 'sunrise', sun: { x: 120, y: 165, r: 26, color: '#ffe3a1', glow: true }, water: true },
  pier: { sky: 'sunset', sun: { x: 200, y: 150, r: 24, color: '#ffd27a', glow: true }, water: true },
  palms: { sky: 'sunset', sun: { x: 250, y: 160, r: 30, color: '#ffc768', glow: true }, ground: '#120c14' },
  mountain: { sky: 'sunrise', sun: { x: 300, y: 90, r: 20, color: '#fff0c2', glow: true } },
  waterfall: { sky: 'overcast', ground: '#2b3a2e' },
  lake: { sky: 'sunrise', sun: { x: 200, y: 140, r: 18, color: '#ffe2a8', glow: true }, water: true },
  city: { sky: 'blue', water: true },
  storm: { sky: 'storm', water: true },
  overcast: { sky: 'overcast', ground: '#3c4d36' },
  panorama: { sky: 'golden', sun: { x: 80, y: 150, r: 18, color: '#ffd08a', glow: true } },
  dog: { sky: 'golden', ground: '#6b8a3b', sun: { x: 60, y: 120, r: 22, color: '#ffe0a0', glow: true } },
  cat: { sky: 'indoor' },
  bird: { sky: 'golden', water: true, sun: { x: 320, y: 120, r: 20, color: '#ffe0a0', glow: true } },
  flower: { sky: 'overcast' },
  insect: { sky: 'day' },
  drops: { sky: 'dark' },
  texture: { sky: 'golden' },
  street: { sky: 'day', ground: '#5a5752' },
  night: { sky: 'night', ground: '#16161c' },
  building: { sky: 'golden' },
  symmetry: { sky: 'overcast' },
  shadows: { sky: 'day', ground: '#e9dcc3' },
  neon: { sky: 'night' },
  walkers: { sky: 'golden', ground: '#7d6d5c', sun: { x: 360, y: 120, r: 22, color: '#ffe0a0', glow: true } },
  silhouette: { sky: 'sunset', sun: { x: 240, y: 150, r: 34, color: '#ffd27a', glow: true }, ground: '#120c14' },
  bokeh: { sky: 'night' },
  flare: { sky: 'golden', sun: { x: 300, y: 70, r: 26, color: '#fff2c8', glow: true }, ground: '#4a5a2c' },
  panning: { sky: 'day', ground: '#5a5752' },
  motion: { sky: 'overcast', ground: '#5a5752' },
  longexp: { sky: 'blue', water: true },
  icm: { sky: 'sunset' },
  lightpaint: { sky: 'night', ground: '#0c0c10' },
  minimal: { sky: 'overcast', water: true, sand: true },
  bw: { sky: 'overcast', ground: '#5a5752', bw: true },
  cinematic: { sky: 'golden', ground: '#2a201b', sun: { x: 330, y: 135, r: 26, color: '#ffbf66', glow: true } },
  abstract: { sky: 'dark' },
  refraction: { sky: 'sunset', sun: { x: 200, y: 150, r: 22, color: '#ffcf6e', glow: true }, ground: '#2b1f26' },
  highkey: { sky: 'studio' },
  lowkey: { sky: 'dark' },
  window: { sky: 'indoor' },
  couple: { sky: 'sunset', sun: { x: 200, y: 150, r: 28, color: '#ffd27a', glow: true }, water: true },
  birthday: { sky: 'indoor' },
  waves: { sky: 'golden', sun: { x: 320, y: 90, r: 20, color: '#ffe3a8', glow: true }, water: true },
  blue: { sky: 'blue', water: true },
  golden: { sky: 'golden', sun: { x: 330, y: 120, r: 26, color: '#ffd08a', glow: true }, ground: '#5d4a2a' }
};

const SIL = '#120d12';

function Person({ x, y, h = 70, fill = SIL }: { x: number; y: number; h?: number; fill?: string }) {
  const s = h / 70;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
      <circle cx="0" cy="-62" r="8" />
      <path d="M-10 -52 Q0 -56 10 -52 L13 -22 L8 -22 L7 0 L2 0 L0 -20 L-2 0 L-7 0 L-8 -22 L-13 -22 Z" />
    </g>
  );
}

function Palm({ x, y, h = 140, lean = 1 }: { x: number; y: number; h?: number; lean?: number }) {
  const topX = x + 18 * lean;
  const topY = y - h;
  const fronds = [-150, -115, -80, -40, -10, 25];
  return (
    <g fill="none" stroke={SIL} strokeLinecap="round">
      <path d={`M${x} ${y} Q${x + 4 * lean} ${y - h / 2} ${topX} ${topY}`} strokeWidth="6" />
      {fronds.map((a, i) => {
        const rad = (a * Math.PI) / 180;
        const len = 46 + (i % 2) * 10;
        const ex = topX + Math.cos(rad) * len * (i < 3 ? -1 : 1) * (a < 0 ? 1 : 1);
        const ey = topY + Math.sin(rad) * 18 + 22;
        return <path key={i} d={`M${topX} ${topY} Q${(topX + ex) / 2} ${topY - 14} ${ex} ${ey}`} strokeWidth="5" />;
      })}
    </g>
  );
}

function Skyline({ y, lit = true }: { y: number; lit?: boolean }) {
  const blocks = [[10, 70], [45, 110], [90, 80], [125, 140], [170, 95], [215, 160], [255, 105], [300, 125], [345, 85]];
  return (
    <g>
      {blocks.map(([x, h], i) => (
        <g key={i}>
          <rect x={x} y={y - h} width={38} height={h} fill="#0b1020" />
          {lit &&
            Array.from({ length: Math.floor(h / 16) }).map((_, r) => (
              <rect key={r} x={x + 6 + ((r * 13 + i * 7) % 20)} y={y - h + 8 + r * 15} width="5" height="5" fill="#ffd27a" opacity={0.75} />
            ))}
        </g>
      ))}
    </g>
  );
}

function Dog({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} fill={SIL}>
      <path d="M0 0 Q20 -22 52 -20 Q62 -34 72 -30 L80 -22 Q74 -16 68 -16 L64 -6 L72 10 L66 12 L56 -2 Q40 0 26 -2 L14 14 L8 12 L14 -4 Q4 -2 -10 -14 Z" />
    </g>
  );
}

export default function SceneArt({ kind, className, label = true, anchor = 'mid' }: { kind: ArtKind; className?: string; label?: boolean; anchor?: 'mid' | 'bottom' }) {
  const uid = useId().replace(/:/g, '');
  const c = CFG[kind];
  const [top, mid, bot] = SKIES[c.sky];
  const horizon = 175;
  const W = 400;
  const H = 260;

  const extras: React.ReactNode[] = [];
  switch (kind) {
    case 'portrait':
    case 'window':
    case 'highkey':
    case 'lowkey': {
      const skin = kind === 'lowkey' ? '#3a2a22' : kind === 'highkey' ? '#e6d2c2' : '#c89a7a';
      if (kind === 'window') extras.push(<rect key="w" x="40" y="30" width="110" height="150" fill="#f4e6c8" opacity=".85" />, <rect key="w2" x="92" y="30" width="6" height="150" fill="#3d3128" />);
      if (kind === 'lowkey') extras.push(<path key="beam" d="M0 40 L180 110 L180 220 L0 260Z" fill="#ffd08a" opacity=".08" />);
      extras.push(
        <g key="p">
          <ellipse cx="230" cy="250" rx="80" ry="70" fill={kind === 'highkey' ? '#d9d2c8' : '#2a2a2e'} />
          <ellipse cx="230" cy="135" rx="38" ry="48" fill={skin} />
          <path d="M190 120 Q230 60 272 118 Q268 92 230 84 Q196 88 190 120Z" fill={kind === 'highkey' ? '#8a6e57' : '#1d1410'} />
          {kind === 'lowkey' && <path d="M230 87 Q268 100 268 140 Q262 180 230 183Z" fill="#000" opacity=".75" />}
        </g>
      );
      break;
    }
    case 'family':
    case 'couple':
      extras.push(<Person key="a" x={170} y={232} h={78} />, <Person key="b" x={198} y={232} h={70} />);
      if (kind === 'family') extras.push(<Person key="c" x={222} y={232} h={46} />, <Person key="d" x={240} y={232} h={36} />);
      break;
    case 'kids':
      extras.push(<Person key="k1" x={130} y={240} h={50} />, <g key="k2" transform="rotate(-18 250 220)"><Person x={250} y={236} h={48} /></g>, <circle key="ball" cx="305" cy="200" r="9" fill="#e94f37" />);
      break;
    case 'pier':
      extras.push(
        <g key="pier" fill={SIL}>
          <polygon points="200,182 205,182 400,232 400,240" />
          {Array.from({ length: 9 }).map((_, i) => {
            const t = i / 8;
            const x = 205 + t * 190;
            const y = 183 + t * 52;
            return <rect key={i} x={x} y={y} width={2 + t * 5} height={10 + t * 25} />;
          })}
        </g>
      );
      break;
    case 'palms':
      extras.push(<Palm key="p1" x={90} y={235} h={160} lean={1} />, <Palm key="p2" x={150} y={235} h={120} lean={-0.6} />, <Palm key="p3" x={320} y={235} h={140} lean={-1} />);
      break;
    case 'mountain':
      extras.push(
        <polygon key="m1" points="0,190 90,80 170,170 250,95 400,200 400,260 0,260" fill="#5b4a6e" opacity=".75" />,
        <polygon key="m2" points="0,220 110,130 210,210 300,140 400,215 400,260 0,260" fill="#3a3150" />,
        <polygon key="m3" points="0,260 0,235 140,190 260,240 400,225 400,260" fill="#1f1b2b" />
      );
      break;
    case 'waterfall':
      extras.push(
        <rect key="r1" x="0" y="40" width="150" height="220" fill="#2f3a32" />,
        <rect key="r2" x="250" y="40" width="150" height="220" fill="#2f3a32" />,
        <rect key="wf" x="150" y="40" width="100" height="200" fill={`url(#wf${uid})`} />,
        <ellipse key="pool" cx="200" cy="245" rx="160" ry="22" fill="#cfe3ea" opacity=".7" />
      );
      break;
    case 'lake':
      extras.push(<Palm key="p" x={300} y={176} h={110} lean={-1} />, <g key="rp" transform="translate(0 352) scale(1 -1)" opacity=".35"><Palm x={300} y={176} h={110} lean={-1} /></g>);
      break;
    case 'city':
    case 'blue':
      extras.push(<Skyline key="s" y={176} />, <g key="r" transform="translate(0 352) scale(1 -1)" opacity=".25"><Skyline y={176} /></g>);
      break;
    case 'storm':
      extras.push(
        <path key="cloud" d="M0 40 Q80 10 160 40 Q240 0 320 35 Q380 20 400 40 L400 110 Q300 140 200 115 Q100 140 0 115Z" fill="#14181d" />,
        <path key="bolt" d="M250 110 L238 140 L250 140 L232 178" stroke="#e8f1ff" strokeWidth="3" fill="none" />,
        <path key="rain" d="M60 115 L40 175 M80 118 L60 175 M100 118 L80 175" stroke="#9aa6b2" strokeWidth="2" opacity=".5" />
      );
      break;
    case 'overcast':
      extras.push(<path key="trail" d="M140 260 Q190 200 200 176 Q210 200 260 260Z" fill="#8a7a5c" />, <rect key="t1" x="40" y="80" width="14" height="110" fill="#22301f" />, <circle key="c1" cx="47" cy="80" r="34" fill="#2c4126" />, <rect key="t2" x="340" y="90" width="12" height="100" fill="#22301f" />, <circle key="c2" cx="346" cy="90" r="30" fill="#2c4126" />);
      break;
    case 'panorama':
      extras.push(<path key="hills" d="M0 190 Q60 160 120 185 T240 180 T400 175 L400 260 L0 260Z" fill="#3a3324" />);
      break;
    case 'dog':
      extras.push(<Dog key="d" x={150} y={215} />);
      break;
    case 'cat':
      extras.push(<rect key="w" x="250" y="30" width="110" height="130" fill="#f4e6c8" opacity=".8" />, <path key="cat" d="M150 230 Q150 170 190 165 L195 140 L205 158 L220 158 L230 140 L234 166 Q262 176 262 230Z" fill="#1a1410" />);
      break;
    case 'bird':
      extras.push(
        <path key="b1" d="M120 90 q15 -12 30 0 q15 -12 30 0" stroke={SIL} strokeWidth="4" fill="none" />,
        <path key="b2" d="M200 70 q10 -8 20 0 q10 -8 20 0" stroke={SIL} strokeWidth="3" fill="none" />,
        <g key="heron" fill={SIL}><path d="M90 230 L94 196 Q80 170 98 150 Q104 132 118 136 L132 132 L120 142 Q108 150 108 168 Q124 190 104 200 L100 232Z" /></g>
      );
      break;
    case 'flower':
      extras.push(
        <rect key="st" x="196" y="140" width="6" height="120" fill="#2f5d34" />,
        ...[0, 60, 120, 180, 240, 300].map((a) => (
          <ellipse key={a} cx="200" cy="110" rx="22" ry="50" fill="#e8486f" transform={`rotate(${a} 200 140)`} opacity=".92" />
        )),
        <circle key="c" cx="200" cy="140" r="12" fill="#ffd34d" />
      );
      break;
    case 'insect':
      extras.push(
        <rect key="leaf" x="40" y="190" width="320" height="16" rx="8" fill="#3b6b2c" />,
        <g key="bf" transform="translate(200 150)">
          <ellipse cx="-34" cy="-14" rx="36" ry="26" fill="#f08c2b" />
          <ellipse cx="34" cy="-14" rx="36" ry="26" fill="#f08c2b" />
          <ellipse cx="-24" cy="18" rx="22" ry="18" fill="#d96a1c" />
          <ellipse cx="24" cy="18" rx="22" ry="18" fill="#d96a1c" />
          <rect x="-4" y="-34" width="8" height="70" rx="4" fill="#1a120c" />
        </g>
      );
      break;
    case 'drops':
      extras.push(
        <path key="leaf" d="M20 230 Q200 90 380 150 Q220 260 20 230Z" fill="#244d2a" />,
        ...[[120, 196, 16], [180, 178, 22], [250, 170, 14], [300, 168, 10]].map(([x, y, r]) => (
          <g key={x}><circle cx={x} cy={y} r={r} fill="#9fd3e0" opacity=".6" /><circle cx={x - r / 3} cy={y - r / 3} r={r / 4} fill="#fff" opacity=".9" /></g>
        ))
      );
      break;
    case 'texture':
      extras.push(...Array.from({ length: 12 }).map((_, i) => <path key={i} d={`M0 ${40 + i * 20} Q100 ${30 + i * 20} 200 ${45 + i * 20} T400 ${38 + i * 20}`} stroke="#5a3f22" strokeWidth="7" fill="none" opacity=".55" />));
      break;
    case 'street':
    case 'walkers':
    case 'bw':
      extras.push(
        <rect key="bld" x="0" y="40" width="130" height="150" fill="#7a5c4a" />,
        <rect key="bld2" x="300" y="60" width="100" height="130" fill="#5f6f80" />,
        <Person key="p1" x={170} y={232} h={74} />,
        <Person key="p2" x={250} y={226} h={62} />
      );
      if (kind === 'walkers') extras.push(<path key="sh" d="M170 232 L60 250 L58 244 Z" fill="#000" opacity=".35" />);
      break;
    case 'night':
    case 'neon':
      extras.push(<Skyline key="s" y={210} />, <rect key="lamp" x="300" y="90" width="4" height="140" fill="#222" />, <circle key="lg" cx="302" cy="90" r="30" fill="#ffd27a" opacity=".25" />, <Person key="p" x={290} y={232} h={66} fill="#05050a" />);
      if (kind === 'neon') extras.push(<text key="t" x="40" y="80" fontSize="44" fontFamily="system-ui" fontWeight="700" fill="none" stroke="#ff4fd8" strokeWidth="3">OPEN</text>, <text key="t2" x="40" y="80" fontSize="44" fontFamily="system-ui" fontWeight="700" fill="none" stroke="#ff4fd8" strokeWidth="10" opacity=".25">OPEN</text>);
      break;
    case 'building':
    case 'symmetry':
      extras.push(
        <rect key="b" x="110" y="40" width="180" height="200" fill="#d9c6a3" />,
        ...Array.from({ length: 4 }).flatMap((_, r) => Array.from({ length: 4 }).map((__, col) => <rect key={`${r}-${col}`} x={124 + col * 42} y={56 + r * 44} width="26" height="30" fill="#2b3a4a" opacity=".85" />)),
        <rect key="door" x="182" y="200" width="36" height="40" fill="#2b2b2b" />
      );
      if (kind === 'symmetry') extras.push(<line key="ax" x1="200" y1="0" x2="200" y2="260" stroke="#e8a33d" strokeDasharray="4 6" strokeWidth="1.5" />);
      break;
    case 'shadows':
      extras.push(...Array.from({ length: 6 }).map((_, i) => <polygon key={i} points={`${20 + i * 70},175 ${60 + i * 70},175 ${0 + i * 70},260 ${-40 + i * 70},260`} fill="#000" opacity=".35" />), <Person key="p" x={230} y={230} h={70} fill="#2a241f" />);
      break;
    case 'silhouette':
      extras.push(<g key="j" transform="rotate(-6 220 220)"><Person x={220} y={226} h={80} /></g>, <path key="arm" d="M228 170 L262 140" stroke={SIL} strokeWidth="6" strokeLinecap="round" />);
      break;
    case 'bokeh':
      extras.push(...Array.from({ length: 22 }).map((_, i) => <circle key={i} cx={(i * 73) % 400} cy={40 + ((i * 37) % 160)} r={12 + (i % 4) * 7} fill={['#ffcf6e', '#ff8a5c', '#8ec5ff', '#fff2c8'][i % 4]} opacity={0.18 + (i % 3) * 0.08} />), <Person key="p" x={200} y={260} h={110} fill="#0a0a0f" />);
      break;
    case 'flare':
      extras.push(<circle key="f1" cx="250" cy="120" r="14" fill="#fff" opacity=".18" />, <circle key="f2" cx="210" cy="160" r="24" fill="#ffd27a" opacity=".14" />, <circle key="f3" cx="160" cy="210" r="34" fill="#ff9e5c" opacity=".1" />, <Person key="p" x={150} y={240} h={92} fill="#2a1d18" />);
      break;
    case 'panning':
    case 'motion':
      extras.push(...Array.from({ length: 14 }).map((_, i) => <rect key={i} x={-20 + ((i * 59) % 420)} y={60 + ((i * 23) % 120)} width={140 + (i % 3) * 40} height={3 + (i % 4)} fill={['#e9e2d0', '#8a7a6a', '#c94f3d', '#3c6e9a'][i % 4]} opacity=".55" />));
      extras.push(kind === 'panning' ? <g key="bike" fill={SIL}><circle cx="170" cy="225" r="18" fill="none" stroke={SIL} strokeWidth="4" /><circle cx="235" cy="225" r="18" fill="none" stroke={SIL} strokeWidth="4" /><path d="M170 225 L200 195 L235 225 M200 195 L196 160" stroke={SIL} strokeWidth="4" fill="none" /><circle cx="198" cy="150" r="8" /></g> : <g key="ghosts" opacity=".45">{[0, 1, 2, 3].map((i) => <Person key={i} x={150 + i * 14} y={232} h={72} />)}</g>);
      break;
    case 'longexp':
      extras.push(<rect key="mist" x="0" y="176" width="400" height="84" fill="#c8d6ea" opacity=".35" />, ...Array.from({ length: 7 }).map((_, i) => <rect key={i} x={70 + i * 42} y={140 - i * 2} width="8" height={90 + i * 4} fill={SIL} />));
      break;
    case 'icm':
      extras.push(...Array.from({ length: 40 }).map((_, i) => <rect key={i} x={i * 10} y="0" width="9" height="260" fill={i % 5 === 0 ? '#1d1013' : i % 3 === 0 ? '#ff9c5c' : '#f6b25b'} opacity={0.25 + (i % 4) * 0.12} />));
      break;
    case 'lightpaint':
      extras.push(<path key="lp" d="M60 200 C 100 40, 180 260, 220 100 S 330 60, 350 190" stroke="#4fd1ff" strokeWidth="5" fill="none" />, <path key="lp2" d="M60 200 C 100 40, 180 260, 220 100 S 330 60, 350 190" stroke="#4fd1ff" strokeWidth="14" fill="none" opacity=".2" />, <Person key="p" x={200} y={250} h={80} fill="#15151c" />);
      break;
    case 'minimal':
      extras.push(<Person key="p" x={290} y={206} h={22} />);
      break;
    case 'cinematic':
      extras.push(<rect key="win" x="20" y="40" width="120" height="150" fill="#ffbf66" opacity=".25" />, <Person key="p" x={240} y={240} h={100} fill="#0d0a09" />, <rect key="lb1" x="0" y="0" width="400" height="26" fill="#000" />, <rect key="lb2" x="0" y="234" width="400" height="26" fill="#000" />);
      break;
    case 'abstract':
      extras.push(...Array.from({ length: 9 }).map((_, i) => <circle key={i} cx={200} cy={130} r={110 - i * 12} fill="none" stroke={['#e8a33d', '#c0504d', '#5b7fb8'][i % 3]} strokeWidth={6} opacity=".7" />));
      break;
    case 'refraction':
      extras.push(<circle key="ball" cx="200" cy="150" r="70" fill="#1d1a24" opacity=".35" stroke="#fff" strokeOpacity=".4" />, <circle key="inner" cx="200" cy="172" r="18" fill="#ffcf6e" opacity=".9" />, <rect key="h" x="130" y="135" width="140" height="6" fill="#4a2a3a" opacity=".6" />);
      break;
    case 'birthday':
      extras.push(<rect key="cake" x="140" y="170" width="120" height="60" rx="6" fill="#f2d4c2" />, <rect key="top" x="140" y="160" width="120" height="16" rx="6" fill="#e9a7b6" />, ...[160, 185, 210, 235].map((x) => <g key={x}><rect x={x} y="135" width="5" height="26" fill="#9ad0ff" /><ellipse cx={x + 2.5} cy="128" rx="5" ry="9" fill="#ffcf6e" /><circle cx={x + 2.5} cy="128" r="20" fill="#ffcf6e" opacity=".12" /></g>));
      break;
    case 'waves':
      extras.push(<path key="wv" d="M0 210 Q60 170 120 200 Q170 230 220 195 Q280 160 330 200 Q370 230 400 205 L400 260 L0 260Z" fill="#e9f4f6" opacity=".85" />, <path key="wv2" d="M0 230 Q80 205 160 228 T320 226 T400 230 L400 260 L0 260Z" fill="#7fb4c3" />);
      break;
    case 'golden':
      extras.push(<path key="g" d="M0 210 Q100 190 200 205 T400 200 L400 260 L0 260Z" fill="#7a5a2a" />, <Palm key="p" x={110} y={212} h={130} lean={1} />, <Person key="pp" x={260} y={222} h={64} />);
      break;
    case 'beach':
      extras.push(<g key="umb"><path d="M270 168 Q300 130 330 168Z" fill="#e94f37" /><rect x="299" y="168" width="2" height="40" fill="#555" /></g>);
      break;
    case 'sunrise':
    case 'sunset':
    default:
      break;
  }

  return (
    <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio={anchor === 'bottom' ? 'xMidYMax slice' : 'xMidYMid slice'} role="img" aria-label="Ilustración generada">
      <defs>
        <linearGradient id={`sky${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset=".6" stopColor={mid} />
          <stop offset="1" stopColor={bot} />
        </linearGradient>
        <linearGradient id={`sea${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mid} stopOpacity=".9" />
          <stop offset="1" stopColor={top} />
        </linearGradient>
        <linearGradient id={`wf${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity=".95" />
          <stop offset="1" stopColor="#cfe3ea" stopOpacity=".8" />
        </linearGradient>
        <radialGradient id={`glow${uid}`}>
          <stop offset="0" stopColor={c.sun?.color ?? '#fff'} stopOpacity=".7" />
          <stop offset="1" stopColor={c.sun?.color ?? '#fff'} stopOpacity="0" />
        </radialGradient>
        <filter id={`gray${uid}`}>
          <feColorMatrix type="saturate" values="0" />
        </filter>
      </defs>
      <g filter={c.bw ? `url(#gray${uid})` : undefined}>
        <rect width={W} height={H} fill={`url(#sky${uid})`} />
        {c.sun?.glow && <circle cx={c.sun.x} cy={c.sun.y} r={c.sun.r * 4} fill={`url(#glow${uid})`} />}
        {c.sun && <circle cx={c.sun.x} cy={c.sun.y} r={c.sun.r} fill={c.sun.color} />}
        {c.water && (
          <g>
            <rect x="0" y={horizon} width={W} height={H - horizon} fill={`url(#sea${uid})`} />
            {c.sun &&
              Array.from({ length: 8 }).map((_, i) => (
                <rect key={i} x={c.sun!.x - 30 + (i % 3) * 8} y={horizon + 6 + i * 9} width={60 - i * 5} height="2.5" fill={c.sun!.color} opacity={0.6 - i * 0.06} />
              ))}
          </g>
        )}
        {c.sand && <path d={`M0 ${H - 40} Q200 ${H - 62} ${W} ${H - 48} L${W} ${H} L0 ${H}Z`} fill="#e9d6b0" />}
        {c.ground && <rect x="0" y={horizon + 30} width={W} height={H - horizon - 30} fill={c.ground} />}
        {extras}
      </g>
      {label && (
        <text x={W - 8} y={H - 8} textAnchor="end" fontSize="10" fill="#fff" opacity=".55" fontFamily="system-ui, sans-serif">
          Ilustración generada
        </text>
      )}
    </svg>
  );
}
