import type { LayerView, OptionView } from '../catalog/layerViews';
import type { ConfiguratorState, ConfiguratorStore } from '../state/configuratorStore';
import { element } from './dom';
import { createSwatch } from './swatch';

// The parts list: one section per layer, in the order the layers are
// stacked on the keyboard. The DOM is built once and then only updated,
// so keyboard focus survives every selection.

interface LayerSection {
  layer: LayerView;
  header: HTMLButtonElement;
  chosenName: HTMLSpanElement;
  chosenSwatchSlot: HTMLSpanElement;
  optionList: HTMLDivElement;
  inputs: Map<string, HTMLInputElement>;
}

function createProductLink(option: OptionView): HTMLAnchorElement {
  return element('a', {
    className: 'option__link',
    text: 'Ürün sayfası',
    attributes: {
      href: option.productUrl ?? '',
      target: '_blank',
      rel: 'noopener',
      'aria-label': `${option.name} ürün sayfası`,
    },
  });
}

function createOptionRow(layer: LayerView, option: OptionView, store: ConfiguratorStore): {
  row: HTMLDivElement;
  input: HTMLInputElement;
} {
  const input = element('input', {
    className: 'option__input',
    attributes: { type: 'radio', name: `layer-${layer.id}`, value: option.id },
  });
  input.addEventListener('change', () => store.chooseOption(layer.id, option.id));

  const text = element('span', { className: 'option__text' }, [
    element('span', { className: 'option__name', text: option.name }),
    element('span', { className: 'option__detail', text: option.detail }),
  ]);
  const choice = element('label', { className: 'option__choice' }, [input, createSwatch(option.swatch), text]);
  const row = element('div', { className: 'option' }, option.productUrl ? [choice, createProductLink(option)] : [choice]);
  return { row, input };
}

function createLayerSection(layer: LayerView, store: ConfiguratorStore): { node: HTMLElement; section: LayerSection } {
  const listId = `options-${layer.id}`;
  const chosenName = element('span', { className: 'layer__chosen-name' });
  const chosenSwatchSlot = element('span', { className: 'layer__chosen-swatch' });
  const header = element(
    'button',
    { className: 'layer__header', attributes: { type: 'button', 'aria-controls': listId } },
    [element('span', { className: 'layer__label', text: layer.label }), chosenName, chosenSwatchSlot],
  );
  header.addEventListener('click', () => store.openLayer(layer.id));

  const inputs = new Map<string, HTMLInputElement>();
  const rows = layer.options.map((option) => {
    const { row, input } = createOptionRow(layer, option, store);
    inputs.set(option.id, input);
    return row;
  });
  const optionList = element(
    'div',
    { className: 'layer__options', attributes: { id: listId, role: 'radiogroup', 'aria-label': layer.label } },
    rows,
  );

  const node = element('section', { className: 'layer' }, [
    element('h2', { className: 'layer__heading' }, [header]),
    optionList,
  ]);
  return { node, section: { layer, header, chosenName, chosenSwatchSlot, optionList, inputs } };
}

function syncSection(section: LayerSection, state: ConfiguratorState): void {
  const isOpen = state.openLayer === section.layer.id;
  const chosenId = state.selection[section.layer.id];
  const chosen = section.layer.options.find((option) => option.id === chosenId);
  if (!chosen) throw new Error(`"${section.layer.label}" katmanında "${chosenId}" seçeneği yok.`);

  section.header.setAttribute('aria-expanded', String(isOpen));
  section.optionList.hidden = !isOpen;
  section.chosenName.textContent = chosen.name;
  section.chosenSwatchSlot.replaceChildren(createSwatch(chosen.swatch));
  for (const [optionId, input] of section.inputs) input.checked = optionId === chosenId;
}

export function mountBuildSheet(container: HTMLElement, layers: LayerView[], store: ConfiguratorStore): void {
  const sections = layers.map((layer) => createLayerSection(layer, store));

  container.replaceChildren(
    element('header', { className: 'build-sheet__header' }, [
      element('h1', { className: 'build-sheet__title', text: 'Keychron Q65 Max' }),
      element('p', {
        className: 'build-sheet__subtitle',
        text: '65% düzen, alüminyum kasa. Bir katman seç, parçasını değiştir.',
      }),
    ]),
    element('div', { className: 'build-sheet__layers' }, sections.map(({ node }) => node)),
    element('p', {
      className: 'build-sheet__note',
      text: 'Model Keychron\'un yayınladığı fabrika dosyalarından üretildi. Parça renkleri temsilidir.',
    }),
  );

  store.subscribe((state) => sections.forEach(({ section }) => syncSection(section, state)));
}
