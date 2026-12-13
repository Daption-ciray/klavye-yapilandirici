import { CanvasTexture, SRGBColorSpace } from 'three';
import type { KeycapSet } from '../catalog/types';
import type { DeskArea, KeyLegend, LegendLayout } from './keyboardModel';

// Keycap colours and legends are painted into one image that lies flat
// over the whole key field, the way dye-sublimated legends are printed
// from above. Changing the keycap set repaints the image.

/** Wide enough for crisp legends, small enough for phone GPUs. */
const TEXTURE_WIDTH_PX = 4096;
const SHARPNESS_AT_GLANCING_ANGLES = 8;
const LEGEND_FONT_FAMILY = '"Barlow Semi Condensed", "Barlow", system-ui, sans-serif';
const LEGEND_FONT_WEIGHT = 600;

// Legend heights as a share of a key's front-to-back depth.
const SINGLE_CHARACTER_HEIGHT = 0.36;
const WORD_HEIGHT = 0.19;
/** Paint a little past each key's outline so its side walls take the cap colour too. */
const OVERPAINT_METRES = 0.0006;
/** The flat top of a key is narrower than its base; legends must fit inside it. */
const TOP_FACE_SHARE_OF_WIDTH = 0.6;

export interface LegendTexture {
  texture: CanvasTexture;
  paint(keycapSet: KeycapSet): void;
}

/** Fonts load lazily; the canvas would silently fall back if we painted too early. */
export async function loadLegendFont(): Promise<void> {
  await document.fonts.load(`${LEGEND_FONT_WEIGHT} 48px ${LEGEND_FONT_FAMILY}`);
}

function createCanvas(area: DeskArea): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const depthToWidth = (area.maxZ - area.minZ) / (area.maxX - area.minX);
  canvas.width = TEXTURE_WIDTH_PX;
  canvas.height = Math.round(TEXTURE_WIDTH_PX * depthToWidth);
  return canvas;
}

function paintKey(
  context: CanvasRenderingContext2D,
  key: KeyLegend,
  keycapSet: KeycapSet,
  toPixels: (area: DeskArea) => { x: number; y: number; width: number; height: number },
): void {
  const colors = keycapSet.colors[key.role];
  const outline = toPixels({
    minX: key.minX - OVERPAINT_METRES,
    maxX: key.maxX + OVERPAINT_METRES,
    minZ: key.minZ - OVERPAINT_METRES,
    maxZ: key.maxZ + OVERPAINT_METRES,
  });
  context.fillStyle = colors.cap;
  context.fillRect(outline.x, outline.y, outline.width, outline.height);
  if (key.legend === '') return;

  const face = toPixels(key);
  const heightShare = key.legend.length === 1 ? SINGLE_CHARACTER_HEIGHT : WORD_HEIGHT;
  context.fillStyle = colors.legend;
  context.font = `${LEGEND_FONT_WEIGHT} ${Math.round(face.height * heightShare)}px ${LEGEND_FONT_FAMILY}`;
  context.fillText(
    key.legend,
    face.x + face.width / 2,
    face.y + face.height / 2,
    face.width * TOP_FACE_SHARE_OF_WIDTH,
  );
}

export function createLegendTexture(layout: LegendLayout): LegendTexture {
  const canvas = createCanvas(layout.area);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Tuş harfleri için çizim yüzeyi oluşturulamadı.');
  context.textAlign = 'center';
  context.textBaseline = 'middle';

  const pixelsPerMetre = canvas.width / (layout.area.maxX - layout.area.minX);
  const toPixels = (area: DeskArea) => ({
    x: (area.minX - layout.area.minX) * pixelsPerMetre,
    y: (area.minZ - layout.area.minZ) * pixelsPerMetre,
    width: (area.maxX - area.minX) * pixelsPerMetre,
    height: (area.maxZ - area.minZ) * pixelsPerMetre,
  });

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  // The converter's texture coordinates put the back edge at the top of
  // the image, which is how the canvas is already laid out.
  texture.flipY = false;
  texture.anisotropy = SHARPNESS_AT_GLANCING_ANGLES;

  return {
    texture,
    paint(keycapSet) {
      // Gaps between keys are never seen, but filling them avoids a
      // stray colour bleeding onto key edges when the image is scaled.
      context.fillStyle = keycapSet.colors.mod.cap;
      context.fillRect(0, 0, canvas.width, canvas.height);
      for (const key of layout.keys) paintKey(context, key, keycapSet, toPixels);
      texture.needsUpdate = true;
    },
  };
}
