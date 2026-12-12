import type { Accessory, Camera, Inventory, Lens } from '../types/gear';
import type {
  Alternative,
  FieldInput,
  FieldPlan,
  Genre,
  LightCondition,
  MotionLevel,
  Reasoned,
  ShootingMode,
  Troubleshoot
} from '../types/field';
import {
  LIGHT_EV,
  cocFor,
  depthOfField,
  formatAperture,
  formatIso,
  formatMeters,
  formatShutter,
  isoFor,
  nearestAperture,
  nearestIso,
  shutterAtLeast,
  shutterFor
} from './exposure';
import { GENRE_FOCAL, lensLabel, maxApertureAt, mfdAt, scoreLenses, shortLensLabel } from './lens';
import { LIGHT_LABEL, GENRE_LABEL } from './labels';

const R = <T,>(value: T, label: string, why: string): Reasoned<T> => ({ value, label, why });

const PEOPLE: Genre[] = ['portrait', 'family', 'kids', 'event', 'travel', 'street'];
const LOW: LightCondition[] = ['indoor-dim', 'night-city', 'night-dark', 'blue-hour'];
const ARTIFICIAL: LightCondition[] = ['indoor-dim', 'night-city'];

export const DISTANCE_M: Record<FieldInput['distance'], number> = { close: 0.5, near: 2, mid: 5, far: 20 };

/** Velocidad mínima orientativa para congelar el sujeto. */
export const MOTION_SPEED: Record<MotionLevel, number | null> = {
  static: null,
  slight: 1 / 250,
  walking: 1 / 500,
  running: 1 / 1000,
  fast: 1 / 2000
};

export const MOTION_WHY: Record<MotionLevel, string> = {
  static: 'Sujeto quieto: la velocidad depende solo de tu pulso y de la focal.',
  slight: 'Gestos y pequeños movimientos (niños sentados, conversación): 1/250 s evita manos y caras movidas.',
  walking: 'Personas o mascotas caminando: 1/500 s congela piernas y pelo.',
  running: 'Niños corriendo o un perro trotando: 1/1000 s es el punto de partida habitual.',
  fast: 'Perro a la carrera, aves en vuelo, salpicaduras: 1/2000 s o más.'
};

function primaryCamera(inv: Inventory): Camera | undefined {
  return inv.cameras.find((c) => c.role === 'primary') ?? inv.cameras[0];
}

function has(acc: Accessory[], type: Accessory['type']) {
  return acc.some((a) => a.type === type);
}

function round1(x: number) {
  return Math.round(x * 10) / 10;
}

