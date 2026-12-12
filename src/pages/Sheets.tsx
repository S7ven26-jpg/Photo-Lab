import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, Printer, Search, X } from 'lucide-react';
import type { LightCondition } from '../types/field';
import type { Scenario } from '../types/content';
import { SCENARIOS } from '../data/scenarios';
import { buildFieldPlan } from '../engine/field';
import { formatAperture, formatShutter } from '../engine/exposure';
import { LIGHT_LABEL } from '../engine/labels';
import { useApp } from '../store/AppStore';
import SceneArt from '../components/SceneArt';
import { Difficulty, FavButton, PageHeader } from '../components/ui';
import { matchesQuery } from './Scenarios';
import { href } from '../router';

type LightGroup = 'all' | 'day' | 'golden' | 'low' | 'indoor';
const LIGHT_GROUP: Record<LightCondition, Exclude<LightGroup, 'all'>> = {
  'harsh-sun': 'day', 'bright-shade': 'day', overcast: 'day', storm: 'day',
  golden: 'golden', backlit: 'golden',
  'blue-hour': 'low', 'night-city': 'low', 'night-dark': 'low',
  'indoor-window': 'indoor', 'indoor-dim': 'indoor'
};
const GROUP_LABEL: Record<LightGroup, string> = { all: 'Toda luz', day: 'Día', golden: 'Golden / contraluz', low: 'Poca luz / noche', indoor: 'Interior' };

function useSheets() {
  const { data } = useApp();
  return useMemo(
    () =>
      SCENARIOS.map((s) => ({
        s,
        plan: buildFieldPlan({ ...s.preset, lensId: 'auto', accessoryIds: data.inventory.accessories.map((a) => a.id) }, data.inventory)
      })),
    [data.inventory]
  );
}

export type Sheet = ReturnType<typeof useSheets>[number];

function shutterText(p: Sheet['plan']) {
  return p.mode.value === 'A' ? `≥${formatShutter(p.shutter.value)}` : formatShutter(p.shutter.value);
}

export function SheetCard({ sh }: { sh: Sheet }) {
  const { s, plan } = sh;
  return (
    <article className="card pad-0 sheet">
      <SceneArt kind={s.art} className="art" />
      <div style={{ padding: 14 }} className="stack">
        <div className="spread">
          <div>
            <a href={href(`/scenario/${s.id}`)} style={{ textDecoration: 'none' }}><h3 className="h3">{s.title}</h3></a>
            <div className="faint">{LIGHT_LABEL[s.preset.light]} · {plan.lens ? `${plan.lens.brand} ${plan.focalLabel}` : 'sin objetivo'}</div>
          </div>
          <div className="no-print"><FavButton id={`sheet:${s.id}`} title={s.title} light /></div>
        </div>
        <div className="vals">
          <div><div className="k">Modo</div><div className="v">{plan.mode.value.replace(' + ISO AUTO', '+Auto')}</div></div>
          <div><div className="k">Apert.</div><div className="v">{formatAperture(plan.aperture.value)}</div></div>
          <div><div className="k">Veloc.</div><div className="v">{shutterText(plan)}</div></div>
          <div><div className="k">ISO</div><div className="v">{plan.iso.value.replace('ISO ', '')}</div></div>
        </div>
        <dl>
          <dt>Enfoque</dt><dd>{plan.focusMode.value} · {plan.focusArea.value}</dd>
          <dt>WB</dt><dd>{plan.whiteBalance.value} · {plan.expComp.value === 'n/a' ? 'EV: manual' : `${plan.expComp.value} EV`}</dd>
          <dt>Composición</dt><dd>{s.compositions[0]}</dd>
          <dt>Problema típico</dt><dd>{s.mistakes[0]}</dd>
          <dt>Alternativa</dt><dd>{plan.alternatives[1].title}: {plan.alternatives[1].settings}</dd>
        </dl>
        <div className="row"><Difficulty level={s.difficulty} />{s.requires?.length ? <span className="tag warn">Accesorios</span> : null}</div>
      </div>
    </article>
  );
}

