import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, RotateCcw, Wand2 } from 'lucide-react';
import type { CreativeIntent, Distance, FieldInput, Genre, LightCondition, MotionLevel, TimeOfDay } from '../types/field';
import { buildFieldPlan } from '../engine/field';
import { DISTANCE_LABEL, GENRE_LABEL, INTENT_LABEL, LIGHT_LABEL, MOTION_LABEL, TIME_LABEL } from '../engine/labels';
import { shortLensLabel } from '../engine/lens';
import { useApp } from '../store/AppStore';
import { SCENARIOS } from '../data/scenarios';
import FieldPlanView from '../components/FieldPlanView';
import { Callout, PageHeader, useToast } from '../components/ui';
import { href, type Route } from '../router';

const GENRE_DESC: Partial<Record<Genre, string>> = {
  portrait: 'Una persona, retrato', family: 'Grupo o familia', kids: 'Niños en acción', pets: 'Perros, gatos',
  seascape: 'Playa, olas, muelle', sunset: 'Sol en el encuadre', landscape: 'Escena amplia', street: 'Vida urbana',
  architecture: 'Edificios', interior: 'Espacios interiores', closeup: 'Flores, detalles', wildlife: 'Aves y fauna',
  night: 'Ciudad de noche', motion: 'Barridos, ICM', silhouette: 'Perfiles a contraluz', event: 'Fiestas en casa', travel: 'Lugar + gente'
};
const LIGHT_DESC: Record<LightCondition, string> = {
  'harsh-sun': 'Mediodía, sombras duras', 'bright-shade': 'Sombra con cielo abierto', overcast: 'Cielo cubierto', golden: 'Sol bajo y cálido',
  backlit: 'Sol detrás del sujeto', 'blue-hour': 'Tras la puesta', storm: 'Nubes oscuras', 'indoor-window': 'Luz de ventana',
  'indoor-dim': 'Lámparas, velas', 'night-city': 'Farolas, neones', 'night-dark': 'Casi sin luz'
};
const MOTION_DESC: Record<MotionLevel, string> = {
  static: 'Posa o no se mueve', slight: 'Gestos, conversación', walking: 'Paseo tranquilo', running: 'Juego, trote', fast: 'Sprint, vuelo, salpicaduras'
};
const INTENT_DESC: Record<CreativeIntent, string> = {
  natural: 'Fiel a la escena', isolate: 'Fondo desenfocado', 'all-sharp': 'Profundidad total', freeze: 'Congelar la acción',
  'show-motion': 'Estelas y barridos', dramatic: 'Contraste y sombra', silhouette: 'Sujeto en negro', 'soft-bright': 'High-key, aireado'
};

const DEFAULT_INPUT: FieldInput = {
  genre: 'family', light: 'golden', motion: 'slight', place: 'outdoor', time: 'sunset', intent: 'natural', lensId: 'auto', distance: 'mid', accessoryIds: []
};

type StepKey = 'genre' | 'light' | 'motion' | 'place' | 'intent' | 'lens' | 'acc';
const STEPS: { key: StepKey; title: string }[] = [
  { key: 'genre', title: '¿Qué vas a fotografiar?' },
  { key: 'light', title: '¿Cómo es la luz?' },
  { key: 'motion', title: '¿Se mueve el sujeto?' },
  { key: 'place', title: '¿Dónde y cuándo?' },
  { key: 'intent', title: '¿Qué resultado buscas?' },
  { key: 'lens', title: 'Objetivo y distancia' },
  { key: 'acc', title: 'Accesorios disponibles' }
];

function Opt<T extends string>({ value, current, onPick, title, desc }: { value: T; current: T | undefined; onPick: (v: T) => void; title: string; desc?: string }) {
  return (
    <button className="opt" aria-pressed={current === value} onClick={() => onPick(value)}>
      <span className="t">{title}</span>
      {desc && <span className="d">{desc}</span>}
    </button>
  );
}