export function buildFieldPlan(input: FieldInput, inv: Inventory): FieldPlan {
  const cam = primaryCamera(inv);
  const crop = cam?.cropFactor ?? 1;
  const autoIsoMax = cam?.autoIsoMax ?? 12800;
  const mechFastest = cam?.mechShutterFastest ?? 1 / 4000;
  const eFastest = cam?.eShutterFastest ?? mechFastest;
  const acc = inv.accessories.filter((a) => input.accessoryIds.includes(a.id));
  const tripod = has(acc, 'tripod');
  const nd = acc.find((a) => a.type === 'nd');
  const warnings: string[] = [];
  const assumptions: string[] = [
    'Los valores son puntos de partida: confirma con el histograma y la vista ampliada antes de dar la escena por resuelta.',
    `Luz estimada a partir de “${LIGHT_LABEL[input.light]}” (EV100 ${LIGHT_EV[input.light][0]}–${LIGHT_EV[input.light][1]}). No es una medición: la cámara mide la luz real.`
  ];
  const optionalGear: string[] = [];

  // ---------- Objetivo ----------
  const lenses = inv.lenses;
  let lens: Lens | null = null;
  let focal = GENRE_FOCAL[input.genre].ideal;
  let lensReason = 'No hay objetivos en tu inventario. Añade uno en My Gear para recomendaciones precisas.';
  let altLens: FieldPlan['altLens'];
  const ranked = scoreLenses(lenses, input);
  if (input.lensId !== 'auto') {
    const chosen = lenses.find((l) => l.id === input.lensId);
    if (chosen) {
      const r = scoreLenses([chosen], input)[0];
      lens = chosen;
      focal = r.focal;
      lensReason = `Elegiste este objetivo; ${r.reason}.`;
      const better = ranked[0];
      if (better && better.lens.id !== chosen.id && better.score - r.score > 2) {
        altLens = { lens: better.lens, focal: better.focal, reason: `Con ${shortLensLabel(better.lens)} a ${better.focal} mm: ${better.reason}.` };
      }
    }
  }
  if (!lens && ranked.length) {
    lens = ranked[0].lens;
    focal = ranked[0].focal;
    lensReason = `${GENRE_FOCAL[input.genre].why} Con tu equipo: ${ranked[0].reason}.`;
    if (ranked[1]) altLens = { lens: ranked[1].lens, focal: ranked[1].focal, reason: ranked[1].reason };
  }
  const want = GENRE_FOCAL[input.genre];
  if (lens && focal < want.range[0] * 0.7) {
    warnings.push(`Lo ideal para ${GENRE_LABEL[input.genre].toLowerCase()} sería ${want.range[0]}–${want.range[1]} mm y tu focal más larga es ${lens.focalMax} mm. Acércate solo si es seguro y respetuoso, o recorta en edición (perderás resolución).`);
  }
  const wideOpen = lens ? round1(maxApertureAt(lens, focal)) : 2.8;
  const minAp = lens?.minAperture ?? 22;
  const focalLabel = `${focal} mm`;

  // ---------- Distancia y close-up ----------
  let subjectM = DISTANCE_M[input.distance];
  if (lens) {
    const mfd = mfdAt(lens, focal);
    if (subjectM < mfd) subjectM = mfd;
    if (input.genre === 'closeup') {
      const mag = lens.maxMagnification;
      warnings.push(
        `Esto es fotografía de aproximación (close-up), no macro real 1:1. ${lensLabel(lens)} enfoca desde ${formatMeters(mfd)} a ${focal} mm${mag ? ` y llega como máximo a 1:${round1(1 / mag)}` : ''}. Para 1:1 harían falta un objetivo macro o accesorios que no tienes registrados.`
      );
    }
  }

  // ---------- Necesidades de velocidad ----------
  const handheld = 1 / Math.max(focal * crop, 30);
  const motionNeed = MOTION_SPEED[input.motion];
  const peopleStatic = PEOPLE.includes(input.genre) || input.genre === 'pets';
  let needSpeed = motionNeed ?? (peopleStatic ? Math.min(handheld, 1 / 125) : handheld);
  if (input.intent === 'freeze') needSpeed = Math.min(needSpeed, 1 / 1000);
  needSpeed = shutterAtLeast(needSpeed);

  const [evLo, evHi] = LIGHT_EV[input.light];
  const wantsBlur = input.intent === 'show-motion';
  const isNight = input.light === 'night-dark';
  const isLowLight = LOW.includes(input.light);

  // ---------- Apertura deseada ----------
  let n = wideOpen;
  let apWhy = '';
  const g = input.genre;
  if (input.intent === 'isolate' && g === 'closeup') {
    n = Math.max(wideOpen, 4);
    apWhy = `A distancia mínima de enfoque la zona nítida mide pocos milímetros: ${formatAperture(n)} aísla el sujeto y aún deja algo de margen. Abre más solo si el sujeto es plano y paralelo al sensor.`;
  } else if (input.intent === 'isolate') {
    n = wideOpen;
    apWhy = `Apertura máxima (${formatAperture(wideOpen)}) para reducir la profundidad de campo y desenfocar el fondo.`;
    if (subjectM <= 1.2 && wideOpen < 2.8) apWhy += ' Muy cerca y a f/1.8 la zona nítida es de pocos centímetros: enfoca al ojo más cercano o cierra a f/2.8 si sale media cara borrosa.';
  } else if (input.intent === 'all-sharp' || g === 'landscape' || g === 'architecture' || g === 'seascape') {
    n = 8;
    apWhy = 'f/8 da mucha profundidad de campo y está en la zona más nítida de casi todos los objetivos. Pasar de f/11 en un sensor de 33 MP empieza a restar detalle por difracción.';
    if (isLowLight && !tripod) {
      n = Math.max(wideOpen, 4);
      apWhy = `Sin trípode y con poca luz, ${formatAperture(n)} es un compromiso: algo de profundidad sin disparar el ISO.`;
    }
  } else if (g === 'family' || g === 'event') {
    n = isLowLight ? wideOpen : 4;
    apWhy = isLowLight
      ? `Con poca luz, ${formatAperture(n)}; coloca a todos en una sola fila (mismo plano) para que nadie quede desenfocado.`
      : 'f/4 mantiene nítidas varias caras en un mismo plano; si hay dos filas, f/5.6.';
  } else if (g === 'kids' || g === 'pets') {
    n = isLowLight || input.light === 'indoor-window' ? wideOpen : Math.max(wideOpen, 2.8);
    if (input.motion === 'running' || input.motion === 'fast') n = Math.max(n, isLowLight ? wideOpen : 4);
    apWhy = `${formatAperture(n)} equilibra fondo suave y margen de error del enfoque con sujetos impredecibles.`;
  } else if (g === 'street' || g === 'travel') {
    n = isLowLight ? wideOpen : g === 'street' ? 8 : 5.6;
    apWhy = isLowLight
      ? 'De noche prima la luz: abre al máximo y deja que la escena tenga zonas oscuras.'
      : 'f/5.6–f/8 perdona pequeños errores de enfoque en escenas que cambian rápido y permite enfocar por zona.';
  } else if (g === 'closeup') {
    n = 5.6;
    apWhy = 'De cerca la profundidad de campo es mínima: f/5.6–f/8 da algo de margen sin oscurecer demasiado.';
  } else if (g === 'sunset' || g === 'silhouette') {
    n = input.intent === 'silhouette' || g === 'silhouette' ? 8 : 5.6;
    apWhy = 'Una apertura media mantiene definido el horizonte y el perfil; cerrar a f/11–f/16 convierte el sol en estrella.';
  } else if (g === 'night' || g === 'interior') {
    n = tripod ? 8 : wideOpen;
    apWhy = tripod
      ? 'Con trípode puedes cerrar a f/8 y alargar la exposición en lugar de subir el ISO.'
      : 'A mano alzada la prioridad es recoger luz: apertura máxima.';
  } else if (g === 'motion') {
    n = 8;
    apWhy = 'En barridos y desenfoque de movimiento cierras el diafragma para poder usar velocidades lentas sin sobreexponer.';
  } else if (g === 'portrait') {
    n = Math.max(wideOpen, input.intent === 'natural' ? 2.8 : wideOpen);
    apWhy = `${formatAperture(n)} separa al sujeto del fondo manteniendo nítidos ambos ojos a distancia de retrato.`;
  } else if (g === 'wildlife') {
    n = wideOpen;
    apWhy = 'Abierto para la velocidad máxima y separar al animal del entorno.';
  }
  if (input.intent === 'dramatic' && g !== 'landscape') apWhy += ' Para dramatismo, prioriza la dirección de la luz sobre el número f.';
  n = Math.min(minAp, Math.max(wideOpen, n));
  n = nearestAperture(n);
  if (n < wideOpen) n = wideOpen;

  // ---------- Modo de disparo ----------
  let mode: ShootingMode = 'A';
  let modeWhy = 'Prioridad de apertura: decides la profundidad de campo; la cámara ajusta la velocidad e ISO AUTO compensa cuando falta luz (respetando ISO AUTO Min. SS).';
  const longExposure = (wantsBlur && (g === 'seascape' || g === 'landscape' || g === 'night')) || isNight || (g === 'night' && tripod);
  if (wantsBlur && !longExposure) {
    mode = 'S';
    modeWhy = 'Prioridad de obturación: la velocidad decide cuánto movimiento se registra; la cámara ajusta apertura e ISO.';
  } else if (longExposure) {
    mode = 'M';
    modeWhy = 'Manual: en exposiciones largas fijas tú apertura, tiempo e ISO para que el resultado sea repetible entre tomas.';
  } else if (input.intent === 'silhouette' || g === 'silhouette') {
    mode = 'M';
    modeWhy = 'Manual: expones para el cielo y el sujeto queda negro a propósito; el automatismo intentaría “rescatar” la sombra.';
  } else if (motionNeed && (input.motion === 'running' || input.motion === 'fast' || input.intent === 'freeze')) {
    mode = 'M + ISO AUTO';
    modeWhy = 'Manual con ISO AUTO: fijas apertura y velocidad (las dos decisiones creativas) y la cámara solo varía el ISO. La compensación de exposición sigue funcionando.';
  }

  // ---------- Velocidad ----------
  let t = needSpeed;
  let tWhy = motionNeed ? MOTION_WHY[input.motion] : `Regla orientativa a mano alzada: 1/${Math.round(1 / handheld)} s a ${focal} mm. El estabilizador ayuda contra tu pulso, pero no congela el movimiento del sujeto.`;
  if (input.intent === 'freeze') tWhy = 'Congelar movimiento: 1/1000 s o más rápido.';
  if (mode === 'S') {
    if (g === 'motion' || input.motion !== 'static') {
      t = input.motion === 'fast' ? 1 / 60 : input.motion === 'running' ? 1 / 30 : 1 / 15;
      tWhy = 'Barrido (panning): sigue al sujeto con la cámara durante y después del disparo. Empieza en esta velocidad y ajusta: más lenta = fondo más arrastrado y más tomas fallidas.';
    } else {
      t = tripod ? 1 / 4 : 1 / 8;
      tWhy = tripod ? '1/4 s suaviza el movimiento sin perder forma.' : 'A mano alzada, 1/8 s es el límite práctico con estabilizador; haz varias tomas.';
    }
  }
  let isoValue = 'ISO AUTO';
  let isoWhy = 'ISO AUTO sube la sensibilidad solo cuando falta luz para la velocidad mínima que has fijado.';
  let autoIsoRange: string | undefined = `100–${isLowLight ? Math.min(autoIsoMax, 12800) : 6400}`;
  let minSS: Reasoned<string> | undefined;

  if (mode === 'A') {
    minSS = R(
      formatShutter(needSpeed),
      `ISO AUTO Min. SS: ${formatShutter(needSpeed)}`,
      `Solo funciona en P y A con ISO AUTO. Si con el ISO máximo aún falta luz, la cámara bajará de esta velocidad: vigila la velocidad en pantalla.`
    );
  }
  if (mode === 'M') {
    // Calcular tiempo con ISO base y la apertura elegida
    const iso = 100;
    const evMid = (evLo + evHi) / 2;
    if (input.intent === 'silhouette' || g === 'silhouette') {
      const skyEv = Math.min(16, evHi + 1);
      t = shutterAtLeast(shutterFor(n, iso, skyEv));
      tWhy = 'Velocidad calculada para el brillo del cielo, no del sujeto. Ajusta hasta que el cielo conserve color en el histograma.';
      isoValue = 'ISO 100';
      isoWhy = 'ISO base: el cielo tiene luz de sobra y así minimizas ruido en las sombras.';
      autoIsoRange = undefined;
    } else {
      let tt = shutterFor(n, iso, evMid);
      if (nd?.ndStops) tt *= Math.pow(2, nd.ndStops);
      if (wantsBlur && !nd && tt < 1 / 4) {
        // Sin ND: cerrar hasta f/16 es lo máximo razonable (más allá, la difracción pesa).
        n = nearestAperture(Math.min(minAp, 16));
        tt = shutterFor(n, iso, evMid);
        apWhy = `Sin filtro ND, cerrar a ${formatAperture(n)} es la única forma de alargar el tiempo con esta luz (a costa de algo de nitidez por difracción).`;
      }
      t = tt;
      tWhy = `Calculado para ${formatAperture(n)} e ISO 100 con la luz estimada${nd ? ` y tu filtro ND de ${nd.ndStops} pasos` : ''}. Haz una prueba y corrige con el histograma.`;
      isoValue = 'ISO 100';
      isoWhy = 'Con la cámara apoyada no necesitas ISO alto: el tiempo de exposición recoge la luz.';
      autoIsoRange = undefined;
      if (t > 30) {
        warnings.push(`El tiempo calculado (${formatShutter(t)}) supera 30 s: usa BULB con un temporizador o sube el ISO en pasos.`);
      }
    }
  }
  if (mode === 'S') {
    autoIsoRange = '100–3200';
  }

  // ---------- Comprobación de exposición ----------
  let isoNeedLo = isoFor(n, t, evHi);
  let isoNeedHi = isoFor(n, t, evLo);
  let shutterAtBase: [number, number] | undefined;
  if (mode === 'A') {
    shutterAtBase = [shutterFor(n, 100, evHi), shutterFor(n, 100, evLo)];
    // Si con ISO 100 ya basta para la velocidad necesaria, ISO queda en 100
    isoNeedLo = Math.max(100, isoNeedLo);
    isoNeedHi = Math.max(100, isoNeedHi);
  }
  let feasible: FieldPlan['exposure']['feasible'] = 'ok';
  let expNote = '';
  if (mode !== 'M') {
    if (isoNeedHi > autoIsoMax) {
      feasible = isoNeedLo > autoIsoMax ? 'not-feasible' : 'tight';
      expNote = `Con ${formatAperture(n)} y ${formatShutter(t)} harían falta hasta ${formatIso(isoNeedHi)}, por encima del límite de ISO AUTO (${autoIsoMax}). Opciones: abrir el diafragma, aceptar una velocidad más lenta si el sujeto lo permite, apoyar la cámara o buscar más luz.`;
    } else if (isoNeedHi > 6400) {
      feasible = 'tight';
      expNote = `Puede que necesites ${formatIso(isoNeedLo)}–${formatIso(isoNeedHi)}. Es utilizable en la α7C II pero verás ruido en sombras: expón bien (no subexpongas para “salvar” después).`;
    } else {
      expNote = `ISO estimado entre ${formatIso(Math.max(100, isoNeedLo))} y ${formatIso(Math.max(100, isoNeedHi))}.`;
    }
    if (mode === 'A' && shutterAtBase && shutterAtBase[0] < mechFastest) {
      const needE = shutterAtBase[0] >= eFastest;
      expNote += ` Con luz muy fuerte a ${formatAperture(n)} la velocidad necesaria (${formatShutter(shutterAtBase[0])}) supera el 1/4000 del obturador mecánico.${needE ? ' El obturador electrónico llega a 1/8000 s, o cierra un paso.' : ' Cierra el diafragma uno o dos pasos.'}`;
      if (feasible === 'ok') feasible = 'tight';
    }
  } else {
    expNote = `Exposición manual calculada para EV100 ${evLo}–${evHi}; la luz real puede variar ±1–2 pasos.`;
  }

  // ---------- Exposición larga sin accesorios ----------
  if (longExposure && !tripod) {
    warnings.push('Esta técnica necesita la cámara totalmente quieta. No tienes trípode registrado: apoya la cámara en una barandilla, muro o mochila, usa Self-timer (2 s) y haz varias tomas. El resultado no será tan fiable como con trípode.');
    optionalGear.push('Trípode (no registrado)');
  }
  if (wantsBlur && (g === 'seascape' || g === 'landscape') && !nd && evLo >= 11) {
    const tAt22 = shutterFor(minAp, 50, evLo);
    warnings.push(`Con luz de día y sin filtro ND, incluso a ${formatAperture(minAp)} e ISO 50 la exposición rondaría ${formatShutter(tAt22)}: no basta para sedar el agua. Espera a la hora azul o considera un ND (no registrado).`);
    optionalGear.push('Filtro ND de 6–10 pasos (no registrado)');
  }
  if (g === 'wildlife') optionalGear.push('Teleobjetivo 200–600 mm (no registrado)');
  if (input.light === 'indoor-window' || (input.light === 'backlit' && PEOPLE.includes(g))) {
    optionalGear.push('Reflector plegable (opcional; una pared o tela blanca sirve)');
  }

  // ---------- Enfoque ----------
  // En paisaje, el “movimiento” suele ser agua o nubes: no hay sujeto que seguir con el AF.
  const sceneMotionOnly = (g === 'landscape' || g === 'seascape') && input.intent !== 'freeze';
  const moving = input.motion !== 'static' && !sceneMotionOnly;
  const animal = g === 'pets' || g === 'wildlife';
  const human = PEOPLE.includes(g) || g === 'silhouette';
  let focusMode = R('AF-C', 'Continuous AF (AF-C)', 'Sigue enfocando mientras mantienes el disparador a medias; imprescindible si el sujeto o tú os movéis.');
  if (!moving && (g === 'landscape' || g === 'architecture' || g === 'interior' || g === 'seascape' || g === 'sunset')) {
    focusMode = R('AF-S', 'Single-shot AF (AF-S)', 'La escena no se mueve: el enfoque se bloquea y puedes recomponer.');
  }
  if (g === 'closeup') focusMode = R('DMF', 'DMF', 'Autoenfoca y luego ajustas a mano con aumento y peaking; Sony lo recomienda para aproximación.');
  if (isNight || (g === 'night' && tripod)) focusMode = R('MF', 'Manual Focus (MF)', 'Con muy poca luz el AF puede dudar: enfoca a mano con Focus Magnifier sobre una luz lejana.');
  if (g === 'street' && !isLowLight) {
    const z = depthOfField(focal, n, 3, cocFor(crop));
    focusMode = R('MF', 'MF (enfoque por zona)', `Preenfoca a 3 m a ${formatAperture(n)} con ${focal} mm: lo que esté entre ${formatMeters(z.near)} y ${formatMeters(z.far)} saldrá aceptablemente nítido sin esperar al AF. Si prefieres AF, usa AF-C con Tracking: Wide y Human.`);
  }

  let focusArea = R('Tracking: Wide', 'Focus Area: Tracking: Wide', 'Con reconocimiento de sujetos activado la cámara encuentra cara/ojo en todo el encuadre y lo sigue.');
  if (!moving && !human && !animal) focusArea = R('Spot: M', 'Focus Area: Spot: M', 'Colocas el punto exactamente donde quieres la nitidez (por ejemplo, a un tercio de la escena en paisaje).');
  if (g === 'closeup') focusArea = R('Spot: S', 'Focus Area: Spot: S', 'Un punto pequeño evita que la cámara enfoque el fondo o un pétalo equivocado.');
  if ((human || animal) && !moving) focusArea = R('Zone', 'Focus Area: Zone (o Wide)', 'Zone limita dónde busca la cara si hay varias personas; Wide si solo hay un sujeto.');
  if (focusMode.value === 'MF') focusArea = R('—', 'Focus Area: no aplica en MF', 'Usa Peaking Display y Focus Magnifier para confirmar.');
  if (focusMode.value === 'AF-S' && (human || animal)) focusArea = R('Zone', 'Focus Area: Zone', 'Restringe la búsqueda del AF a la zona del sujeto.');

  let recognition = R('Off', 'Subject Recog in AF: Off', 'No hay personas ni animales que reconocer; así el AF no salta a un sujeto imprevisto.');
  if (human) recognition = R('Human', 'Subject Recog in AF: On · Recognition Target: Human', 'Prioriza ojos y caras humanas. Con varias personas usa Zone para elegir.');
  if (animal) recognition = R(g === 'wildlife' ? 'Animal/Bird' : 'Animal', `Subject Recog in AF: On · Recognition Target: ${g === 'wildlife' ? 'Animal/Bird' : 'Animal'}`, 'Detecta ojo, cabeza o cuerpo del animal. La opción Auto requiere firmware 2.00 o posterior.');
  if (g === 'closeup') recognition = R('Insect', 'Recognition Target: Insect (si hay insectos) / Off', 'Para flores u objetos, desactívalo y usa Spot.');

  // ---------- Medición ----------
  let metering = R('Multi', 'Metering Mode: Multi', 'Evalúa todo el encuadre en zonas; el mejor punto de partida en general.');
  if (input.light === 'backlit' && human) metering = R('Multi', 'Metering Mode: Multi + Face Priority in Multi Metering', 'Da más peso a las caras detectadas en contraluz.');
  const skyScene = ['sunset', 'landscape', 'seascape', 'architecture'].includes(g);
  if (g === 'sunset' || (input.light === 'night-city' && !animal) || (input.light === 'golden' && skyScene)) metering = R('Highlight', 'Metering Mode: Highlight', 'Da prioridad a las zonas brillantes para proteger el sol, las nubes o los neones.');
  if (g === 'silhouette' || input.intent === 'silhouette') metering = R('Spot', 'Metering Mode: Spot (sobre el cielo brillante, junto al sol)', 'Mides la zona clara y el sujeto queda en negro.');

  // ---------- Compensación ----------
  let ec = R('0', 'Exposure Comp.: 0 EV', 'Empieza neutro y corrige mirando el histograma o el Zebra.');
  if (input.light === 'backlit' && human && input.intent !== 'silhouette') ec = R('+0.7', 'Exposure Comp.: +0.7 a +1.0 EV', 'En contraluz la cámara se deja engañar por el fondo brillante y oscurece la cara.');
  if (g === 'sunset' || (input.light === 'golden' && skyScene)) ec = R('-0.3', 'Exposure Comp.: −0.3 a −0.7 EV', 'Protege el color del cielo; en RAW las sombras se recuperan mejor que las altas luces quemadas.');
  if (input.light === 'harsh-sun' && (g === 'seascape' || g === 'travel')) ec = R('+0.3', 'Exposure Comp.: 0 a +0.3 EV', 'Arena y agua muy claras pueden llevar a la medición a subexponer; vigila el Zebra en la espuma.');
  if (input.intent === 'soft-bright') ec = R('+1', 'Exposure Comp.: +0.7 a +1.3 EV', 'Estética luminosa (high-key): prioriza tonos claros sin perder detalle en piel.');
  if (input.intent === 'dramatic') ec = R('-0.7', 'Exposure Comp.: −0.7 a −1.0 EV', 'Bajar la exposición profundiza sombras y concentra la atención en la luz.');
  if (input.light === 'night-city') ec = R('-0.7', 'Exposure Comp.: −0.3 a −0.7 EV', 'Mantiene la sensación de noche y evita quemar farolas y letreros.');
  if (mode === 'M') ec = R('n/a', 'Exposure Comp.: no actúa en M con ISO fijo', 'En manual puro, usa el indicador M.M. (Metered Manual) como guía y ajusta tiempo o ISO.');

  // ---------- Balance de blancos ----------
  let wb = R('AWB', 'White Balance: AWB', 'Fiable en la mayoría de situaciones. En RAW puedes cambiarlo sin pérdida al editar.');
  if (input.light === 'golden' || g === 'sunset' || input.light === 'backlit') wb = R('Daylight', 'White Balance: Daylight', 'AWB tiende a neutralizar el tono dorado; Daylight respeta la calidez real del atardecer.');
  if (input.light === 'blue-hour') wb = R('Daylight', 'White Balance: Daylight', 'Conserva el azul profundo del cielo; AWB lo calentaría.');
  if (input.light === 'overcast') wb = R('Cloudy', 'White Balance: Cloudy (o AWB)', 'Añade un toque cálido a la luz fría del cielo cubierto.');
  if (input.light === 'harsh-sun' || input.light === 'bright-shade') wb = R(input.light === 'bright-shade' ? 'Shade' : 'Daylight', `White Balance: ${input.light === 'bright-shade' ? 'Shade (o AWB)' : 'Daylight'}`, input.light === 'bright-shade' ? 'La sombra abierta es azulada; Shade la compensa.' : 'Coherencia de color entre tomas bajo sol directo.');
  if (input.light === 'night-city' || input.light === 'indoor-dim') wb = R('AWB', 'White Balance: AWB (o ~3800 K)', 'Con mezclas de LED, sodio y tungsteno, AWB suele acertar más; en RAW puedes afinarlo.');

  // ---------- Drive ----------
  let drive = R('Single Shooting', 'Drive Mode: Single Shooting', 'Una foto por pulsación: piensas cada encuadre.');
  if (moving) drive = R('Cont. Shooting', `Drive Mode: Cont. Shooting (${input.motion === 'fast' || input.motion === 'running' ? 'Hi' : 'Mid'})`, `Ráfagas cortas para elegir ${animal ? 'la posición de las patas y las orejas' : 'el gesto o la expresión'}; la α7C II llega a 10 fps en Hi+.`);
  if (PEOPLE.includes(g) && !moving) drive = R('Cont. Shooting', 'Drive Mode: Cont. Shooting (Lo/Mid)', 'Ráfagas de 3–4 fotos para evitar ojos cerrados en grupos.');
  if (mode === 'M' && (longExposure || tripod)) drive = R('Self-timer(Single)', 'Drive Mode: Self-timer(Single) 2 s', 'Evita la vibración de pulsar el botón cuando la cámara está apoyada.');
  if ((g === 'sunset' || g === 'interior' || g === 'architecture') && !moving && !longExposure) {
    drive = R('Bracket', 'Drive Mode: Cont. Bracket (3 fotos, ±1 EV) — opcional', 'Si el contraste supera lo que capta una sola foto, tendrás tomas para fusionar en edición.');
  }

  // ---------- Estabilización, obturador, archivo ----------
  const onTripod = tripod && (mode === 'M' || g === 'landscape' || g === 'architecture');
  const stab = onTripod
    ? R('Off', 'SteadyShot: Off', 'Sony indica desactivarlo con trípode.')
    : R('On', 'SteadyShot: On', `Estabilizador del sensor activo a mano alzada${lens && !lens.ois ? ' (tus objetivos no tienen estabilizador óptico; la α7C II estabiliza el sensor)' : ''}.`);

  let shutterType = R('Mechanical Shutter', 'Shutter Type: Mechanical Shutter', 'Sensor no apilado: con obturador electrónico los sujetos rápidos o los barridos pueden deformarse (rolling shutter) y aparecer bandas con luces LED.');
  if (!moving && (input.light === 'harsh-sun') && n <= 2.8) shutterType = R('Electronic Shutter', 'Shutter Type: Electronic Shutter (solo si superas 1/4000 s)', 'Permite hasta 1/8000 s para usar f/1.8–f/2.8 a pleno sol. Ojo: sin flash, sin BULB y posible deformación con movimiento.');
  if (ARTIFICIAL.includes(input.light)) shutterType = R('Mechanical Shutter', 'Shutter Type: Mechanical + Anti-flicker Set. (si hay LED/fluorescentes)', 'Reduce bandas y variaciones de exposición con luz artificial que parpadea.');

  const fileFormat = R('RAW', 'File Format: RAW (RAW File Type: Lossless Comp)', 'RAW de 14 bits guarda más margen para recuperar altas luces y ajustar el balance de blancos. Lossless Comp reduce tamaño sin perder calidad. Usa RAW & JPEG solo si necesitas compartir al momento.');

  // ---------- Profundidad de campo ----------
  const dof = lens ? depthOfField(focal, n, subjectM, cocFor(crop)) : undefined;
  if (dof) {
    assumptions.push(
      `Profundidad de campo para ${focal} mm, ${formatAperture(n)} y sujeto a ${formatMeters(subjectM)}: de ${formatMeters(dof.near)} a ${formatMeters(dof.far)} (círculo de confusión 0,03 mm, visionado estándar).`
    );
  }

  const shutterLabel =
    mode === 'A'
      ? `Shutter: ≥ ${formatShutter(needSpeed)} (la elige la cámara)`
      : `Shutter: ${formatShutter(t)}`;

  const plan: FieldPlan = {
    input,
    lens,
    focal,
    focalLabel,
    lensReason,
    altLens,
    mode: R(mode, `Mode: ${mode}`, modeWhy),
    aperture: R(n, `Aperture: ${formatAperture(n)}`, apWhy),
    shutter: R(t, shutterLabel, tWhy),
    iso: R(isoValue, autoIsoRange ? `ISO: ${isoValue} (rango ${autoIsoRange})` : `ISO: ${isoValue}`, isoWhy),
    autoIsoRange,
    minSS,
    focusMode,
    focusArea,
    recognition,
    metering,
    expComp: ec,
    whiteBalance: wb,
    drive,
    stabilization: stab,
    shutterType,
    fileFormat,
    approach: buildApproach(input, focal, n, subjectM),
    troubleshooting: buildTroubleshooting(input, mode, n, wideOpen),
    alternatives: buildAlternatives(input, lens, focal, wideOpen, tripod),
    warnings,
    assumptions,
    exposure: {
      ev100: [evLo, evHi],
      isoEstimate: [Math.max(isoNeedLo, 50), isoNeedHi],
      shutterAtBase,
      feasible,
      note: expNote
    },
    dof,
    optionalGear
  };
  // Evitar ISO estimado absurdo en M (informativo)
  if (mode === 'M') plan.exposure.isoEstimate = [100, 100];
  plan.exposure.isoEstimate = [nearestIso(plan.exposure.isoEstimate[0]), nearestIso(Math.min(plan.exposure.isoEstimate[1], 409600))];
  return plan;
}

