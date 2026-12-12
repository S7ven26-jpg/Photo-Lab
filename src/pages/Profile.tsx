import { useRef, useState } from 'react';
import { Check, Download, Trash2, Upload } from 'lucide-react';
import { useApp, validateAppData } from '../store/AppStore';
import { SCENARIOS } from '../data/scenarios';
import { MINI_CHALLENGES } from '../data/content';
import { Callout, PageHeader, useToast } from '../components/ui';
import { href, navigate, type Route } from '../router';
import { DIFFICULTY_LABEL } from '../engine/labels';

type Tab = 'favorites' | 'plans' | 'history' | 'challenges' | 'data';
const TABS: [Tab, string][] = [
  ['favorites', 'Favoritos'],
  ['plans', 'Fichas guardadas'],
  ['challenges', 'Mini‑retos'],
  ['history', 'Historial'],
  ['data', 'Datos y ajustes']
];

export default function Profile({ route }: { route: Route }) {
  const { data, update, replaceAll, persistent, theme, setTheme, depth, setDepth } = useApp();
  const tab = (route.query.get('tab') as Tab) || 'favorites';
  const fileRef = useRef<HTMLInputElement>(null);
  const [toast, notify] = useToast();
  const [importError, setImportError] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<ReturnType<typeof validateAppData>>(null);

  const favScen = data.favorites
    .map((f) => ({ f, s: SCENARIOS.find((x) => x.id === f.replace(/^sheet:/, '')) }))
    .filter((x) => x.s);

  const exportData = () => {
    const blob = new Blob([JSON.stringify({ ...data, exportedAt: new Date().toISOString(), app: 'PhotoLab' }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `photolab-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('Copia de seguridad descargada');
  };

  const importData = async (file: File) => {
    setImportError(null);
    try {
      const parsed = validateAppData(JSON.parse(await file.text()));
      if (!parsed) throw new Error('El archivo no es una copia de PhotoLab válida.');
      setPendingImport(parsed);
    } catch (e) {
      setImportError(e instanceof Error ? e.message : 'No se pudo leer el archivo.');
    }
  };

  return (
    <div>
      <PageHeader eyebrow="Profile" title="Perfil y datos" lead={<>Tu actividad, retos y copias de seguridad. Equipo en <a href={href('/gear')}>My Gear</a>.</>} />
      <div className="tabs" role="tablist" style={{ marginBottom: 16 }}>
        {TABS.map(([id, l]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => navigate(`/profile?tab=${id}`)}>{l}</button>
        ))}
      </div>

      {tab === 'favorites' && (
        favScen.length ? (
          <div className="grid g2">
            {favScen.map(({ f, s }) => (
              <a key={f} className="card card-link spread" href={href(f.startsWith('sheet:') ? '/sheets' : `/scenario/${s!.id}`)}>
                <div><div className="faint">{f.startsWith('sheet:') ? 'Ficha de campo' : 'Escenario'}</div><h3 className="h3">{s!.title}</h3></div>
              </a>
            ))}
          </div>
        ) : <div className="empty card">Aún no tienes favoritos.</div>
      )}

      {tab === 'plans' && (
        data.savedPlans.length ? (
          <div className="grid g2">
            {data.savedPlans.map((p) => (
              <div key={p.id} className="card spread">
                <div>
                  <h3 className="h3">{p.title}</h3>
                  <div className="faint">{new Date(p.at).toLocaleString('es')}</div>
                </div>
                <div className="row">
                  <button className="btn small" onClick={() => { update((d) => ({ ...d, lastField: p.input })); navigate('/field?r=1'); }}>Abrir</button>
                  <button className="btn icon small" aria-label={`Eliminar ${p.title}`} onClick={() => update((d) => ({ ...d, savedPlans: d.savedPlans.filter((x) => x.id !== p.id) }))}><Trash2 size={16} /></button>
                </div>
              </div>
            ))}
          </div>
        ) : <div className="empty card">Guarda fichas desde el asistente de campo para tenerlas aquí.</div>
      )}

      {tab === 'challenges' && (
        <div className="stack">
          <Callout>El sistema completo de retos con adjuntos y dificultad progresiva llegará en la Fase 3. Estos mini‑retos ya guardan tu progreso y tus notas.</Callout>
          {MINI_CHALLENGES.map((c) => {
            const st = data.challenges[c.id] ?? { done: false, notes: '' };
            return (
              <div key={c.id} className="card">
                <div className="spread">
                  <div>
                    <h3 className="h3">{c.title}</h3>
                    <div className="row" style={{ marginTop: 6 }}>
                      <span className="tag">{DIFFICULTY_LABEL[c.difficulty]}</span><span className="tag">{c.minutes} min</span><span className="tag accent">{c.lensHint}</span>
                    </div>
                  </div>
                  <button className={`btn small ${st.done ? 'primary' : ''}`} aria-pressed={st.done} onClick={() => update((d) => ({ ...d, challenges: { ...d.challenges, [c.id]: { ...st, done: !st.done, doneAt: !st.done ? new Date().toISOString() : undefined } } }))}>
                    <Check size={16} /> {st.done ? 'Completado' : 'Marcar hecho'}
                  </button>
                </div>
                <p className="muted" style={{ marginTop: 10 }}><strong>Objetivo:</strong> {c.goal}</p>
                <ol className="list">{c.steps.map((s) => <li key={s}>{s}</li>)}</ol>
                <label className="field" style={{ marginTop: 10 }}>Notas personales
                  <textarea className="input" value={st.notes} onChange={(e) => update((d) => ({ ...d, challenges: { ...d.challenges, [c.id]: { ...st, notes: e.target.value } } }))} placeholder="Qué aprendí, qué haría diferente…" />
                </label>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'history' && (
        data.history.length ? (
          <div className="card">
            <table className="simple">
              <thead><tr><th>Qué</th><th>Tipo</th><th>Cuándo</th></tr></thead>
              <tbody>
                {data.history.map((h) => (
                  <tr key={h.kind + h.id}>
                    <td><a href={href(h.kind === 'scenario' ? `/scenario/${h.id}` : h.kind === 'field' ? '/field?r=1' : '/sheets')}>{h.title}</a></td>
                    <td className="faint">{h.kind === 'scenario' ? 'Escenario' : h.kind === 'field' ? 'Asistente' : 'Fichas'}</td>
                    <td className="faint">{new Date(h.at).toLocaleString('es')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button className="btn small" style={{ marginTop: 12 }} onClick={() => update((d) => ({ ...d, history: [] }))}>Borrar historial</button>
          </div>
        ) : <div className="empty card">Sin actividad todavía.</div>
      )}

      {tab === 'data' && (
        <div className="stack">
          {!persistent && <Callout tone="warn">Este navegador no permite guardar datos (¿modo privado?). Tus cambios se perderán al cerrar.</Callout>}
          <Callout>Los datos se guardan solo en este dispositivo (IndexedDB). No se sincronizan automáticamente entre dispositivos: usa exportar/importar para copiarlos.</Callout>
          <div className="card stack">
            <h3 className="h3">Copia de seguridad</h3>
            <div className="row">
              <button className="btn primary" onClick={exportData}><Download size={16} /> Exportar (.json)</button>
              <button className="btn" onClick={() => fileRef.current?.click()}><Upload size={16} /> Importar</button>
              <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void importData(f); e.target.value = ''; }} />
            </div>
            {importError && <Callout tone="bad">{importError}</Callout>}
            {pendingImport && (
              <Callout tone="warn">
                El archivo es válido. Importarlo reemplazará tu equipo, favoritos, fichas y retos.{' '}
                <span className="row" style={{ marginTop: 8 }}>
                  <button className="btn small primary" onClick={() => { replaceAll(pendingImport); setPendingImport(null); notify('Datos importados'); }}>Reemplazar mis datos</button>
                  <button className="btn small" onClick={() => setPendingImport(null)}>Cancelar</button>
                </span>
              </Callout>
            )}
            <p className="faint">En la vista previa de claude.ai las descargas están bloqueadas; exportar funciona en la app publicada en GitHub Pages o en local.</p>
          </div>
          <div className="card stack">
            <h3 className="h3">Ajustes</h3>
            <div className="row"><span className="muted" style={{ minWidth: 150 }}>Tema</span>
              <div className="seg"><button aria-pressed={theme === 'dark'} onClick={() => setTheme('dark')}>Oscuro</button><button aria-pressed={theme === 'light'} onClick={() => setTheme('light')}>Claro</button></div>
            </div>
            <div className="row"><span className="muted" style={{ minWidth: 150 }}>Explicaciones</span>
              <div className="seg"><button aria-pressed={depth === 'basic'} onClick={() => setDepth('basic')}>Básicas</button><button aria-pressed={depth === 'advanced'} onClick={() => setDepth('advanced')}>Técnicas</button></div>
            </div>
          </div>
        </div>
      )}
      {toast}
    </div>
  );
}