export default function Field({ route }: { route: Route }) {
  const { data, update, pushHistory } = useApp();
  const inv = data.inventory;
  const fromScenario = route.query.get('s');
  const scenario = SCENARIOS.find((s) => s.id === fromScenario);
  const [input, setInput] = useState<FieldInput>(() => {
    if (scenario) return { ...scenario.preset, lensId: 'auto', accessoryIds: inv.accessories.map((a) => a.id) };
    return data.lastField ?? { ...DEFAULT_INPUT, accessoryIds: inv.accessories.map((a) => a.id) };
  });
  const [step, setStep] = useState(0);
  const [showResult, setShowResult] = useState(!!scenario || route.query.get('r') === '1');
  const [toast, notify] = useToast();

  useEffect(() => {
    if (scenario) {
      setInput({ ...scenario.preset, lensId: 'auto', accessoryIds: inv.accessories.map((a) => a.id) });
      setShowResult(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromScenario]);

  // Si el objetivo elegido ya no existe en el inventario, vuelve a automático
  useEffect(() => {
    if (input.lensId !== 'auto' && !inv.lenses.some((l) => l.id === input.lensId)) setInput((i) => ({ ...i, lensId: 'auto' }));
  }, [inv.lenses, input.lensId]);

  const plan = useMemo(() => buildFieldPlan(input, inv), [input, inv]);
  const set = <K extends keyof FieldInput>(k: K, v: FieldInput[K]) => setInput((i) => ({ ...i, [k]: v }));
  const pick = <K extends keyof FieldInput>(k: K) => (v: FieldInput[K]) => {
    set(k, v);
    if (step < STEPS.length - 1) setTimeout(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 120);
  };

  const generate = () => {
    setShowResult(true);
    update((d) => ({ ...d, lastField: input }));
    pushHistory({ kind: 'field', id: `${input.genre}-${input.light}`, title: `${GENRE_LABEL[input.genre]} · ${LIGHT_LABEL[input.light]}` });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const save = () => {
    const title = `${GENRE_LABEL[input.genre]} · ${LIGHT_LABEL[input.light]} · ${INTENT_LABEL[input.intent]}`;
    update((d) => ({ ...d, savedPlans: [{ id: `p${Date.now()}`, title, input, at: new Date().toISOString() }, ...d.savedPlans].slice(0, 50) }));
    notify('Ficha guardada en tu perfil');
  };

  const cur = STEPS[step];

  if (showResult) {
    return (
      <div>
        <PageHeader
          eyebrow="Smart Field Assistant"
          title={scenario ? scenario.title : `${GENRE_LABEL[input.genre]} · ${LIGHT_LABEL[input.light]}`}
          lead={
            <>
              {MOTION_LABEL[input.motion]} · {input.place === 'indoor' ? 'Interior' : 'Exterior'}
              {input.time ? ` · ${TIME_LABEL[input.time]}` : ''} · {INTENT_LABEL[input.intent]} · {DISTANCE_LABEL[input.distance]}
            </>
          }
          actions={
            <>
              <button className="btn small" onClick={() => { setShowResult(false); setStep(0); }}><Wand2 size={16} /> Ajustar datos</button>
              <button className="btn small primary" onClick={save}><Bookmark size={16} /> Guardar ficha</button>
            </>
          }
        />
        {scenario && (
          <p className="faint no-print" style={{ marginTop: -8, marginBottom: 14 }}>
            Preajuste del escenario <a href={href(`/scenario/${scenario.id}`)}>{scenario.title}</a>. Cambia cualquier dato con “Ajustar datos”.
          </p>
        )}
        <div className="chips scroll no-print" style={{ marginBottom: 14 }} aria-label="Cambiar objetivo">
          <button className="chip" aria-pressed={input.lensId === 'auto'} onClick={() => set('lensId', 'auto')}>Automático</button>
          {inv.lenses.map((l) => (
            <button key={l.id} className="chip" aria-pressed={input.lensId === l.id} onClick={() => set('lensId', l.id)}>{shortLensLabel(l)}</button>
          ))}
        </div>
        <FieldPlanView plan={plan} />
        {toast}
      </div>
    );
  }

  return (
    <div>
      <PageHeader eyebrow="Smart Field Assistant" title="What do you want to photograph today?" lead="Responde solo lo que sepas; cada paso tiene un valor por defecto razonable. Puedes ver la recomendación en cualquier momento." />
      <div className="stack" style={{ gap: 14 }}>
        <div className="progress" aria-hidden><span style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
        <div className="steps-dots no-print">
          {STEPS.map((s, i) => (
            <button key={s.key} className={i === step ? 'cur' : i < step ? 'done' : ''} onClick={() => setStep(i)} aria-current={i === step ? 'step' : undefined}>
              {i + 1}. {s.title.replace(/[¿?]/g, '')}
            </button>
          ))}
        </div>
        <section className="wizard-step card" aria-labelledby="step-title">
          <h2 className="h2" id="step-title">{cur.title}</h2>
          {cur.key === 'genre' && (
            <div className="opt-grid">
              {(Object.keys(GENRE_LABEL) as Genre[]).map((g) => <Opt key={g} value={g} current={input.genre} onPick={pick('genre')} title={GENRE_LABEL[g]} desc={GENRE_DESC[g]} />)}
            </div>
          )}
          {cur.key === 'light' && (
            <div className="opt-grid">
              {(Object.keys(LIGHT_LABEL) as LightCondition[]).map((l) => <Opt key={l} value={l} current={input.light} onPick={pick('light')} title={LIGHT_LABEL[l]} desc={LIGHT_DESC[l]} />)}
            </div>
          )}
          {cur.key === 'motion' && (
            <div className="opt-grid">
              {(Object.keys(MOTION_LABEL) as MotionLevel[]).map((m) => <Opt key={m} value={m} current={input.motion} onPick={pick('motion')} title={MOTION_LABEL[m]} desc={MOTION_DESC[m]} />)}
            </div>
          )}
          {cur.key === 'place' && (
            <>
              <div className="chips">
                <button className="chip" aria-pressed={input.place === 'outdoor'} onClick={() => set('place', 'outdoor')}>Exterior</button>
                <button className="chip" aria-pressed={input.place === 'indoor'} onClick={() => set('place', 'indoor')}>Interior</button>
              </div>
              <div className="faint">Hora aproximada (opcional)</div>
              <div className="chips">
                {(Object.keys(TIME_LABEL) as TimeOfDay[]).map((t) => (
                  <button key={t} className="chip" aria-pressed={input.time === t} onClick={() => set('time', input.time === t ? undefined : t)}>{TIME_LABEL[t]}</button>
                ))}
              </div>
            </>
          )}
          {cur.key === 'intent' && (
            <div className="opt-grid">
              {(Object.keys(INTENT_LABEL) as CreativeIntent[]).map((c) => <Opt key={c} value={c} current={input.intent} onPick={pick('intent')} title={INTENT_LABEL[c]} desc={INTENT_DESC[c]} />)}
            </div>
          )}
          {cur.key === 'lens' && (
            <>
              <div className="opt-grid">
                <Opt value="auto" current={input.lensId} onPick={(v) => set('lensId', v)} title="Elige por mí" desc="El asistente compara tus objetivos" />
                {inv.lenses.map((l) => <Opt key={l.id} value={l.id} current={input.lensId} onPick={(v) => set('lensId', v)} title={shortLensLabel(l)} desc={l.model} />)}
              </div>
              {inv.lenses.length === 0 && <Callout tone="warn">No hay objetivos en <a href={href('/gear')}>My Gear</a>.</Callout>}
              <div className="faint">Distancia aproximada al sujeto</div>
              <div className="chips">
                {(Object.keys(DISTANCE_LABEL) as Distance[]).map((d) => (
                  <button key={d} className="chip" aria-pressed={input.distance === d} onClick={() => set('distance', d)}>{DISTANCE_LABEL[d]}</button>
                ))}
              </div>
            </>
          )}
          {cur.key === 'acc' && (
            <>
              {inv.accessories.length === 0 ? (
                <Callout>
                  No tienes accesorios registrados, así que el asistente no asumirá trípode, filtros ni flash. Si los compras, añádelos en <a href={href('/gear')}>My Gear</a> y las recomendaciones cambiarán.
                </Callout>
              ) : (
                <div className="chips">
                  {inv.accessories.map((a) => {
                    const on = input.accessoryIds.includes(a.id);
                    return (
                      <button key={a.id} className="chip" aria-pressed={on} onClick={() => set('accessoryIds', on ? input.accessoryIds.filter((x) => x !== a.id) : [...input.accessoryIds, a.id])}>
                        {a.name}
                      </button>
                    );
                  })}
                </div>
              )}
              <p className="faint">Marca solo lo que llevas hoy contigo.</p>
            </>
          )}
        </section>
        <div className="spread no-print">
          <div className="row">
            <button className="btn" disabled={step === 0} onClick={() => setStep((s) => s - 1)}><ArrowLeft size={16} /> Atrás</button>
            {step < STEPS.length - 1 && <button className="btn" onClick={() => setStep((s) => s + 1)}>Siguiente <ArrowRight size={16} /></button>}
          </div>
          <div className="row">
            <button className="btn ghost small" onClick={() => { setInput({ ...DEFAULT_INPUT, accessoryIds: inv.accessories.map((a) => a.id) }); setStep(0); }} aria-label="Reiniciar"><RotateCcw size={16} /></button>
            <button className="btn primary" onClick={generate}><Wand2 size={16} /> Ver recomendación</button>
          </div>
        </div>
      </div>
    </div>
  );
}
