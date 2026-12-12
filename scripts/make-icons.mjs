// Genera los PNG de la PWA a partir de favicon.svg (requiere ImageMagick `convert`).
import { execSync } from 'node:child_process';
for (const [size, name] of [[192, 'pwa-192.png'], [512, 'pwa-512.png'], [180, 'apple-touch-icon.png']]) {
  execSync(`convert -background none -density 600 public/favicon.svg -resize ${size}x${size} public/${name}`);
}
console.log('icons ok');
