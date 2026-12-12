# PhotoLab — Learn. Shoot. Create.

Academia interactiva y asistente de campo personalizado para **Sony α7C II**, **Sigma 24-70mm F2.8 DG DN II | Art** y **Viltrox AF 35mm F1.8 EVO II**. PWA en React + TypeScript + Vite, lista para GitHub Pages y uso sin conexión.

> Estado: **Fase 1 (Core Platform)** completa · **Fase 2 en curso**: Exposure Lab y Lens Lab disponibles. Lo pendiente aparece en la app como “Próximamente” y en `src/data/roadmap.ts`.

## Qué incluye la Fase 1

| Módulo | Estado |
|---|---|
| Sistema de diseño (oscuro/claro, ámbar, mobile‑first 390 px) | ✅ |
| Navegación: sidebar en escritorio, barra inferior Home · Learn · Field · Explore · Profile | ✅ |
| Dashboard con progreso, consejo del día, mini‑reto, escenario recomendado, composición destacada, favoritos, historial y equipo | ✅ |
| **My Gear** editable (cámaras, objetivos, accesorios) con specs verificadas y fuentes | ✅ |
| **Smart Field Assistant** (asistente de 7 pasos → ficha completa con porqués, troubleshooting y 3 alternativas) | ✅ |
| **59 escenarios** en 5 categorías, con ajustes calculados para tu equipo | ✅ |
| **Field Cheat Sheets**: búsqueda, filtros (objetivo, luz, dificultad, favoritas), impresión/PDF y **Quick Field Mode** | ✅ |
| Persistencia local (IndexedDB + localStorage) y exportar/importar copia de seguridad | ✅ |
| PWA con Service Worker (funciona sin conexión tras la primera carga) | ✅ |
| Vista previa verificada: mapa de menús Sony, 8 técnicas de composición, 5 mini‑retos | ✅ |

## Exposure Lab (Fase 2)

Ruta `#/lab`. Escena simulada en canvas (playa, atardecer, perro en el parque, interior) que reacciona a apertura, velocidad, ISO, focal, distancia al sujeto y al fondo, movimiento, luz y balance de blancos, con histograma RGB/luma calculado de los píxeles reales.

- **Modos:** M, A, S y M + ISO AUTO; la cámara calcula el valor que le corresponde y avisa si se sale de rango (1/4000 mecánico, 1/8000 electrónico, aperturas del objetivo, ISO AUTO ≤ 12800).
- **Modelo:** EV100 de la escena; el ruido depende de la luz *capturada* (ruido de disparo ≈ 1/√fotones), no del número ISO; desenfoque de fondo con disco de lente delgada; movimiento del sujeto en mm sobre el sensor; trepidación con 3 pasos prácticos de estabilizador; recorte de altas luces por zonas tonales.
- **Guided Experiment:** 4 retos verificados automáticamente (desenfocar sin sobreexponer, congelar un perro, atardecer sin quemar el cielo, menos ruido sin imagen movida). Las pruebas comprueban que cada uno empieza sin resolver y tiene solución con tu equipo.
- Etiquetado siempre como **simulación educativa**, no medición óptica.

## Lens Lab (Fase 2)

Ruta `#/lenses`. Escenas con proyección estenopeica real (persona de 1,70 m, palmeras de 9 m, cámara a 1,5 m):

- **Focales y perspectiva:** 24/28/35/50/70 mm en dos modos, misma posición (solo recorta, con recuadro de la siguiente focal) y mismo tamaño de sujeto (la cámara se aleja y aparece la “compresión”).
- **Tus objetivos:** ficha comparada, los dos a 35 mm cara a cara y “¿cuál me llevo?” calculado por el motor del asistente.
- **Calculadora DOF / FOV:** zona nítida, hiperfocal, ángulos, tamaño de escena y desenfoque, con supuestos explícitos (CoC 0,03 / 0,02 mm).
- **Full Frame vs APS-C:** encuadre ×1,5, exposición igual, profundidad equivalente y megapíxeles del recorte.
- **Objetivo hipotético:** teleobjetivos genéricos (85, 70-200, 100-400, 200-600) comparados con tu focal máxima.

## Instalación y desarrollo

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 54 pruebas: exposición, óptica, motor, contenido y Exposure Lab
npm run build      # genera dist/ (incluye sw.js y manifest)
npm run preview    # sirve dist/ en http://localhost:4173
```

Requiere Node 20+ (probado con Node 22).

## Despliegue en GitHub Pages

1. Crea un repositorio (p. ej. `photolab`) y sube este proyecto a la rama `main`.
2. En GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Cada `push` a `main` ejecuta `.github/workflows/deploy.yml`: instala, pasa las pruebas, compila y publica.
4. La app quedará en `https://<tu-usuario>.github.io/<repo>/`.

