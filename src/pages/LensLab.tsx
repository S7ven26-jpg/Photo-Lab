import { useMemo, useState } from 'react';
import { Camera, Plus } from 'lucide-react';
import type { Lens } from '../types/gear';
import { useApp } from '../store/AppStore';
import LensView from '../components/LensView';
import { Callout, PageHeader } from '../components/ui';
import { APERTURE_STOPS, formatAperture, formatMeters, log2 } from '../engine/exposure';
import { APSC_SONY, HYPOTHETICAL, apscEquivalent, distanceForSameSize, focalView, fov, frameSizeAt } from '../engine/lenslab';
import { isZoom, maxApertureAt, mfdAt, shortLensLabel } from '../engine/lens';
import { buildFieldPlan } from '../engine/field';
import { SCENARIOS } from '../data/scenarios';
import { href } from '../router';

type Tab = 'focals' | 'mine' | 'calc' | 'apsc' | 'hypo';
const TABS: [Tab, string][] = [
  ['focals', 'Focales y perspectiva'],
  ['mine', 'Tus objetivos'],
  ['calc', 'Calculadora DOF / FOV'],
  ['apsc', 'Full Frame vs APS-C'],
  ['hypo', 'Objetivo hipotético']
];

const BASE_FOCALS = [24, 28, 35, 50, 70];

function coverage(lenses: Lens[], focal: number) {
  const ok = lenses.filter((l) => focal >= l.focalMin && focal <= l.focalMax);
  if (!ok.length) return null;
  const best = ok.reduce((a, b) => (maxApertureAt(a, focal) <= maxApertureAt(b, focal) ? a : b));
  return { lens: best, n: maxApertureAt(best, focal) };
}

const toLog = (v: number, min: number, max: number) => (Math.log(v / min) / Math.log(max / min)) * 100;
const fromLog = (x: number, min: number, max: number) => min * Math.pow(max / min, x / 100);

