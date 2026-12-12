import { useState } from 'react';
import { Clapperboard, Leaf, Sparkles } from 'lucide-react';
import type { FieldPlan, Reasoned } from '../types/field';
import { formatAperture, formatIso, formatMeters, formatShutter } from '../engine/exposure';
import { lensLabel } from '../engine/lens';
import { useApp } from '../store/AppStore';
import { Callout } from './ui';

const MENU: Record<string, string> = {
  mode: 'Dial de modos (P/A/S/M) · M + ISO AUTO: modo M con ISO en AUTO',
  iso: 'MENU → Exposure/Color → [Exposure] → ISO / ISO Range Limit',
  minSS: 'MENU → Exposure/Color → [Exposure] → ISO AUTO Min. SS',
  focusMode: 'MENU → Focus → [AF/MF] → Focus Mode',
  focusArea: 'MENU → Focus → [Focus Area] → Focus Area',
  recognition: 'MENU → Focus → [Subject Recognition] → Subject Recog in AF / Recognition Target',
  metering: 'MENU → Exposure/Color → [Metering] → Metering Mode',
  expComp: 'MENU → Exposure/Color → [Exposure Comp.] → Exposure Comp.',
  whiteBalance: 'MENU → Exposure/Color → [White Balance] → White Balance',
  drive: 'MENU → Shooting → [Drive Mode] → Drive Mode',
  stabilization: 'MENU → Shooting → [Image Stabilization] → SteadyShot',
  shutterType: 'MENU → Shooting → [Shutter/Silent] → Shutter Type',
  fileFormat: 'MENU → Shooting → [Image Quality/Rec] → File Format / RAW File Type'
};

function Setting({ k, r, menuKey }: { k: string; r: Reasoned<unknown>; menuKey?: string }) {
  const { depth } = useApp();
  const label = r.label.includes(':') ? r.label.split(':').slice(1).join(':').trim() : r.label;
  return (
    <div className="setting">
      <div className="k">{k}</div>
      <div className="v">{label}</div>
      <div className="why">{r.why}</div>
      {depth === 'advanced' && menuKey && MENU[menuKey] && <div className="faint mono" style={{ marginTop: 6, fontSize: 12 }}>{MENU[menuKey]}</div>}
    </div>
  );
}

