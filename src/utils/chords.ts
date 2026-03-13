export interface ChordDefinition {
  name: string;
  positions: { stringIndex: number; fret: number; finger: number; }[];
}

// Map string index to (G, C, E, A) from top to bottom physically often taught
// 0 = G (Top relative to player looking down, or 4th string)
// 1 = C (3rd string)
// 2 = E (2nd string)
// 3 = A (Bottom, 1st string)

export const CHORDS: ChordDefinition[] = [
  {
    name: 'C',
    positions: [
      { stringIndex: 3, fret: 3, finger: 3 }
    ]
  },
  {
    name: 'G',
    positions: [
      { stringIndex: 1, fret: 2, finger: 1 },
      { stringIndex: 2, fret: 3, finger: 3 },
      { stringIndex: 3, fret: 2, finger: 2 }
    ]
  },
  {
    name: 'A',
    positions: [
      { stringIndex: 0, fret: 2, finger: 2 },
      { stringIndex: 1, fret: 1, finger: 1 }
    ]
  },
  {
    name: 'F',
    positions: [
      { stringIndex: 0, fret: 2, finger: 2 },
      { stringIndex: 2, fret: 1, finger: 1 }
    ]
  }
];
