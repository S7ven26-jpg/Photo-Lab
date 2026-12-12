import type { Inventory } from '../types/gear';

/**
 * Inventario inicial con especificaciones verificadas en fuentes del fabricante
 * (fecha de verificación: 2026-12-12). Si un dato difiere entre fuentes se indica en `notes`.
 */
export const VERIFIED_AT = '2026-12-12';

export const DEFAULT_INVENTORY: Inventory = {
  cameras: [
    {
      id: 'sony-a7c2',
      kind: 'camera',
      brand: 'Sony',
      model: 'Alpha α7C II',
      modelCode: 'ILCE-7CM2',
      mount: 'Sony E',
      role: 'primary',
      sensor: 'full-frame',
      cropFactor: 1,
      megapixels: 33,
      isoMin: 100,
      isoMax: 51200,
      autoIsoMax: 12800,
      mechShutterFastest: 1 / 4000,
      eShutterFastest: 1 / 8000,
      slowestShutter: 30,
      burstFps: 10,
      ibis: true,
      ibisStopsCipa: 7,
      firmware: '',
      notes:
        'ISO 100–51200 (ampliable 50–204800). ISO AUTO 100–12800 con límites seleccionables. Mecánico 1/4000–30 s + BULB; electrónico 1/8000–30 s. Hasta 10 fps (Hi+). Estabilizador de sensor de 5 ejes, 7,0 pasos CIPA (medido con FE 50mm F1.2 GM). Sincronización de flash 1/160 s. RAW de 14 bits (ARW), JPEG y HEIF. Recognition Target “Auto” requiere firmware 2.00 o posterior: anota tu versión en el campo firmware.',
      sources: [
        { label: 'Sony — especificaciones ILCE-7CM2', url: 'https://www.sony-asia.com/interchangeable-lens-cameras/products/ilce-7cm2/spec' },
        { label: 'Sony Help Guide ILCE-7CM2', url: 'https://helpguide.sony.net/ilc/2360/v1/en/index.html' }
      ],
      verifiedAt: VERIFIED_AT
    },
    {
      id: 'iphone-17-pro-max',
      kind: 'camera',
      brand: 'Apple',
      model: 'iPhone 17 Pro Max',
      role: 'secondary',
      sensor: 'phone',
      cropFactor: 1,
      ibis: true,
      notes:
        'Cámara secundaria. En esta versión no se usan sus especificaciones para cálculos de exposición (pendiente de verificar con documentación oficial de Apple).',
      sources: [{ label: 'Apple — especificaciones técnicas', url: 'https://www.apple.com/iphone/compare/' }]
    }
  ],
  lenses: [
    {
      id: 'sigma-24-70-ii',
      kind: 'lens',
      brand: 'Sigma',
      model: '24-70mm F2.8 DG DN II | Art',
      mount: 'Sony E',
      coverage: 'full-frame',
      focalMin: 24,
      focalMax: 70,
      maxApertureWide: 2.8,
      maxApertureTele: 2.8,
      minAperture: 22,
      mfdWideM: 0.17,
      mfdTeleM: 0.34,
      maxMagnification: 1 / 2.7,
      filterMm: 82,
      ois: false,
      blades: 11,
      weightG: 735,
      afMotor: 'HLA (High-response Linear Actuator)',
      weatherResistant: 'Estructura resistente al polvo y salpicaduras; recubrimiento repelente al agua y aceite',
      notes:
        'Ángulo de visión 84,1°–34,3°. Ampliación máx. 1:2,7 (24 mm) y 1:4 (70 mm). Anillo de diafragma y dos botones AFL. Sin estabilización óptica: en la α7C II estabiliza el sensor. No es compatible con teleconversores Sony.',
      sources: [
        { label: 'Sigma Global — especificaciones', url: 'https://www.sigma-global.com/en/lenses/a024_24_70_28_ii/' }
      ],
      verifiedAt: VERIFIED_AT
    },
    {
      id: 'viltrox-35-evo-ii',
      kind: 'lens',
      brand: 'Viltrox',
      model: 'AF 35mm F1.8 EVO II (FE)',
      mount: 'Sony E',
      coverage: 'full-frame',
      focalMin: 35,
      focalMax: 35,
      maxApertureWide: 1.8,
      maxApertureTele: 1.8,
      minAperture: 16,
      mfdWideM: 0.34,
      mfdTeleM: 0.34,
      maxMagnification: 0.15,
      filterMm: 58,
      ois: false,
      blades: 9,
      weightG: 355,
      afMotor: 'STM con husillo',
      weatherResistant: 'Junta de goma en la montura y recubrimiento frontal hidrófugo (lluvia ligera/polvo)',
      notes:
        'Ángulo de visión 63°. Diseño APO, 13 elementos en 10 grupos. Botón Fn, interruptor CLICK (declic del anillo) y AF/MF. Firmware por USB-C. Algunas tiendas y reseñas citan 330 g y 0,1×; aquí se usan los datos de la ficha oficial de Viltrox (355 g, 0,15×).',
      sources: [{ label: 'Viltrox — ficha oficial', url: 'https://viltrox.com/products/af-35mm-f1-8-fe' }],
      verifiedAt: VERIFIED_AT
    }
  ],
  accessories: []
};
