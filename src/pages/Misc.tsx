import { useState } from 'react';
import { BookOpen, ExternalLink, FlaskConical, Focus, Grid3x3, Lightbulb, Lock, Sun } from 'lucide-react';
import { COMPOSITION_FEATURED } from '../data/content';
import { DOCS, MENU_PATHS, OFFICIAL } from '../data/sources';
import { ROADMAP } from '../data/roadmap';
import SceneArt from '../components/SceneArt';
import { Callout, Overlay, PageHeader } from '../components/ui';
import { href } from '../router';
import type { ArtKind } from '../types/content';

export function Learn() {
  const phase2 = ROADMAP.filter((r) => r.phase === 2);
  return (
    <div>
      <PageHeader eyebrow="Learn" title="Aprender" lead="La Fase 2 está en marcha: el Exposure Lab y el Lens Lab ya están disponibles. El resto de la Academia llegará por partes." />
      <div className="grid g2">
        <a className="card card-link" href={href('/lab')}><FlaskConical size={20} color="var(--accent)" /><h3 className="h3" style={{ marginTop: 8 }}>Exposure Lab</h3><p className="muted">Simulador de exposición con histograma y 4 experimentos guiados.</p></a>
        <a className="card card-link" href={href('/lenses')}><Focus size={20} color="var(--accent)" /><h3 className="h3" style={{ marginTop: 8 }}>Lens Lab</h3><p className="muted">Focales y perspectiva, tus objetivos cara a cara, DOF/FOV, APS-C y objetivo hipotético.</p></a>
        <a className="card card-link" href={href('/sony')}><Lock size={20} color="var(--accent)" /><h3 className="h3" style={{ marginTop: 8 }}>Mapa de menús de la α7C II</h3><p className="muted">Rutas verificadas en el Help Guide oficial y cómo guardar configuraciones.</p></a>
        <a className="card card-link" href={href('/composition')}><Grid3x3 size={20} color="var(--accent)" /><h3 className="h3" style={{ marginTop: 8 }}>Composición esencial</h3><p className="muted">8 técnicas con superposición activable.</p></a>
        <a className="card card-link" href={href('/scenarios')}><Sun size={20} color="var(--accent)" /><h3 className="h3" style={{ marginTop: 8 }}>Aprender por escenario</h3><p className="muted">Cada escenario explica el porqué de cada ajuste.</p></a>
      </div>
      <div className="section"><h2 className="h2">Próximamente (Fase 2)</h2><a href={href('/roadmap')}>Ver todo lo pendiente</a></div>
      <div className="grid g2">
        {phase2.map((r) => (
          <div key={r.module} className="card" aria-disabled>
            <div className="spread"><h3 className="h3">{r.module}</h3><span className="tag">Fase 2</span></div>
            <p className="muted" style={{ marginTop: 6, fontSize: 14.5 }}>{r.summary}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

const MEMORY_PRESETS = [
  { slot: '1', name: 'Everyday / Family', s: 'A · f/4 · ISO AUTO 100–6400 · Min. SS 1/250 · AF-C · Tracking: Wide · Human · Multi · AWB · Cont. Shooting Mid' },
  { slot: '2', name: 'Moving subjects', s: 'M + ISO AUTO · f/4 · 1/1000 · AF-C · Tracking: Wide · Animal o Human · Cont. Shooting Hi · Mechanical Shutter' },
  { slot: '3', name: 'Landscape / Golden hour', s: 'A · f/8 · ISO AUTO 100–3200 · AF-S · Spot: M · Highlight · −0.3 EV · Daylight · Grid Line Display' },
  { slot: 'M1', name: 'Low light (Viltrox 35)', s: 'A · f/1.8 · ISO AUTO 100–12800 · Min. SS 1/125 · AF-C · Human · Multi · AWB · Anti-flicker Set.' },
  { slot: 'M2', name: 'Creative long exposure', s: 'M · f/8–f/16 · ISO 100 · Self-timer(Single) 2 s · SteadyShot Off (con trípode) · MF' }
];

export function SonyMap() {
  return (
    <div>
      <PageHeader eyebrow="Master Your Sony · vista previa" title="Mapa de menús α7C II" lead="Rutas comprobadas en el Help Guide oficial del ILCE-7CM2 (consulta 2026-12-12). Los nombres se muestran en inglés, como en tu cámara." />
      <Callout>Las rutas pueden variar con versiones de firmware. Comprueba tu versión en MENU → Setup → [Setup Option] → Version y anótala en My Gear. La opción “Auto” de Recognition Target requiere firmware 2.00 o posterior.</Callout>
      <div className="card" style={{ marginTop: 14 }}>
        <table className="simple">
          <thead><tr><th>Función</th><th>Ruta</th></tr></thead>
          <tbody>{MENU_PATHS.map((m) => <tr key={m.fn}><td>{m.fn}</td><td className="mono">{m.path}</td></tr>)}</tbody>
        </table>
        <p className="faint" style={{ marginTop: 10 }}>
          Fuente: <a href={OFFICIAL.menuList.url} target="_blank" rel="noreferrer">{OFFICIAL.menuList.label} <ExternalLink size={12} style={{ display: 'inline' }} /></a>
        </p>
      </div>

      <div className="section"><h2 className="h2">Guardar y recuperar configuraciones</h2></div>
      <div className="grid g2">
        <div className="card">
          <h3 className="h3">Camera Set. Memory</h3>
          <ol className="list">
            <li>Configura la cámara como quieras guardarla (modo, apertura, velocidad, enfoque…).</li>
            <li>MENU → Shooting → [Shooting Mode] → <strong>Camera Set. Memory</strong> y elige un número.</li>
            <li>Pulsa el centro de la rueda de control para confirmar.</li>
          </ol>
          <p className="muted" style={{ fontSize: 14 }}>Hasta 3 registros en la cámara (1, 2, 3) por modo de disparo y 4 más en la tarjeta (M1–M4, solo con tarjeta insertada). Program Shift no se registra.</p>
          <a className="faint" href={OFFICIAL.memory.url} target="_blank" rel="noreferrer">{OFFICIAL.memory.label} <ExternalLink size={12} style={{ display: 'inline' }} /></a>
        </div>
        <div className="card">
          <h3 className="h3">Recall Camera Setting</h3>
          <ol className="list">
            <li>Pon el dial Still/Movie/S&amp;Q en el modo que quieras.</li>
            <li>Gira el dial de modos a <strong>1, 2 o 3</strong>.</li>
            <li>Para M1–M4: MENU → Shooting → [Shooting Mode] → Recall Camera Setting.</li>
          </ol>
          <p className="muted" style={{ fontSize: 14 }}>Los ajustes recuperados tienen prioridad sobre lo que hubieras cambiado: revisa los indicadores antes de disparar.</p>
        </div>
      </div>
      <div className="section"><h2 className="h2">Registros sugeridos</h2></div>
      <div className="card">
        <table className="simple">
          <thead><tr><th>Slot</th><th>Uso</th><th>Ajustes</th></tr></thead>
          <tbody>{MEMORY_PRESETS.map((m) => <tr key={m.slot}><td className="mono">{m.slot}</td><td>{m.name}</td><td className="mono" style={{ fontSize: 13 }}>{m.s}</td></tr>)}</tbody>
        </table>
        <p className="faint" style={{ marginTop: 10 }}>Son puntos de partida coherentes con el asistente de campo, no valores universales.</p>
      </div>
      <div className="section"><h2 className="h2">Ideas para el menú Fn y botones</h2></div>
      <div className="card">
        <ul className="list">
          <li><strong>Fn Menu:</strong> Focus Mode, Focus Area, Recognition Target, Metering Mode, White Balance, Drive Mode, ISO, Shutter Type, Creative Look y SteadyShot. Se configura en MENU → Setup → [Operation Customize] → Fn Menu Settings.</li>
          <li><strong>Custom Key/Dial Set.:</strong> asigna a un botón personalizable “Focus Area” o “Recognition Target” para cambiar rápido entre personas y animales; y “Focus Magnifier” para enfocar a mano.</li>
          <li><strong>My Menu:</strong> agrupa ISO AUTO Min. SS, Zebra Display, Peaking Display, Camera Set. Memory y Anti-flicker Set. (MENU → My Menu → Add Item).</li>
        </ul>
        <p className="faint">Los nombres de los botones físicos dependen de tu cuerpo; los tutoriales visuales por botón llegarán con Master Your Sony (Fase 2).</p>
      </div>
    </div>
  );
}

const OV_ART: Record<string, ArtKind> = { thirds: 'palms', leading: 'pier', symmetry: 'symmetry', frame: 'window', negative: 'minimal', diagonal: 'waves', layers: 'mountain', golden: 'golden' };

export function Composition() {
  const [guides, setGuides] = useState(true);
  return (
    <div>
      <PageHeader
        eyebrow="Composition Studio · vista previa"
        title="Composición esencial"
        lead="Las reglas son herramientas expresivas, no leyes. Activa las guías para ver la estructura y desactívalas para mirar la imagen sin ellas."
        actions={<button className="btn small" aria-pressed={guides} onClick={() => setGuides(!guides)}>{guides ? 'Ocultar guías' : 'Mostrar guías'}</button>}
      />
      <div className="grid g2 stagger">
        {COMPOSITION_FEATURED.map((c) => (
          <div key={c.id} className="card pad-0">
            <div className="overlay-wrap" style={{ borderRadius: 0 }}>
              <SceneArt kind={OV_ART[c.overlay]} className="art" />
              {guides && <Overlay kind={c.overlay} />}
            </div>
            <div style={{ padding: 16 }}>
              <h3 className="h3">{c.name} <span className="faint">· {c.es}</span></h3>
              <p className="muted" style={{ marginTop: 6 }}>{c.definition}</p>
              <ul className="list">
                <li><strong>Por qué funciona:</strong> {c.why}</li>
                <li><strong>Con tu equipo:</strong> {c.lens}</li>
                <li><strong>Ejercicio:</strong> {c.exercise}</li>
              </ul>
            </div>
          </div>
        ))}
      </div>
      <p className="faint" style={{ marginTop: 14 }}>Las 30+ técnicas, ejemplos menos/más efectivos y la herramienta para cargar tus fotos llegarán en la Fase 2.</p>
    </div>
  );
}

export function SourcesPage() {
  return (
    <div>
      <PageHeader eyebrow="Fuentes y método" title="Cómo se construyó PhotoLab" lead="Los seis PDF se usaron como referencia metodológica: el contenido es original, sintetizado y adaptado a tu equipo. Los datos técnicos se contrastaron con la documentación oficial." />
      <div className="card">
        <h3 className="h3"><Lightbulb size={18} style={{ display: 'inline', verticalAlign: '-3px', color: 'var(--accent)' }} /> Métodos didácticos adoptados</h3>
        <ul className="list">
          <li><strong>Ficha de una página</strong> (Cheat Sheets) → Field Cheat Sheets y Quick Field Mode.</li>
          <li><strong>Estructura repetible por género</strong> (Extra Guide) → cada escenario: intención, composiciones, consejos, errores, referencias.</li>
          <li><strong>Pares visuales y “una idea por pantalla”</strong> (Curso) → ajustes grandes + explicación breve, con modo técnico opcional.</li>
          <li><strong>Causa → solución</strong> (Macro ebook, cap. 6) → Troubleshooting del asistente.</li>
          <li><strong>Instrucciones separadas por dispositivo</strong> (Photography Techniques) → ajustes específicos de la α7C II con nombres de menú reales.</li>
          <li><strong>“Elige fotos que ya parezcan un fotograma”</strong> (Cinematic Kit) → alternativa cinematográfica en cada ficha, con captura antes que filtros.</li>
        </ul>
      </div>
      <div className="section"><h2 className="h2">Documentos analizados</h2></div>
      <div className="grid g2">
        {Object.values(DOCS).map((d) => (
          <div key={d.key} className="card">
            <div className="spread"><h3 className="h3">{d.title}</h3><span className="tag">{d.pages} p.</span></div>
            <p className="faint" style={{ marginTop: 4 }}>{d.kind}</p>
            <div className="eyebrow" style={{ marginTop: 10 }}>Lo aprovechado</div>
            <ul className="list">{d.strengths.map((s) => <li key={s}>{s}</li>)}</ul>
            <div className="eyebrow" style={{ marginTop: 10, color: 'var(--warn)' }}>Precauciones</div>
            <ul className="list">{d.cautions.map((s) => <li key={s}>{s}</li>)}</ul>
          </div>
        ))}
      </div>
      <div className="section"><h2 className="h2">Documentación oficial consultada</h2></div>
      <div className="card">
        <ul className="list">
          {Object.values(OFFICIAL).map((o) => <li key={o.url}><a href={o.url} target="_blank" rel="noreferrer">{o.label}</a></li>)}
        </ul>
        <p className="faint">Fecha de verificación: 2026-12-12.</p>
      </div>
    </div>
  );
}

export function Roadmap() {
  return (
    <div>
      <PageHeader eyebrow="Roadmap" title="Funcionalidades pendientes" lead="Lo que aún no está construido se muestra aquí y como “Próximamente”. Ningún botón simula funciones que no existen." />
      {[2, 3, 4].map((ph) => (
        <div key={ph}>
          <div className="section"><h2 className="h2">Fase {ph}</h2></div>
          <div className="grid g2">
            {ROADMAP.filter((r) => r.phase === ph).map((r) => (
              <div key={r.module} className="card">
                <div className="row">{ph === 4 ? <FlaskConical size={18} color="var(--accent)" /> : <BookOpen size={18} color="var(--accent)" />}<h3 className="h3">{r.module}</h3></div>
                <p className="muted" style={{ marginTop: 6, fontSize: 14.5 }}>{r.summary}</p>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function NotFound() {
  return <div className="empty"><h1 className="h2">Página no encontrada</h1><p><a href={href('/')}>Volver al inicio</a></p></div>;
}
