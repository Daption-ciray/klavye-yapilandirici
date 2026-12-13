import { MeshStandardMaterial } from 'three';
import { resolveSelection } from '../catalog/catalog';
import { glossyPlastic, mattePlastic, pbtPlastic } from '../catalog/finishes';
import type { Selection, SurfaceFinish } from '../catalog/types';
import { PART_NAMES, type KeyboardModel, type PartName } from './keyboardModel';
import { createLegendTexture } from './legendTexture';
import { installSurfaceGrain } from './surfaceGrain';

// Parts the builder cannot change always look the same.
const PCB_FINISH = mattePlastic('#16241c');
const FEET_FINISH = mattePlastic('#2a2a2c');
const STABILIZER_FINISH = glossyPlastic('#d9d6cf');
/** White, because the keycaps take their colour from the painted legend image. */
const KEYCAP_FINISH = pbtPlastic('#ffffff');

/** Decides how every part should look for a given selection. */
function finishesFor(selection: Selection): Record<PartName, SurfaceFinish> {
  const chosen = resolveSelection(selection);
  return {
    case_bottom: chosen.case.finish,
    case_top: chosen.case.finish,
    knob: chosen.case.finish,
    feet: FEET_FINISH,
    plate: chosen.plate.finish,
    pcb: PCB_FINISH,
    stabilizers: STABILIZER_FINISH,
    keycaps: KEYCAP_FINISH,
    switch_housing_bottom: chosen.switches.housingBottom,
    switch_housing_top: chosen.switches.housingTop,
    switch_stem: chosen.switches.stem,
  };
}

/** A part's material together with the control for its surface texture. */
interface PartSurface {
  material: MeshStandardMaterial;
  setGrain: ReturnType<typeof installSurfaceGrain>;
}

function applyFinish({ material, setGrain }: PartSurface, finish: SurfaceFinish): void {
  setGrain(finish.grain);
  const wasTransparent = material.transparent;
  material.color.set(finish.color);
  material.metalness = finish.metalness;
  material.roughness = finish.roughness;
  material.opacity = finish.opacity;
  material.transparent = finish.opacity < 1;
  // Switching between solid and see-through changes the shader program.
  if (material.transparent !== wasTransparent) material.needsUpdate = true;
}

function createPartSurfaces(model: KeyboardModel): Record<PartName, PartSurface> {
  return Object.fromEntries(
    PART_NAMES.map((name) => {
      const material = new MeshStandardMaterial();
      for (const mesh of model.parts[name].meshes) {
        mesh.material = material;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
      return [name, { material, setGrain: installSurfaceGrain(material) }];
    }),
  ) as Record<PartName, PartSurface>;
}

export interface KeyboardAppearance {
  show(selection: Selection): void;
}

/** Gives every part its own material and keeps them in step with the selection. */
export function createKeyboardAppearance(model: KeyboardModel): KeyboardAppearance {
  const surfaces = createPartSurfaces(model);
  const legends = createLegendTexture(model.legendLayout);
  surfaces.keycaps.material.map = legends.texture;
  let paintedKeycapSetId: string | null = null;

  return {
    show(selection) {
      const finishes = finishesFor(selection);
      for (const name of PART_NAMES) applyFinish(surfaces[name], finishes[name]);

      // Repainting 72 keys is the one costly step, so skip it when only
      // another layer changed.
      const keycapSet = resolveSelection(selection).keycaps;
      if (keycapSet.id !== paintedKeycapSetId) {
        legends.paint(keycapSet);
        paintedKeycapSetId = keycapSet.id;
      }
    },
  };
}
