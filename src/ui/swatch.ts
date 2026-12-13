import { element } from './dom';

/**
 * A small keycap-shaped chip split into equal vertical bands, one per
 * colour, so an option can be recognised without reading its name.
 */
export function createSwatch(colors: string[]): HTMLSpanElement {
  const bandWidth = 100 / colors.length;
  const bands = colors
    .map((color, index) => `${color} ${index * bandWidth}% ${(index + 1) * bandWidth}%`)
    .join(', ');
  const swatch = element('span', { className: 'swatch', attributes: { 'aria-hidden': 'true' } });
  swatch.style.background = `linear-gradient(90deg, ${bands})`;
  return swatch;
}
