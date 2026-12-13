// Which solids of the Keychron Q65 Max STEP assembly end up in which
// part of the web model. Names on the right are the factory part names
// found in the STEP file; names on the left are what the app loads.
//
// Parts that are never visible in the configurator (battery, foams,
// springs, hot-swap sockets, screws) are simply not listed.

/** Solids merged into a single mesh per output part. */
export const MERGED_PARTS = [
  { output: 'case_bottom', sources: ['BOT_Q65PRO_US'] },
  { output: 'case_top', sources: ['TOP_Q65P_US'] },
  { output: 'knob', sources: ['XUANNIU_ALL_ASM'] },
  { output: 'feet', sources: ['JIAODIAN_10_1__1_1_1'] },
  { output: 'plate', sources: ['ALUMINIU_PAN_Q65PRO_KNOB_'] },
  { output: 'pcb', sources: ['Q65-PCB_25_5'] },
  {
    output: 'stabilizers',
    sources: [
      'HAIDAOCHUAN-OUT_3_1_2',
      'HAIDAOCHUAN-OUT_3_1_2_1',
      'GXD-XD4_0_9_2_1_2',
      'GXD-XD4_0_9_2_1_2_1',
      '66_M_2__1_1_1',
    ],
  },
];

/**
 * Solids that repeat once per key. We keep one copy of the geometry and
 * a list of placements, so 72 switches cost the file size of one.
 */
export const INSTANCED_PARTS = [
  { output: 'switch_housing_bottom', source: 'MANIFOLD_SOLID_BREP_151_1' },
  { output: 'switch_housing_top', source: 'MANIFOLD_SOLID_BREP_147_1' },
  { output: 'switch_stem', source: 'MANIFOLD_SOLID_BREP_152_1' },
];

/** The app part that holds all keycaps as one mesh. */
export const KEYCAPS_PART = 'keycaps';

/** Every keycap solid, whatever its shape. */
export const KEYCAP_SOURCES = [
  'Z_5_1',
  'R4_5_1',
  'R3_5_1',
  'R2_5_1',
  'CTRL_5_1',
  '625SPACE_5',
  'TAB_5_1',
  'SHIFT_5_1',
  'BACKSPACE_5_1',
  'RETURN_5_1',
  'R1-175_5_1',
  'CAPSLOCK_5_1',
];

/** The case part that defines where the keyboard sits on the desk. */
export const DESK_REFERENCE_PART = 'case_bottom';