export default function FieldPlanView({ plan, compact = false }: { plan: FieldPlan; compact?: boolean }) {
  const { depth, setDepth } = useApp();
  const [tab, setTab] = useState<'settings' | 'approach' | 'trouble' | 'alts' | 'assume'>('settings');
  const feasTone = plan.exposure.feasible === 'ok' ? 'info' : plan.exposure.feasible === 'tight' ? 'warn' : 'bad';
  const shutterBig = plan.mode.value === 'A' ? `≥ ${formatShutter(plan.shutter.value)}` : formatShutter(plan.shutter.value);

  return (
    <div className="stack fade-in" style={{ gap: 14 }}>
      <div className="card">
        <div className="spread" style={{ alignItems: 'flex-start' }}>
          <div>
            <div className="eyebrow">Gear</div>
            <h3 className="h3" style={{ marginTop: 4 }}>
              {plan.lens ? `${lensLabel(plan.lens)} a ${plan.focalLabel}` : 'Sin objetivo registrado'}
            </h3>
          </div>
          <div className="seg no-print" role="group" aria-label="Nivel de explicación">
            <button aria-pressed={depth === 'basic'} onClick={() => setDepth('basic')}>Básico</button>
            <button aria-pressed={depth === 'advanced'} onClick={() => setDepth('advanced')}>Técnico</button>
          </div>
        </div>
        <p className="muted" style={{ marginTop: 8, fontSize: 14.5 }}>{plan.lensReason}</p>
        {plan.altLens && (
          <p className="faint" style={{ marginTop: 4 }}>
            Alternativa con tu equipo: {lensLabel(plan.altLens.lens)} a {plan.altLens.focal} mm — {plan.altLens.reason}
          </p>
        )}
        {plan.optionalGear.length > 0 && <p className="faint">Accesorios opcionales (no registrados o no necesarios): {plan.optionalGear.join(' · ')}</p>}
      </div>

      <div className="big-settings">
        <div className="bigval"><div className="k">Mode</div><div className="v">{plan.mode.value}</div></div>
        <div className="bigval"><div className="k">Aperture</div><div className="v">{formatAperture(plan.aperture.value)}</div></div>
        <div className="bigval"><div className="k">Shutter</div><div className="v">{shutterBig}</div>{plan.mode.value === 'A' && <div className="s">vía ISO AUTO Min. SS</div>}</div>
        <div className="bigval"><div className="k">ISO</div><div className="v">{plan.iso.value.replace('ISO ', '')}</div>{plan.autoIsoRange && <div className="s">rango {plan.autoIsoRange}</div>}</div>
      </div>

      <Callout tone={feasTone}>
        <strong>{plan.exposure.feasible === 'ok' ? 'Exposición viable' : plan.exposure.feasible === 'tight' ? 'Exposición ajustada' : 'Exposición difícil con esta luz'}</strong> — {plan.exposure.note}
        {depth === 'advanced' && plan.exposure.shutterAtBase && (
          <div className="faint" style={{ marginTop: 4 }}>
            A ISO 100 la cámara elegiría entre {formatShutter(plan.exposure.shutterAtBase[0])} y {formatShutter(plan.exposure.shutterAtBase[1])}.
          </div>
        )}
      </Callout>
      {plan.warnings.map((w, i) => (
        <Callout key={i} tone="warn">{w}</Callout>
      ))}

      <div className="tabs no-print" role="tablist">
        {([
          ['settings', 'Camera Settings'],
          ['approach', 'Cómo abordar la escena'],
          ['trouble', 'Troubleshooting'],
          ['alts', 'Alternativas creativas'],
          ['assume', 'Supuestos']
        ] as const).map(([id, l]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{l}</button>
        ))}
      </div>

      {tab === 'settings' && (
        <div className="settings" role="tabpanel">
          <Setting k="Shooting Mode" r={plan.mode} menuKey="mode" />
          <Setting k="Aperture" r={plan.aperture} />
          <Setting k="Shutter Speed" r={plan.shutter} />
          <Setting k="ISO" r={plan.iso} menuKey="iso" />
          {plan.minSS && <Setting k="ISO AUTO Min. SS" r={plan.minSS} menuKey="minSS" />}
          <Setting k="Focus Mode" r={plan.focusMode} menuKey="focusMode" />
          <Setting k="Focus Area" r={plan.focusArea} menuKey="focusArea" />
          <Setting k="Subject Recognition" r={plan.recognition} menuKey="recognition" />
          <Setting k="Metering Mode" r={plan.metering} menuKey="metering" />
          <Setting k="Exposure Compensation" r={plan.expComp} menuKey="expComp" />
          <Setting k="White Balance" r={plan.whiteBalance} menuKey="whiteBalance" />
          <Setting k="Drive Mode" r={plan.drive} menuKey="drive" />
          <Setting k="Stabilization" r={plan.stabilization} menuKey="stabilization" />
          <Setting k="Shutter Type" r={plan.shutterType} menuKey="shutterType" />
          <Setting k="File Format" r={plan.fileFormat} menuKey="fileFormat" />
          {plan.dof && (
            <div className="setting">
              <div className="k">Profundidad de campo (estimada)</div>
              <div className="v">{formatMeters(plan.dof.near)} – {formatMeters(plan.dof.far)}</div>
              <div className="why">
                Sujeto a {formatMeters(plan.dof.subjectM)}; zona nítida total {formatMeters(plan.dof.total)}.
                {depth === 'advanced' && ` Hiperfocal: ${formatMeters(plan.dof.hyperfocal)} (CoC 0,03 mm).`}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'approach' && (
        <div className="grid g2" role="tabpanel">
          {plan.approach.map((a) => (
            <div className="card" key={a.label}>
              <div className="eyebrow">{a.label}</div>
              <p style={{ marginTop: 6 }} className="muted">{a.text}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'trouble' && (
        <div className="grid g2" role="tabpanel">
          {plan.troubleshooting.map((t) => (
            <div className="card" key={t.problem}>
              <h3 className="h3">{t.problem}</h3>
              <ul className="list">{t.fixes.map((f) => <li key={f}>{f}</li>)}</ul>
            </div>
          ))}
        </div>
      )}

      {tab === 'alts' && (
        <div className="grid g3" role="tabpanel">
          {plan.alternatives.map((a) => (
            <div className="card" key={a.kind}>
              <div className="row" style={{ color: 'var(--accent)' }}>
                {a.kind === 'classic' ? <Leaf size={18} /> : a.kind === 'cinematic' ? <Clapperboard size={18} /> : <Sparkles size={18} />}
                <span className="eyebrow">{a.title}</span>
              </div>
              <div className="mono" style={{ fontSize: 13.5, margin: '10px 0', color: 'var(--text)' }}>{a.settings}</div>
              <p className="muted" style={{ fontSize: 14.5 }}>{a.description}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'assume' && (
        <div className="card" role="tabpanel">
          <ul className="list">
            {plan.assumptions.map((a) => <li key={a}>{a}</li>)}
            <li>Velocidad mínima a mano alzada calculada de forma conservadora (1/focal); el estabilizador de 7 pasos CIPA es una medición de laboratorio, no una garantía en campo.</li>
            {depth === 'advanced' && <li>ISO estimado para la luz supuesta: {formatIso(plan.exposure.isoEstimate[0])}–{formatIso(plan.exposure.isoEstimate[1])}.</li>}
          </ul>
        </div>
      )}
      {compact ? null : null}
    </div>
  );
}