export function QuickField({ items, start, onClose }: { items: Sheet[]; start: number; onClose: () => void }) {
  const [i, setI] = useState(start);
  const sh = items[i];
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setI((x) => Math.min(items.length - 1, x + 1));
      if (e.key === 'ArrowLeft') setI((x) => Math.max(0, x - 1));
    };
    window.addEventListener('keydown', on);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', on);
      document.body.style.overflow = '';
    };
  }, [items.length, onClose]);
  if (!sh) return null;
  const p = sh.plan;
  return (
    <div className="quick" role="dialog" aria-modal="true" aria-label={`Quick Field Mode: ${sh.s.title}`}>
      <div className="qhead">
        <div className="qtitle">{sh.s.title}</div>
        <span style={{ color: '#aaa', fontSize: 14 }}>{i + 1}/{items.length}</span>
        <button onClick={onClose} aria-label="Cerrar Quick Field Mode"><X size={22} /></button>
      </div>
      <div className="qgrid">
        <div className="qcell"><div className="k">Mode</div><div className="v">{p.mode.value}</div></div>
        <div className="qcell"><div className="k">Lens</div><div className="v">{p.lens ? `${p.focal}mm` : '—'}</div></div>
        <div className="qcell"><div className="k">Aperture</div><div className="v">{formatAperture(p.aperture.value)}</div></div>
        <div className="qcell"><div className="k">Shutter</div><div className="v">{shutterText(p)}</div></div>
        <div className="qcell"><div className="k">ISO</div><div className="v">{p.iso.value.replace('ISO ', '')}</div></div>
        <div className="qcell"><div className="k">Focus</div><div className="v">{p.focusMode.value}</div></div>
        <div className="qcell"><div className="k">WB</div><div className="v">{p.whiteBalance.value}</div></div>
        <div className="qcell"><div className="k">EV</div><div className="v">{p.expComp.value}</div></div>
        <div className="qcell wide"><div className="k">Composición</div><div className="v">{sh.s.compositions[0]}</div></div>
        <div className="qcell wide"><div className="k">Ojo con</div><div className="v">{sh.s.mistakes[0]}</div></div>
      </div>
      <div className="qnav">
        <button disabled={i === 0} onClick={() => setI(i - 1)} aria-label="Ficha anterior"><ChevronLeft size={26} style={{ display: 'inline' }} /> Anterior</button>
        <button disabled={i === items.length - 1} onClick={() => setI(i + 1)} aria-label="Ficha siguiente">Siguiente <ChevronRight size={26} style={{ display: 'inline' }} /></button>
      </div>
    </div>
  );
}

export default function Sheets() {
  const { data, pushHistory } = useApp();
  const all = useSheets();
  const [q, setQ] = useState('');
  const [lens, setLens] = useState('all');
  const [light, setLight] = useState<LightGroup>('all');
  const [diff, setDiff] = useState<0 | 1 | 2 | 3>(0);
  const [favOnly, setFavOnly] = useState(false);
  const [quick, setQuick] = useState<number | null>(null);

  const list = all.filter(
    ({ s, plan }: { s: Scenario; plan: Sheet['plan'] }) =>
      matchesQuery(s, q) &&
      (lens === 'all' || plan.lens?.id === lens) &&
      (light === 'all' || LIGHT_GROUP[s.preset.light] === light) &&
      (diff === 0 || s.difficulty === diff) &&
      (!favOnly || data.favorites.includes(`sheet:${s.id}`) || data.favorites.includes(s.id))
  );

  return (
    <div>
      <PageHeader
        eyebrow="Field Cheat Sheets"
        title="Fichas de campo"
        lead="Lo esencial para consultar con la cámara en la mano. Se recalculan con tu equipo y funcionan sin conexión una vez instalada la app."
        actions={
          <>
            <button className="btn small" onClick={() => window.print()}><Printer size={16} /> Imprimir / PDF</button>
            <button className="btn small primary" disabled={!list.length} onClick={() => { setQuick(0); pushHistory({ kind: 'sheet', id: 'quick', title: 'Quick Field Mode' }); }}>
              <Maximize2 size={16} /> Quick Field Mode
            </button>
          </>
        }
      />
      <div className="stack no-print" style={{ marginBottom: 14 }}>
        <div className="search">
          <Search size={18} />
          <input className="input" placeholder="Buscar por palabra clave" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar fichas" />
        </div>
        <div className="chips scroll" role="group" aria-label="Filtrar por objetivo recomendado">
          <button className="chip" aria-pressed={lens === 'all'} onClick={() => setLens('all')}>Cualquier objetivo</button>
          {data.inventory.lenses.map((l) => (
            <button key={l.id} className="chip" aria-pressed={lens === l.id} onClick={() => setLens(l.id)}>{l.brand} {l.focalMin === l.focalMax ? `${l.focalMin}mm` : `${l.focalMin}-${l.focalMax}`}</button>
          ))}
        </div>
        <div className="chips scroll" role="group" aria-label="Filtrar por iluminación">
          {(Object.keys(GROUP_LABEL) as LightGroup[]).map((g) => (
            <button key={g} className="chip" aria-pressed={light === g} onClick={() => setLight(g)}>{GROUP_LABEL[g]}</button>
          ))}
        </div>
        <div className="chips" role="group" aria-label="Filtrar por dificultad">
          {([0, 1, 2, 3] as const).map((d) => (
            <button key={d} className="chip" aria-pressed={diff === d} onClick={() => setDiff(d)}>{d === 0 ? 'Todas' : ['Básico', 'Intermedio', 'Avanzado'][d - 1]}</button>
          ))}
          <button className="chip" aria-pressed={favOnly} onClick={() => setFavOnly(!favOnly)}>Solo favoritas</button>
        </div>
      </div>
      <p className="faint no-print" aria-live="polite">{list.length} fichas · “Imprimir / PDF” abre el diálogo del navegador, donde puedes elegir “Guardar como PDF”.</p>
      <div className="sheet-grid stagger" style={{ marginTop: 8 }}>{list.map((sh) => <SheetCard key={sh.s.id} sh={sh} />)}</div>
      {list.length === 0 && <div className="empty">No hay fichas con esos filtros.</div>}
      {quick !== null && <QuickField items={list} start={quick} onClose={() => setQuick(null)} />}
    </div>
  );
}
