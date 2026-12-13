import { Box3, Mesh, type Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { KeycapRole } from '../catalog/types';

/**
 * Part names written by tools/part-rules.mjs. The converter and the app
 * agree on the model's structure through these names alone.
 */
export const PART_NAMES = [
  'case_bottom',
  'case_top',
  'knob',
  'feet',
  'plate',
  'pcb',
  'stabilizers',
  'keycaps',
  'switch_housing_bottom',
  'switch_housing_top',
  'switch_stem',
] as const;

export type PartName = (typeof PART_NAMES)[number];

export interface KeyboardPart {
  /** Moving this moves the whole part. */
  object: Object3D;
  /** The drawable pieces of the part, for assigning materials. */
  meshes: Mesh[];
}

/** A rectangle on the desk plane, in metres. */
export interface DeskArea {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** One key as seen from above: where it is and what is printed on it. */
export interface KeyLegend extends DeskArea {
  legend: string;
  role: KeycapRole;
}

/**
 * Everything needed to print legends: the keycap mesh is mapped so an
 * image covering `area` lies flat over all the keys.
 */
export interface LegendLayout {
  area: DeskArea;
  keys: KeyLegend[];
}

export interface KeyboardModel {
  root: Object3D;
  parts: Record<PartName, KeyboardPart>;
  legendLayout: LegendLayout;
  /** Height of the lowest point, where the keyboard touches the desk. */
  deskHeight: number;
}

function meshesWithin(object: Object3D): Mesh[] {
  const meshes: Mesh[] = [];
  object.traverse((child) => {
    if (child instanceof Mesh) meshes.push(child);
  });
  return meshes;
}

function findPart(root: Object3D, name: PartName): KeyboardPart {
  const object = root.getObjectByName(name);
  if (!object) throw new Error(`Model dosyasında "${name}" parçası yok.`);
  const meshes = meshesWithin(object);
  if (meshes.length === 0) throw new Error(`"${name}" parçasının çizilecek yüzeyi yok.`);
  return { object, meshes };
}

/** The converter stores the legend layout on the keycaps node. */
function readLegendLayout(keycaps: KeyboardPart): LegendLayout {
  const layout = keycaps.object.userData.legendLayout as LegendLayout | undefined;
  if (!layout?.area || !Array.isArray(layout.keys)) {
    throw new Error('Model dosyasında tuş harflerinin yerleşimi yok. Modeli yeniden üret.');
  }
  return layout;
}

export async function loadKeyboardModel(url: string): Promise<KeyboardModel> {
  const gltf = await new GLTFLoader().loadAsync(url);
  const root = gltf.scene;
  const parts = Object.fromEntries(PART_NAMES.map((name) => [name, findPart(root, name)])) as Record<
    PartName,
    KeyboardPart
  >;
  return {
    root,
    parts,
    legendLayout: readLegendLayout(parts.keycaps),
    deskHeight: new Box3().setFromObject(root).min.y,
  };
}
