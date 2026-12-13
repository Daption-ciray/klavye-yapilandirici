// Turns the Keychron Q65 Max factory STEP assembly into the GLB file the
// configurator loads. Usage:
//   node tools/convert-model.mjs <input.stp> <output.glb>
//
// The output is a derivative of Keychron's design files and stays under
// the Keychron Source-Available License: personal, non-commercial use
// only, and it must not be redistributed.
import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshGPUInstancing } from '@gltf-transform/extensions';
import {
  boundsOf,
  centreOf,
  findPlacements,
  mergeMeshes,
  meshToSceneSpace,
  topDownUvs,
  toScenePoint,
  verticalTurnQuaternion,
} from './geometry.mjs';
import { labelKeycaps } from './keycap-layout.mjs';
import { DESK_REFERENCE_PART, INSTANCED_PARTS, KEYCAP_SOURCES, KEYCAPS_PART, MERGED_PARTS } from './part-rules.mjs';
import { Q65_MAX_LEGEND_ROWS } from './q65-layout.mjs';
import { readStepFile } from './step-reader.mjs';

/** Margin around the keycaps in the legend image, so edge keys are not cut. */
const LEGEND_AREA_PADDING_METRES = 0.001;

/** Flattens the STEP part tree into solids that remember their owner's name. */
function collectSolids(stepResult) {
  const solids = [];
  const visit = (node) => {
    for (const meshIndex of node.meshes) {
      const mesh = stepResult.meshes[meshIndex];
      if (!mesh.attributes.normal) {
        throw new Error(`"${mesh.name}" parçasında yüzey normali yok.`);
      }
      solids.push({
        nodeName: node.name,
        sourceName: mesh.name,
        positions: mesh.attributes.position.array,
        normals: mesh.attributes.normal.array,
        indices: mesh.index.array,
      });
    }
    node.children.forEach(visit);
  };
  visit(stepResult.root);
  return solids;
}

function solidsNamed(solids, sourceNames) {
  const wanted = new Set(sourceNames);
  const matches = solids.filter((solid) => wanted.has(solid.sourceName) || wanted.has(solid.nodeName));
  if (matches.length === 0) {
    throw new Error(`STEP dosyasında şu parçalar bulunamadı: ${sourceNames.join(', ')}`);
  }
  return matches;
}

/** The point that becomes (0, 0, 0): centre of the case footprint, at desk height. */
function deskOrigin(solids) {
  const referenceSources = MERGED_PARTS.find((part) => part.output === DESK_REFERENCE_PART).sources;
  const bounds = boundsOf(mergeMeshes(solidsNamed(solids, referenceSources)).positions);
  const centre = centreOf(bounds);
  return [centre[0], centre[1], bounds.min[2]];
}

function buildMergedParts(solids, origin) {
  return MERGED_PARTS.map((part) => ({
    name: part.output,
    mesh: meshToSceneSpace(mergeMeshes(solidsNamed(solids, part.sources)), origin),
  }));
}

/** The rectangle a keycap covers on the desk, in scene space. */
function footprintOf(keycap, origin) {
  const cornerA = toScenePoint(keycap.bounds.min, origin);
  const cornerB = toScenePoint(keycap.bounds.max, origin);
  return {
    minX: Math.min(cornerA[0], cornerB[0]),
    maxX: Math.max(cornerA[0], cornerB[0]),
    minZ: Math.min(cornerA[2], cornerB[2]),
    maxZ: Math.max(cornerA[2], cornerB[2]),
  };
}

function paddedAreaAround(positions) {
  const { min, max } = boundsOf(positions);
  return {
    minX: min[0] - LEGEND_AREA_PADDING_METRES,
    maxX: max[0] + LEGEND_AREA_PADDING_METRES,
    minZ: min[2] - LEGEND_AREA_PADDING_METRES,
    maxZ: max[2] + LEGEND_AREA_PADDING_METRES,
  };
}

/**
 * All keycaps as one mesh, mapped so a single top-down image can print
 * every legend, plus the list of keys that image has to draw.
 */
