/** Pitch classes are 0–11 (C=0); all playable notes are MIDI note numbers. */
export interface Chord {
  root: number;
  type: string;
}
export interface ChordType {
  id: string;
  label: string;
  level: number;
  intervals: number[];
  degrees: string[];
  character: string;
}
function quality(
  id: string,
  label: string,
  level: number,
  intervals: number[],
  degrees: string,
  character: string,
): ChordType {
  return {
    id,
    label,
    level,
    intervals,
    degrees: degrees.split(" "),
    character,
  };
}
export const TYPES: ChordType[] = [
  quality(
    "maj",
    "Major",
    1,
    [0, 4, 7],
    "1 3 5",
    "Clar i estable, amb un centre tonal definit.",
  ),
  quality(
    "m",
    "Menor",
    1,
    [0, 3, 7],
    "1 ♭3 5",
    "Íntim i sobri gràcies a la tercera menor.",
  ),
  quality(
    "maj7",
    "Sèptima major",
    2,
    [0, 4, 7, 11],
    "1 3 5 7",
    "Lluminós, amb la tensió suau de la sèptima major.",
  ),
  quality(
    "7",
    "Sèptima de dominant",
    2,
    [0, 4, 7, 10],
    "1 3 5 ♭7",
    "El tritó entre tercera i sèptima convida a resoldre.",
  ),
  quality(
    "m7",
    "Menor sèptima",
    2,
    [0, 3, 7, 10],
    "1 ♭3 5 ♭7",
    "Càlid i flexible, habitual en els segons graus del jazz.",
  ),
  quality(
    "m7♭5",
    "Semidisminuït",
    2,
    [0, 3, 6, 10],
    "1 ♭3 ♭5 ♭7",
    "Inestable i fosc pel color de la cinquena disminuïda.",
  ),
  quality(
    "dim7",
    "Sèptima disminuïda",
    2,
    [0, 3, 6, 9],
    "1 ♭3 ♭5 ♭♭7",
    "Simètric i inquietant, construït amb terceres menors.",
  ),
  quality(
    "maj9",
    "Novena major",
    3,
    [0, 4, 7, 11, 14],
    "1 3 5 7 9",
    "Ampli i lluminós, amb una novena que obre la tríada major.",
  ),
  quality(
    "9",
    "Novena de dominant",
    3,
    [0, 4, 7, 10, 14],
    "1 3 5 ♭7 9",
    "Viu i expansiu, amb tensió de dominant.",
  ),
  quality(
    "m9",
    "Menor novena",
    3,
    [0, 3, 7, 10, 14],
    "1 ♭3 5 ♭7 9",
    "Suau i contemplatiu, amb una novena sobre el color menor.",
  ),
  quality(
    "add9",
    "Major amb novena afegida",
    3,
    [0, 4, 7, 14],
    "1 3 5 9",
    "Obert i transparent, amb la novena sobre la tríada major.",
  ),
  quality(
    "madd9",
    "Menor amb novena afegida",
    3,
    [0, 3, 7, 14],
    "1 ♭3 5 9",
    "Íntim, amb el fregament melòdic entre novena i tercera menor.",
  ),
  quality(
    "11",
    "Onzena de dominant",
    4,
    [0, 4, 7, 10, 14, 17],
    "1 3 5 ♭7 9 11",
    "Dens, amb tensió entre la tercera major i l’onzena.",
  ),
  quality(
    "maj11",
    "Onzena major",
    4,
    [0, 4, 7, 11, 14, 17],
    "1 3 5 7 9 11",
    "Brillant i tens pel contrast entre tercera i onzena.",
  ),
  quality(
    "m11",
    "Menor onzena",
    4,
    [0, 3, 7, 10, 14, 17],
    "1 ♭3 5 ♭7 9 11",
    "Ample i modal, amb una onzena que reforça el color menor.",
  ),
  quality(
    "13",
    "Tretzena de dominant",
    4,
    [0, 4, 7, 10, 14, 17, 21],
    "1 3 5 ♭7 9 11 13",
    "Ric i vibrant, amb la tretzena sobre la tensió de dominant.",
  ),
  quality(
    "maj13",
    "Tretzena major",
    4,
    [0, 4, 7, 11, 14, 17, 21],
    "1 3 5 7 9 11 13",
    "Radiant i expansiu gràcies a la tretzena major.",
  ),
  quality(
    "m13",
    "Menor tretzena",
    4,
    [0, 3, 7, 10, 14, 17, 21],
    "1 ♭3 5 ♭7 9 11 13",
    "Modal, amb la sisena major del color dòric.",
  ),
  quality(
    "7♭9",
    "Dominant amb novena bemoll",
    4,
    [0, 4, 7, 10, 13],
    "1 3 5 ♭7 ♭9",
    "Intens i tens pel semitò entre fonamental i novena bemoll.",
  ),
  quality(
    "7♯9",
    "Dominant amb novena sostinguda",
    4,
    [0, 4, 7, 10, 15],
    "1 3 5 ♭7 ♯9",
    "Aspriu i expressiu, característic del blues elèctric.",
  ),
  quality(
    "7♯11",
    "Dominant amb onzena sostinguda",
    4,
    [0, 4, 7, 10, 18],
    "1 3 5 ♭7 ♯11",
    "Brillant i suspès, amb el color de la dominant lídia.",
  ),
];
export const ROOTS = [
  "Do",
  "Do♯",
  "Re",
  "Mi♭",
  "Mi",
  "Fa",
  "Fa♯",
  "Sol",
  "La♭",
  "La",
  "Si♭",
  "Si",
];
const symbols = [
  "C",
  "C♯",
  "D",
  "E♭",
  "E",
  "F",
  "F♯",
  "G",
  "A♭",
  "A",
  "B♭",
  "B",
];
const letters = ["Do", "Re", "Mi", "Fa", "Sol", "La", "Si"];
const naturals = [0, 2, 4, 5, 7, 9, 11];
const rootLetters = [0, 0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6];
export const pc = (n: number) => ((n % 12) + 12) % 12;
export const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
export const noteName = (midi: number, withOctave = false) =>
  ROOTS[pc(midi)] + (withOctave ? String(Math.floor(midi / 12) - 1) : "");
