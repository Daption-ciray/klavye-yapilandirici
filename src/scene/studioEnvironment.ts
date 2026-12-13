import {
  BackSide,
  BoxGeometry,
  Color,
  Mesh,
  MeshBasicMaterial,
  PMREMGenerator,
  Scene,
  type Texture,
  type WebGLRenderer,
} from 'three';

// A product-photography studio, built only to be reflected: a dim room
// with a few large softboxes. Metal and glossy plastic look real when
// they have bright, soft-edged shapes like these to mirror.

/** Brightness of the room's walls and of each lamp, where 1 is paper white. */
const ROOM_BRIGHTNESS = 0.22;
const ROOM_SIZE = 12;

interface Softbox {
  position: [x: number, y: number, z: number];
  size: [width: number, height: number, depth: number];
  brightness: number;
}

const SOFTBOXES: Softbox[] = [
  // Large overhead light: the broad, even highlight on the key tops.
  { position: [0, 5.2, 0.5], size: [7, 0.2, 5], brightness: 7 },
  // Long strip behind: the bright line along the case's back edges.
  { position: [0, 2.6, -5.6], size: [9, 1.4, 0.2], brightness: 5 },
  // Fill from the left, so shadowed sides keep their colour.
  { position: [-5.6, 2.2, 1], size: [0.2, 3.5, 4], brightness: 2.4 },
  // A weaker kick from the right front for a second, smaller highlight.
  { position: [5.6, 1.8, 2.5], size: [0.2, 2, 2.5], brightness: 1.4 },
];

const glowing = (brightness: number): MeshBasicMaterial =>
  new MeshBasicMaterial({ color: new Color().setScalar(brightness) });

function buildStudio(): Scene {
  const studio = new Scene();
  const room = new Mesh(
    new BoxGeometry(ROOM_SIZE, ROOM_SIZE, ROOM_SIZE),
    new MeshBasicMaterial({ color: new Color().setScalar(ROOM_BRIGHTNESS), side: BackSide }),
  );
  studio.add(room);
  for (const softbox of SOFTBOXES) {
    const lamp = new Mesh(new BoxGeometry(...softbox.size), glowing(softbox.brightness));
    lamp.position.set(...softbox.position);
    studio.add(lamp);
  }
  return studio;
}

/** Renders the studio into a reflection map the scene's materials can use. */
export function createStudioEnvironment(renderer: WebGLRenderer): Texture {
  const generator = new PMREMGenerator(renderer);
  const slightBlur = 0.02;
  const environment = generator.fromScene(buildStudio(), slightBlur).texture;
  generator.dispose();
  return environment;
}