// ---------------- Approach ----------------

function buildApproach(input: FieldInput, focal: number, n: number, subjectM: number): FieldPlan['approach'] {
  const g = input.genre;
  const out: FieldPlan['approach'] = [];
  const light = input.light;
  const human = PEOPLE.includes(g);

  // Posición
  let pos = `Trabaja a unos ${formatMeters(subjectM)} del sujeto con ${focal} mm.`;
  if (g === 'landscape' || g === 'seascape') pos = 'Busca un primer plano (roca, conchas, raíces, barandilla del muelle) a 0,5–1,5 m y deja el horizonte lejos. Muévete lateralmente antes de cambiar de focal.';
  if (g === 'architecture') pos = 'Retrocede hasta que el edificio quepa con la cámara nivelada. Si tienes que inclinarla hacia arriba, las verticales convergerán.';
  if (g === 'street') pos = 'Elige un “escenario” (luz, fondo limpio) y espera a que alguien entre en él, en lugar de perseguir personas.';
  if (g === 'interior' || light === 'indoor-window') pos = 'Coloca al sujeto a 1–2 m de la ventana, girado unos 45° hacia ella. Tú, de lado, entre la ventana y la pared opuesta.';
  if (g === 'silhouette' || input.intent === 'silhouette') pos = 'Ponte de forma que el sujeto quede entre tú y la parte más brillante del cielo, con aire alrededor de su perfil.';
  out.push({ label: 'Dónde posicionarte', text: pos });

  // Altura
  let height = 'A la altura de los ojos del sujeto.';
  if (g === 'kids' || g === 'pets') height = 'Agáchate a la altura de sus ojos: el mundo visto desde su escala conecta mucho más que desde arriba.';
  if (g === 'landscape' || g === 'seascape') height = 'Baja la cámara a 30–60 cm del suelo para dar protagonismo al primer plano (la pantalla abatible ayuda).';
  if (g === 'closeup') height = 'Al nivel del sujeto, no desde arriba: los pétalos y los ojos del insecto ganan presencia.';
  if (g === 'architecture') height = 'Nivelada; activa Grid Line Display para controlar verticales.';
  out.push({ label: 'Altura', text: height });

  // Orientación y luz
  const lightText: Record<LightCondition, string> = {
    'harsh-sun': 'El sol alto crea sombras duras bajo ojos y nariz. Busca sombra abierta o pon el sol detrás del sujeto y rellena con una superficie clara (arena, pared).',
    'bright-shade': 'Sombra abierta: luz suave y favorecedora. Orienta al sujeto hacia la zona más luminosa (el cielo abierto) para tener brillo en los ojos.',
    overcast: 'Luz difusa en todas direcciones: colores saturados y sin sombras duras. Evita incluir cielo blanco sin textura.',
    golden: 'Sol bajo y cálido. De lado modela volumen y textura; a contraluz crea un halo en el pelo.',
    backlit: 'Sol detrás del sujeto: halo en el pelo y fondo luminoso. Expón para la cara y decide si quieres destello (flare) o lo tapas con la mano o el parasol.',
    'blue-hour': 'La luz del cielo es suave y azul; las luces artificiales encendidas aportan contraste cálido/frío.',
    storm: 'Fotografía tormentas siempre desde un lugar seguro y cubierto, nunca en la playa o el muelle si hay rayos cerca. El contraste entre nubes oscuras y luz rasante es el tema.',
    'indoor-window': 'La ventana es tu softbox: cuanto más cerca esté el sujeto, más suave y más rápida la caída a sombra.',
    'indoor-dim': 'Acerca al sujeto a la fuente de luz más fuerte (lámpara, ventana) y apaga las luces que mezclen colores.',
    'night-city': 'Las luces de la calle son el tema: busca reflejos en el suelo mojado o escaparates que iluminen a la gente.',
    'night-dark': 'Muy poca luz: localiza la composición con luz antes de que oscurezca del todo y enfoca a mano.'
  };
  out.push({ label: 'Dirección de la luz', text: lightText[light] });

  if (human || g === 'pets') {
    out.push({
      label: 'Cómo orientar al sujeto',
      text:
        g === 'family'
          ? 'Agrupa a la familia con contacto físico (manos, hombros) y alturas escalonadas; pide una acción (abrazo, caminar hacia ti) en lugar de “sonrían”.'
          : g === 'pets'
          ? 'Usa un sonido o un premio justo encima del objetivo para atraer la mirada a cámara.'
          : 'Hombros ligeramente girados respecto a la cámara y mirada hacia la luz; dale algo que hacer con las manos.'
    });
  }

  // Incluir / excluir
  let incl = 'Antes de disparar, recorre los bordes del visor: elimina ramas, papeleras o cables que entren por los lados.';
  if (g === 'seascape' || g === 'sunset') incl += ' Nivela el horizonte (Grid Line Display) y decide si el cielo o el agua merece dos tercios del encuadre.';
  out.push({ label: 'Qué incluir o excluir', text: incl });

  // Profundidad
  let depth = 'Construye capas: primer plano, sujeto y fondo.';
  if (input.intent === 'isolate') depth = `Separa al sujeto del fondo: cuanto más lejos esté el fondo (idealmente 3× la distancia cámara–sujeto), más se desenfoca a ${formatAperture(n)}.`;
  out.push({ label: 'Cómo crear profundidad', text: depth });

  // Fondo
  let bg = 'Busca un fondo de color uniforme o con luces lejanas que se conviertan en bokeh.';
  if (g === 'landscape' || g === 'seascape') bg = 'El cielo es el fondo: con nubes con textura, dale más espacio; si está vacío, reduce su presencia.';
  if (g === 'street') bg = 'Paredes de color, sombras marcadas o carteles crean el escenario; evita el fondo caótico salvo que sea la historia.';
  out.push({ label: 'Qué fondo buscar', text: bg });

  // Cuándo disparar
  const when: Partial<Record<Genre, string>> = {
    kids: 'En el pico de la acción (lo más alto del salto, el instante antes del abrazo) y en los momentos “entre” poses.',
    pets: 'Cuando las orejas se levantan o en la fase de vuelo de la carrera, con ráfaga.',
    seascape: 'Cuando la ola se retira dejando un rastro blanco o justo al romper.',
    sunset: 'Desde 30 minutos antes de la puesta hasta 20–30 minutos después: a menudo el mejor color llega tras ponerse el sol.',
    street: 'Cuando el gesto, la luz y la composición coinciden: anticípate y espera.',
    family: 'Durante una acción compartida (caminar, reír, mirar algo juntos), no solo en la pose.'
  };
  out.push({ label: 'Cuándo disparar', text: when[g] ?? 'Cuando la luz y el gesto se alinean; haz varias tomas cambiando ligeramente de posición.' });
  return out;
}

