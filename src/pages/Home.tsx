import { ArrowRight, Camera, Clock, Heart, Lightbulb, Target, TrendingUp } from 'lucide-react';
import { useApp } from '../store/AppStore';
import { SCENARIOS } from '../data/scenarios';
import { COMPOSITION_FEATURED, MINI_CHALLENGES, TIPS } from '../data/content';
import SceneArt from '../components/SceneArt';
import { Overlay, ScenarioCard } from '../components/ui';
import { href } from '../router';
import { shortLensLabel } from '../engine/lens';

function dayIndex(d = new Date()) {
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d.getTime() - start.getTime()) / 86400000);
}

function greeting(h: number) {
  if (h < 12) return 'Buenos días';
  if (h < 20) return 'Buenas tardes';
  return 'Buenas noches';
}

export default function Home() {
  const { data } = useApp();
  const now = new Date();
  const h = now.getHours();
  const day = dayIndex(now);
  const tip = TIPS[day % TIPS.length];
  const comp = COMPOSITION_FEATURED[day % COMPOSITION_FEATURED.length];

  const viewed = new Set(data.history.filter((x) => x.kind === 'scenario').map((x) => x.id));
  const doneChallenges = MINI_CHALLENGES.filter((c) => data.challenges[c.id]?.done).length;
  const level = doneChallenges >= 3 ? 2 : 1;

  // Recomendación según la hora del día y lo que aún no has visto
  const timeIds = h < 10 ? ['amanecer', 'reflejos-lagos', 'insectos', 'gotas-agua'] : h < 16 ? ['playas', 'sombras', 'calle-diurna', 'luz-ventana', 'mascotas-interior'] : h < 19 ? ['atardecer', 'retrato-atardecer', 'siluetas', 'retrato-familiar', 'muelles'] : ['blue-hour', 'nocturna-urbana', 'neon', 'bokeh', 'cumpleanos'];
  const candidates = SCENARIOS.filter((s) => timeIds.includes(s.id) && s.difficulty <= level + 1);
  const recommended = candidates.find((s) => !viewed.has(s.id)) ?? candidates[0] ?? SCENARIOS[0];
  const active = MINI_CHALLENGES.find((c) => !data.challenges[c.id]?.done);
  const favs = data.favorites.map((id) => SCENARIOS.find((s) => s.id === id)).filter(Boolean).slice(0, 4);
  const inspiration = [SCENARIOS[(day * 7) % SCENARIOS.length], SCENARIOS[(day * 7 + 13) % SCENARIOS.length], SCENARIOS[(day * 7 + 29) % SCENARIOS.length]];
  const cam = data.inventory.cameras.find((c) => c.role === 'primary');

  return (
    <div>
      <section className="hero fade-in">
        <SceneArt kind={h >= 16 && h < 20 ? 'sunset' : h < 10 ? 'sunrise' : h >= 20 ? 'blue' : 'golden'} className="bg" />
        <div className="hero-body">
          <div className="eyebrow" style={{ color: '#ffcf6e' }}>{greeting(h)}</div>
          <h1 className="display" style={{ marginTop: 6 }}>Aprende a ver como fotógrafo.</h1>
          <p className="lead" style={{ marginTop: 8 }}>Tu academia y asistente de campo para la {cam ? `${cam.brand} ${cam.model}` : 'cámara'} y tus objetivos.</p>
          <a className="hero-cta" href={href('/field')}>
            <span>What do you want to photograph today?</span>
            <span className="arrow"><ArrowRight size={18} /></span>
          </a>
        </div>
      </section>

      <div className="grid g3" style={{ marginTop: 16 }}>
        <div className="card">
          <div className="row" style={{ color: 'var(--accent)' }}><Target size={18} /><span className="eyebrow">Tu progreso</span></div>
          <div className="row" style={{ marginTop: 10, gap: 18 }}>
            <div><div className="kpi">{viewed.size}</div><div className="faint">escenarios estudiados</div></div>
            <div><div className="kpi">{doneChallenges}/{MINI_CHALLENGES.length}</div><div className="faint">mini‑retos</div></div>
            <div><div className="kpi">{data.savedPlans.length}</div><div className="faint">fichas guardadas</div></div>
          </div>
          <div className="meter" style={{ marginTop: 12 }} aria-label="Retos completados"><span style={{ width: `${(doneChallenges / MINI_CHALLENGES.length) * 100}%` }} /></div>
          <p className="faint" style={{ marginTop: 8 }}>El progreso mide práctica, no consumo. Las lecciones de la Academia llegarán en la Fase 2.</p>
        </div>

        <div className="card">
          <div className="row" style={{ color: 'var(--accent)' }}><Lightbulb size={18} /><span className="eyebrow">Consejo del día · {tip.topic}</span></div>
          <p style={{ marginTop: 10, fontSize: 16.5, fontFamily: 'var(--serif)' }}>{tip.text}</p>
        </div>

        <a className="card card-link" href={href('/profile?tab=challenges')}>
          <div className="row" style={{ color: 'var(--accent)' }}><Clock size={18} /><span className="eyebrow">Mini‑reto activo</span></div>
          {active ? (
            <>
              <h3 className="h3" style={{ marginTop: 10 }}>{active.title}</h3>
              <p className="muted" style={{ fontSize: 14.5 }}>{active.goal}</p>
              <div className="row"><span className="tag">{active.minutes} min</span><span className="tag accent">{active.lensHint}</span></div>
            </>
          ) : (
            <p className="muted" style={{ marginTop: 10 }}>Has completado todos los mini‑retos. ¡Repite uno con otro objetivo!</p>
          )}
        </a>
      </div>

      <div className="section"><h2 className="h2">Escenario recomendado ahora</h2><a href={href('/scenarios')}>Ver los {SCENARIOS.length}</a></div>
      <div className="grid g2">
        <ScenarioCard s={recommended} />
        <div className="card">
          <div className="eyebrow">Técnica de composición destacada</div>
          <h3 className="h3" style={{ marginTop: 6 }}>{comp.name} <span className="faint">· {comp.es}</span></h3>
          <div className="overlay-wrap" style={{ margin: '12px 0' }}>
            <SceneArt kind={comp.overlay === 'leading' ? 'pier' : comp.overlay === 'symmetry' ? 'symmetry' : comp.overlay === 'frame' ? 'window' : comp.overlay === 'negative' ? 'minimal' : comp.overlay === 'layers' ? 'mountain' : 'palms'} className="art" />
            <Overlay kind={comp.overlay} />
          </div>
          <p className="muted" style={{ fontSize: 14.5 }}>{comp.definition}</p>
          <a className="btn small" href={href('/composition')}>Ver técnicas <ArrowRight size={14} /></a>
        </div>
      </div>

      <div className="section"><h2 className="h2">Inspiración</h2><a href={href('/explore')}>Explorar</a></div>
      <div className="grid g3">{inspiration.map((s) => <ScenarioCard key={s.id} s={s} />)}</div>

      <div className="grid g3" style={{ marginTop: 16 }}>
        <div className="card">
          <div className="row" style={{ color: 'var(--accent)' }}><TrendingUp size={18} /><span className="eyebrow">Últimas tendencias verificadas</span></div>
          <p className="muted" style={{ marginTop: 10, fontSize: 14.5 }}>
            Todavía no hay tendencias publicadas. Trending Now (Fase 3) mostrará solo tendencias con fuente, enlace y fecha de verificación; nada se generará automáticamente sin respaldo.
          </p>
        </div>
        <div className="card">
          <div className="row" style={{ color: 'var(--accent)' }}><Heart size={18} /><span className="eyebrow">Favoritos</span></div>
          {favs.length ? (
            <ul className="list" style={{ marginTop: 8 }}>
              {favs.map((s) => <li key={s!.id}><a href={href(`/scenario/${s!.id}`)}>{s!.title}</a></li>)}
            </ul>
          ) : (
            <p className="muted" style={{ marginTop: 10, fontSize: 14.5 }}>Toca el corazón de un escenario o ficha para tenerlo aquí.</p>
          )}
          <div className="divider" />
          <div className="eyebrow">Historial reciente</div>
          {data.history.length ? (
            <ul className="list" style={{ marginTop: 8 }}>
              {data.history.slice(0, 4).map((h) => (
                <li key={h.kind + h.id}>
                  <a href={href(h.kind === 'scenario' ? `/scenario/${h.id}` : h.kind === 'field' ? '/field?r=1' : '/sheets')}>{h.title}</a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="faint" style={{ marginTop: 6 }}>Aún sin actividad.</p>
          )}
        </div>
        <a className="card card-link" href={href('/gear')}>
          <div className="row" style={{ color: 'var(--accent)' }}><Camera size={18} /><span className="eyebrow">Tu equipo</span></div>
          <h3 className="h3" style={{ marginTop: 10 }}>{cam ? `${cam.brand} ${cam.model}` : 'Sin cámara principal'}</h3>
          <ul className="list">
            {data.inventory.lenses.map((l) => <li key={l.id}>{shortLensLabel(l)}</li>)}
          </ul>
          <p className="faint">{data.inventory.accessories.length ? `${data.inventory.accessories.length} accesorios` : 'Sin accesorios registrados (no se asumen trípode ni filtros)'}</p>
        </a>
      </div>
    </div>
  );
}
