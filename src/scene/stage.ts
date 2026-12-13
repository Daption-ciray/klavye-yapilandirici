import {
  Box3,
  Clock,
  Color,
  DirectionalLight,
  MathUtils,
  Mesh,
  NeutralToneMapping,
  type Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShadowMaterial,
  Sphere,
  Vector3,
  VSMShadowMap,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createFramePipeline } from './framePipeline';
import { createStudioEnvironment } from './studioEnvironment';

// All distances are in metres; the keyboard is about 0.36 m wide.

/** The opening viewpoint: from the front right, looking down at the keys. */
const OPENING_VIEW_DIRECTION = new Vector3(0.28, 0.62, 0.73).normalize();
/** A long lens, as product photographers use, keeps the keyboard's lines parallel. */
const CAMERA_FIELD_OF_VIEW = 24;
/** Breathing room around the keyboard when it is fitted to the view. */
const FRAMING_MARGIN = 1.04;
/** How far the viewer may zoom, relative to the fitted distance. */
const ZOOM_RANGE = { closest: 0.2, farthest: 2 };
/** Stops the camera just above desk level so it never looks from underneath. */
const LOWEST_VIEW_ANGLE = MathUtils.degToRad(86);
/** Where the camera looks: slightly above the desk, rising as the layers part. */
const FOCUS_HEIGHT = { assembled: 0.015, exploded: 0.1 };
const MAX_PIXEL_RATIO = 2;

// The paper sweep the keyboard sits on: one even colour with no horizon.
// The desk surface itself is invisible and only shows the shadows that
// fall on it, so floor and background can never mismatch.
const BACKDROP_COLOR = '#d2d6d9';
const SHADOW_DARKNESS = 0.42;

// Light: a strong key light from the back left gives the keys their
// shape and casts the shadow; the studio reflections fill in the rest.
// Keeping the fill well below the key light is what creates depth.
const SURROUNDINGS_INTENSITY = 0.5;
const KEY_LIGHT = {
  intensity: 2.6,
  position: new Vector3(-0.7, 0.95, -0.35),
  /** Half-width of the square the shadow covers, enough for the exploded view. */
  shadowReach: 0.4,
  /** Larger values blur the shadow's edge, like a bigger softbox would. */
  shadowSoftness: 7,
};

export interface Stage {
  add(object: Object3D): void;
  /** Moves the camera back until this object fills the view, and keeps it fitted on resize. */
  frame(object: Object3D): void;
  /** Places the desk surface at this height. */
  setDeskHeight(height: number): void;
  /** Runs `onFrame` before every drawn frame; it returns the exploded progress (0–1). */
  start(onFrame: (elapsedSeconds: number) => number): void;
}

function createKeyLight(): DirectionalLight {
  const light = new DirectionalLight('#fff6ea', KEY_LIGHT.intensity);
  light.position.copy(KEY_LIGHT.position);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  light.shadow.camera.left = -KEY_LIGHT.shadowReach;
  light.shadow.camera.right = KEY_LIGHT.shadowReach;
  light.shadow.camera.top = KEY_LIGHT.shadowReach;
  light.shadow.camera.bottom = -KEY_LIGHT.shadowReach;
  light.shadow.camera.near = 0.2;
  light.shadow.camera.far = 3;
  light.shadow.radius = KEY_LIGHT.shadowSoftness;
  light.shadow.blurSamples = 16;
  light.shadow.bias = -0.0002;
  return light;
}

function createDesk(): Mesh {
  const desk = new Mesh(new PlaneGeometry(6, 6), new ShadowMaterial({ opacity: SHADOW_DARKNESS }));
  desk.rotation.x = -Math.PI / 2;
  desk.receiveShadow = true;
  return desk;
}

/** Distance at which a sphere of this radius fits inside the camera's narrower dimension. */
function distanceToFit(radius: number, camera: PerspectiveCamera): number {
  const verticalHalfAngle = MathUtils.degToRad(camera.fov / 2);
  const horizontalHalfAngle = Math.atan(Math.tan(verticalHalfAngle) * camera.aspect);
  return (radius * FRAMING_MARGIN) / Math.sin(Math.min(verticalHalfAngle, horizontalHalfAngle));
}

export function createStage(canvas: HTMLCanvasElement): Stage {
  const renderer = new WebGLRenderer({ canvas });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
  // Neutral tone mapping keeps product colours close to their swatches.
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = VSMShadowMap;

  const scene = new Scene();
  scene.background = new Color(BACKDROP_COLOR);
  scene.environment = createStudioEnvironment(renderer);
  scene.environmentIntensity = SURROUNDINGS_INTENSITY;
  scene.add(createKeyLight());
  const desk = createDesk();
  scene.add(desk);

  const camera = new PerspectiveCamera(CAMERA_FIELD_OF_VIEW, 1, 0.05, 12);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.maxPolarAngle = LOWEST_VIEW_ANGLE;
  controls.target.set(0, FOCUS_HEIGHT.assembled, 0);
  camera.position.copy(controls.target).add(OPENING_VIEW_DIRECTION);

  const pipeline = createFramePipeline(renderer, scene, camera);
  let framedRadius: number | null = null;

  /** Keeps the viewing direction, changes only how far away the camera is. */
  const fitCameraToFramedObject = (): void => {
    if (framedRadius === null) return;
    const distance = distanceToFit(framedRadius, camera);
    const viewDirection = camera.position.clone().sub(controls.target).normalize();
    camera.position.copy(controls.target).addScaledVector(viewDirection, distance);
    controls.minDistance = distance * ZOOM_RANGE.closest;
    controls.maxDistance = distance * ZOOM_RANGE.farthest;
  };

  const fitToContainer = (): void => {
    const { clientWidth, clientHeight } = canvas.parentElement ?? canvas;
    if (clientWidth === 0 || clientHeight === 0) return;
    renderer.setSize(clientWidth, clientHeight, false);
    pipeline.setSize(clientWidth, clientHeight);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    fitCameraToFramedObject();
  };
  new ResizeObserver(fitToContainer).observe(canvas.parentElement ?? canvas);
  fitToContainer();

  return {
    add: (object) => scene.add(object),

    frame(object) {
      framedRadius = new Box3().setFromObject(object).getBoundingSphere(new Sphere()).radius;
      fitCameraToFramedObject();
    },

    setDeskHeight(height) {
      desk.position.y = height;
    },

    start(onFrame) {
      const clock = new Clock();
      renderer.setAnimationLoop(() => {
        const explodedProgress = onFrame(clock.getDelta());
        controls.target.y = MathUtils.lerp(FOCUS_HEIGHT.assembled, FOCUS_HEIGHT.exploded, explodedProgress);
        controls.update();
        pipeline.render();
      });
    },
  };
}
