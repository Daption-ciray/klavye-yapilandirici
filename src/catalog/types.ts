/** The swappable layers of a keyboard, named as a builder would. */
export type LayerId = 'keycaps' | 'switches' | 'plate' | 'case';

/** The fine physical texture of a surface, visible in close-ups. */
export interface SurfaceGrain {
  /** Width of one bump, in metres. */
  featureSize: number;
  /** How steep the bumps are: 0 is flat, 0.5 is plainly rough. */
  steepness: number;
  /** Brushed metal: bumps drawn out into long lines along the keyboard's width. */
  brushed: boolean;
}

/** How a surface looks under light. Colours are CSS hex strings. */
export interface SurfaceFinish {
  color: string;
  /** 0 = plastic, 1 = bare metal. */
  metalness: number;
  /** 0 = mirror, 1 = fully matte. */
  roughness: number;
  /** 1 = solid. Lower values let the layer below show through. */
  opacity: number;
  /** `null` for a perfectly smooth surface. */
  grain: SurfaceGrain | null;
}

/** What every catalogue entry has, whichever layer it belongs to. */
export interface CatalogOption {
  id: string;
  name: string;
  /** One short line a buyer would want to know. */
  detail: string;
  /** Shop page for the real product, when there is one. */
  productUrl?: string;
}

/** Colour groups of a keycap set: letters, modifiers and highlight keys. */
export type KeycapRole = 'alpha' | 'mod' | 'accent';

export interface KeycapColors {
  /** The plastic of the key itself. */
  cap: string;
  /** The character printed on it. */
  legend: string;
}

export interface KeycapSet extends CatalogOption {
  colors: Record<KeycapRole, KeycapColors>;
}

export interface SwitchOption extends CatalogOption {
  housingTop: SurfaceFinish;
  housingBottom: SurfaceFinish;
  stem: SurfaceFinish;
}

export interface PlateOption extends CatalogOption {
  finish: SurfaceFinish;
}

export interface CaseOption extends CatalogOption {
  finish: SurfaceFinish;
}

/** One chosen option id per layer. */
export type Selection = Record<LayerId, string>;