function LogSlider({ id, label, value, min, max, onChange, fmt = formatMeters }: { id: string; label: string; value: number; min: number; max: number; onChange: (v: number) => void; fmt?: (v: number) => string }) {
  return (
    <div className="ctl">
      <div className="spread"><label htmlFor={id}>{label}</label><output className="mono">{fmt(value)}</output></div>
      <input id={id} type="range" min={0} max={100} step={0.5} value={toLog(value, min, max)} onChange={(e) => onChange(Math.round(fromLog(Number(e.target.value), min, max) * 10) / 10)} />
    </div>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return <div><span>{k}</span><b>{v}</b></div>;
}

// ---------------- Focales y perspectiva ----------------
function FocalsTab({ lenses }: { lenses: Lens[] }) {
  const [mode, setMode] = useState<'same-position' | 'same-size'>('same-size');
  const [dist, setDist] = useState(4);
  const [bg, setBg] = useState(20);
  const [wideOpen, setWideOpen] = useState(true);
  const [fixedN, setFixedN] = useState(4);
  const focals = BASE_FOCALS;

  return (
    <div className="stack" style={{ gap: 14 }}>
      <div className="card stack">
        <div className="seg" role="group" aria-label="Tipo de comparación">
          <button aria-pressed={mode === 'same-size'} onClick={() => setMode('same-size')}>Mismo tamaño de sujeto</button>
          <button aria-pressed={mode === 'same-position'} onClick={() => setMode('same-position')}>Misma posición de cámara</button>
        </div>
        {mode === 'same-position' ? (
          <Callout>Sin moverte, cambiar de 24 a 70 mm <strong>solo recorta</strong>: las proporciones entre la persona, las palmeras y la ciudad no cambian. Fíjate en el recuadro cian de cada vista: es lo que vería la siguiente focal desde el mismo sitio.</Callout>
        ) : (
          <Callout>Ahora te mueves para que la persona ocupe lo mismo. Con más focal estás más lejos y el fondo <strong>parece</strong> más grande y cercano (la llamada compresión). No lo causa la focal, sino tu nueva posición: la perspectiva depende de dónde está la cámara.</Callout>
        )}
        <div className="grid g2">
          <LogSlider id="ll-d" label={mode === 'same-size' ? 'Distancia al sujeto con 35 mm' : 'Distancia al sujeto'} value={dist} min={0.8} max={15} onChange={setDist} />
          <LogSlider id="ll-b" label="Palmeras detrás del sujeto" value={bg} min={2} max={150} onChange={setBg} />
        </div>
        <div className="row">
          <label className="toggle"><input type="checkbox" checked={wideOpen} onChange={(e) => setWideOpen(e.target.checked)} /> Apertura máxima de tu objetivo en cada focal</label>
          {!wideOpen && (
            <select className="input" style={{ width: 110 }} value={fixedN} onChange={(e) => setFixedN(Number(e.target.value))} aria-label="Apertura fija">
              {[2.8, 4, 5.6, 8, 11].map((n) => <option key={n} value={n}>{formatAperture(n)}</option>)}
            </select>
          )}
        </div>
      </div>
      <div className="grid g3 stagger">
        {focals.map((f, i) => {
          const cov = coverage(lenses, f);
          const n = wideOpen ? cov?.n ?? 2.8 : Math.max(fixedN, cov?.n ?? 0);
          const d = mode === 'same-size' ? distanceForSameSize(35, dist, f) : dist;
          const v = focalView(f, d, n, bg);
          return (
            <div key={f} className="card pad-0 lens-card">
              <LensView focal={f} subjectM={d} bgBehindM={bg} aperture={n} label={`${f} mm`} showGuide={mode === 'same-position' && focals[i + 1] ? { focal: focals[i + 1] } : null} />
              <div style={{ padding: 12 }}>
                <div className="faint">{cov ? `${shortLensLabel(cov.lens)} · ${formatAperture(Math.round(n * 10) / 10)}` : 'Ninguno de tus objetivos llega a esta focal'}</div>
                <div className="lab-metrics">
                  <Stat k="Distancia" v={formatMeters(d)} />
                  <Stat k="Ángulo horiz." v={`${v.fovH.toFixed(0)}°`} />
                  <Stat k="Ancho de escena" v={formatMeters(v.frameW)} />
                  <Stat k="Desenfoque fondo" v={`${v.bgBlurPct.toFixed(1)} %`} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <p className="faint">Ilustraciones generadas con proyección real: persona de 1,70 m, palmeras de 9 m, cámara a 1,5 m de altura. El desenfoque es una aproximación de lente delgada.</p>
    </div>
  );
}

// ---------------- Tus objetivos ----------------
const SITUATIONS = ['retrato-individual', 'retrato-familiar', 'cumpleanos', 'nocturna-urbana', 'retrato-ambiental', 'perros-movimiento', 'playas', 'edificios', 'flores', 'viaje-calle'];

function MineTab({ lenses }: { lenses: Lens[] }) {
  const { data } = useApp();
  const situations = useMemo(
    () =>
      SITUATIONS.map((id) => SCENARIOS.find((s) => s.id === id)!).filter(Boolean).map((s) => ({
        s,
        plan: buildFieldPlan({ ...s.preset, lensId: 'auto', accessoryIds: [] }, data.inventory)
      })),
    [data.inventory]
  );
  if (!lenses.length) return <Callout tone="warn">Añade objetivos en <a href={href('/gear')}>My Gear</a>.</Callout>;
  const zoom = lenses.find(isZoom);
  const prime = lenses.find((l) => !isZoom(l));

  return (
    <div className="stack" style={{ gap: 14 }}>
      <div className="card" style={{ overflowX: 'auto' }}>
        <table className="simple">
          <thead><tr><th></th>{lenses.map((l) => <th key={l.id}>{shortLensLabel(l)}</th>)}</tr></thead>
          <tbody>
            <tr><td>Focal</td>{lenses.map((l) => <td key={l.id} className="mono">{isZoom(l) ? `${l.focalMin}–${l.focalMax} mm` : `${l.focalMin} mm`}</td>)}</tr>
            <tr><td>Ángulo horizontal</td>{lenses.map((l) => <td key={l.id} className="mono">{isZoom(l) ? `${fov(l.focalMax).h.toFixed(0)}–${fov(l.focalMin).h.toFixed(0)}°` : `${fov(l.focalMin).h.toFixed(0)}°`}</td>)}</tr>
            <tr><td>Apertura máxima</td>{lenses.map((l) => <td key={l.id} className="mono">{formatAperture(l.maxApertureWide)}</td>)}</tr>
            <tr><td>Luz frente a f/2.8</td>{lenses.map((l) => { const st = log2((2.8 * 2.8) / (l.maxApertureWide ** 2)); return <td key={l.id} className="mono">{st > 0.05 ? `+${st.toFixed(1)} pasos` : st < -0.05 ? `${st.toFixed(1)} pasos` : 'igual'}</td>; })}</tr>
            <tr><td>Índice de desenfoque (focal/f)</td>{lenses.map((l) => <td key={l.id} className="mono">{(l.focalMax / maxApertureAt(l, l.focalMax)).toFixed(0)}</td>)}</tr>
            <tr><td>Enfoque mínimo</td>{lenses.map((l) => <td key={l.id} className="mono">{Math.round(l.mfdWideM * 100)}{l.mfdTeleM !== l.mfdWideM ? `–${Math.round(l.mfdTeleM * 100)}` : ''} cm{l.maxMagnification ? ` · 1:${(1 / l.maxMagnification).toFixed(1)}` : ''}</td>)}</tr>
            <tr><td>Peso</td>{lenses.map((l) => <td key={l.id} className="mono">{l.weightG ? `${l.weightG} g` : '—'}</td>)}</tr>
            <tr><td>Filtro</td>{lenses.map((l) => <td key={l.id} className="mono">{l.filterMm ? `${l.filterMm} mm` : '—'}</td>)}</tr>
          </tbody>
        </table>
      </div>

      {zoom && prime && prime.focalMin >= zoom.focalMin && prime.focalMin <= zoom.focalMax && (
        <>
          <div className="section"><h2 className="h2">A {prime.focalMin} mm, cara a cara</h2></div>
          <div className="grid g2">
            {[zoom, prime].map((l) => {
              const n = maxApertureAt(l, prime.focalMin);
              const v = focalView(prime.focalMin, 2, n, 15);
              return (
                <div key={l.id} className="card pad-0">
                  <LensView focal={prime.focalMin} subjectM={2} bgBehindM={15} aperture={n} label={`${shortLensLabel(l)} · ${formatAperture(n)}`} />
                  <div style={{ padding: 12 }} className="lab-metrics">
                    <Stat k="Zona nítida a 2 m" v={formatMeters(v.dof.total)} />
                    <Stat k="Desenfoque fondo" v={`${v.bgBlurPct.toFixed(1)} %`} />
                  </div>
                </div>
              );
            })}
          </div>
          <Callout>
            A la misma focal, {shortLensLabel(prime)} recoge {log2((maxApertureAt(zoom, prime.focalMin) ** 2) / (prime.maxApertureWide ** 2)).toFixed(1)} pasos más de luz y desenfoca más,
            {prime.weightG && zoom.weightG ? ` pesando ${zoom.weightG - prime.weightG} g menos.` : '.'} Pero si puedes alejarte, {shortLensLabel(zoom)} a {zoom.focalMax} mm {formatAperture(maxApertureAt(zoom, zoom.focalMax))} desenfoca aún más el fondo con el mismo encuadre (índice {(zoom.focalMax / maxApertureAt(zoom, zoom.focalMax)).toFixed(0)} frente a {(prime.focalMin / prime.maxApertureWide).toFixed(0)}).
          </Callout>
        </>
      )}

      <div className="section"><h2 className="h2">¿Cuál me llevo?</h2></div>
      <div className="grid g2 stagger">
        {situations.map(({ s, plan }) => (
          <a key={s.id} className="card card-link" href={href(`/scenario/${s.id}`)}>
            <div className="spread"><h3 className="h3">{s.title}</h3><span className="tag accent">{plan.lens ? `${plan.lens.brand} ${plan.focal} mm` : '—'}</span></div>
            <p className="muted" style={{ fontSize: 14, marginTop: 6 }}>{plan.lensReason}</p>
          </a>
        ))}
      </div>
      <p className="faint">La elección sale del mismo motor que el asistente de campo; si añades un objetivo en My Gear, esta lista cambia.</p>
    </div>
  );
}

// ---------------- Calculadora ----------------
function CalcTab({ lenses }: { lenses: Lens[] }) {
  const all = [...lenses, ...HYPOTHETICAL];
  const [lensId, setLensId] = useState(lenses[0]?.id ?? HYPOTHETICAL[0].id);
  const lens = all.find((l) => l.id === lensId) ?? all[0];
  const [focal, setFocal] = useState(Math.min(lens.focalMax, Math.max(lens.focalMin, 50)));
  const f = Math.min(lens.focalMax, Math.max(lens.focalMin, focal));
  const wide = maxApertureAt(lens, f);
  const stops = APERTURE_STOPS.filter((a) => a >= wide - 0.05 && a <= lens.minAperture);
  const [n, setN] = useState(4);
  const N = stops.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a), stops[0]);
  const [dist, setDist] = useState(3);
  const [crop, setCrop] = useState(1);
  const mfd = mfdAt(lens, f);
  const D = Math.max(dist, mfd);
  const v = focalView(f, D, N, 1e6, crop);
  const fv = fov(f, crop);
  const fr = frameSizeAt(f, D, crop);

  return (
    <div className="grid g2" style={{ alignItems: 'start' }}>
      <div className="card stack">
        <label className="field">Objetivo
          <select className="input" value={lens.id} onChange={(e) => setLensId(e.target.value)}>
            <optgroup label="Tu equipo">{lenses.map((l) => <option key={l.id} value={l.id}>{shortLensLabel(l)}</option>)}</optgroup>
            <optgroup label="Hipotéticos (genéricos)">{HYPOTHETICAL.map((l) => <option key={l.id} value={l.id}>{l.model}</option>)}</optgroup>
          </select>
        </label>
        {isZoom(lens) && (
          <div className="ctl">
            <div className="spread"><label htmlFor="c-f">Focal</label><output className="mono">{f} mm</output></div>
            <input id="c-f" type="range" min={lens.focalMin} max={lens.focalMax} value={f} onChange={(e) => setFocal(Number(e.target.value))} />
          </div>
        )}
        <div className="ctl">
          <div className="spread"><label htmlFor="c-n">Apertura</label><output className="mono">{formatAperture(N)}</output></div>
          <input id="c-n" type="range" min={0} max={stops.length - 1} value={stops.indexOf(N)} onChange={(e) => setN(stops[Number(e.target.value)])} />
        </div>
        <LogSlider id="c-d" label="Distancia de enfoque" value={dist} min={0.17} max={100} onChange={setDist} />
        {dist < mfd && <div className="faint">Por debajo del enfoque mínimo ({formatMeters(mfd)}): se usa {formatMeters(mfd)}.</div>}
        <div className="seg" role="group" aria-label="Formato">
          <button aria-pressed={crop === 1} onClick={() => setCrop(1)}>Full frame</button>
          <button aria-pressed={crop !== 1} onClick={() => setCrop(APSC_SONY.crop)}>APS-C (×1,5)</button>
        </div>
      </div>
      <div className="card">
        <div className="eyebrow">Resultado</div>
        <div className="lab-metrics">
          <Stat k="Zona nítida" v={`${formatMeters(v.dof.near)} – ${formatMeters(v.dof.far)}`} />
          <Stat k="Profundidad total" v={formatMeters(v.dof.total)} />
          <Stat k="Hiperfocal" v={formatMeters(v.dof.hyperfocal)} />
          <Stat k="Desenfoque del infinito" v={`${v.bgBlurPct.toFixed(2)} %`} />
          <Stat k="Ángulo H × V" v={`${fv.h.toFixed(1)}° × ${fv.v.toFixed(1)}°`} />
          <Stat k="Ángulo diagonal" v={`${fv.d.toFixed(1)}°`} />
          <Stat k="Escena a esa distancia" v={`${formatMeters(fr.w)} × ${formatMeters(fr.h)}`} />
          <Stat k="Equivalente FF" v={crop === 1 ? `${f} mm` : `${(f * crop).toFixed(0)} mm`} />
        </div>
        <div className="divider" />
        <div className="eyebrow">Supuestos</div>
        <ul className="list" style={{ fontSize: 13.5 }}>
          <li>Círculo de confusión {crop === 1 ? '0,03' : '0,02'} mm: nitidez “aceptable” en una copia de 20×30 cm vista a distancia normal. Si amplías al 100 % en pantalla, la zona realmente nítida es menor.</li>
          <li>Modelo de lente delgada; no incluye respiración de enfoque ni aberraciones.</li>
          <li>Si enfocas a la hiperfocal, todo desde la mitad de esa distancia hasta el infinito queda aceptablemente nítido.</li>
          {lens.id.startsWith('hyp-') && <li>Objetivo hipotético genérico: no son las especificaciones de un modelo concreto.</li>}
        </ul>
      </div>
    </div>
  );
}

// ---------------- FF vs APS-C ----------------
function ApscTab() {
  const [f, setF] = useState(35);
  const [n, setN] = useState(1.8);
  const e = apscEquivalent(f, n);
  return (
    <div className="stack" style={{ gap: 14 }}>
      <div className="card stack">
        <div className="grid g2">
          <div className="ctl">
            <div className="spread"><label htmlFor="a-f">Focal del objetivo</label><output className="mono">{f} mm</output></div>
            <input id="a-f" type="range" min={16} max={200} value={f} onChange={(ev) => setF(Number(ev.target.value))} />
          </div>
          <div className="ctl">
            <div className="spread"><label htmlFor="a-n">Apertura</label><output className="mono">{formatAperture(n)}</output></div>
            <input id="a-n" type="range" min={0} max={12} value={APERTURE_STOPS.indexOf(n)} onChange={(ev) => setN(APERTURE_STOPS[Number(ev.target.value)])} />
          </div>
        </div>
      </div>
      <div className="grid g2">
        <div className="card pad-0"><LensView focal={f} subjectM={3} bgBehindM={20} aperture={n} label={`Full frame · ${f} mm`} showGuide={{ focal: f * APSC_SONY.crop }} /></div>
        <div className="card pad-0"><LensView focal={f} subjectM={3} bgBehindM={20} aperture={n} crop={APSC_SONY.crop} label={`APS-C · ${f} mm (recorte)`} /></div>
      </div>
      <div className="grid g3">
        <div className="bigval"><div className="k">Encuadre equivalente</div><div className="v">{e.focalEq.toFixed(0)} mm</div><div className="s">en APS-C, {f} mm encuadra como {e.focalEq.toFixed(0)} mm en FF</div></div>
        <div className="bigval"><div className="k">Exposición</div><div className="v">{formatAperture(n)}</div><div className="s">igual: f/ mide la luz por unidad de superficie, no cambia con el recorte</div></div>
        <div className="bigval"><div className="k">Profundidad equivalente</div><div className="v">≈ {formatAperture(Math.round(e.dofApertureEq * 10) / 10)}</div><div className="s">mismo encuadre y distancia: el desenfoque se parece al de esa apertura en FF</div></div>
      </div>
      <Callout>
        Tu α7C II puede disparar en recorte APS-C (MENU → Shooting → [Image Quality/Rec] → ajuste APS-C S35/Super 35mm). Ganas alcance aparente pero el archivo baja a unos {e.megapixelsAt33.toFixed(0)} MP (33 MP ÷ 1,5²): es lo mismo que recortar después en edición.
      </Callout>
    </div>
  );
}

// ---------------- Objetivo hipotético ----------------
function HypoTab({ lenses }: { lenses: Lens[] }) {
  const [hid, setHid] = useState(HYPOTHETICAL[1].id);
  const hyp = HYPOTHETICAL.find((h) => h.id === hid)!;
  const [subject, setSubject] = useState<'person' | 'bird'>('bird');
  const dist = subject === 'bird' ? 25 : 6;
  const longest = lenses.reduce((a, b) => (b.focalMax > a.focalMax ? b : a), lenses[0]);
  const yours = longest?.focalMax ?? 70;
  const yourN = longest ? maxApertureAt(longest, yours) : 2.8;
  const tele = hyp.focalMax;
  const teleN = maxApertureAt(hyp, tele);
  const gain = tele / yours;
  const a = focalView(yours, dist, yourN, 30);
  const b = focalView(tele, dist, teleN, 30);
  const heightM = subject === 'bird' ? 1.0 : 1.7;
  const fracA = (heightM * yours) / dist / 24;
  const fracB = (heightM * tele) / dist / 24;
  return (
    <div className="stack" style={{ gap: 14 }}>
      <Callout>
        Prueba un teleobjetivo antes de comprarlo. Son <strong>objetivos genéricos</strong> por categoría (focal y apertura típicas), no la ficha de un modelo concreto: cuando elijas uno, añádelo en My Gear con sus datos oficiales.
      </Callout>
      <div className="card stack">
        <div className="chips">
          {HYPOTHETICAL.map((h) => <button key={h.id} className="chip" aria-pressed={hid === h.id} onClick={() => setHid(h.id)}>{h.model.replace(' (hipotético)', '')}</button>)}
        </div>
        <div className="seg" role="group" aria-label="Sujeto">
          <button aria-pressed={subject === 'bird'} onClick={() => setSubject('bird')}>Garza a 25 m</button>
          <button aria-pressed={subject === 'person'} onClick={() => setSubject('person')}>Retrato a 6 m</button>
        </div>
      </div>
      <div className="grid g2">
        <div className="card pad-0">
          <LensView focal={yours} subjectM={dist} bgBehindM={30} aperture={yourN} subject={subject === 'bird' ? 'heron' : 'person'} label={`Tu máximo: ${yours} mm ${formatAperture(yourN)}`} showGuide={{ focal: Math.min(tele, yours * 12) }} />
          <div style={{ padding: 12 }} className="faint">El recuadro cian es lo que encuadraría el {tele} mm desde el mismo sitio.</div>
        </div>
        <div className="card pad-0">
          <LensView focal={tele} subjectM={dist} bgBehindM={30} aperture={teleN} subject={subject === 'bird' ? 'heron' : 'person'} label={`${tele} mm ${formatAperture(Math.round(teleN * 10) / 10)}`} />
          <div style={{ padding: 12 }} className="faint">Misma posición, con el teleobjetivo hipotético.</div>
        </div>
      </div>
      <div className="grid g3">
        <div className="bigval"><div className="k">Aumento</div><div className="v">{gain.toFixed(1)}x</div><div className="s">El sujeto pasa de ocupar {(fracA * 100).toFixed(0)} % a {(Math.min(fracB, 9.99) * 100).toFixed(0)} % del alto</div></div>
        <div className="bigval"><div className="k">Recorte equivalente</div><div className="v">{(33 / gain / gain).toFixed(1)} MP</div><div className="s">lo que te quedaría recortando tu {yours} mm para igualar el encuadre</div></div>
        <div className="bigval"><div className="k">Desenfoque del fondo</div><div className="v">{(b.bgBlurPct / Math.max(0.001, a.bgBlurPct)).toFixed(1)}x</div><div className="s">frente a tu {yours} mm desde el mismo sitio</div></div>
      </div>
      <Callout tone="warn">
        Con {formatAperture(Math.round(teleN * 10) / 10)} recoges {Math.max(0, log2((teleN * teleN) / (yourN * yourN))).toFixed(1)} pasos menos de luz que tu {formatAperture(yourN)}, y a {tele} mm necesitas velocidades más rápidas (orientativo ≥ 1/{tele} s, más para aves en vuelo). En golden hour eso suele significar ISO más alto.
      </Callout>
      <p className="faint"><Camera size={13} style={{ display: 'inline', verticalAlign: '-2px' }} /> Antes de comprar, compara peso, tamaño, enfoque mínimo y compatibilidad con la α7C II en la ficha oficial de cada fabricante. <a href={href('/gear')}><Plus size={12} style={{ display: 'inline' }} /> Añadir en My Gear</a></p>
    </div>
  );
}

export default function LensLab() {
  const { data } = useApp();
  const [tab, setTab] = useState<Tab>('focals');
  const lenses = data.inventory.lenses;
  return (
    <div>
      <PageHeader eyebrow="Lens Lab" title="Laboratorio de objetivos" lead="Qué hace realmente cada focal, cuándo usar cada uno de tus objetivos y qué ganarías con un teleobjetivo." />
      <div className="tabs" role="tablist" style={{ marginBottom: 14 }}>
        {TABS.map(([id, l]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{l}</button>)}
      </div>
      {tab === 'focals' && <FocalsTab lenses={lenses} />}
      {tab === 'mine' && <MineTab lenses={lenses} />}
      {tab === 'calc' && <CalcTab lenses={lenses} />}
      {tab === 'apsc' && <ApscTab />}
      {tab === 'hypo' && (lenses.length ? <HypoTab lenses={lenses} /> : <Callout tone="warn">Añade un objetivo en My Gear.</Callout>)}
    </div>
  );
}
