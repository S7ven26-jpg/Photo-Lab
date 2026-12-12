import type { RefKey } from '../types/content';

export interface DocInfo {
  key: RefKey;
  title: string;
  file: string;
  pages: number;
  kind: string;
  strengths: string[];
  cautions: string[];
}

/**
 * Documentos de referencia analizados (2026-12-12). El contenido de PhotoLab es original:
 * las referencias indican de dónde viene la idea didáctica, no texto copiado.
 */
export const DOCS: Record<RefKey, DocInfo> = {
  curso: {
    key: 'curso',
    title: 'Curso Gratis de Iniciación a la Fotografía',
    file: 'Curso_Gratis_de_Iniciación_a_la_Fotografía.pdf',
    pages: 168,
    kind: 'Presentación en español, 8 bloques (de qué es la fotografía a desarrollo profesional)',
    strengths: [
      'Progresión clara por bloques: propósito → equipo → configuración → luz → edición → géneros → desarrollo.',
      'Diapositivas “una idea por pantalla” con pares visuales (diafragma abierto/cerrado, velocidad lenta/rápida, ISO 100/2500) — pp. 54–61.',
      'Orden de configuración (WB → diafragma → velocidad → ISO → más luz → ND) — p. 64; herramientas de enfoque (peaking, aumento, mapa de enfoque) — pp. 69–71.',
      'Esquemas de iluminación de 2 y 3 puntos con vista cenital — pp. 90–92.'
    ],
    cautions: [
      'Parte del contenido es promocional (descuentos, cursos de pago, plataformas freelance).',
      'Ejemplos de cámara Sony de generaciones anteriores; las rutas de menú no aplican a la α7C II.'
    ]
  },
  techniques: {
    key: 'techniques',
    title: 'Photography Techniques — A guide to mastering the camera',
    file: 'Photography_Techniques_-_A_guide_to_mastering_the_camera.pdf',
    pages: 431,
    kind: 'Cuaderno ilustrado: posado, retos, infografías de exposición y plantillas de planificación',
    strengths: [
      'Fichas de pose con “Camera:” y “Phone:” separados para cada pose (pp. 80–121): buen modelo para dar instrucciones por dispositivo.',
      'Retos diarios con objetivo, conexión con días anteriores y consejos (p. ej. Day 9: Candid Portraits).',
      'Infografías de exposición, apertura, histograma y modos de medición (pp. 195–204).',
      'Plantillas de planificación semanal y seguimiento (pp. 354–428), útiles como inspiración para el diario.'
    ],
    cautions: [
      'La escala de diafragmas de p. 168 salta de f/11 a f/22 (falta f/16).',
      'La infografía de exposición (p. 196) lista “Partial Metering”, modo que la α7C II no tiene (sus modos: Multi, Center, Spot, Entire Screen Avg., Highlight).',
      'La escala de Kelvin (p. 73) mezcla temperatura de la luz con el ajuste de la cámara; puede inducir a confusión.',
      'Las ilustraciones son genéricas; muchas páginas son plantillas de negocio no relacionadas con el aprendizaje.'
    ]
  },
  extra: {
    key: 'extra',
    title: 'Extra Photography Guide',
    file: 'Extra_Photography_Guide.pdf',
    pages: 205,
    kind: '15 guías por género (B&N, candid, comida, golden hour, paisaje, macro, minimalismo, movimiento, noche, retrato, reflejos, autorretrato, sombras, splash de color, calle)',
    strengths: [
      'Estructura repetible por género: introducción → equipo → ajustes ideales → luz → composición → edición → ejercicios → errores → ideas creativas.',
      'Tablas “Do / Don’t” y comparaciones antes/después (p. ej. reflejos pp. 139–154; errores B&N p. 12).',
      'Ejercicios concretos (“Practice Drills”) al final de cada guía.'
    ],
    cautions: [
      'Las imágenes parecen generadas y muestran DSLR genéricas; no se deben tomar como ejemplos de ajustes reales.',
      'Varios ajustes son genéricos (p. ej. “ISO Auto máx 3200” en calle) y no consideran el objetivo concreto.',
      'Texto extraído con OCR en esta revisión: algunas páginas se leen parcialmente.'
    ]
  },
  macro: {
    key: 'macro',
    title: 'Macrophotography Ebook — Team Skylum',
    file: 'Macrophotography_Ebook_by_Team_Skylum.pdf',
    pages: 87,
    kind: 'Libro de 7 capítulos: teoría, composición, sujetos, práctica, edición, errores, inspiración',
    strengths: [
      'Explica la diferencia entre objetivos macro, tubos de extensión y lentes de aproximación (pp. 10–11).',
      'Capítulo de errores con causa y solución (pp. 68–77) — modelo para el Troubleshooting.',
      'Ética con insectos y seres vivos (p. 40); tareas prácticas (“5 objects in 5 days”, p. 83).',
      'Focus stacking en captura y en Luminar Neo (pp. 51–55, 62).'
    ],
    cautions: [
      'Presupone objetivos macro y flashes que no están en tu inventario: en PhotoLab se adapta como close-up con tus objetivos.',
      'Contiene promoción de Luminar Neo (hoy Skylum lo llama simplemente Luminar); verifica qué funciones tiene tu versión.'
    ]
  },
  cheats: {
    key: 'cheats',
    title: 'PictureCorrect — Photography Cheat Sheets: Adventure Set',
    file: 'ProtographyAdventureCheatSheets.pdf',
    pages: 46,
    kind: '41 fichas de una página por escenario + 3 fichas bonus (modos, triángulo, histograma)',
    strengths: [
      'Formato de ficha de campo: equipo, apertura, velocidad, ISO, enfoque, WB, drive y consejo de composición en una sola página.',
      'Escenarios aplicables a Florida: golden hours (p. 3), sunrise/sunset phases (pp. 15–16), seascapes (p. 34), silhouettes (p. 32), low light (p. 25), lightning (p. 8).',
      'Fichas bonus de modos, triángulo de exposición e histograma (pp. 44–46).'
    ],
    cautions: [
      'Muchas fichas asumen trípode, filtros ND o teleobjetivos que no tienes.',
      'La “regla de 500” para estrellas (p. 6) es optimista en sensores de 33 MP; hoy se prefieren reglas más estrictas (p. ej. NPF).',
      'Las duraciones de golden/blue hour (p. 3) son aproximadas y varían con la latitud y la estación.'
    ]
  },
  cinematic: {
    key: 'cinematic',
    title: 'Cinematic Effects Kit — Guide (Skylum / Luminar Neo)',
    file: 'Cinematic_Effects_Kit_-_Guide.pdf',
    pages: 15,
    kind: 'Guía de un kit de presets, LUTs y overlays para Luminar Neo, con entrevista y pasos de edición',
    strengths: [
      'Criterio de selección: elegir fotos que ya parecen un fotograma (composición, sujeto, luz de contraluz o ventana) — pp. 5–6.',
      'Flujo de edición en capas: preset/LUT → exposición → overlay de luz → máscara → curvas para igualar color (pp. 7–10).',
      'Truco de volumen con máscara de fondo para poner rayos de luz detrás del sujeto (pp. 11–14).'
    ],
    cautions: [
      'Los presets, LUTs y overlays son productos del kit: no forman parte de tu software salvo que los tengas instalados.',
      'Enfoque 100 % de edición; PhotoLab añade cómo capturar ese look en cámara.'
    ]
  }
};

