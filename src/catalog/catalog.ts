import {
  anodisedAluminium,
  brushedBrass,
  clearPlastic,
  glossyPlastic,
  mattePlastic,
  paintedAluminium,
} from './finishes';
import type { CaseOption, KeycapSet, LayerId, PlateOption, Selection, SwitchOption } from './types';

// The whole product range lives here as data. Adding a product means
// adding one entry; no other file needs to change.
//
// Switch and keycap names are real products from the Rationalkeys shop.
// Their colours are approximations chosen by eye, not measured values.

const SHOP = 'https://rationalkeys.com.tr';

export const keycapSets: KeycapSet[] = [
  {
    id: 'visneli-yogurt',
    name: 'RK Vişneli Yoğurt',
    detail: 'Krem zemin, vişne vurgular',
    colors: {
      alpha: { cap: '#efe9dc', legend: '#8f2d3a' },
      mod: { cap: '#dfbfc4', legend: '#7c2531' },
      accent: { cap: '#a8323e', legend: '#f3e6dc' },
    },
  },
  {
    id: 'metropolis-r2',
    name: 'GMK Metropolis R2',
    detail: 'Koyu gri, sarı vurgular',
    productUrl: `${SHOP}/gmk-cyl-metropolis-r2-tus-takimi-mekanik-klavye-keycap`,
    colors: {
      alpha: { cap: '#3c4750', legend: '#d9dde0' },
      mod: { cap: '#2a3239', legend: '#e2b33c' },
      accent: { cap: '#e2b33c', legend: '#2a3239' },
    },
  },
  {
    id: 'glacier',
    name: 'Glacier',
    detail: 'Buz beyazı, açık mavi',
    colors: {
      alpha: { cap: '#e4edf2', legend: '#3f6f8f' },
      mod: { cap: '#b3cfdf', legend: '#2f5c7a' },
      accent: { cap: '#5e9cc2', legend: '#f2f7fa' },
    },
  },
  {
    id: 'abyss',
    name: 'Abyss',
    detail: 'Gece mavisi, parlak mavi vurgu',
    colors: {
      alpha: { cap: '#1f2a44', legend: '#8fb4e8' },
      mod: { cap: '#141c30', legend: '#5f8fd6' },
      accent: { cap: '#3f7fd1', legend: '#0f1626' },
    },
  },
];

export const switches: SwitchOption[] = [
  {
    id: 'oil-king',
    name: 'Gateron Oil King',
    detail: 'Linear, pürüzsüz ve tok',
    productUrl: `${SHOP}/gateron-oil-king-linear-mekanik-klavye-switch`,
    housingTop: mattePlastic('#1b1b1d'),
    housingBottom: mattePlastic('#1b1b1d'),
    stem: glossyPlastic('#101012'),
  },
  {
    id: 'mx-brown',
    name: 'Cherry MX Brown',
    detail: 'Tactile, hafif tümsek',
    productUrl: `${SHOP}/cherry-mx1a-brown-mekanik-klavye-switch-tactile`,
    housingTop: mattePlastic('#222224'),
    housingBottom: mattePlastic('#222224'),
    stem: glossyPlastic('#7a4a2a'),
  },
  {
    id: 'melodic',
    name: 'Gateron Melodic',
    detail: 'Clicky, belirgin çıt sesi',
    productUrl: `${SHOP}/gateron-melodic-clicky-mekanik-klavye-switch`,
    housingTop: clearPlastic('#e8e4da', 0.6),
    housingBottom: mattePlastic('#efece5'),
    stem: glossyPlastic('#d8a520'),
  },
  {
    id: 'hyacinth-v2u',
    name: 'HMX Hyacinth v2u',
    detail: 'Linear, hafif ve canlı',
    housingTop: clearPlastic('#c9b8e6', 0.7),
    housingBottom: mattePlastic('#efeaf7'),
    stem: glossyPlastic('#7b56c2'),
  },
];

export const plates: PlateOption[] = [
  {
    id: 'aluminium',
    name: 'Alüminyum',
    detail: 'Sert his, net ses',
    finish: anodisedAluminium('#a9adb2'),
  },
  {
    id: 'brass',
    name: 'Pirinç',
    detail: 'Ağır, tok ve dolgun ses',
    finish: brushedBrass('#b08d3f'),
  },
  {
    id: 'polycarbonate',
    name: 'Polikarbonat',
    detail: 'Esnek his, yumuşak ses',
    finish: clearPlastic('#dfe6ea', 0.5),
  },
  {
    id: 'fr4',
    name: 'FR4',
    detail: 'Dengeli his, hafif esneme',
    finish: mattePlastic('#2c3a2e'),
  },
];

export const cases: CaseOption[] = [
  {
    id: 'carbon-black',
    name: 'Karbon siyah',
    detail: 'Eloksallı alüminyum',
    finish: anodisedAluminium('#2a2b2f'),
  },
  {
    id: 'silver-grey',
    name: 'Gümüş gri',
    detail: 'Eloksallı alüminyum',
    finish: anodisedAluminium('#b4b8bd'),
  },
  {
    id: 'navy',
    name: 'Lacivert',
    detail: 'Eloksallı alüminyum',
    finish: anodisedAluminium('#27375e'),
  },
  {
    id: 'shell-white',
    name: 'Kabuk beyaz',
    detail: 'Boyalı alüminyum',
    finish: paintedAluminium('#e9e6df'),
  },
];

/** The options the user currently has selected, one per layer. */
export interface SelectedOptions {
  keycaps: KeycapSet;
  switches: SwitchOption;
  plate: PlateOption;
  case: CaseOption;
}

function optionById<Option extends { id: string }>(options: Option[], id: string, layerId: LayerId): Option {
  const option = options.find((candidate) => candidate.id === id);
  if (!option) throw new Error(`"${layerId}" katmanında "${id}" adlı bir seçenek yok.`);
  return option;
}

export function resolveSelection(selection: Selection): SelectedOptions {
  return {
    keycaps: optionById(keycapSets, selection.keycaps, 'keycaps'),
    switches: optionById(switches, selection.switches, 'switches'),
    plate: optionById(plates, selection.plate, 'plate'),
    case: optionById(cases, selection.case, 'case'),
  };
}

/** What the builder sees first: the first option of every layer. */
export function defaultSelection(): Selection {
  const firstId = (options: { id: string }[], layerId: LayerId): string => {
    const [first] = options;
    if (!first) throw new Error(`"${layerId}" katmanında hiç seçenek yok.`);
    return first.id;
  };
  return {
    keycaps: firstId(keycapSets, 'keycaps'),
    switches: firstId(switches, 'switches'),
    plate: firstId(plates, 'plate'),
    case: firstId(cases, 'case'),
  };
}
