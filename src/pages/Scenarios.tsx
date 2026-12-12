import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookMarked, Grid3x3, LayoutList, Search, Zap } from 'lucide-react';
import type { Scenario, ScenarioCategory } from '../types/content';
import { SCENARIOS } from '../data/scenarios';
import { CATEGORY_LABEL } from '../engine/labels';
import { buildFieldPlan } from '../engine/field';
import { formatAperture, formatShutter } from '../engine/exposure';
import { useApp } from '../store/AppStore';
import SceneArt from '../components/SceneArt';
import FieldPlanView from '../components/FieldPlanView';
import { Callout, Difficulty, FavButton, PageHeader, RefList, ScenarioCard } from '../components/ui';
import { href, type Route } from '../router';

export function matchesQuery(s: Scenario, q: string) {
  if (!q) return true;
  const hay = `${s.title} ${s.intent} ${s.keywords.join(' ')} ${CATEGORY_LABEL[s.category]}`.toLowerCase();
  return q.toLowerCase().split(/\s+/).every((w) => hay.includes(w));
}

export function ScenariosPage({ route }: { route: Route }) {
  const initialCat = route.query.get('cat') as ScenarioCategory | null;
  const [cat, setCat] = useState<ScenarioCategory | 'all'>(initialCat ?? 'all');
  const [q, setQ] = useState('');
  const [diff, setDiff] = useState<0 | 1 | 2 | 3>(0);
  const list = SCENARIOS.filter((s) => (cat === 'all' || s.category === cat) && (diff === 0 || s.difficulty === diff) && matchesQuery(s, q));
  return (
    <div>
      <PageHeader eyebrow="Photography Scenarios" title="Escenarios" lead={`${SCENARIOS.length} situaciones reales con ajustes calculados para tu equipo. Cambia de objetivo en My Gear y todas las fichas se recalculan.`} />
      <div className="stack" style={{ marginBottom: 16 }}>
        <div className="search">
          <Search size={18} />
          <input className="input" placeholder="Buscar: playa, perro, bokeh, noche…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar escenarios" />
        </div>
        <div className="chips scroll" role="group" aria-label="Categoría">
          <button className="chip" aria-pressed={cat === 'all'} onClick={() => setCat('all')}>Todos</button>
          {(Object.keys(CATEGORY_LABEL) as ScenarioCategory[]).map((c) => (
            <button key={c} className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{CATEGORY_LABEL[c]}</button>
          ))}
        </div>
        <div className="chips" role="group" aria-label="Dificultad">
          {([0, 1, 2, 3] as const).map((d) => (
            <button key={d} className="chip" aria-pressed={diff === d} onClick={() => setDiff(d)}>{d === 0 ? 'Cualquier nivel' : ['Básico', 'Intermedio', 'Avanzado'][d - 1]}</button>
          ))}
        </div>
      </div>
      <p className="faint" aria-live="polite">{list.length} resultados</p>
      <div className="grid g3 stagger" style={{ marginTop: 8 }}>{list.map((s) => <ScenarioCard key={s.id} s={s} />)}</div>
      {list.length === 0 && <div className="empty">Ningún escenario coincide. Prueba con otra palabra.</div>}
    </div>
  );
}