export function typeOf(c: Chord): ChordType {
  const type = TYPES.find((t) => t.id === c.type);
  if (!type) throw new RangeError("Tipus d’acord desconegut: " + c.type);
  return type;
}
export const chordName = (c: Chord) =>
  symbols[pc(c.root)] + (c.type === "maj" ? "" : c.type);
export const transpose = (c: Chord, semitones: number): Chord => ({
  root: pc(c.root + semitones),
  type: c.type,
});
export function chordNotes(c: Chord): string[] {
  const { intervals, degrees } = typeOf(c);
  return intervals.map((interval, i) => {
    const degree = Number(degrees[i].replace(/[♯♭]/g, ""));
    const letter = (rootLetters[pc(c.root)] + degree - 1) % 7;
    const accidental = pc(c.root + interval - naturals[letter] + 6) - 6;
    return (
      letters[letter] +
      (accidental < 0 ? "♭" : "♯").repeat(Math.abs(accidental))
    );
  });
}
export interface ValidationOptions {
  inversion?: number;
  flexible?: boolean;
  practical?: boolean;
  rootless?: boolean;
}
function requirements(intervals: number[], options: ValidationOptions) {
  const guideTones = intervals.includes(10) || intervals.includes(11);
  const omitRoot = options.rootless === true && guideTones;
  const practical = options.practical || omitRoot;
  const highest = Math.max(...intervals);
  const permitted = intervals.filter((n) => n !== 0 || !omitRoot);
  const required = permitted.filter((n) => {
    if (n === 7 && (options.flexible || practical) && intervals.length >= 4)
      return false;
    if (practical && n >= 14 && n < highest) return false;
    return true;
  });
  return { permitted, required };
}
export interface VoicingOptions {
  octave?: number;
  inversion?: number;
  style?: "complet" | "pràctic" | "sense fonamental" | "obert";
}
function invert(notes: number[], inversion: number) {
  const index = ((inversion % notes.length) + notes.length) % notes.length;
  const bass = notes[index];
  return notes
    .map((n) => (n < bass ? n + 12 * Math.ceil((bass - n) / 12) : n))
    .sort((a, b) => a - b);
}
export function voicing(c: Chord, options: VoicingOptions = {}): number[] {
  const intervals = typeOf(c).intervals;
  const base = 12 * (1 + (options.octave ?? 3)) + pc(c.root);
  const { required } = requirements(intervals, {
    practical: options.style === "pràctic",
    rootless: options.style === "sense fonamental",
  });
  const notes = invert(
    required.map((n) => n + base),
    options.inversion ?? 0,
  );
  if (options.style === "obert") {
    return notes
      .map((n, i) => (i % 2 === 1 ? n + 12 : n))
      .sort((a, b) => a - b);
  }
  return notes;
}
export function validate(
  c: Chord,
  notes: readonly number[],
  options: ValidationOptions = {},
) {
  const { required, permitted } = requirements(typeOf(c).intervals, options);
  const played = new Set(notes.map(pc));
  const allowed = new Set(permitted.map((n) => pc(n + c.root)));
  const missing = required
    .map((n) => pc(c.root + n))
    .filter((n) => !played.has(n));
  const extra = [...played].filter((n) => !allowed.has(n));
  // Flexible omission alone leaves the conventional inversion numbering intact.
  const inversionTones =
    options.practical || options.rootless ? required : permitted;
  const bass =
    options.inversion === undefined
      ? undefined
      : pc(invert(inversionTones, options.inversion)[0] + c.root);
  const bassOK =
    bass === undefined || (notes.length > 0 && pc(Math.min(...notes)) === bass);
  return {
    correct: !missing.length && !extra.length && bassOK,
    missing,
    extra,
    bassOK,
  };
}
export function identify(notes: readonly number[]): Chord[] {
  if (new Set(notes.map(pc)).size < 3) return [];
  const matches: Chord[] = [];
  for (let root = 0; root < 12; root++) {
    for (const { id } of TYPES) {
      const chord = { root, type: id };
      if (validate(chord, notes).correct) matches.push(chord);
    }
  }
  const bass = pc(Math.min(...notes));
  return matches.sort(
    (a, b) => Number(b.root === bass) - Number(a.root === bass),
  );
}
const chord = (root: number, type: string): Chord => ({ root, type });
export const PROGRESSIONS = [
  {
    name: "Jazz clàssic",
    chords: [chord(2, "m7"), chord(7, "7"), chord(0, "maj7")],
  },
  {
    name: "Jazz modern",
    chords: [chord(2, "m9"), chord(7, "9"), chord(0, "maj9")],
  },
  {
    name: "Neo-soul",
    chords: [
      chord(5, "maj9"),
      chord(4, "m7"),
      chord(2, "m9"),
      chord(0, "maj9"),
    ],
  },
  {
    name: "Pop sofisticat",
    chords: [chord(0, "maj9"), chord(9, "m9"), chord(5, "maj9"), chord(7, "9")],
  },
  {
    name: "Blues de 12 compassos",
    chords: [0, 0, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7].map((root) =>
      chord(root, "7"),
    ),
  },
];
/** Search practical inversions and registers; compare both hands' nearest voices. */
export function voiceLead(from: readonly number[], to: Chord): number[] {
  const canonical = voicing(to, { style: "pràctic" });
  if (!from.length) return canonical;
  const nearest = (a: readonly number[], b: readonly number[]) =>
    a.reduce((sum, n) => sum + Math.min(...b.map((m) => Math.abs(n - m))), 0);
  let best = canonical;
  let cost = Infinity;
  for (let inversion = 0; inversion < canonical.length; inversion++) {
    for (let octave = 0; octave <= 7; octave++) {
      const candidate = voicing(to, { inversion, octave, style: "pràctic" });
      if (candidate[0] < 21 || candidate[candidate.length - 1] > 108) continue;
      const distance = nearest(candidate, from) + nearest(from, candidate);
      if (distance < cost) {
        cost = distance;
        best = candidate;
      }
    }
  }
  return best;
}
