import { cases, keycapSets, plates, switches } from './catalog';
import type { CatalogOption, LayerId } from './types';

/** An option reduced to what the parts list needs to draw it. */
export interface OptionView extends CatalogOption {
  /** Two or three colours that identify the option at a glance. */
  swatch: string[];
}

export interface LayerView {
  id: LayerId;
  label: string;
  /**
   * Layers covered by other parts when the keyboard is assembled.
   * Opening one of these pulls the layers apart so the change is visible.
   */
  hiddenWhenAssembled: boolean;
  options: OptionView[];
}

function describe<Option extends CatalogOption>(
  options: Option[],
  swatchOf: (option: Option) => string[],
): OptionView[] {
  return options.map((option) => ({
    id: option.id,
    name: option.name,
    detail: option.detail,
    productUrl: option.productUrl,
    swatch: swatchOf(option),
  }));
}

/** Layers in the order they are stacked on a real keyboard, top first. */
export const LAYER_VIEWS: LayerView[] = [
  {
    id: 'keycaps',
    label: 'Tuş takımı',
    hiddenWhenAssembled: false,
    options: describe(keycapSets, (set) => [set.colors.alpha.cap, set.colors.mod.cap, set.colors.accent.cap]),
  },
  {
    id: 'switches',
    label: 'Switch',
    hiddenWhenAssembled: true,
    options: describe(switches, (option) => [option.housingTop.color, option.stem.color]),
  },
  {
    id: 'plate',
    label: 'Plate',
    hiddenWhenAssembled: true,
    options: describe(plates, (option) => [option.finish.color]),
  },
  {
    id: 'case',
    label: 'Kasa',
    hiddenWhenAssembled: false,
    options: describe(cases, (option) => [option.finish.color]),
  },
];

export function layerView(layerId: LayerId): LayerView {
  const view = LAYER_VIEWS.find((candidate) => candidate.id === layerId);
  if (!view) throw new Error(`"${layerId}" adlı bir katman yok.`);
  return view;
}
