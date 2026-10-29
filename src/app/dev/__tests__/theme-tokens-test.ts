import {
  PUZZLE_EDGE_TOTAL,
  PUZZLE_EDGE_VALID_COUNT,
  PUZZLE_EDGES_ALL,
} from '../theme-tokens';
import { validateMosaicPuzzleEdges } from '@/components/mosaic';

/**
 * Independent oracle for the combination grid on /dev/theme-tokens: it
 * re-derives the four-side maps and the rotation / flip orbits with its own
 * copy of the symmetry table, so a change to either side has to be made in
 * both places to pass.
 */
const KINDS = ['flat', 'knob', 'socket'] as const;
const SIDES = ['top', 'right', 'bottom', 'left'] as const;
const RANK = { flat: '0', knob: '1', socket: '2' } as const;

/** The eight rotations / flips of a square, as `perm[i]` = source of side i. */
const SYMMETRIES = [
  [0, 1, 2, 3], // identity
  [3, 0, 1, 2], // rotate 90° CW
  [2, 3, 0, 1], // rotate 180°
  [1, 2, 3, 0], // rotate 270° CW
  [0, 3, 2, 1], // mirror left / right
  [2, 1, 0, 3], // mirror top / bottom
  [3, 2, 1, 0], // mirror across the top-left diagonal
  [1, 0, 3, 2], // mirror across the top-right diagonal
];

type EdgeMap = Record<(typeof SIDES)[number], (typeof KINDS)[number]>;

/** Canonical orbit id: smallest kind-rank string over all symmetries. */
const shapeKey = (edges: EdgeMap) => {
  const kinds = SIDES.map((side) => edges[side]);
  return SYMMETRIES.map((perm) =>
    perm.map((index) => RANK[kinds[index]]).join(''),
  )
    .sort()[0];
};

describe('puzzle combination grid', () => {
  /** Every four-side map, walked in `flat → knob → socket` order. */
  const allMaps = (): EdgeMap[] =>
    KINDS.flatMap((top) =>
      KINDS.flatMap((right) =>
        KINDS.flatMap((bottom) =>
          KINDS.map((left) => ({ top, right, bottom, left })),
        ),
      ),
    );

  it('keeps one representative per rotation / flip orbit', () => {
    const valid = allMaps().filter(
      (edges) => validateMosaicPuzzleEdges(edges).length === 0,
    );

    // 81 possible maps, 30 of them rule-valid, 8 distinct shapes.
    expect(PUZZLE_EDGE_TOTAL).toBe(81);
    expect(PUZZLE_EDGE_VALID_COUNT).toBe(30);
    expect(valid.length).toBe(PUZZLE_EDGE_VALID_COUNT);
    expect(PUZZLE_EDGES_ALL).toHaveLength(8);

    // The representatives cover every valid map's orbit, exactly once each.
    const representativeKeys = new Set(PUZZLE_EDGES_ALL.map(shapeKey));
    expect(representativeKeys.size).toBe(PUZZLE_EDGES_ALL.length);
    for (const map of valid) expect(representativeKeys.has(shapeKey(map))).toBe(true);

    // Each displayed card is itself rule-valid.
    for (const representative of PUZZLE_EDGES_ALL) {
      expect(validateMosaicPuzzleEdges(representative)).toEqual([]);
    }
  });
});