// ---------------- Troubleshooting ----------------

function buildTroubleshooting(input: FieldInput, mode: ShootingMode, n: number, wideOpen: number): Troubleshoot[] {
  const expFix =
    mode === 'M'
      ? 'Alarga el tiempo de exposición o sube el ISO (en manual puro la compensación no actúa).'
      : 'Sube la Exposure Comp. +0.3/+0.7 EV.';
  const list: Troubleshoot[] = [
    {
      problem: 'Imagen demasiado oscura',
      fixes: [
        expFix,
        'Comprueba si el ISO llegó al límite de ISO AUTO (lo verás fijo en el máximo): entonces abre el diafragma o acepta una velocidad algo más lenta.',
        'Revisa el histograma: si está pegado a la izquierda, faltan datos en sombras.'
      ]
    },
    {
      problem: 'Imagen sobreexpuesta / altas luces quemadas',
      fixes: [
        mode === 'M' ? 'Acorta el tiempo o cierra el diafragma.' : 'Baja la Exposure Comp. −0.3/−0.7 EV.',
        'Activa Zebra Display (nivel 100+) para ver en directo lo que se quema.',
        'Prueba Metering Mode: Highlight o haz un Cont. Bracket para fusionar después.'
      ]
    },
    {
      problem: 'Sujeto desenfocado',
      fixes: [
        'Usa AF-C con Tracking y confirma que Recognition Target corresponde al sujeto (Human/Animal…).',
        n <= 2 ? `A ${formatAperture(n)} la profundidad de campo es muy corta: cierra a f/2.8 si falla el ojo o la nariz.` : 'Reduce el área de enfoque (Zone o Spot) si la cámara elige otro elemento.',
        'Si estás por debajo de la distancia mínima de enfoque, el AF no podrá enfocar: retrocede un poco.'
      ]
    },
    {
      problem: 'Movimiento no deseado',
      fixes: [
        'Si todo está movido (incluidos objetos quietos), es trepidación: más velocidad o apoya la cámara.',
        'Si solo el sujeto está movido: sube ISO AUTO Min. SS o la velocidad en M (1/500–1/1000 s).',
        'Verifica que SteadyShot está en On a mano alzada.'
      ]
    },
    {
      problem: 'Fondo demasiado definido',
      fixes: [
        n > wideOpen ? `Abre hasta ${formatAperture(wideOpen)}.` : 'Ya estás a máxima apertura: acércate al sujeto o usa una focal más larga desde más lejos.',
        'Aleja al sujeto del fondo; es el factor más subestimado.',
        'Cambia de ángulo para que detrás haya algo más lejano.'
      ]
    },
    {
      problem: 'Ruido excesivo',
      fixes: [
        'Expón correctamente: subexponer y aclarar después genera más ruido que un ISO alto bien expuesto.',
        'El ISO no añade luz; para menos ruido necesitas más luz real: abre el diafragma, alarga el tiempo (si el sujeto lo permite) o acércalo a la fuente de luz.',
        'Aplica reducción de ruido en edición sobre el RAW.'
      ]
    },
    {
      problem: 'Colores poco naturales',
      fixes: [
        'Cambia de AWB a Daylight (o al revés) y compara.',
        'Evita mezclar fuentes de luz de distinto color sobre la cara.',
        'Recuerda: el Creative Look solo afecta a JPEG/HEIF y a la vista previa; el RAW se corrige en edición.'
      ]
    },
    {
      problem: 'El enfoque cae en el sujeto equivocado',
      fixes: [
        'Usa Zone o Spot para limitar la búsqueda.',
        'Con personas, Right/Left Eye Select permite fijar qué ojo prioriza.',
        'Inicia el tracking colocando el recuadro sobre el sujeto antes de pulsar a medias.'
      ]
    }
  ];
  if (input.light === 'night-city' || input.light === 'indoor-dim') {
    list.push({ problem: 'Bandas horizontales con luz LED', fixes: ['Usa obturador mecánico.', 'Activa Anti-flicker Set.', 'Prueba velocidades de 1/50 o 1/100 s (redes de 50/60 Hz; en EE. UU. 1/60 o 1/120).'] });
  }
  return list;
}

