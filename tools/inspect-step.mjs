// Prints the part tree of a STEP file so we can decide which parts
// belong to which configurator layer. Usage:
//   node tools/inspect-step.mjs <file.stp> [maxDepth]
import { boundingBox, readStepFile, triangleCount } from './step-reader.mjs';

const [stepPath, maxDepthArg] = process.argv.slice(2);
if (!stepPath) {
  console.error('Kullanım: node tools/inspect-step.mjs <dosya.stp> [derinlik]');
  process.exit(1);
}
const maxDepth = Number(maxDepthArg ?? 3);

const formatVector = (vector) => vector.map((value) => value.toFixed(1)).join(', ');

function subtreeTriangles(node, meshes) {
  const own = node.meshes.reduce((sum, index) => sum + triangleCount(meshes[index]), 0);
  return node.children.reduce((sum, child) => sum + subtreeTriangles(child, meshes), own);
}

function subtreeMeshCount(node) {
  return node.children.reduce((sum, child) => sum + subtreeMeshCount(child), node.meshes.length);
}

function printNode(node, meshes, depth) {
  const indent = '  '.repeat(depth);
  const triangles = subtreeTriangles(node, meshes);
  console.log(
    `${indent}${node.name || '(adsız)'}  [mesh: ${subtreeMeshCount(node)}, üçgen: ${triangles}, alt: ${node.children.length}]`,
  );
  if (depth >= maxDepth) return;
  for (const meshIndex of node.meshes) {
    const mesh = meshes[meshIndex];
    const box = boundingBox(mesh);
    const color = mesh.color ? mesh.color.map((c) => c.toFixed(2)).join('/') : '-';
    console.log(
      `${indent}  · ${mesh.name || '(adsız)'}  üçgen ${triangleCount(mesh)}  renk ${color}  [${formatVector(box.min)}] → [${formatVector(box.max)}]`,
    );
  }
  for (const child of node.children) printNode(child, meshes, depth + 1);
}

const startedAt = Date.now();
const result = await readStepFile(stepPath);
console.log(`Okuma süresi: ${((Date.now() - startedAt) / 1000).toFixed(1)} sn, toplam mesh: ${result.meshes.length}`);
printNode(result.root, result.meshes, 0);