export const OFFICIAL = {
  helpGuide: { label: 'Sony Help Guide ILCE-7CM2', url: 'https://helpguide.sony.net/ilc/2360/v1/en/index.html' },
  menuList: { label: 'Sony — lista de elementos de MENU (ILCE-7CM2)', url: 'https://helpguide.sony.net/ilc/2360/v1/en/contents/231h_list_of_menu_items_ilc2360.html' },
  isoMinSS: { label: 'Sony — ISO AUTO Min. SS', url: 'https://helpguide.sony.net/ilc/2360/v1/en/contents/0408H_ISO_auto_minimun_SS.html' },
  memory: { label: 'Sony — Camera Set. Memory', url: 'https://helpguide.sony.net/ilc/2360/v1/en/contents/0413_setting_memory.html' },
  recognition: { label: 'Sony — Recognition Target', url: 'https://helpguide.sony.net/ilc/2360/v1/en/contents/211h_recognition_target.html' },
  shutterType: { label: 'Sony — Shutter Type', url: 'https://helpguide.sony.net/ilc/2360/v1/en/contents/0414H_shutter_type.html' },
  specs: { label: 'Sony — especificaciones ILCE-7CM2', url: 'https://www.sony-asia.com/interchangeable-lens-cameras/products/ilce-7cm2/spec' },
  sigma: { label: 'Sigma 24-70mm F2.8 DG DN II | Art', url: 'https://www.sigma-global.com/en/lenses/a024_24_70_28_ii/' },
  viltrox: { label: 'Viltrox AF 35mm F1.8 EVO (FE)', url: 'https://viltrox.com/products/af-35mm-f1-8-fe' }
};

