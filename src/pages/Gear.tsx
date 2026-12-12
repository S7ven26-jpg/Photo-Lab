import { useState } from 'react';
import { ExternalLink, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { Accessory, AccessoryType, Camera, Lens } from '../types/gear';
import { DEFAULT_INVENTORY } from '../data/gear-catalog';
import { useApp } from '../store/AppStore';
import { Callout, PageHeader, useToast } from '../components/ui';
import { horizontalFov } from '../engine/exposure';
import { isZoom } from '../engine/lens';

const ACC_LABEL: Record<AccessoryType, string> = {
  tripod: 'Trípode', nd: 'Filtro ND', cpl: 'Polarizador (CPL)', flash: 'Flash', reflector: 'Reflector', remote: 'Disparador remoto', diffuser: 'Difusor', other: 'Otro'
};

type Editing =
  | { kind: 'lens'; item: Lens; isNew: boolean }
  | { kind: 'camera'; item: Camera; isNew: boolean }
  | { kind: 'accessory'; item: Accessory; isNew: boolean }
  | null;

const newLens = (): Lens => ({
  id: `lens-${Date.now()}`, kind: 'lens', brand: '', model: '', mount: 'Sony E', coverage: 'full-frame', focalMin: 50, focalMax: 50,
  maxApertureWide: 1.8, maxApertureTele: 1.8, minAperture: 16, mfdWideM: 0.45, mfdTeleM: 0.45, maxMagnification: 0.14, ois: false, userAdded: true
});
const newCamera = (): Camera => ({ id: `cam-${Date.now()}`, kind: 'camera', brand: '', model: '', role: 'secondary', sensor: 'full-frame', cropFactor: 1, ibis: false, userAdded: true });
const newAcc = (): Accessory => ({ id: `acc-${Date.now()}`, kind: 'accessory', type: 'tripod', name: '', userAdded: true });

function num(v: string) {
  const n = parseFloat(v.replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
}

export function validateLens(l: Lens): string[] {
  const e: string[] = [];
  if (!l.brand.trim() || !l.model.trim()) e.push('Marca y modelo son obligatorios.');
  if (!(l.focalMin > 0) || !(l.focalMax >= l.focalMin)) e.push('La focal máxima debe ser mayor o igual que la mínima.');
  if (!(l.maxApertureWide >= 0.7) || !(l.maxApertureTele >= l.maxApertureWide)) e.push('Revisa las aperturas máximas (en tele no puede ser más luminosa que en angular).');
  if (!(l.minAperture > l.maxApertureTele)) e.push('La apertura mínima (p. ej. f/22) debe ser un número mayor que la máxima.');
  if (!(l.mfdWideM > 0) || !(l.mfdTeleM > 0)) e.push('La distancia mínima de enfoque debe ser mayor que 0.');
  return e;
}

function LensForm({ lens, onSave, onCancel }: { lens: Lens; onSave: (l: Lens) => void; onCancel: () => void }) {
  const [l, setL] = useState<Lens>(lens);
  const [mag, setMag] = useState(lens.maxMagnification ? (1 / lens.maxMagnification).toFixed(1).replace(/\.0$/, '') : '');
  const errors = validateLens(l);
  const f = <K extends keyof Lens>(k: K, v: Lens[K]) => setL({ ...l, [k]: v });
  return (
    <form className="card stack" onSubmit={(e) => { e.preventDefault(); if (!errors.length) onSave({ ...l, maxMagnification: mag ? 1 / num(mag) : undefined }); }}>
      <h3 className="h3">{lens.brand ? `Editar ${lens.brand} ${lens.model}` : 'Nuevo objetivo'}</h3>
      <div className="grid g2">
        <label className="field">Marca<input className="input" value={l.brand} onChange={(e) => f('brand', e.target.value)} required /></label>
        <label className="field">Modelo<input className="input" value={l.model} onChange={(e) => f('model', e.target.value)} required /></label>
        <label className="field">Focal mínima (mm)<input className="input" inputMode="decimal" value={l.focalMin} onChange={(e) => f('focalMin', num(e.target.value))} /></label>
        <label className="field">Focal máxima (mm)<input className="input" inputMode="decimal" value={l.focalMax} onChange={(e) => f('focalMax', num(e.target.value))} /></label>
        <label className="field">Apertura máx. en angular (f/)<input className="input" inputMode="decimal" value={l.maxApertureWide} onChange={(e) => f('maxApertureWide', num(e.target.value))} /></label>
        <label className="field">Apertura máx. en tele (f/)<input className="input" inputMode="decimal" value={l.maxApertureTele} onChange={(e) => f('maxApertureTele', num(e.target.value))} /></label>
        <label className="field">Apertura mínima (f/)<input className="input" inputMode="decimal" value={l.minAperture} onChange={(e) => f('minAperture', num(e.target.value))} /></label>
        <label className="field">Ampliación máxima (1:x)<input className="input" inputMode="decimal" value={mag} onChange={(e) => setMag(e.target.value)} placeholder="p. ej. 4 para 1:4" /></label>
        <label className="field">Dist. mín. enfoque angular (m)<input className="input" inputMode="decimal" value={l.mfdWideM} onChange={(e) => f('mfdWideM', num(e.target.value))} /></label>
        <label className="field">Dist. mín. enfoque tele (m)<input className="input" inputMode="decimal" value={l.mfdTeleM} onChange={(e) => f('mfdTeleM', num(e.target.value))} /></label>
        <label className="field">Montura<input className="input" value={l.mount} onChange={(e) => f('mount', e.target.value)} /></label>
        <label className="field">Cobertura
          <select className="input" value={l.coverage} onChange={(e) => f('coverage', e.target.value as Lens['coverage'])}>
            <option value="full-frame">Full frame</option><option value="aps-c">APS-C</option>
          </select>
        </label>
        <label className="field">Diámetro de filtro (mm)<input className="input" inputMode="numeric" value={l.filterMm ?? ''} onChange={(e) => f('filterMm', e.target.value ? num(e.target.value) : undefined)} /></label>
        <label className="field" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <input type="checkbox" checked={l.ois} onChange={(e) => f('ois', e.target.checked)} style={{ width: 22, height: 22 }} /> Estabilización óptica
        </label>
      </div>
      <label className="field">Notas<textarea className="input" value={l.notes ?? ''} onChange={(e) => f('notes', e.target.value)} /></label>
      {l.coverage === 'aps-c' && <Callout tone="warn">Un objetivo APS-C en la α7C II activa el recorte APS-C (factor ≈1,5): menos resolución y otro encuadre.</Callout>}
      {errors.length > 0 && <Callout tone="bad">{errors.join(' ')}</Callout>}
      <p className="faint">Copia los datos de la ficha oficial del fabricante. PhotoLab no inventa especificaciones.</p>
      <div className="row"><button className="btn primary" type="submit" disabled={errors.length > 0}>Guardar</button><button className="btn" type="button" onClick={onCancel}>Cancelar</button></div>
    </form>
  );
}

function CameraForm({ cam, onSave, onCancel }: { cam: Camera; onSave: (c: Camera) => void; onCancel: () => void }) {
  const [c, setC] = useState<Camera>(cam);
  const f = <K extends keyof Camera>(k: K, v: Camera[K]) => setC({ ...c, [k]: v });
  const ok = c.brand.trim() && c.model.trim() && c.cropFactor > 0;
  return (
    <form className="card stack" onSubmit={(e) => { e.preventDefault(); if (ok) onSave(c); }}>
      <h3 className="h3">{cam.brand ? `Editar ${cam.brand} ${cam.model}` : 'Nueva cámara'}</h3>
      <div className="grid g2">
        <label className="field">Marca<input className="input" value={c.brand} onChange={(e) => f('brand', e.target.value)} /></label>
        <label className="field">Modelo<input className="input" value={c.model} onChange={(e) => f('model', e.target.value)} /></label>
        <label className="field">Función
          <select className="input" value={c.role} onChange={(e) => f('role', e.target.value as Camera['role'])}><option value="primary">Principal</option><option value="secondary">Secundaria</option></select>
        </label>
        <label className="field">Sensor
          <select className="input" value={c.sensor} onChange={(e) => { const s = e.target.value as Camera['sensor']; setC({ ...c, sensor: s, cropFactor: s === 'aps-c' ? 1.5 : s === 'micro-four-thirds' ? 2 : c.cropFactor }); }}>
            <option value="full-frame">Full frame</option><option value="aps-c">APS-C</option><option value="micro-four-thirds">Micro 4/3</option><option value="phone">Teléfono</option><option value="other">Otro</option>
          </select>
        </label>
        <label className="field">Factor de recorte<input className="input" inputMode="decimal" value={c.cropFactor} onChange={(e) => f('cropFactor', num(e.target.value))} /></label>
        <label className="field">Límite superior de ISO AUTO<input className="input" inputMode="numeric" value={c.autoIsoMax ?? ''} onChange={(e) => f('autoIsoMax', e.target.value ? num(e.target.value) : undefined)} /></label>
        <label className="field">Versión de firmware<input className="input" value={c.firmware ?? ''} onChange={(e) => f('firmware', e.target.value)} placeholder="Setup → Setup Option → Version" /></label>
        <label className="field" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <input type="checkbox" checked={c.ibis} onChange={(e) => f('ibis', e.target.checked)} style={{ width: 22, height: 22 }} /> Estabilización en el cuerpo
        </label>
      </div>
      <label className="field">Notas<textarea className="input" value={c.notes ?? ''} onChange={(e) => f('notes', e.target.value)} /></label>
      <div className="row"><button className="btn primary" type="submit" disabled={!ok}>Guardar</button><button className="btn" type="button" onClick={onCancel}>Cancelar</button></div>
    </form>
  );
}

function AccForm({ acc, onSave, onCancel }: { acc: Accessory; onSave: (a: Accessory) => void; onCancel: () => void }) {
  const [a, setA] = useState<Accessory>(acc);
  const ok = a.name.trim() && (a.type !== 'nd' || (a.ndStops ?? 0) > 0);
  return (
    <form className="card stack" onSubmit={(e) => { e.preventDefault(); if (ok) onSave(a); }}>
      <h3 className="h3">{acc.name ? `Editar ${acc.name}` : 'Nuevo accesorio'}</h3>
      <div className="grid g2">
        <label className="field">Tipo
          <select className="input" value={a.type} onChange={(e) => setA({ ...a, type: e.target.value as AccessoryType })}>
            {(Object.keys(ACC_LABEL) as AccessoryType[]).map((t) => <option key={t} value={t}>{ACC_LABEL[t]}</option>)}
          </select>
        </label>
        <label className="field">Nombre<input className="input" value={a.name} onChange={(e) => setA({ ...a, name: e.target.value })} placeholder="p. ej. Trípode de viaje" /></label>
        {a.type === 'nd' && <label className="field">Pasos de luz (ND)<input className="input" inputMode="numeric" value={a.ndStops ?? ''} onChange={(e) => setA({ ...a, ndStops: num(e.target.value) })} placeholder="3, 6 o 10" /></label>}
      </div>
      <label className="field">Notas<textarea className="input" value={a.notes ?? ''} onChange={(e) => setA({ ...a, notes: e.target.value })} /></label>
      <div className="row"><button className="btn primary" type="submit" disabled={!ok}>Guardar</button><button className="btn" type="button" onClick={onCancel}>Cancelar</button></div>
    </form>
  );
}

function Sources({ list, verifiedAt }: { list?: { label: string; url: string }[]; verifiedAt?: string }) {
  if (!list?.length) return null;
  return (
    <p className="faint" style={{ marginTop: 8 }}>
      {list.map((s) => (
        <a key={s.url} href={s.url} target="_blank" rel="noreferrer" style={{ marginRight: 12 }}>{s.label} <ExternalLink size={12} style={{ display: 'inline' }} /></a>
      ))}
      {verifiedAt && <span>· verificado {verifiedAt}</span>}
    </p>
  );
}

export default function Gear() {
  const { data, update } = useApp();
  const [editing, setEditing] = useState<Editing>(null);
  const [toast, notify] = useToast();
  const inv = data.inventory;

  const save = (kind: 'lenses' | 'cameras' | 'accessories', item: Lens | Camera | Accessory) => {
    update((d) => {
      const arr = d.inventory[kind] as (Lens | Camera | Accessory)[];
      const exists = arr.some((x) => x.id === item.id);
      let next = exists ? arr.map((x) => (x.id === item.id ? item : x)) : [...arr, item];
      if (kind === 'cameras' && (item as Camera).role === 'primary') next = (next as Camera[]).map((c) => (c.id === item.id ? c : { ...c, role: 'secondary' as const }));
      return { ...d, inventory: { ...d.inventory, [kind]: next } };
    });
    setEditing(null);
    notify('Equipo guardado: las recomendaciones ya usan estos datos');
  };
  const [pending, setPending] = useState<string | null>(null);
  // Confirmación en dos toques (sin window.confirm, que algunos entornos bloquean)
  const remove = (kind: 'lenses' | 'cameras' | 'accessories', id: string, name: string) => {
    if (pending !== id) {
      setPending(id);
      notify(`Toca de nuevo la papelera para eliminar ${name}`);
      return;
    }
    setPending(null);
    update((d) => ({ ...d, inventory: { ...d.inventory, [kind]: (d.inventory[kind] as { id: string }[]).filter((x) => x.id !== id) } }));
    notify(`${name} eliminado`);
  };

  return (
    <div>
      <PageHeader
        eyebrow="My Gear"
        title="Tu equipo"
        lead="Todo el asistente lee de aquí. Si añades un objetivo o un trípode, las fichas y escenarios se recalculan automáticamente."
        actions={
          <button className="btn small" onClick={() => {
            if (pending !== 'restore') { setPending('restore'); notify('Toca “Confirmar” para volver al inventario original'); return; }
            setPending(null); update((d) => ({ ...d, inventory: DEFAULT_INVENTORY })); notify('Inventario original restaurado');
          }}><RotateCcw size={16} /> {pending === 'restore' ? 'Confirmar' : 'Restaurar'}</button>
        }
      />
      {editing?.kind === 'lens' && <LensForm lens={editing.item} onSave={(l) => save('lenses', l)} onCancel={() => setEditing(null)} />}
      {editing?.kind === 'camera' && <CameraForm cam={editing.item} onSave={(c) => save('cameras', c)} onCancel={() => setEditing(null)} />}
      {editing?.kind === 'accessory' && <AccForm acc={editing.item} onSave={(a) => save('accessories', a)} onCancel={() => setEditing(null)} />}

      <div className="section"><h2 className="h2">Cámaras</h2><button className="btn small" onClick={() => setEditing({ kind: 'camera', item: newCamera(), isNew: true })}><Plus size={16} /> Añadir</button></div>
      <div className="grid g2">
        {inv.cameras.map((c) => (
          <div className="card" key={c.id}>
            <div className="spread">
              <div><span className={`tag ${c.role === 'primary' ? 'accent' : ''}`}>{c.role === 'primary' ? 'Principal' : 'Secundaria'}</span><h3 className="h3" style={{ marginTop: 6 }}>{c.brand} {c.model}</h3>{c.modelCode && <div className="faint mono">{c.modelCode}</div>}</div>
              <div className="row">
                <button className="btn icon small" aria-label={`Editar ${c.model}`} onClick={() => setEditing({ kind: 'camera', item: c, isNew: false })}><Pencil size={16} /></button>
                <button className="btn icon small" aria-label={`Eliminar ${c.model}`} onClick={() => remove('cameras', c.id, `${c.brand} ${c.model}`)}><Trash2 size={16} /></button>
              </div>
            </div>
            {c.sensor !== 'phone' && (
              <div className="row" style={{ marginTop: 10 }}>
                {c.megapixels && <span className="tag">{c.megapixels} MP</span>}
                <span className="tag">{c.sensor === 'full-frame' ? 'Full frame' : c.sensor}</span>
                {c.isoMax && <span className="tag">ISO {c.isoMin}–{c.isoMax}</span>}
                {c.autoIsoMax && <span className="tag">ISO AUTO ≤ {c.autoIsoMax}</span>}
                {c.ibis && <span className="tag">IBIS{c.ibisStopsCipa ? ` ${c.ibisStopsCipa} pasos CIPA` : ''}</span>}
                {c.burstFps && <span className="tag">{c.burstFps} fps</span>}
                <span className="tag">Firmware: {c.firmware || 'sin indicar'}</span>
              </div>
            )}
            {c.notes && <p className="muted" style={{ marginTop: 10, fontSize: 14 }}>{c.notes}</p>}
            <Sources list={c.sources} verifiedAt={c.verifiedAt} />
          </div>
        ))}
      </div>

      <div className="section"><h2 className="h2">Objetivos</h2><button className="btn small" onClick={() => setEditing({ kind: 'lens', item: newLens(), isNew: true })}><Plus size={16} /> Añadir</button></div>
      <div className="grid g2">
        {inv.lenses.map((l) => (
          <div className="card" key={l.id}>
            <div className="spread">
              <div><h3 className="h3">{l.brand} {l.model}</h3><div className="faint">{l.mount} · {l.coverage === 'full-frame' ? 'Full frame' : 'APS-C'}</div></div>
              <div className="row">
                <button className="btn icon small" aria-label={`Editar ${l.model}`} onClick={() => setEditing({ kind: 'lens', item: l, isNew: false })}><Pencil size={16} /></button>
                <button className="btn icon small" aria-label={`Eliminar ${l.model}`} onClick={() => remove('lenses', l.id, `${l.brand} ${l.model}`)}><Trash2 size={16} /></button>
              </div>
            </div>
            <table className="simple" style={{ marginTop: 10 }}>
              <tbody>
                <tr><th>Focal</th><td className="mono">{isZoom(l) ? `${l.focalMin}–${l.focalMax} mm` : `${l.focalMin} mm`} · FOV horiz. {horizontalFov(l.focalMax).toFixed(0)}°{isZoom(l) ? `–${horizontalFov(l.focalMin).toFixed(0)}°` : ''}</td></tr>
                <tr><th>Apertura</th><td className="mono">f/{l.maxApertureWide}{l.maxApertureTele !== l.maxApertureWide ? `–${l.maxApertureTele}` : ''} – f/{l.minAperture}</td></tr>
                <tr><th>Enfoque mín.</th><td className="mono">{Math.round(l.mfdWideM * 100)} cm{l.mfdTeleM !== l.mfdWideM ? ` – ${Math.round(l.mfdTeleM * 100)} cm` : ''}{l.maxMagnification ? ` · 1:${(1 / l.maxMagnification).toFixed(1).replace(/\.0$/, '')}` : ''}</td></tr>
                <tr><th>Otros</th><td>{[l.filterMm && `Filtro ${l.filterMm} mm`, l.blades && `${l.blades} láminas`, l.weightG && `${l.weightG} g`, l.ois ? 'OIS' : 'Sin OIS'].filter(Boolean).join(' · ')}</td></tr>
              </tbody>
            </table>
            {l.notes && <p className="muted" style={{ marginTop: 10, fontSize: 14 }}>{l.notes}</p>}
            <Sources list={l.sources} verifiedAt={l.verifiedAt} />
          </div>
        ))}
        {inv.lenses.length === 0 && <div className="empty card">Sin objetivos. Añade uno para recibir recomendaciones.</div>}
      </div>

      <div className="section"><h2 className="h2">Accesorios</h2><button className="btn small" onClick={() => setEditing({ kind: 'accessory', item: newAcc(), isNew: true })}><Plus size={16} /> Añadir</button></div>
      {inv.accessories.length === 0 ? (
        <Callout>No hay accesorios registrados. El asistente no asume trípode, filtros, flash ni reflector, y te avisa cuando una técnica los necesita.</Callout>
      ) : (
        <div className="grid g3">
          {inv.accessories.map((a) => (
            <div className="card spread" key={a.id}>
              <div><div className="faint">{ACC_LABEL[a.type]}{a.type === 'nd' && a.ndStops ? ` · ${a.ndStops} pasos` : ''}</div><h3 className="h3">{a.name}</h3></div>
              <div className="row">
                <button className="btn icon small" aria-label={`Editar ${a.name}`} onClick={() => setEditing({ kind: 'accessory', item: a, isNew: false })}><Pencil size={16} /></button>
                <button className="btn icon small" aria-label={`Eliminar ${a.name}`} onClick={() => remove('accessories', a.id, a.name)}><Trash2 size={16} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="section"><h2 className="h2">Software de edición</h2></div>
      <div className="card grid g2">
        <label className="field">Programa
          <input className="input" value={data.software.name} onChange={(e) => update((d) => ({ ...d, software: { ...d.software, name: e.target.value } }))} />
        </label>
        <label className="field">Versión (Luminar → Acerca de)
          <input className="input" value={data.software.version} placeholder="p. ej. 1.29" onChange={(e) => update((d) => ({ ...d, software: { ...d.software, version: e.target.value } }))} />
        </label>
        <p className="faint" style={{ gridColumn: '1 / -1' }}>Las recetas del Editing Studio (Fase 3) usarán los nombres de herramientas de esta versión.</p>
      </div>
      {toast}
    </div>
  );
}