function buildKeycapsPart(solids, origin) {
  const keycaps = solidsNamed(solids, KEYCAP_SOURCES).map((solid) => {
    const bounds = boundsOf(solid.positions);
    return { ...solid, bounds, centre: centreOf(bounds) };
  });
  const mesh = meshToSceneSpace(mergeMeshes(keycaps), origin);
  const area = paddedAreaAround(mesh.positions);
  const keys = labelKeycaps(keycaps, Q65_MAX_LEGEND_ROWS).map((keycap) => ({
    legend: keycap.legend,
    role: keycap.role,
    ...footprintOf(keycap, origin),
  }));
  return {
    name: KEYCAPS_PART,
    count: keys.length,
    mesh: { ...mesh, uvs: topDownUvs(mesh.positions, area) },
    extras: { legendLayout: { area, keys } },
  };
}

function buildInstancedParts(solids, origin) {
  return INSTANCED_PARTS.map((part) => {
    const copies = solidsNamed(solids, [part.source]);
    const placements = findPlacements(copies);
    const [reference] = copies;
    // The shared geometry is stored around its own centroid; each
    // placement then moves and turns it to where that key sits.
    const mesh = meshToSceneSpace(reference, placements[0].centroid);
    return {
      name: part.output,
      mesh,
      translations: placements.flatMap((placement) => toScenePoint(placement.centroid, origin)),
      rotations: placements.flatMap((placement) => verticalTurnQuaternion(placement.degrees)),
      count: placements.length,
    };
  });
}

function addMeshNode(document, buffer, scene, { name, mesh, extras }) {
  const accessor = (type, array) => document.createAccessor().setType(type).setArray(array).setBuffer(buffer);
  const primitive = document
    .createPrimitive()
    .setAttribute('POSITION', accessor('VEC3', mesh.positions))
    .setAttribute('NORMAL', accessor('VEC3', mesh.normals))
    .setIndices(accessor('SCALAR', new Uint32Array(mesh.indices)));
  if (mesh.uvs) primitive.setAttribute('TEXCOORD_0', accessor('VEC2', mesh.uvs));
  const node = document.createNode(name).setMesh(document.createMesh(name).addPrimitive(primitive));
  if (extras) node.setExtras(extras);
  scene.addChild(node);
  return node;
}

function writeDocument({ mergedParts, keycapsPart, instancedParts }) {
  const document = new Document();
  const buffer = document.createBuffer();
  const scene = document.createScene('keychron-q65-max');
  const instancing = document.createExtension(EXTMeshGPUInstancing).setRequired(true);

  for (const part of [...mergedParts, keycapsPart]) {
    addMeshNode(document, buffer, scene, part);
  }
  for (const part of instancedParts) {
    const placements = instancing
      .createInstancedMesh()
      .setAttribute(
        'TRANSLATION',
        document.createAccessor().setType('VEC3').setArray(new Float32Array(part.translations)).setBuffer(buffer),
      )
      .setAttribute(
        'ROTATION',
        document.createAccessor().setType('VEC4').setArray(new Float32Array(part.rotations)).setBuffer(buffer),
      );
    addMeshNode(document, buffer, scene, part).setExtension('EXT_mesh_gpu_instancing', placements);
  }
  return document;
}

function printReport({ mergedParts, keycapsPart, instancedParts }) {
  const triangles = (mesh) => mesh.indices.length / 3;
  for (const part of mergedParts) console.log(`  ${part.name}: ${triangles(part.mesh)} üçgen`);
  console.log(`  ${keycapsPart.name}: ${keycapsPart.count} tuş, ${triangles(keycapsPart.mesh)} üçgen`);
  for (const part of instancedParts) console.log(`  ${part.name}: ${part.count} kopya × ${triangles(part.mesh)} üçgen`);
}

async function main() {
  const [inputPath, outputPath] = process.argv.slice(2);
  if (!inputPath || !outputPath) {
    console.error('Kullanım: node tools/convert-model.mjs <girdi.stp> <çıktı.glb>');
    process.exit(1);
  }

  console.log(`Okunuyor: ${inputPath}`);
  const solids = collectSolids(await readStepFile(inputPath));
  const origin = deskOrigin(solids);
  const parts = {
    mergedParts: buildMergedParts(solids, origin),
    keycapsPart: buildKeycapsPart(solids, origin),
    instancedParts: buildInstancedParts(solids, origin),
  };
  printReport(parts);

  await mkdir(dirname(outputPath), { recursive: true });
  const io = new NodeIO().registerExtensions([EXTMeshGPUInstancing]);
  await io.write(outputPath, writeDocument(parts));
  console.log(`Yazıldı: ${outputPath}`);
}

await main();