// ---------------- Alternativas creativas ----------------

function buildAlternatives(input: FieldInput, lens: Lens | null, focal: number, wideOpen: number, tripod: boolean): Alternative[] {
  const g = input.genre;
  const has35 = lens && lens.focalMin <= 35 && lens.focalMax >= 35;
  const classic: Alternative = {
    kind: 'classic',
    title: 'Natural / clásico',
    settings: `${focal} mm · ${formatAperture(g === 'landscape' || g === 'seascape' ? 8 : Math.max(wideOpen, 4))} · AWB · 0 EV`,
    description: 'Luz suave, horizonte nivelado, sujeto en un tercio y colores fieles. El objetivo es que la escena se vea como la recuerdas.'
  };
  const cinematic: Alternative = {
    kind: 'cinematic',
    title: 'Cinematográfico',
    settings: `${has35 ? '35 mm' : `${focal} mm`} · ${formatAperture(wideOpen)} · −0.7 EV · Aspect Ratio 16:9 · Creative Look FL (solo JPEG)`,
    description:
      'Busca contraluz o luz lateral, deja que las sombras caigan, incluye un primer plano desenfocado y un sujeto haciendo algo (no posando). Ajusta el formato a 16:9 para pensar en “fotograma”. En edición: curvas en S suave y separación de color cálido/frío.'
  };
  let experimental: Alternative = {
    kind: 'experimental',
    title: 'Experimental / artístico',
    settings: `Mode S · 1/8 s · ${formatAperture(11)} · ISO 100`,
    description: 'Intentional Camera Movement (ICM): mueve la cámara en vertical u horizontal durante la exposición. Funciona con troncos de palmera, líneas de la orilla o luces de ciudad. Haz 20 tomas: el azar es parte del proceso.'
  };
  if (g === 'portrait' || g === 'family' || g === 'kids') {
    experimental = {
      kind: 'experimental',
      title: 'Experimental / artístico',
      settings: `${focal} mm · ${formatAperture(wideOpen)} · enfoque en el sujeto`,
      description: 'Fotografía a través de algo cercano (hojas, un vaso, una ventana con gotas, el reflejo de un charco) para crear capas de color y bruma delante del sujeto.'
    };
  }
  if (g === 'seascape' || g === 'sunset') {
    experimental = {
      kind: 'experimental',
      title: 'Experimental / artístico',
      settings: tripod ? 'Mode M · 0.5–2" · f/11 · ISO 100 · trípode' : 'Mode S · 1/4–1/8 s · panning horizontal',
      description: tripod
        ? 'En la hora azul, exposiciones de medio segundo a dos segundos convierten las olas en trazos suaves.'
        : 'Barrido horizontal siguiendo la línea del horizonte: bandas de color pictóricas. Sin trípode, aprovecha el movimiento en lugar de luchar contra él.'
    };
  }
  if (g === 'street' || g === 'night') {
    cinematic.settings = `35 mm · ${formatAperture(wideOpen)} · −1 EV · WB 3200 K para enfriar`;
  }
  return [classic, cinematic, experimental];
}

export function describeInputSummary(input: FieldInput): string {
  return `${GENRE_LABEL[input.genre]} · ${LIGHT_LABEL[input.light]}`;
}
