import { useCallback, useMemo, useState } from 'react';
import { CheckCircle2, Circle, FlaskConical, Lightbulb, RotateCcw, Trophy } from 'lucide-react';
import { LAB_SCENES, SPEED_PRESETS, type LabSceneId } from '../data/labScenes';
import { EXPERIMENTS, equivalents, simulate, type LabMode, type SimParams } from '../engine/simulate';
import { formatAperture, formatIso, formatMeters, formatShutter } from '../engine/exposure';
import { maxApertureAt, shortLensLabel } from '../engine/lens';
import { useApp } from '../store/AppStore';
import LabCanvas, { Histogram, type LabRenderOut } from '../components/LabCanvas';
import { Callout, PageHeader } from '../components/ui';

const DEFAULT: SimParams = {
  scene: 'beach', mode: 'A', lensId: 'sigma-24-70-ii', focal: 35, aperture: 5.6, shutter: 1 / 500, iso: 100, expComp: 0,
  subjectM: 3, backgroundM: 30, speedMs: 0, lightOffset: 0, wbK: 5500, eShutter: false, supported: false
};
const MODES: { id: LabMode; label: string; tip: string }[] = [
  { id: 'M', label: 'M', tip: 'Tú fijas apertura, velocidad e ISO. La compensación no actúa: guíate por el exposímetro.' },
  { id: 'A', label: 'A', tip: 'Tú fijas apertura e ISO; la cámara calcula la velocidad.' },
  { id: 'S', label: 'S', tip: 'Tú fijas velocidad e ISO; la cámara calcula la apertura.' },
  { id: 'M+AUTO', label: 'M + ISO AUTO', tip: 'Tú fijas apertura y velocidad; la cámara ajusta el ISO (hasta 12800).' }
];
const WB_PRESETS = [
  { label: 'Tungsteno ≈3200 K', k: 3200 },
  { label: 'Daylight ≈5500 K', k: 5500 },
  { label: 'Cloudy ≈6500 K', k: 6500 },
  { label: 'Shade ≈7500 K', k: 7500 }
];

// Sliders logarítmicos para distancias
const toLog = (v: number, min: number, max: number) => (Math.log(v / min) / Math.log(max / min)) * 100;
const fromLog = (x: number, min: number, max: number) => min * Math.pow(max / min, x / 100);

function StepSlider({ label, values, value, format, onChange, disabled, note }: { label: string; values: number[]; value: number; format: (v: number) => string; onChange: (v: number) => void; disabled?: boolean; note?: string }) {
  const idx = Math.max(0, values.findIndex((v) => Math.abs(Math.log(v / value)) < 0.02));
  const id = `sl-${label.replace(/\W+/g, '')}`;
  return (
    <div className={`ctl ${disabled ? 'auto' : ''}`}>
      <div className="spread">
        <label htmlFor={id}>{label}</label>
        <output className="mono" htmlFor={id}>{format(value)}{disabled && <span className="tag accent" style={{ marginLeft: 6 }}>cámara</span>}</output>
      </div>
      <input id={id} type="range" min={0} max={values.length - 1} step={1} value={idx} disabled={disabled} onChange={(e) => onChange(values[Number(e.target.value)])} aria-valuetext={format(value)} />
      {note && <div className="faint">{note}</div>}
    </div>
  );
}

function Meter({ value }: { value: number }) {
  const clamp = Math.max(-3, Math.min(3, value));
  return (
    <div className="meter-scale" aria-label={`Exposición ${value >= 0 ? '+' : ''}${value.toFixed(1)} pasos`}>
      <div className="ticks">{[-3, -2, -1, 0, 1, 2, 3].map((t) => <span key={t}>{t > 0 ? `+${t}` : t}</span>)}</div>
      <div className="bar"><i style={{ left: `${((clamp + 3) / 6) * 100}%` }} className={Math.abs(value) <= 0.34 ? 'ok' : Math.abs(value) <= 1 ? 'warn' : 'bad'} /></div>
    </div>
  );
}

