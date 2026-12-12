import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { AlertTriangle, BookMarked, Heart, Info } from 'lucide-react';
import type { CompositionTechnique, PdfRef, Scenario } from '../types/content';
import { DOCS } from '../data/sources';
import { useApp } from '../store/AppStore';
import { href } from '../router';
import SceneArt from './SceneArt';
import { CATEGORY_LABEL, DIFFICULTY_LABEL } from '../engine/labels';

export function Callout({ tone = 'info', children }: { tone?: 'info' | 'warn' | 'bad'; children: ReactNode }) {
  return (
    <div className={`callout ${tone}`} role={tone === 'bad' ? 'alert' : undefined}>
      {tone === 'info' ? <Info size={18} /> : <AlertTriangle size={18} />}
      <div>{children}</div>
    </div>
  );
}

export function FavButton({ id, title, light }: { id: string; title: string; light?: boolean }) {
  const { isFavorite, toggleFavorite } = useApp();
  const on = isFavorite(id);
  return (
    <button
      className={light ? 'btn small' : 'icon-btn'}
      aria-pressed={on}
      aria-label={on ? `Quitar ${title} de favoritos` : `Guardar ${title} en favoritos`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFavorite(id);
      }}
    >
      <Heart size={18} fill={on ? 'currentColor' : 'none'} />
      {light && (on ? 'Guardado' : 'Guardar')}
    </button>
  );
}

export function Difficulty({ level }: { level: 1 | 2 | 3 }) {
  return (
    <span className="tag" title={`Dificultad: ${DIFFICULTY_LABEL[level]}`}>
      {'●'.repeat(level)}
      <span style={{ opacity: 0.35 }}>{'●'.repeat(3 - level)}</span> {DIFFICULTY_LABEL[level]}
    </span>
  );
}

export function ScenarioCard({ s }: { s: Scenario }) {
  return (
    <a className="card pad-0 card-link scard" href={href(`/scenario/${s.id}`)}>
      <div className="fav">
        <FavButton id={s.id} title={s.title} />
      </div>
      <SceneArt kind={s.art} className="art" />
      <div className="body">
        <div className="faint">{CATEGORY_LABEL[s.category]}</div>
        <h3 className="h3" style={{ margin: '2px 0 6px' }}>{s.title}</h3>
        <p className="muted" style={{ fontSize: 14 }}>{s.intent}</p>
        <div className="row">
          <Difficulty level={s.difficulty} />
          {s.requires?.length ? <span className="tag warn">Requiere accesorios</span> : null}
        </div>
      </div>
    </a>
  );
}

export function RefList({ refs }: { refs: PdfRef[] }) {
  return (
    <ul className="list">
      {refs.map((r, i) => (
        <li key={i}>
          <BookMarked size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 6 }} />
          <strong>{DOCS[r.doc].title}</strong> — p. {r.pages}
          {r.note ? ` (${r.note})` : ''}
        </li>
      ))}
    </ul>
  );
}

export function useToast(): [ReactNode, (msg: string) => void] {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 2600);
    return () => clearTimeout(t);
  }, [msg]);
  return [msg ? <div className="toast" role="status">{msg}</div> : null, setMsg];
}

export function Overlay({ kind }: { kind: CompositionTechnique['overlay'] }) {
  const s = { stroke: '#e8a33d', strokeWidth: 1.6, fill: 'none', opacity: 0.95 } as const;
  return (
    <svg className="ov" viewBox="0 0 400 260" preserveAspectRatio="none" aria-hidden>
      {kind === 'thirds' && (
        <g {...s} strokeDasharray="5 5">
          <line x1="133" y1="0" x2="133" y2="260" />
          <line x1="267" y1="0" x2="267" y2="260" />
          <line x1="0" y1="87" x2="400" y2="87" />
          <line x1="0" y1="173" x2="400" y2="173" />
          {[[133, 87], [267, 87], [133, 173], [267, 173]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="5" fill="#e8a33d" />)}
        </g>
      )}
      {kind === 'golden' && (
        <g {...s} strokeDasharray="5 5">
          <line x1="153" y1="0" x2="153" y2="260" />
          <line x1="247" y1="0" x2="247" y2="260" />
          <line x1="0" y1="99" x2="400" y2="99" />
          <line x1="0" y1="161" x2="400" y2="161" />
          <path d="M247 260 A 153 161 0 0 1 400 99 A 94 99 0 0 1 247 0" />
        </g>
      )}
      {kind === 'leading' && (
        <g {...s}>
          <line x1="0" y1="260" x2="200" y2="176" />
          <line x1="400" y1="260" x2="200" y2="176" />
          <circle cx="200" cy="176" r="8" />
        </g>
      )}
      {kind === 'symmetry' && <line x1="200" y1="0" x2="200" y2="260" {...s} strokeDasharray="6 6" />}
      {kind === 'frame' && <rect x="40" y="26" width="320" height="208" rx="6" {...s} strokeWidth={5} />}
      {kind === 'negative' && (
        <g {...s}>
          <rect x="270" y="170" width="50" height="50" />
          <text x="20" y="40" fill="#e8a33d" stroke="none" fontSize="13" fontFamily="system-ui">espacio negativo</text>
        </g>
      )}
      {kind === 'diagonal' && <line x1="0" y1="260" x2="400" y2="0" {...s} strokeDasharray="6 6" />}
      {kind === 'layers' && (
        <g {...s} strokeDasharray="4 6">
          <line x1="0" y1="230" x2="400" y2="230" />
          <line x1="0" y1="190" x2="400" y2="190" />
          <line x1="0" y1="140" x2="400" y2="140" />
          <text x="8" y="252" fill="#e8a33d" stroke="none" fontSize="12" fontFamily="system-ui">primer plano</text>
          <text x="8" y="184" fill="#e8a33d" stroke="none" fontSize="12" fontFamily="system-ui">sujeto</text>
          <text x="8" y="134" fill="#e8a33d" stroke="none" fontSize="12" fontFamily="system-ui">fondo</text>
        </g>
      )}
    </svg>
  );
}

export function PageHeader({ eyebrow, title, lead, actions }: { eyebrow?: string; title: string; lead?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="fade-in" style={{ marginBottom: 18 }}>
      <div className="spread" style={{ alignItems: 'flex-start' }}>
        <div>
          {eyebrow && <div className="eyebrow">{eyebrow}</div>}
          <h1 className="display" style={{ marginTop: 6 }}>{title}</h1>
        </div>
        {actions && <div className="row no-print">{actions}</div>}
      </div>
      {lead && <p className="lead" style={{ marginTop: 10 }}>{lead}</p>}
    </header>
  );
}
