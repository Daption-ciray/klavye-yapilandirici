import '@fontsource/barlow/400.css';
import '@fontsource/barlow/500.css';
import '@fontsource/barlow-semi-condensed/600.css';
import './styles.css';
import { LAYER_VIEWS } from './catalog/layerViews';
import { createExplodedView } from './scene/explodedView';
import { createKeyboardAppearance } from './scene/keyboardAppearance';
import { loadKeyboardModel } from './scene/keyboardModel';
import { loadLegendFont } from './scene/legendTexture';
import { createStage } from './scene/stage';
import { createConfiguratorStore } from './state/configuratorStore';
import { mountBuildSheet } from './ui/buildSheet';
import { requireElement } from './ui/dom';

const MODEL_URL = '/models/q65-max.glb';

async function startConfigurator(): Promise<void> {
  const status = requireElement('stage-status', HTMLParagraphElement);
  const explodeToggle = requireElement('explode-toggle', HTMLInputElement);
  const store = createConfiguratorStore();

  mountBuildSheet(requireElement('build-sheet', HTMLElement), LAYER_VIEWS, store);
  explodeToggle.addEventListener('change', () => store.setExploded(explodeToggle.checked));

  const stage = createStage(requireElement('stage-canvas', HTMLCanvasElement));
  let model;
  try {
    [model] = await Promise.all([loadKeyboardModel(MODEL_URL), loadLegendFont()]);
  } catch (error) {
    console.error(error);
    status.textContent = 'Model yüklenemedi. "npm run convert-model" ile model dosyasını üret, sonra sayfayı yenile.';
    return;
  }
  status.hidden = true;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const appearance = createKeyboardAppearance(model);
  const explodedView = createExplodedView(model, !prefersReducedMotion);
  stage.add(model.root);
  stage.frame(model.root);
  stage.setDeskHeight(model.deskHeight);

  store.subscribe((state) => {
    appearance.show(state.selection);
    explodedView.setExploded(state.exploded);
    explodeToggle.checked = state.exploded;
  });
  stage.start((elapsedSeconds) => explodedView.update(elapsedSeconds));
}

void startConfigurator();