export default function ExposureLab() {
  const { data } = useApp();
  const inv = data.inventory;
  const cam = inv.cameras.find((c) => c.role === 'primary');
  const [tab, setTab] = useState<'free' | 'guided'>('free');
  const [p, setP] = useState<SimParams>(() => ({ ...DEFAULT, lensId: inv.lenses[0]?.id ?? DEFAULT.lensId }));
  const [expId, setExpId] = useState<string | null>(null);
  const [hintsShown, setHintsShown] = useState(0);
  const [hist, setHist] = useState<LabRenderOut['histogram'] | null>(null);
  const onHist = useCallback((h: LabRenderOut['histogram']) => setHist(h), []);

  const lens = inv.lenses.find((l) => l.id === p.lensId) ?? inv.lenses[0];
  const r = useMemo(() => (lens ? simulate(p, lens, cam) : null), [p, lens, cam]);
  const exp = EXPERIMENTS.find((e) => e.id === expId) ?? null;
  const check = exp && r ? exp.check(r, p) : null;

  if (!lens || !r) return <div className="empty">Añade un objetivo en My Gear para usar el laboratorio.</div>;

  const set = <K extends keyof SimParams>(k: K, v: SimParams[K]) => setP((x) => ({ ...x, [k]: v }));
  // En modos automáticos, mantén sincronizados los valores calculados por la cámara
  const shown = { ...p, aperture: r.aperture, shutter: r.shutter, iso: r.iso };
  const changeMode = (m: LabMode) => setP((x) => ({ ...x, aperture: r.aperture, shutter: r.shutter, iso: r.iso, mode: m }));
  const startExperiment = (id: string) => {
    const e = EXPERIMENTS.find((x) => x.id === id)!;
    const lensId = inv.lenses.some((l) => l.id === e.start.lensId) ? e.start.lensId! : inv.lenses[0].id;
    setP({ ...DEFAULT, ...e.start, lensId, supported: false });
    setExpId(id);
    setHintsShown(0);
  };
  const changeLens = (id: string) => {
    const l = inv.lenses.find((x) => x.id === id)!;
    setP((x) => ({ ...x, lensId: id, focal: Math.min(l.focalMax, Math.max(l.focalMin, x.focal)), aperture: Math.max(x.aperture, maxApertureAt(l, Math.min(l.focalMax, Math.max(l.focalMin, x.focal)))) }));
  };
  const lockedScene = tab === 'guided' && !!exp;

  return (
    <div>
      <PageHeader
        eyebrow="Exposure Lab"
        title="Laboratorio de exposición"
        lead="Mueve un ajuste y mira qué pasa con la luz, el ruido, el desenfoque y el movimiento. Cada decisión tiene efectos secundarios."
      />
      <div className="tabs" role="tablist" style={{ marginBottom: 14 }}>
        <button role="tab" aria-selected={tab === 'free'} onClick={() => { setTab('free'); setExpId(null); }}>Free Experimentation</button>
        <button role="tab" aria-selected={tab === 'guided'} onClick={() => setTab('guided')}>Guided Experiment</button>
      </div>

      {tab === 'guided' && !exp && (
        <div className="grid g2" style={{ marginBottom: 16 }}>
          {EXPERIMENTS.map((e, i) => (
            <button key={e.id} className="opt" onClick={() => startExperiment(e.id)} style={{ minHeight: 110 }}>
              <span className="eyebrow">Experimento {i + 1} · {LAB_SCENES[e.start.scene!].title}</span>
              <span className="t" style={{ fontSize: 17 }}>{e.title}</span>
              <span className="d">{e.goal}</span>
            </button>
          ))}
        </div>
      )}

      {(tab === 'free' || exp) && (
        <div className="lab">
          <div className="lab-view">
            <div className="lab-frame">
              <LabCanvas params={shown} result={r} onHistogram={onHist} />
              <div className="lab-badge">Simulación educativa · no es una medición óptica</div>
            </div>
            <div className="lab-readout">
              <div className="spread"><span className="mono big">{formatAperture(r.aperture)} · {formatShutter(r.shutter)} · {formatIso(r.iso)}</span><span className="faint">EV100 {r.ev100.toFixed(1)}</span></div>
              <Meter value={r.exposure} />
              <Histogram data={hist} />
              <div className="row faint" style={{ justifyContent: 'space-between' }}><span>Sombras</span><span>Medios</span><span>Luces</span></div>
            </div>
          </div>

          <div className="lab-side stack">
            {exp && check && (
              <div className={`card ${check.ok ? 'lab-win' : ''}`}>
                <div className="spread"><div className="eyebrow">Objetivo</div><button className="btn small ghost" onClick={() => startExperiment(exp.id)}><RotateCcw size={14} /> Reiniciar</button></div>
                <h3 className="h3" style={{ marginTop: 4 }}>{exp.title}</h3>
                <p className="muted" style={{ fontSize: 14.5 }}>{exp.goal}</p>
                <ul className="checklist">
                  {check.items.map((i) => <li key={i.label} className={i.ok ? 'ok' : ''}>{i.ok ? <CheckCircle2 size={18} /> : <Circle size={18} />} {i.label}</li>)}
                </ul>
                {check.ok ? (
                  <Callout><Trophy size={16} style={{ display: 'inline', verticalAlign: '-3px' }} /> <strong>¡Conseguido!</strong> {exp.lesson}</Callout>
                ) : (
                  <>
                    {exp.hints.slice(0, hintsShown).map((h) => <p key={h} className="faint"><Lightbulb size={13} style={{ display: 'inline', verticalAlign: '-2px' }} /> {h}</p>)}
                    {hintsShown < exp.hints.length && <button className="btn small" onClick={() => setHintsShown((n) => n + 1)}><Lightbulb size={14} /> Pista</button>}
                  </>
                )}
                <button className="btn small ghost" style={{ marginTop: 8 }} onClick={() => setExpId(null)}>Elegir otro experimento</button>
              </div>
            )}

            {r.clamped && <Callout tone="warn">{r.clamped}</Callout>}

            <div className="card stack">
              {!lockedScene && (
                <div className="chips" role="group" aria-label="Escena">
                  {(Object.keys(LAB_SCENES) as LabSceneId[]).map((s) => (
                    <button key={s} className="chip" aria-pressed={p.scene === s} onClick={() => setP((x) => ({ ...x, scene: s, focal: Math.min(lens.focalMax, Math.max(lens.focalMin, LAB_SCENES[s].ref.focal)), subjectM: LAB_SCENES[s].ref.subjectM, backgroundM: LAB_SCENES[s].ref.backgroundM, speedMs: s === 'park' ? 8 : 0 }))}>{LAB_SCENES[s].title}</button>
                  ))}
                </div>
              )}
              <div>
                <div className="seg" role="group" aria-label="Modo de disparo" style={{ flexWrap: 'wrap' }}>
                  {MODES.map((m) => <button key={m.id} aria-pressed={p.mode === m.id} onClick={() => changeMode(m.id)}>{m.label}</button>)}
                </div>
                <p className="faint" style={{ marginTop: 6 }}>{MODES.find((m) => m.id === p.mode)!.tip}</p>
              </div>
              <div className="chips" role="group" aria-label="Objetivo">
                {inv.lenses.map((l) => <button key={l.id} className="chip" aria-pressed={lens.id === l.id} onClick={() => changeLens(l.id)}>{shortLensLabel(l)}</button>)}
              </div>
              {lens.focalMax > lens.focalMin && (
                <div className="ctl">
                  <div className="spread"><label htmlFor="sl-focal">Distancia focal</label><output className="mono">{p.focal} mm</output></div>
                  <input id="sl-focal" type="range" min={lens.focalMin} max={lens.focalMax} step={1} value={p.focal} onChange={(e) => set('focal', Number(e.target.value))} />
                </div>
              )}
              <StepSlider label="Apertura" values={r.limits.apertures} value={r.aperture} format={formatAperture} disabled={p.mode === 'S'} onChange={(v) => set('aperture', v)} note={`Rango de este objetivo a ${p.focal} mm: ${formatAperture(r.limits.apertures[0])}–${formatAperture(r.limits.apertures[r.limits.apertures.length - 1])}`} />
              <StepSlider label="Velocidad" values={r.limits.shutters} value={r.shutter} format={formatShutter} disabled={p.mode === 'A'} onChange={(v) => set('shutter', v)} />
              <StepSlider label="ISO" values={r.limits.isos} value={r.iso} format={(v) => String(v)} disabled={p.mode === 'M+AUTO'} onChange={(v) => set('iso', v)} />
              <div className={`ctl ${p.mode === 'M' ? 'auto' : ''}`}>
                <div className="spread"><label htmlFor="sl-ec">Compensación de exposición</label><output className="mono">{p.mode === 'M' ? 'no actúa en M' : `${p.expComp > 0 ? '+' : ''}${p.expComp.toFixed(1)} EV`}</output></div>
                <input id="sl-ec" type="range" min={-3} max={3} step={1 / 3} value={p.expComp} disabled={p.mode === 'M'} onChange={(e) => set('expComp', Math.round(Number(e.target.value) * 3) / 3)} />
              </div>
              <div className="row">
                <label className="toggle"><input type="checkbox" checked={p.eShutter} onChange={(e) => set('eShutter', e.target.checked)} /> Obturador electrónico (hasta 1/8000)</label>
                <label className="toggle"><input type="checkbox" checked={p.supported} onChange={(e) => set('supported', e.target.checked)} /> Cámara apoyada</label>
              </div>
            </div>

            <div className="card stack">
              <div className="eyebrow">Escena</div>
              <div className="ctl">
                <div className="spread"><label htmlFor="sl-subj">Distancia al sujeto</label><output className="mono">{formatMeters(Math.max(p.subjectM, r.limits.mfd))}</output></div>
                <input id="sl-subj" type="range" min={0} max={100} step={0.5} value={toLog(p.subjectM, 0.5, 20)} onChange={(e) => set('subjectM', Math.round(fromLog(Number(e.target.value), 0.5, 20) * 10) / 10)} />
                {p.subjectM < r.limits.mfd && <div className="faint">Más cerca que la distancia mínima de enfoque ({formatMeters(r.limits.mfd)}): no podrías enfocar.</div>}
              </div>
              <div className="ctl">
                <div className="spread"><label htmlFor="sl-bg">Fondo detrás del sujeto</label><output className="mono">{formatMeters(p.backgroundM)}</output></div>
                <input id="sl-bg" type="range" min={0} max={100} step={0.5} value={toLog(p.backgroundM, 0.5, 200)} onChange={(e) => set('backgroundM', Math.round(fromLog(Number(e.target.value), 0.5, 200) * 10) / 10)} />
              </div>
              <div className="ctl">
                <div className="spread"><label>Movimiento del sujeto</label><output className="mono">{p.speedMs} m/s</output></div>
                <div className="chips scroll">{SPEED_PRESETS.map((s) => <button key={s.label} className="chip" aria-pressed={p.speedMs === s.ms} onClick={() => set('speedMs', s.ms)}>{s.label}</button>)}</div>
              </div>
              <div className="ctl">
                <div className="spread"><label htmlFor="sl-light">Luz de la escena</label><output className="mono">{p.lightOffset > 0 ? '+' : ''}{p.lightOffset.toFixed(1)} pasos</output></div>
                <input id="sl-light" type="range" min={-3} max={3} step={1 / 3} value={p.lightOffset} onChange={(e) => set('lightOffset', Math.round(Number(e.target.value) * 3) / 3)} />
                <div className="faint">Simula más o menos luz real (acercarse a la ventana, una nube que pasa).</div>
              </div>
              <div className="ctl">
                <div className="spread"><label htmlFor="sl-wb">White Balance</label><output className="mono">{p.wbK} K</output></div>
                <input id="sl-wb" type="range" min={2500} max={9900} step={100} value={p.wbK} onChange={(e) => set('wbK', Number(e.target.value))} />
                <div className="chips">{WB_PRESETS.map((w) => <button key={w.k} className="chip" aria-pressed={p.wbK === w.k} onClick={() => set('wbK', w.k)}>{w.label}</button>)}</div>
                <div className="faint">Rango de temperatura de la α7C II: 2500–9900 K. La luz de esta escena ronda los {LAB_SCENES[p.scene].lightK} K.</div>
              </div>
            </div>

            <div className="card">
              <div className="eyebrow">Lecturas</div>
              <div className="lab-metrics">
                <div><span>Exposición</span><b className={Math.abs(r.exposure) <= 0.34 ? 'ok' : 'warn'}>{r.exposure > 0 ? '+' : ''}{r.exposure.toFixed(1)} EV</b></div>
                <div><span>Luz capturada</span><b>{r.captured > 0 ? '+' : ''}{r.captured.toFixed(1)} pasos</b></div>
                <div><span>Ruido aprox.</span><b className={r.noisePct <= 3 ? 'ok' : r.noisePct <= 6 ? 'warn' : 'bad'}>{r.noisePct.toFixed(1)} %</b></div>
                <div><span>Zona nítida</span><b>{formatMeters(r.dof.near)}–{formatMeters(r.dof.far)}</b></div>
                <div><span>Desenfoque fondo</span><b>{r.bgBlurPct.toFixed(1)} %</b></div>
                <div><span>Sujeto</span><b className={r.sharpness.motion === 'nítido' ? 'ok' : r.sharpness.motion === 'leve' ? 'warn' : 'bad'}>{p.speedMs ? r.sharpness.motion : 'quieto'}</b></div>
                <div><span>Trepidación</span><b className={r.sharpness.shake === 'nítido' ? 'ok' : r.sharpness.shake === 'leve' ? 'warn' : 'bad'}>{p.supported ? 'apoyada' : r.sharpness.shake}</b></div>
                <div><span>Luces recortadas</span><b className={r.highlightClipPct <= 1 ? 'ok' : 'bad'}>{r.highlightClipPct.toFixed(0)} %</b></div>
              </div>
              <div className="divider" />
              <div className="eyebrow">Efectos de tus decisiones</div>
              <ul className="list">{r.effects.map((e) => <li key={e}>{e}</li>)}</ul>
              {p.mode === 'M' && equivalents(r).length > 0 && (
                <>
                  <div className="divider" />
                  <div className="eyebrow">Misma exposición, otro resultado</div>
                  <div className="chips" style={{ marginTop: 8 }}>
                    {equivalents(r).map((e) => (
                      <button key={e.n} className="chip" onClick={() => setP((x) => ({ ...x, aperture: e.n, shutter: e.t }))}>{formatAperture(e.n)} · {formatShutter(e.t)}</button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <Callout>
              <FlaskConical size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /> Modelo simplificado: luz de escena en EV100, ruido de disparo, desenfoque de lente delgada (CoC 0,03 mm) y temblor de pulso con 3 pasos prácticos de estabilización (no los 7 CIPA). Sirve para entender tendencias; tu cámara y la luz real mandan.
            </Callout>
          </div>
        </div>
      )}
    </div>
  );
}
