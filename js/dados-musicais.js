export const notas = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
];

export const acordes = [
  "C",
  "C#/Db",
  "D",
  "D#/Eb",
  "E",
  "F",
  "F#/Gb",
  "G",
  "G#/Ab",
  "A",
  "A#/Bb",
  "B",
];

export const tiposAcordes = [
  "maj",
  "m",
  "dim",
  "aug",
  "sus2",
  "sus4",
  "7sus4",
  "6",
  "m6",
  "7",
  "maj7",
  "m7",
  "m(maj7)",
  "m7b5",
  "dim7",
  "7b5",
  "7#5",
  "add9",
  "m(add9)",
  "5",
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

  5: [0, 7],
};

// Mantido para compatibilidade com outros módulos.
// A nova geração determina a quinta opcional diretamente.
export const acordesComQuintaOpcional = [
  "maj",
  "m",
  "sus2",
  "sus4",
  "6",
  "m6",
  "7",
  "maj7",
  "m7",
  "m(maj7)",
  "add9",
  "m(add9)",
];

export const afinacoes = [
  {
    id: "gdae",
    nome: "G - D - A - E",
    cordas: [{ nota: "G" }, { nota: "D" }, { nota: "A" }, { nota: "E" }],
  },

  {
    id: "cgda",
    nome: "C - G - D - A",
    cordas: [{ nota: "C" }, { nota: "G" }, { nota: "D" }, { nota: "A" }],
  },

  {
    id: "cgbd",
    nome: "C - G - B - D",
    cordas: [{ nota: "C" }, { nota: "G" }, { nota: "B" }, { nota: "D" }],
  },

  {
    id: "dgbe",
    nome: "D - G - B - E",
    cordas: [{ nota: "D" }, { nota: "G" }, { nota: "B" }, { nota: "E" }],
  },

  {
    id: "dgbd",
    nome: "D - G - B - D",
    cordas: [{ nota: "D" }, { nota: "G" }, { nota: "B" }, { nota: "D" }],
  },

  {
    id: "ggbd",
    nome: "G - G - B - D",
    cordas: [{ nota: "G" }, { nota: "G" }, { nota: "B" }, { nota: "D" }],
  },

  {
    id: "adfb",
    nome: "A - D - F# - B",
    cordas: [{ nota: "A" }, { nota: "D" }, { nota: "F#" }, { nota: "B" }],
  },

  {
    id: "gcea",
    nome: "G - C - E - A",
    cordas: [{ nota: "G" }, { nota: "C" }, { nota: "E" }, { nota: "A" }],
  },

  {
    id: "drop-d",
    nome: "D - A - D - G - B - E (Drop D)",
    cordas: [
      { nota: "D" },
      { nota: "A" },
      { nota: "D" },
      { nota: "G" },
      { nota: "B" },
      { nota: "E" },
    ],
  },

  {
    id: "eadgbe",
    nome: "E - A - D - G - B - E",
    cordas: [
      { nota: "E" },
      { nota: "A" },
      { nota: "D" },
      { nota: "G" },
      { nota: "B" },
      { nota: "E" },
    ],
  },
];
