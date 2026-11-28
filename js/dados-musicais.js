export const notas = [
  "C", "C#", "D", "D#", "E", "F",
  "F#", "G", "G#", "A", "A#", "B"
];

export const acordes = [
  "C", "C#/Db", "D", "D#/Eb",
  "E", "F", "F#/Gb", "G",
  "G#/Ab", "A", "A#/Bb", "B"
];

export const tiposAcordes = [
  "maj", "m", "dim", "aug",
  "sus2", "sus4", "7sus4",
  "6", "m6", "7", "maj7", "m7",
  "m(maj7)", "m7b5", "dim7",
  "7b5", "7#5", "add9", "m(add9)", "5"
];

export const intervalosAcordes = {
  maj: [0, 4, 7],
  m: [0, 3, 7],
  dim: [0, 3, 6],
  aug: [0, 4, 8],

  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  "7sus4": [0, 5, 7, 10],

  6: [0, 4, 7, 9],
  m6: [0, 3, 7, 9],

  7: [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  "m(maj7)": [0, 3, 7, 11],

  m7b5: [0, 3, 6, 10],
  dim7: [0, 3, 6, 9],

  "7b5": [0, 4, 6, 10],
  "7#5": [0, 4, 8, 10],

  add9: [0, 2, 4, 7],
  "m(add9)": [0, 2, 3, 7],

  5: [0, 7]
};

// Quinta que pode ser omitida sem perder
// a identidade básica desses acordes.

export const acordesComQuintaOpcional = [
  "6",
  "m6",
  "7",
  "maj7",
  "m7",
  "m(maj7)"
];

// Afinações.
// As cordas são cadastradas da mais grave para a mais aguda.
// MIDI representa a altura real de cada corda.

export const afinacoes = [
  {
    id: "gdae",
    nome: "G - D - A - E",
    cordas: [
      { nota: "G", midi: 55 },
      { nota: "D", midi: 62 },
      { nota: "A", midi: 69 },
      { nota: "E", midi: 76 }
    ]
  },

  {
    id: "cgda",
    nome: "C - G - D - A",
    cordas: [
      { nota: "C", midi: 48 },
      { nota: "G", midi: 55 },
      { nota: "D", midi: 62 },
      { nota: "A", midi: 69 }
    ]
  },

  {
    id: "cgbd",
    nome: "C - G - B - D",
    cordas: [
      { nota: "C", midi: 48 },
      { nota: "G", midi: 55 },
      { nota: "B", midi: 59 },
      { nota: "D", midi: 62 }
    ]
  },

  {
    id: "dgbe",
    nome: "D - G - B - E",
    cordas: [
      { nota: "D", midi: 50 },
      { nota: "G", midi: 55 },
      { nota: "B", midi: 59 },
      { nota: "E", midi: 64 }
    ]
  },

  {
    id: "dgbd",
    nome: "D - G - B - D",
    cordas: [
      { nota: "D", midi: 62 },
      { nota: "G", midi: 67 },
      { nota: "B", midi: 71 },
      { nota: "D", midi: 74 }
    ]
  },

  {
    id: "ggbd",
    nome: "G - G - B - D",
    cordas: [
      { nota: "G", midi: 67 },
      { nota: "G", midi: 67 },
      { nota: "B", midi: 71 },
      { nota: "D", midi: 74 }
    ]
  },

  {
    id: "adfb",
    nome: "A - D - F# - B",
    cordas: [
      { nota: "A", midi: 69 },
      { nota: "D", midi: 62 },
      { nota: "F#", midi: 66 },
      { nota: "B", midi: 71 }
    ]
  },

  {
    id: "gcea",
    nome: "G - C - E - A",
    cordas: [
      { nota: "G", midi: 67 },
      { nota: "C", midi: 60 },
      { nota: "E", midi: 64 },
      { nota: "A", midi: 69 }
    ]
  },

  {
    id: "drop-d",
    nome: "D - A - D - G - B - E (Drop D)",
    cordas: [
      { nota: "D", midi: 38 },
      { nota: "A", midi: 45 },
      { nota: "D", midi: 50 },
      { nota: "G", midi: 55 },
      { nota: "B", midi: 59 },
      { nota: "E", midi: 64 }
    ]
  },

  {
    id: "eadgbe",
    nome: "E - A - D - G - B - E",
    cordas: [
      { nota: "E", midi: 40 },
      { nota: "A", midi: 45 },
      { nota: "D", midi: 50 },
      { nota: "G", midi: 55 },
      { nota: "B", midi: 59 },
      { nota: "E", midi: 64 }
    ]
  }
];