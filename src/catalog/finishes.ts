import type { SurfaceFinish, SurfaceGrain } from './types';

// Named material recipes, so catalogue entries say "anodised aluminium
// in this colour" instead of repeating raw shading numbers.
// The numbers were tuned by eye against product photos. Grain sizes are
// a little larger than on the real materials so they read on a screen.

/** Tiny, even pits left by blasting aluminium with glass beads. */
const BEAD_BLASTED: SurfaceGrain = { featureSize: 0.00022, steepness: 0.32, brushed: false };
/** The slightly lumpy "orange peel" skin of powder-coat paint. */
const POWDER_COATED: SurfaceGrain = { featureSize: 0.0006, steepness: 0.14, brushed: false };
/** Fine parallel lines from brushing metal in one direction. */
const BRUSHED: SurfaceGrain = { featureSize: 0.00013, steepness: 0.45, brushed: true };
/** The dry, sandy grain of PBT keycap plastic. */
const PBT_GRAIN: SurfaceGrain = { featureSize: 0.00022, steepness: 0.24, brushed: false };
/** The faint texture moulded plastic takes from its tool. */
const MOULDED: SurfaceGrain = { featureSize: 0.0004, steepness: 0.16, brushed: false };

/** Bead-blasted, anodised aluminium: clearly metal, with a soft satin sheen. */
export const anodisedAluminium = (color: string): SurfaceFinish => ({
  color,
  metalness: 0.92,
  roughness: 0.42,
  opacity: 1,
  grain: BEAD_BLASTED,
});

/** Powder-coated aluminium: the paint hides the metal underneath. */
export const paintedAluminium = (color: string): SurfaceFinish => ({
  color,
  metalness: 0.1,
  roughness: 0.52,
  opacity: 1,
  grain: POWDER_COATED,
});

export const brushedBrass = (color: string): SurfaceFinish => ({
  color,
  metalness: 1,
  roughness: 0.3,
  opacity: 1,
  grain: BRUSHED,
});

/** PBT keycap plastic: dry and slightly grainy, never shiny. */
export const pbtPlastic = (color: string): SurfaceFinish => ({
  color,
  metalness: 0,
  roughness: 0.64,
  opacity: 1,
  grain: PBT_GRAIN,
});

export const mattePlastic = (color: string): SurfaceFinish => ({
  color,
  metalness: 0,
  roughness: 0.72,
  opacity: 1,
  grain: MOULDED,
});

export const glossyPlastic = (color: string): SurfaceFinish => ({
  color,
  metalness: 0,
  roughness: 0.3,
  opacity: 1,
  grain: null,
});

export const clearPlastic = (color: string, opacity: number): SurfaceFinish => ({
  color,
  metalness: 0,
  roughness: 0.16,
  opacity,
  grain: null,
});