/** Rutas de menú verificadas en el Help Guide del ILCE-7CM2 (v1, consultado 2026-12-12). */
export const MENU_PATHS: { fn: string; path: string }[] = [
  { fn: 'ISO / ISO Range Limit / ISO AUTO Min. SS', path: 'MENU → Exposure/Color → [Exposure]' },
  { fn: 'Exposure Comp. / Exposure step', path: 'MENU → Exposure/Color → [Exposure Comp.]' },
  { fn: 'Metering Mode / Face Priority in Multi Metering', path: 'MENU → Exposure/Color → [Metering]' },
  { fn: 'White Balance / Priority Set in AWB', path: 'MENU → Exposure/Color → [White Balance]' },
  { fn: 'D-Range Optimizer / Creative Look', path: 'MENU → Exposure/Color → [Color/Tone]' },
  { fn: 'Zebra Display / Zebra Level', path: 'MENU → Exposure/Color → [Zebra Display]' },
  { fn: 'Focus Mode / AF Tracking Sensitivity / Full Time DMF', path: 'MENU → Focus → [AF/MF]' },
  { fn: 'Focus Area / Focus Area Limit', path: 'MENU → Focus → [Focus Area]' },
  { fn: 'Subject Recog in AF / Recognition Target / Right/Left Eye Select', path: 'MENU → Focus → [Subject Recognition]' },
  { fn: 'Focus Magnifier / Peaking Display / Peaking Level', path: 'MENU → Focus → [Focus Assistant]' },
  { fn: 'File Format / RAW File Type / Aspect Ratio', path: 'MENU → Shooting → [Image Quality/Rec]' },
  { fn: 'Drive Mode / Bracket Settings / Interval Shoot Func.', path: 'MENU → Shooting → [Drive Mode]' },
  { fn: 'Shutter Type / Anti-flicker Set. / Silent Mode Settings', path: 'MENU → Shooting → [Shutter/Silent]' },
  { fn: 'SteadyShot', path: 'MENU → Shooting → [Image Stabilization]' },
  { fn: 'Grid Line Display / Live View Display Set.', path: 'MENU → Shooting → [Shooting Display]' },
  { fn: 'Camera Set. Memory / Recall Camera Setting', path: 'MENU → Shooting → [Shooting Mode]' },
  { fn: 'Custom Key/Dial Set. / Fn Menu Settings', path: 'MENU → Setup → [Operation Customize]' },
  { fn: 'My Menu (Add Item, Sort Item…)', path: 'MENU → My Menu → [My Menu Setting]' }
];
