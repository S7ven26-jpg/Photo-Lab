import type { CompositionTechnique, MiniChallenge, Tip } from '../types/content';

export const TIPS: Tip[] = [
  { id: 't1', topic: 'Exposición', text: 'El ISO no capta más luz: amplifica la que ya llegó. Para menos ruido necesitas más luz real (apertura, tiempo o una fuente mejor).' },
  { id: 't2', topic: 'Perspectiva', text: 'La perspectiva la decide dónde te colocas, no el zoom. Cambiar de 24 a 70 mm sin moverte solo recorta; moverte cambia la relación entre sujeto y fondo.' },
  { id: 't3', topic: 'Sony', text: 'ISO AUTO Min. SS solo actúa en P y A. Si estás en M con ISO AUTO, la velocidad la fijas tú.' },
  { id: 't4', topic: 'Desenfoque', text: 'Para el mismo encuadre, el Sigma a 70 mm f/2.8 desenfoca un fondo lejano más que el Viltrox a 35 mm f/1.8: el índice focal/f es 25 frente a 19.' },
  { id: 't5', topic: 'Histograma', text: 'Un histograma pegado a la derecha indica altas luces perdidas. En RAW recuperas mejor sombras que luces quemadas.' },
  { id: 't6', topic: 'Luz', text: 'Antes de tocar la cámara, pregúntate: ¿de dónde viene la luz y qué hace sobre el sujeto? Moverte un metro puede cambiarlo todo.' },
  { id: 't7', topic: 'Enfoque', text: 'Con Recognition Target en Human y Tracking: Wide, la α7C II sigue el ojo. Con varias personas, limita con Zone.' },
  { id: 't8', topic: 'Obturador', text: 'El obturador electrónico llega a 1/8000 s pero el sensor no es apilado: con sujetos rápidos o luz LED usa el mecánico.' },
  { id: 't9', topic: 'Color', text: 'AWB tiende a neutralizar el dorado de los atardeceres. Prueba Daylight y compara.' },
  { id: 't10', topic: 'Composición', text: 'Recorre los cuatro bordes del visor antes de disparar: ahí se esconden las distracciones.' },
  { id: 't11', topic: 'Difracción', text: 'En 33 MP, cerrar más allá de f/11 resta nitidez. Para paisaje, f/8 suele ser el punto dulce.' },
  { id: 't12', topic: 'Profundidad de campo', text: 'A 1 m y f/1.8 con 35 mm la zona nítida mide unos 8–9 cm: suficiente para un ojo, no para toda la cara girada.' },
  { id: 't13', topic: 'Contraluz', text: 'En contraluz la cámara oscurece la cara. +0.7 a +1 EV o Face Priority in Multi Metering lo resuelven.' },
  { id: 't14', topic: 'Memoria', text: 'Guarda configuraciones con Camera Set. Memory (1, 2, 3 en la cámara; M1–M4 en la tarjeta) y recupéralas desde el dial de modos.' },
  { id: 't15', topic: 'Florida', text: 'En la costa del Golfo el sol se pone sobre el agua y sale por tierra: para amaneceres con reflejo, busca lagos y canales orientados al este.' },
  { id: 't16', topic: 'Seguridad', text: 'Si oyes truenos, estás dentro del alcance de un rayo. Ninguna foto vale quedarse en la playa o el muelle.' },
  { id: 't17', topic: 'Close-up', text: 'Macro real es 1:1. Con el Sigma a 24 mm y 17 cm llegas a 1:2,7: close-up muy cercano, no macro.' },
  { id: 't18', topic: 'Movimiento', text: 'Si todo está movido, es tu pulso; si solo el sujeto lo está, es su movimiento. La solución es distinta.' }
];