No hace falta configurar el *base path*: `vite.config.ts` usa `base: './'` y el enrutado es por hash (`#/field`), así que funciona con cualquier nombre de repositorio y sin reglas de reescritura.

## Arquitectura

```
src/
  types/        gear.ts · field.ts · content.ts       → esquemas de datos tipados
  data/         gear-catalog.ts (specs verificadas) · scenarios.ts (59) · content.ts (consejos,
                composición, mini‑retos) · sources.ts (PDFs, docs oficiales, rutas de menú) · roadmap.ts
  engine/       exposure.ts (EV, ISO, DOF, hiperfocal, FOV) · lens.ts (selección de objetivo) · simulate.ts (Exposure Lab)
                field.ts (reglas del asistente) · labels.ts
  store/        db.ts (IndexedDB/localStorage) · AppStore.tsx (estado + persistencia)
  components/   Layout · FieldPlanView · SceneArt (ilustraciones SVG) · ui
  pages/        Home · Field · Scenarios · Sheets · Gear · Profile · Misc
tests/          engine.test.ts · data.test.ts
```

**Decisión clave:** los escenarios no llevan ajustes escritos a mano. Cada uno define un `preset` (género, luz, movimiento, intención, distancia) y el motor calcula la configuración con el inventario actual. Por eso añadir un objetivo o un trípode en My Gear actualiza automáticamente las 59 fichas.

### Esquema de datos (resumen)

- `Lens`: focal mín./máx., apertura máx. en angular y tele (soporta zooms de apertura variable), apertura mínima, distancia mínima de enfoque, ampliación, filtro, OIS, fuentes y fecha de verificación.
- `Camera`: rol (principal/secundaria), sensor y factor de recorte, ISO y límite de ISO AUTO, obturador mecánico/electrónico, IBIS, firmware.
- `Accessory`: tipo (`tripod`, `nd` con pasos, `cpl`, `flash`, `reflector`, `remote`…).
- `Scenario`: intención, dificultad, `preset`, composiciones, consejos, errores, idea para el suroeste de Florida, accesorios requeridos + alternativa, referencias a PDF y página.
- `FieldPlan`: cada ajuste con `value`, `label` y `why`; aproximación a la escena; troubleshooting; alternativas; avisos; supuestos; comprobación de exposición y profundidad de campo.

### Reglas del asistente (resumen)

1. **Velocidad primero** según el movimiento (quieto → 1/focal o 1/125 con personas; leve 1/250; caminando 1/500; corriendo 1/1000; muy rápido 1/2000).
2. **Apertura** según intención y género, siempre limitada al rango real del objetivo a esa focal; en close‑up se cierra a f/4+ porque la profundidad de campo es de milímetros.
3. **Modo**: A + ISO AUTO Min. SS por defecto; M + ISO AUTO para acción; S para barridos; M para siluetas y exposiciones largas.
4. **Objetivo**: puntuación por focal ideal, luminosidad (en poca luz) e índice de desenfoque *focal/f* (para aislar con el mismo encuadre).
5. **Comprobación de exposición** con EV100 orientativos por tipo de luz; nunca afirma una medición exacta.
6. **Accesorios**: si una técnica necesita trípode o ND y no están registrados, se avisa y se propone una alternativa sin prometer el mismo resultado.

## Limitaciones conocidas

- Los EV por tipo de luz son tablas orientativas; la cámara mide la luz real.
- El iPhone 17 Pro Max está registrado como cámara secundaria pero sus especificaciones no se usan en cálculos (pendiente de verificar).
- Las ilustraciones son SVG generados (etiquetados “Ilustración generada”); no hay fotografías con EXIF.
- El almacenamiento es local al navegador; usa Exportar/Importar para pasar datos entre dispositivos.
- “Imprimir / PDF” usa el diálogo de impresión del navegador (elige “Guardar como PDF”).

## Fuentes

Especificaciones verificadas el 2026‑12‑12 en: Sony (especificaciones y Help Guide ILCE‑7CM2), Sigma Global y Viltrox. El análisis de los seis PDF de referencia y los errores detectados en ellos están en la pantalla **Fuentes y método** y en `src/data/sources.ts`.
