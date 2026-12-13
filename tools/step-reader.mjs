import { readFile } from 'node:fs/promises';
import occtImportJs from 'occt-import-js';

// Curved CAD surfaces are approximated by flat triangles; a smaller
// deflection follows the curve more closely but costs more triangles.
const TESSELLATION = {
  linearUnit: 'millimeter',
  linearDeflectionType: 'absolute_value',
  linearDeflection: 0.08,
  angularDeflection: 0.5,
};

/**
 * Reads a STEP file and returns its part tree with tessellated meshes.
 * @param {string} stepPath
 */
export async function readStepFile(stepPath) {
  const occt = await occtImportJs();
  const fileBytes = new Uint8Array(await readFile(stepPath));
  const result = occt.ReadStepFile(fileBytes, TESSELLATION);
  if (!result.success) {
    throw new Error(`STEP dosyası okunamadı: ${stepPath}`);
  }
  return result;
}

/** Triangle count of one tessellated mesh. */
export function triangleCount(mesh) {
  return mesh.index.array.length / 3;
}

/** Axis-aligned bounding box of one mesh, in the file's millimetre space. */
export function boundingBox(mesh) {
  const positions = mesh.attributes.position.array;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) {
    for (let axis = 0; axis < 3; axis += 1) {
      const value = positions[i + axis];
      if (value < min[axis]) min[axis] = value;
      if (value > max[axis]) max[axis] = value;
    }
  }
  return { min, max };
}
