// Pure geometry helpers for the model converter. Everything here works
// on plain arrays in the CAD file's own space (millimetres, Z up) unless
// a function name says otherwise.

const MILLIMETRES_TO_METRES = 0.001;

/** CAD space (mm, Z up) → scene space (m, Y up). A pure rotation, so triangle winding is kept. */
export function toSceneDirection([x, y, z]) {
  return [x, z, -y];
}

export function toScenePoint(point, origin) {
  const [x, y, z] = toSceneDirection([
    point[0] - origin[0],
    point[1] - origin[1],
    point[2] - origin[2],
  ]);
  return [x * MILLIMETRES_TO_METRES, y * MILLIMETRES_TO_METRES, z * MILLIMETRES_TO_METRES];
}

export function boundsOf(positions) {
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

export function centreOf({ min, max }) {
  return [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
}

export function centroidOf(positions) {
  const sum = [0, 0, 0];
  for (let i = 0; i < positions.length; i += 3) {
    sum[0] += positions[i];
    sum[1] += positions[i + 1];
    sum[2] += positions[i + 2];
  }
  const count = positions.length / 3;
  return [sum[0] / count, sum[1] / count, sum[2] / count];
}

/** Joins several meshes into one, re-basing each mesh's triangle indices. */
export function mergeMeshes(meshes) {
  const vertexCount = meshes.reduce((sum, mesh) => sum + mesh.positions.length / 3, 0);
  const indexCount = meshes.reduce((sum, mesh) => sum + mesh.indices.length, 0);
  const merged = {
    positions: new Float32Array(vertexCount * 3),
    normals: new Float32Array(vertexCount * 3),
    indices: new Uint32Array(indexCount),
  };
  let vertexOffset = 0;
  let indexOffset = 0;
  for (const mesh of meshes) {
    merged.positions.set(mesh.positions, vertexOffset * 3);
    merged.normals.set(mesh.normals, vertexOffset * 3);
    for (let i = 0; i < mesh.indices.length; i += 1) {
      merged.indices[indexOffset + i] = mesh.indices[i] + vertexOffset;
    }
    vertexOffset += mesh.positions.length / 3;
    indexOffset += mesh.indices.length;
  }
  return merged;
}

/** Converts a whole mesh into scene space, measured from `origin`. */
export function meshToSceneSpace(mesh, origin) {
  const positions = new Float32Array(mesh.positions.length);
  const normals = new Float32Array(mesh.normals.length);
  for (let i = 0; i < mesh.positions.length; i += 3) {
    positions.set(toScenePoint([mesh.positions[i], mesh.positions[i + 1], mesh.positions[i + 2]], origin), i);
    normals.set(toSceneDirection([mesh.normals[i], mesh.normals[i + 1], mesh.normals[i + 2]]), i);
  }
  return { positions, normals, indices: mesh.indices };
}

/**
 * Texture coordinates that lay an image flat over the mesh as seen from
 * straight above: the left edge of `area` is u = 0, its back edge v = 0.
 * Works on scene-space positions.
 */
export function topDownUvs(positions, area) {
  const uvs = new Float32Array((positions.length / 3) * 2);
  const width = area.maxX - area.minX;
  const depth = area.maxZ - area.minZ;
  for (let vertex = 0; vertex < positions.length / 3; vertex += 1) {
    uvs[vertex * 2] = (positions[vertex * 3] - area.minX) / width;
    uvs[vertex * 2 + 1] = (positions[vertex * 3 + 2] - area.minZ) / depth;
  }
  return uvs;
}

const QUARTER_TURNS = [0, 90, 180, 270];
const SAMPLE_VERTEX_COUNT = 60;
const MAX_PLACEMENT_ERROR_MM = 0.01;

function rotateAboutZ([x, y, z], degrees) {
  const radians = (degrees * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  return [x * cos - y * sin, x * sin + y * cos, z];
}

function placementError(reference, referenceCentroid, copy, copyCentroid, degrees) {
  const vertexCount = reference.positions.length / 3;
  const step = Math.max(1, Math.floor(vertexCount / SAMPLE_VERTEX_COUNT));
  let worst = 0;
  for (let vertex = 0; vertex < vertexCount; vertex += step) {
    const i = vertex * 3;
    const expected = rotateAboutZ(
      [
        reference.positions[i] - referenceCentroid[0],
        reference.positions[i + 1] - referenceCentroid[1],
        reference.positions[i + 2] - referenceCentroid[2],
      ],
      degrees,
    );
    for (let axis = 0; axis < 3; axis += 1) {
      const actual = copy.positions[i + axis] - copyCentroid[axis];
      worst = Math.max(worst, Math.abs(actual - expected[axis]));
    }
  }
  return worst;
}

/**
 * Works out how each copy of a repeated solid is placed relative to the
 * first copy: a move plus a quarter-turn about the vertical axis.
 * Throws if a copy is not a rigid placement of the first one, because
 * then drawing the first copy in its place would show the wrong shape.
 */
export function findPlacements(copies) {
  const [reference] = copies;
  const referenceCentroid = centroidOf(reference.positions);
  return copies.map((copy, copyIndex) => {
    if (copy.positions.length !== reference.positions.length) {
      throw new Error(`Kopya ${copyIndex} referansla aynı sayıda köşeye sahip değil.`);
    }
    const centroid = centroidOf(copy.positions);
    const candidates = QUARTER_TURNS.map((degrees) => ({
      degrees,
      error: placementError(reference, referenceCentroid, copy, centroid, degrees),
    }));
    const best = candidates.reduce((a, b) => (a.error <= b.error ? a : b));
    if (best.error > MAX_PLACEMENT_ERROR_MM) {
      throw new Error(`Kopya ${copyIndex} referansın döndürülmüş hali değil (hata ${best.error.toFixed(3)} mm).`);
    }
    return { centroid, degrees: best.degrees };
  });
}

/** A turn about the CAD vertical axis, as a scene-space quaternion (about Y). */
export function verticalTurnQuaternion(degrees) {
  const halfAngle = (degrees * Math.PI) / 360;
  return [0, Math.sin(halfAngle), 0, Math.cos(halfAngle)];
}