export function ScenarioDetail({ id }: { id: string }) {
  const s = SCENARIOS.find((x) => x.id === id);
  const { data, pushHistory } = useApp();
  const [lensId, setLensId] = useState('auto');
  useEffect(() => {
    if (s) pushHistory({ kind: 'scenario', id: s.id, title: s.title });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  const plan = useMemo(
    () => (s ? buildFieldPlan({ ...s.preset, lensId, accessoryIds: data.inventory.accessories.map((a) => a.id) }, data.inventory) : null),
    [s, lensId, data.inventory]
  );
  if (!s || !plan) return <div className="empty">Escenario no encontrado. <a href={href('/scenarios')}>Volver</a></div>;
  const missing = (s.requires ?? []).filter((t) => !data.inventory.accessories.some((a) => a.type === t));
  const accName: Record<string, string> = { tripod: 'trípode', nd: 'filtro ND', cpl: 'polarizador', flash: 'flash', reflector: 'reflector', remote: 'disparador remoto', diffuser: 'difusor', other: 'accesorio' };

  return (
    <div>
      <div className="hero" style={{ minHeight: 240 }}>
        <SceneArt kind={s.art} className="bg" />
        <div className="hero-body">
          <div className="eyebrow" style={{ color: '#ffcf6e' }}>{CATEGORY_LABEL[s.category]}</div>
          <h1 className="display" style={{ marginTop: 4 }}>{s.title}</h1>
          <p className="lead" style={{ marginTop: 6 }}>{s.intent}</p>
          <div className="row no-print" style={{ marginTop: 10 }}>
            <Difficulty level={s.difficulty} />
            <FavButton id={s.id} title={s.title} light />
          </div>
        </div>
      </div>

      {s.note && <div style={{ marginTop: 14 }}><Callout tone="warn">{s.note}</Callout></div>}
      {missing.length > 0 && (
        <div style={{ marginTop: 10 }}>
          <Callout tone="warn">
            Esta técnica necesita {missing.map((m) => accName[m]).join(' y ')}, que no tienes registrado. {s.fallback ?? ''} <em>No esperes el mismo resultado.</em>
          </Callout>
        </div>
      )}

      <div className="section"><h2 className="h2">Guía rápida de campo</h2><a href={href(`/field?s=${s.id}`)}>Abrir en el asistente</a></div>
      <div className="card">
        <ol className="list">
          <li><strong>Objetivo:</strong> {plan.lens ? `${plan.lens.brand} ${plan.focalLabel}` : '—'}</li>
          <li><strong>Modo y exposición:</strong> {plan.mode.value} · {formatAperture(plan.aperture.value)} · {plan.mode.value === 'A' ? `ISO AUTO Min. SS ${formatShutter(plan.shutter.value)}` : formatShutter(plan.shutter.value)} · {plan.iso.value}</li>
          <li><strong>Enfoque:</strong> {plan.focusMode.value} · {plan.focusArea.value} · {plan.recognition.value}</li>
          <li><strong>Luz y color:</strong> {plan.metering.value} · {plan.expComp.label.replace('Exposure Comp.: ', '')} · {plan.whiteBalance.value}</li>
          <li><strong>Composición:</strong> {s.compositions[0]}</li>
        </ol>
      </div>

      <div className="section"><h2 className="h2">Composiciones</h2></div>
      <div className="grid g3">
        {s.compositions.map((c, i) => (
          <div className="card" key={c}>
            <div className="eyebrow">Opción {i + 1}</div>
            <p style={{ marginTop: 6 }}>{c}</p>
          </div>
        ))}
      </div>

      <div className="grid g2" style={{ marginTop: 14 }}>
        <div className="card">
          <h3 className="h3">Consejos</h3>
          <ul className="list">{s.tips.map((t) => <li key={t}>{t}</li>)}</ul>
          {s.floridaIdea && (
            <>
              <div className="divider" />
              <div className="eyebrow">En el suroeste de Florida</div>
              <p className="muted" style={{ marginTop: 6 }}>{s.floridaIdea}</p>
            </>
          )}
        </div>
        <div className="card">
          <h3 className="h3">Errores frecuentes</h3>
          <ul className="list">{s.mistakes.map((t) => <li key={t}>{t}</li>)}</ul>
          <div className="divider" />
          <h3 className="h3">Referencias</h3>
          <RefList refs={s.refs} />
        </div>
      </div>

      <div className="section"><h2 className="h2">Configuración para tu equipo</h2></div>
      <div className="chips scroll no-print" style={{ marginBottom: 12 }}>
        <button className="chip" aria-pressed={lensId === 'auto'} onClick={() => setLensId('auto')}>Automático</button>
        {data.inventory.lenses.map((l) => (
          <button key={l.id} className="chip" aria-pressed={lensId === l.id} onClick={() => setLensId(l.id)}>{l.brand} {l.focalMin === l.focalMax ? `${l.focalMin}mm` : `${l.focalMin}-${l.focalMax}mm`}</button>
        ))}
      </div>
      <FieldPlanView plan={plan} />
    </div>
  );
}

export function Explore() {
  const cats = Object.keys(CATEGORY_LABEL) as ScenarioCategory[];
  const art: Record<ScenarioCategory, Scenario['art']> = { people: 'family', landscape: 'pier', nature: 'dog', street: 'night', creative: 'icm' };
  return (
    <div>
      <PageHeader eyebrow="Explore" title="Explorar" lead="Escenarios, fichas de campo y composición." />
      <div className="grid g3">
        <a className="card card-link" href={href('/scenarios')}><Zap size={20} color="var(--accent)" /><h3 className="h3" style={{ marginTop: 8 }}>Escenarios</h3><p className="muted">{SCENARIOS.length} situaciones con ajustes para tu equipo.</p></a>
        <a className="card card-link" href={href('/sheets')}><LayoutList size={20} color="var(--accent)" /><h3 className="h3" style={{ marginTop: 8 }}>Field Cheat Sheets</h3><p className="muted">Fichas rápidas, filtros, impresión y Quick Field Mode.</p></a>
        <a className="card card-link" href={href('/composition')}><Grid3x3 size={20} color="var(--accent)" /><h3 className="h3" style={{ marginTop: 8 }}>Composición</h3><p className="muted">8 técnicas destacadas con superposición.</p></a>
      </div>
      <div className="section"><h2 className="h2">Por categoría</h2></div>
      <div className="grid g3">
        {cats.map((c) => (
          <a key={c} className="card pad-0 card-link scard" href={href(`/scenarios?cat=${c}`)}>
            <SceneArt kind={art[c]} className="art" />
            <div className="body spread"><h3 className="h3">{CATEGORY_LABEL[c]}</h3><span className="faint">{SCENARIOS.filter((s) => s.category === c).length} <ArrowRight size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /></span></div>
          </a>
        ))}
        <a className="card card-link" href={href('/sources')}><BookMarked size={20} color="var(--accent)" /><h3 className="h3" style={{ marginTop: 8 }}>Fuentes y método</h3><p className="muted">Qué se aprovechó de cada PDF y qué errores se corrigieron.</p></a>
      </div>
    </div>
  );
}
