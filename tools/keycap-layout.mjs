// Matches the keycap solids of a STEP file to a table of legends.
// The STEP file knows where each key is but not what it is; the legend
// table knows the reading order. Sorting the solids into that same
// order pairs them up. Positions are in CAD space (mm, Y towards the back).

/** Keys of one row differ by a few mm (arrow clusters sit lower); rows are ~19 mm apart. */
const SMALLEST_GAP_BETWEEN_ROWS_MM = 9;

const BACK_TO_FRONT = (a, b) => b.centre[1] - a.centre[1];
const LEFT_TO_RIGHT = (a, b) => a.centre[0] - b.centre[0];

function groupIntoRows(keycaps) {
  const rows = [];
  let previous = null;
  for (const keycap of [...keycaps].sort(BACK_TO_FRONT)) {
    const startsNewRow = !previous || previous.centre[1] - keycap.centre[1] > SMALLEST_GAP_BETWEEN_ROWS_MM;
    if (startsNewRow) rows.push([]);
    rows[rows.length - 1].push(keycap);
    previous = keycap;
  }
  return rows.map((row) => row.sort(LEFT_TO_RIGHT));
}

/**
 * Returns the keycaps with `legend` and `role` attached.
 * Throws when the model and the table disagree, because a silent
 * mismatch would print the wrong letter on every key after it.
 */
export function labelKeycaps(keycaps, legendRows) {
  const rows = groupIntoRows(keycaps);
  if (rows.length !== legendRows.length) {
    throw new Error(`Modelde ${rows.length} tuş sırası var, harf tablosunda ${legendRows.length}.`);
  }
  return rows.flatMap((row, rowIndex) => {
    const legends = legendRows[rowIndex];
    if (row.length !== legends.length) {
      throw new Error(`${rowIndex + 1}. sırada modelde ${row.length} tuş var, harf tablosunda ${legends.length}.`);
    }
    return row.map((keycap, keyIndex) => ({ ...keycap, ...legends[keyIndex] }));
  });
}
