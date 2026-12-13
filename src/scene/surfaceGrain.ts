import { type MeshStandardMaterial, Vector3 } from 'three';
import type { SurfaceGrain } from '../catalog/types';

// Gives a material a fine physical texture: the pits of bead-blasted
// aluminium, the grain of PBT plastic, the lines of brushed brass.
//
// The texture is computed in the shader from each point's position in
// space, so it needs no image files and no texture coordinates, and it
// never stretches over curved or vertical faces.

/** Brushed lines are this many times longer than they are wide. */
const BRUSH_LINE_STRETCH = 60;
/** How much the bumps also vary the surface's shininess, on a 0–1 roughness scale. */
const ROUGHNESS_VARIATION = 0.22;

// Bumps smaller than a screen pixel cannot be drawn; they only flicker.
// The grain fades out between these densities (bumps per pixel), which
// is also what the eye does: texture is only visible up close.
const FADE_STARTS_AT_BUMPS_PER_PIXEL = 0.55;
const FADE_ENDS_AT_BUMPS_PER_PIXEL = 1.5;

const VERTEX_DECLARATIONS = /* glsl */ `
varying vec3 vGrainPosition;
`;

const VERTEX_ASSIGNMENT = /* glsl */ `
vGrainPosition = position;
`;

const FRAGMENT_DECLARATIONS = /* glsl */ `
uniform vec3 uGrainFrequency;
uniform float uGrainDepth;
varying vec3 vGrainPosition;

float grainHash(vec3 cell) {
  cell = fract(cell * 0.3183099 + 0.1);
  cell *= 17.0;
  return fract(cell.x * cell.y * cell.z * (cell.x + cell.y + cell.z));
}

// Smooth random value for any point in space.
float grainNoise(vec3 point) {
  vec3 cell = floor(point);
  vec3 blend = fract(point);
  blend = blend * blend * (3.0 - 2.0 * blend);
  return mix(
    mix(mix(grainHash(cell), grainHash(cell + vec3(1, 0, 0)), blend.x),
        mix(grainHash(cell + vec3(0, 1, 0)), grainHash(cell + vec3(1, 1, 0)), blend.x), blend.y),
    mix(mix(grainHash(cell + vec3(0, 0, 1)), grainHash(cell + vec3(1, 0, 1)), blend.x),
        mix(grainHash(cell + vec3(0, 1, 1)), grainHash(cell + vec3(1, 1, 1)), blend.x), blend.y),
    blend.z);
}

// Two sizes of bump layered together look less regular than one.
float grainHeight(vec3 point) {
  return 0.65 * grainNoise(point) + 0.35 * grainNoise(point * 2.3 + 7.1);
}
`;

// Runs where the shader settles the surface's roughness.
const FRAGMENT_ROUGHNESS = /* glsl */ `
vec3 grainPoint = vGrainPosition * uGrainFrequency;
float grainBumpsPerPixel = length(fwidth(grainPoint));
float grainVisibility = 1.0 - smoothstep(
  ${FADE_STARTS_AT_BUMPS_PER_PIXEL.toFixed(2)}, ${FADE_ENDS_AT_BUMPS_PER_PIXEL.toFixed(2)}, grainBumpsPerPixel);
float grainBump = uGrainDepth > 0.0 ? grainHeight(grainPoint) : 0.5;
if (uGrainDepth > 0.0) {
  roughnessFactor = clamp(
    roughnessFactor + (grainBump - 0.5) * ${ROUGHNESS_VARIATION.toFixed(2)} * grainVisibility, 0.04, 1.0);
}
`;

// Runs where the shader settles the surface's direction: tilts it by the
// slope of the bumps, so light catches each one.
const FRAGMENT_NORMAL = /* glsl */ `
if (uGrainDepth > 0.0 && grainVisibility > 0.0) {
  vec3 grainAcross = dFdx(-vViewPosition);
  vec3 grainDown = dFdy(-vViewPosition);
  vec3 grainR1 = cross(grainDown, normal);
  vec3 grainR2 = cross(normal, grainAcross);
  float grainArea = dot(grainAcross, grainR1);
  vec3 grainSlope = sign(grainArea) * (dFdx(grainBump) * grainR1 + dFdy(grainBump) * grainR2);
  normal = normalize(abs(grainArea) * normal - uGrainDepth * grainVisibility * grainSlope);
}
`;

const insertAfter = (source: string, anchor: string, addition: string): string =>
  source.replace(anchor, `${anchor}\n${addition}`);

/**
 * Teaches a material to draw surface grain and returns a function that
 * sets which grain it shows. Pass `null` for a perfectly smooth surface.
 */
export function installSurfaceGrain(material: MeshStandardMaterial): (grain: SurfaceGrain | null) => void {
  const uniforms = {
    uGrainFrequency: { value: new Vector3(1, 1, 1) },
    uGrainDepth: { value: 0 },
  };

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = insertAfter(shader.vertexShader, '#include <common>', VERTEX_DECLARATIONS);
    shader.vertexShader = insertAfter(shader.vertexShader, '#include <begin_vertex>', VERTEX_ASSIGNMENT);
    shader.fragmentShader = insertAfter(shader.fragmentShader, '#include <common>', FRAGMENT_DECLARATIONS);
    shader.fragmentShader = insertAfter(shader.fragmentShader, '#include <roughnessmap_fragment>', FRAGMENT_ROUGHNESS);
    shader.fragmentShader = insertAfter(shader.fragmentShader, '#include <normal_fragment_maps>', FRAGMENT_NORMAL);
  };
  material.customProgramCacheKey = () => 'surface-grain';

  return (grain) => {
    if (!grain) {
      uniforms.uGrainDepth.value = 0;
      return;
    }
    const bumpsPerMetre = 1 / grain.featureSize;
    // Brushed lines run along the keyboard's width (X): slow change along X, fast across it.
    const alongWidth = grain.brushed ? bumpsPerMetre / BRUSH_LINE_STRETCH : bumpsPerMetre;
    uniforms.uGrainFrequency.value.set(alongWidth, bumpsPerMetre, bumpsPerMetre);
    // A bump as tall as `steepness` times its width gives that slope.
    uniforms.uGrainDepth.value = grain.steepness * grain.featureSize;
  };
}
