export interface RoadmapItem {
  module: string;
  phase: 2 | 3 | 4;
  summary: string;
}

/** Funcionalidades pendientes: se muestran como “Próximamente”, nunca como operativas. */
export const ROADMAP: RoadmapItem[] = [
  { module: 'Photography Academy', phase: 2, summary: '3 niveles con lecciones de 11 partes, modo básico/avanzado y mini evaluaciones.' },
  { module: 'Master Your Sony', phase: 2, summary: 'Tutoriales visuales por función con rutas verificadas del Help Guide y configuraciones para Camera Set. Memory. (Ya disponible: mapa de menús verificado.)' },
  { module: 'Exposure Lab', phase: 2, summary: 'Simulador con escena reactiva, histograma vinculado, modo libre y experimentos guiados.' },
  { module: 'Lens Lab', phase: 2, summary: 'Comparador 24/28/35/50/70 mm, perspectiva con cámara fija y con sujeto del mismo tamaño, FF vs APS-C.' },
  { module: 'Composition Studio', phase: 2, summary: '30+ técnicas con superposiciones y herramienta para cargar tus fotos y probar recortes. (Ya disponible: 8 técnicas destacadas.)' },
  { module: 'Lighting & Color Lab', phase: 2, summary: 'Simulador de dirección, intensidad y temperatura de luz con diagramas cenitales.' },
  { module: 'Photography Calculators', phase: 2, summary: 'DOF, hiperfocal, ND, regla NPF, golden/blue hour con algoritmo solar. (El motor de exposición y DOF ya existe y está probado.)' },
  { module: 'Creative Inspiration & Trending Now', phase: 3, summary: 'Estilos con galerías y tendencias con fuente, enlace y fecha de verificación (sin datos inventados).' },
  { module: 'Editing Studio', phase: 3, summary: 'Recetas para Luminar Neo y Photomator verificadas por versión, con comparadores antes/después.' },
  { module: 'Daily & Weekly Challenges', phase: 3, summary: 'Sistema completo de retos con adjuntos y dificultad progresiva. (Ya disponible: 5 mini‑retos con notas.)' },
  { module: 'Photography Journal & Progress', phase: 3, summary: 'Diario de salidas, técnicas dominadas y recomendaciones basadas en tu práctica.' },
  { module: 'Photo Clinic', phase: 4, summary: 'Lectura EXIF local, histograma, cuadrículas y, con un backend seguro opcional, crítica con IA multimodal.' },
  { module: 'Integraciones de IA', phase: 4, summary: 'Proxy seguro para Claude/OpenAI/Gemini; nunca claves en el frontend.' }
];
