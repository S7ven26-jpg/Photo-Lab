import { useEffect } from 'react';
import type { ReactNode } from 'react';
import {
  Aperture, BookOpen, FlaskConical, Focus, Camera, Compass, Grid3x3, Home, LayoutList, Library, Moon, ScrollText, Sun, User, Zap
} from 'lucide-react';
import { href } from '../router';
import { useApp } from '../store/AppStore';

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  match: (p: string) => boolean;
  soon?: boolean;
}

const I = 18;

const SIDE: { group: string; items: NavItem[] }[] = [
  {
    group: 'Principal',
    items: [
      { to: '/', label: 'Home', icon: <Home size={I} />, match: (p) => p === '/' },
      { to: '/field', label: 'Asistente de campo', icon: <Zap size={I} />, match: (p) => p.startsWith('/field') }
    ]
  },
  {
    group: 'Explorar',
    items: [
      { to: '/scenarios', label: 'Escenarios', icon: <Compass size={I} />, match: (p) => p.startsWith('/scenario') },
      { to: '/sheets', label: 'Field Cheat Sheets', icon: <LayoutList size={I} />, match: (p) => p.startsWith('/sheets') },
      { to: '/composition', label: 'Composición', icon: <Grid3x3 size={I} />, match: (p) => p.startsWith('/composition') }
    ]
  },
  {
    group: 'Aprender',
    items: [
      { to: '/lab', label: 'Exposure Lab', icon: <FlaskConical size={I} />, match: (p) => p.startsWith('/lab') },
      { to: '/lenses', label: 'Lens Lab', icon: <Focus size={I} />, match: (p) => p.startsWith('/lenses') },
      { to: '/sony', label: 'Mapa de menús Sony', icon: <Aperture size={I} />, match: (p) => p.startsWith('/sony') },
      { to: '/learn', label: 'Academia', icon: <BookOpen size={I} />, match: (p) => p.startsWith('/learn'), soon: true }
    ]
  },
  {
    group: 'Tú',
    items: [
      { to: '/gear', label: 'My Gear', icon: <Camera size={I} />, match: (p) => p.startsWith('/gear') },
      { to: '/profile', label: 'Perfil y datos', icon: <User size={I} />, match: (p) => p.startsWith('/profile') },
      { to: '/sources', label: 'Fuentes y método', icon: <Library size={I} />, match: (p) => p.startsWith('/sources') },
      { to: '/roadmap', label: 'Pendiente', icon: <ScrollText size={I} />, match: (p) => p.startsWith('/roadmap') }
    ]
  }
];

const BOTTOM: NavItem[] = [
  { to: '/', label: 'Home', icon: <Home size={22} />, match: (p) => p === '/' },
  { to: '/learn', label: 'Learn', icon: <BookOpen size={22} />, match: (p) => ['/learn', '/lab', '/lenses', '/sony', '/composition', '/roadmap', '/sources'].some((x) => p.startsWith(x)) },
  { to: '/field', label: 'Field', icon: <Zap size={22} />, match: (p) => p.startsWith('/field') },
  { to: '/explore', label: 'Explore', icon: <Compass size={22} />, match: (p) => ['/explore', '/scenario', '/sheets'].some((x) => p.startsWith(x)) },
  { to: '/profile', label: 'Profile', icon: <User size={22} />, match: (p) => p.startsWith('/profile') || p.startsWith('/gear') }
];

export function Logo() {
  return (
    <svg className="brand-mark" viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="14" fill="#141414" />
      <circle cx="32" cy="32" r="19" fill="none" stroke="#e8a33d" strokeWidth="4" />
      <g fill="#e8a33d">
        <path d="M32 13l6 13H22z" />
        <path d="M51 32l-13 6V22z" opacity=".75" />
        <path d="M32 51l-6-13h16z" opacity=".6" />
        <path d="M13 32l13-6v16z" opacity=".45" />
      </g>
      <circle cx="32" cy="32" r="5" fill="#141414" />
    </svg>
  );
}

export function ThemeToggle() {
  const { theme, setTheme } = useApp();
  return (
    <button className="btn icon ghost" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}>
      {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}

/** Inclinación 3D de tarjetas con ratón (no en táctil ni con movimiento reducido). */
function useTilt() {
  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let cur: HTMLElement | null = null;
    const reset = (el: HTMLElement) => {
      el.classList.remove('tilting');
      el.style.removeProperty('--rx');
      el.style.removeProperty('--ry');
    };
    const onMove = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest?.('.card-link, .tilt') as HTMLElement | null;
      if (cur && cur !== el) reset(cur);
      cur = el;
      if (!el) return;
      const b = el.getBoundingClientRect();
      const x = (e.clientX - b.left) / b.width - 0.5;
      const y = (e.clientY - b.top) / b.height - 0.5;
      el.classList.add('tilting');
      el.style.setProperty('--rx', (x * 7).toFixed(2));
      el.style.setProperty('--ry', (-y * 6).toFixed(2));
    };
    const onOut = () => { if (cur) reset(cur); cur = null; };
    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onOut);
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onOut);
    };
  }, []);
}

export default function Layout({ path, children }: { path: string; children: ReactNode }) {
  useTilt();
  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Navegación principal">
        <a className="brand" href={href('/')}>
          <Logo />
          <span>
            <div className="brand-name">PhotoLab</div>
            <div className="brand-tag">Learn · Shoot · Create</div>
          </span>
        </a>
        {SIDE.map((g) => (
          <nav key={g.group} aria-label={g.group}>
            <div className="nav-group">{g.group}</div>
            {g.items.map((it) => (
              <a key={it.to} href={href(it.to)} className={`nav-link ${it.match(path) ? 'active' : ''}`} aria-current={it.match(path) ? 'page' : undefined}>
                {it.icon}
                {it.label}
                {it.soon && <span className="soon">Fase 2</span>}
              </a>
            ))}
          </nav>
        ))}
        <div style={{ marginTop: 'auto', paddingTop: 16 }}>
          <ThemeToggle />
        </div>
      </aside>
      <main className="main" id="main">
        <div className="topbar no-print">
          <a className="brand" href={href('/')}>
            <Logo />
            <span className="brand-name">PhotoLab</span>
          </a>
          <div className="row" style={{ marginLeft: 'auto' }}>
            <ThemeToggle />
          </div>
        </div>
        <div className="page" key={path}>{children}</div>
      </main>
      <nav className="bottomnav" aria-label="Navegación inferior">
        {BOTTOM.map((it) => (
          <a key={it.to} href={href(it.to)} className={`${it.match(path) ? 'active' : ''} ${it.to === '/field' ? 'field-btn' : ''}`} aria-current={it.match(path) ? 'page' : undefined}>
            {it.to === '/field' ? <span className="fab">{it.icon}</span> : it.icon}
            {it.label}
          </a>
        ))}
      </nav>
    </div>
  );
}