export const COMPOSITION_FEATURED: CompositionTechnique[] = [
  { id: 'thirds', name: 'Rule of Thirds', es: 'Regla de los tercios', overlay: 'thirds', definition: 'Divide el encuadre en una cuadrícula 3×3 y sitúa los elementos importantes cerca de líneas o intersecciones.', why: 'Crea tensión y deja espacio para mirar o moverse.', lens: 'Cualquiera; activa Grid Line Display y elige la cuadrícula de tercios en Grid Line Type.', exercise: 'Fotografía el mismo sujeto centrado y en un tercio; compara cuál cuenta más.' },
  { id: 'leading', name: 'Leading Lines', es: 'Líneas guía', overlay: 'leading', definition: 'Líneas reales o implícitas que conducen la mirada hacia el sujeto.', why: 'Dirigen el recorrido visual y crean profundidad.', lens: 'Sigma a 24 mm, cámara baja.', exercise: 'Encuentra tres líneas (muelle, sendero, orilla) que lleven a un punto de interés.' },
  { id: 'symmetry', name: 'Symmetry', es: 'Simetría', overlay: 'symmetry', definition: 'Equilibrio en espejo respecto a un eje.', why: 'Transmite orden, calma y monumentalidad.', lens: 'Sigma 24–35 mm, centrado con precisión.', exercise: 'Centra un muelle o un pasillo y comprueba la simetría con la cuadrícula.' },
  { id: 'frame', name: 'Frame within a Frame', es: 'Marco dentro del marco', overlay: 'frame', definition: 'Usar puertas, ventanas, ramas o arcos para enmarcar al sujeto.', why: 'Aísla, añade capas y da contexto.', lens: 'Viltrox 35 mm a f/2.8–f/4.', exercise: 'Retrata a alguien a través de una puerta o entre hojas de palmera.' },
  { id: 'negative', name: 'Negative Space', es: 'Espacio negativo', overlay: 'negative', definition: 'Grandes zonas vacías alrededor de un sujeto pequeño.', why: 'Aporta calma, escala y foco.', lens: 'Sigma a 50–70 mm para limpiar el fondo.', exercise: 'Un sujeto pequeño en una playa vacía ocupando menos del 10 % del cuadro.' },
  { id: 'diagonal', name: 'Diagonal Composition', es: 'Diagonales', overlay: 'diagonal', definition: 'Elementos dispuestos en diagonal en lugar de horizontales o verticales.', why: 'Introducen dinamismo y energía.', lens: 'Cualquiera; inclina la línea de la orilla con intención.', exercise: 'Fotografía una línea de costa horizontal y luego en diagonal.' },
  { id: 'layers', name: 'Layering', es: 'Capas', overlay: 'layers', definition: 'Primer plano, plano medio y fondo con contenido.', why: 'Convierte una imagen plana en tridimensional.', lens: 'Sigma a 24 mm o a 70 mm (compresión), según la escena.', exercise: 'Compón una escena con algo a 1 m, el sujeto a 5 m y un fondo lejano.' },
  { id: 'golden', name: 'Golden Ratio', es: 'Proporción áurea', overlay: 'golden', definition: 'Divisiones del encuadre en proporción ≈1:1,618, más cercanas al centro que los tercios.', why: 'Equilibrio sutil; útil como alternativa a los tercios.', lens: 'Cualquiera.', exercise: 'Recorta tres fotos tuyas con la cuadrícula áurea y compáralas con los tercios.' }
];

export const MINI_CHALLENGES: MiniChallenge[] = [
  { id: 'c-35-day', title: 'Un día solo con 35 mm', goal: 'Aprender a moverte en lugar de hacer zoom.', minutes: 120, difficulty: 1, lensHint: 'Viltrox 35 mm F1.8', steps: ['Monta el Viltrox y deja el Sigma en casa.', 'Haz 20 fotos de escenas cotidianas.', 'Para cada una, haz otra dando dos pasos hacia delante.', 'Elige tus tres favoritas y anota por qué.'] },
  { id: 'c-aperture', title: 'f/1.8 vs f/4 vs f/8', goal: 'Ver cómo cambia la profundidad de campo con el mismo encuadre.', minutes: 20, difficulty: 1, lensHint: 'Viltrox 35 mm', steps: ['Sujeto a 1,5 m y fondo lejano.', 'Modo A, mismo encuadre y enfoque.', 'Dispara a f/1.8, f/4 y f/8.', 'Compara el fondo y anota la velocidad que eligió la cámara.'] },
  { id: 'c-five-views', title: 'Cinco perspectivas', goal: 'Romper la foto “a la altura del pecho”.', minutes: 30, difficulty: 1, lensHint: 'Sigma 24–70 mm', steps: ['Elige un objeto (una palmera, una silla).', 'Fotografíalo desde el suelo, a la altura de los ojos, desde arriba, muy cerca y muy lejos.', 'Repite a 24 mm y 70 mm desde la misma posición y nota la diferencia entre recortar y moverte.'] },
  { id: 'c-backlight', title: 'Contraluz en golden hour', goal: 'Dominar la exposición de caras a contraluz.', minutes: 40, difficulty: 2, lensHint: 'Sigma a 50–70 mm', steps: ['Sujeto de espaldas al sol bajo.', 'Dispara a 0, +0.7 y +1.3 EV.', 'Repite con el sol asomando por un lado.', 'Elige la exposición que conserva la piel y el halo.'] },
  { id: 'c-freeze', title: 'Congelar y mostrar movimiento', goal: 'Entender la velocidad como decisión creativa.', minutes: 30, difficulty: 2, lensHint: 'Cualquiera', steps: ['Mismo sujeto en movimiento (perro, niño, olas).', 'Dispara a 1/2000, 1/250 y 1/30 s.', 'Repite 1/30 s haciendo barrido.', 'Anota qué cuenta cada versión.'] }
];
