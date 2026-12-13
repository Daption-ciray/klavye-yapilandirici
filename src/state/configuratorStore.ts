import { defaultSelection } from '../catalog/catalog';
import { layerView } from '../catalog/layerViews';
import type { LayerId, Selection } from '../catalog/types';

/** Everything the screen shows is derived from this one object. */
export interface ConfiguratorState {
  selection: Selection;
  /** The layer whose options are open in the parts list. */
  openLayer: LayerId;
  /** Whether the layers are pulled apart. */
  exploded: boolean;
}

type Listener = (state: ConfiguratorState) => void;

export interface ConfiguratorStore {
  getState(): ConfiguratorState;
  /** Calls the listener now and again after every change. */
  subscribe(listener: Listener): void;
  chooseOption(layerId: LayerId, optionId: string): void;
  openLayer(layerId: LayerId): void;
  setExploded(exploded: boolean): void;
}

export function createConfiguratorStore(): ConfiguratorStore {
  let state: ConfiguratorState = {
    selection: defaultSelection(),
    openLayer: 'keycaps',
    exploded: false,
  };
  const listeners: Listener[] = [];

  const setState = (next: ConfiguratorState): void => {
    state = next;
    listeners.forEach((listener) => listener(state));
  };

  return {
    getState: () => state,

    subscribe(listener) {
      listeners.push(listener);
      listener(state);
    },

    chooseOption(layerId, optionId) {
      setState({ ...state, selection: { ...state.selection, [layerId]: optionId } });
    },

    openLayer(layerId) {
      // A layer buried inside the keyboard can only be judged once the
      // parts above it are lifted away.
      const exploded = state.exploded || layerView(layerId).hiddenWhenAssembled;
      setState({ ...state, openLayer: layerId, exploded });
    },

    setExploded(exploded) {
      setState({ ...state, exploded });
    },
  };
}
