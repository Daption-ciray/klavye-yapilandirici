import { MathUtils } from 'three';
import { PART_NAMES, type KeyboardModel, type PartName } from './keyboardModel';

// How far each part rises when the layers are pulled apart, in metres.
// Parts that travel together share a height. The order matches how a
// keyboard is physically stacked, from the desk upwards.
const LIFT_HEIGHTS: Record<PartName, number> = {
  case_bottom: 0,
  feet: 0,
  pcb: 0.022,
  plate: 0.05,
  stabilizers: 0.05,
  case_top: 0.082,
  knob: 0.082,
  switch_housing_bottom: 0.118,
  switch_housing_top: 0.118,
  switch_stem: 0.118,
  keycaps: 0.158,
};

/** Higher is snappier. At 6 the motion settles in roughly half a second. */
const EASING_RATE = 6;

export interface ExplodedView {
  setExploded(exploded: boolean): void;
  /** Advances the animation; returns 0 when assembled, 1 when fully apart. */
  update(elapsedSeconds: number): number;
}

/**
 * @param animate Pass false to jump straight to the end state, for
 *   people who have asked their system to reduce motion.
 */
export function createExplodedView(model: KeyboardModel, animate: boolean): ExplodedView {
  const restingHeights = Object.fromEntries(
    PART_NAMES.map((name) => [name, model.parts[name].object.position.y]),
  ) as Record<PartName, number>;
  let target = 0;
  let progress = 0;

  return {
    setExploded(exploded) {
      target = exploded ? 1 : 0;
    },

    update(elapsedSeconds) {
      progress = animate ? MathUtils.damp(progress, target, EASING_RATE, elapsedSeconds) : target;
      for (const name of PART_NAMES) {
        model.parts[name].object.position.y = restingHeights[name] + LIFT_HEIGHTS[name] * progress;
      }
      return progress;
    },
  };
}
