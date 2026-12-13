import { HalfFloatType, type PerspectiveCamera, type Scene, WebGLRenderTarget, type WebGLRenderer } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';

// Draws each frame in three steps: the scene itself, then contact
// shadows in every crevice (ambient occlusion), then colour output.
// The contact shadows are what stop the keys looking like they float.

/** Smooths jagged edges; 4 is the usual quality/cost balance. */
const EDGE_SMOOTHING_SAMPLES = 4;

// Contact shadows are tuned for a keyboard-sized object, in metres.
const CONTACT_SHADOW = {
  /** How far a surface looks for neighbours that block light: about the gap around a key. */
  radius: 0.012,
  distanceExponent: 1,
  thickness: 1.5,
  scale: 1.7,
  samples: 16,
};
const CONTACT_SHADOW_STRENGTH = 1;
/** Removes the grain the sampling leaves behind without smearing edges. */
const CONTACT_SHADOW_DENOISE = { lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 };

export interface FramePipeline {
  render(): void;
  setSize(width: number, height: number): void;
}

export function createFramePipeline(
  renderer: WebGLRenderer,
  scene: Scene,
  camera: PerspectiveCamera,
): FramePipeline {
  const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: EDGE_SMOOTHING_SAMPLES });
  const composer = new EffectComposer(renderer, target);
  const contactShadows = new GTAOPass(scene, camera, 1, 1);
  contactShadows.updateGtaoMaterial(CONTACT_SHADOW);
  contactShadows.updatePdMaterial(CONTACT_SHADOW_DENOISE);
  contactShadows.blendIntensity = CONTACT_SHADOW_STRENGTH;

  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(contactShadows);
  composer.addPass(new OutputPass());

  return {
    render: () => composer.render(),
    setSize(width, height) {
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(width, height);
    },
  };
}
