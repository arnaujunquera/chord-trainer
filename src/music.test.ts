import { describe, expect, it } from "vitest";
import {
  TYPES,
  ROOTS,
  PROGRESSIONS,
  chordName,
  chordNotes,
  frequency,
  identify,
  noteName,
  pc,
  transpose,
  typeOf,
  validate,
  voiceLead,
  voicing,
} from "./music";

const formulas: Record<string, number[]> = {
  maj: [0, 4, 7],
  m: [0, 3, 7],
  maj7: [0, 4, 7, 11],
  "7": [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  "m7♭5": [0, 3, 6, 10],
  dim7: [0, 3, 6, 9],
  maj9: [0, 4, 7, 11, 14],
  "9": [0, 4, 7, 10, 14],
  m9: [0, 3, 7, 10, 14],
  add9: [0, 4, 7, 14],
  madd9: [0, 3, 7, 14],
  "11": [0, 4, 7, 10, 14, 17],
  maj11: [0, 4, 7, 11, 14, 17],
  m11: [0, 3, 7, 10, 14, 17],
  "13": [0, 4, 7, 10, 14, 17, 21],
  maj13: [0, 4, 7, 11, 14, 17, 21],
  m13: [0, 3, 7, 10, 14, 17, 21],
  "7♭9": [0, 4, 7, 10, 13],
  "7♯9": [0, 4, 7, 10, 15],
  "7♯11": [0, 4, 7, 10, 18],
};
describe("construcció i transposició", () => {
  it("inclou totes les qualitats especificades", () =>
    expect(TYPES.map((t) => t.id).sort()).toEqual(
      Object.keys(formulas).sort(),
    ));
  it.each(Object.keys(formulas))(
    "construeix %s i totes les inversions en les 12 fonamentals",
    (type) => {
      for (let root = 0; root < 12; root++) {
        const chord = transpose({ root: 0, type }, root);
        const theory = formulas[type];
        const notes = theory.map((n) => 60 + root + n);
        expect(voicing(chord, { octave: 4 })).toEqual(notes);
        expect(typeOf(chord).degrees.length).toBe(theory.length);
        expect(
          validate(chord, [...notes.map((n) => n - 24), notes[0] + 12]).correct,
        ).toBe(true);
        for (let i = 0; i < notes.length; i++) {
          const inversion = voicing(chord, { inversion: i });
          expect(pc(inversion[0])).toBe(pc(notes[i]));
          expect(validate(chord, inversion, { inversion: i }).correct).toBe(
            true,
          );
        }
      }
    },
  );
  it("conserva les novenes per damunt de l’octava amb la fórmula completa", () => {
    expect(voicing({ root: 0, type: "maj9" }, { octave: 4 })).toEqual([
      60, 64, 67, 71, 74,
    ]);
    expect(typeOf({ root: 0, type: "maj9" }).degrees.at(-1)).toBe("9");
  });
  it("transposa en sentit descendent i genera noms i freqüències", () => {
    expect(chordName(transpose({ root: 0, type: "maj" }, -2))).toBe("B♭");
    expect(noteName(60, true)).toBe("Do4");
    expect(frequency(69)).toBe(440);
    expect(ROOTS).toHaveLength(12);
  });
});
describe("enharmonia i reconeixement", () => {
  it("preserva la lletra diatònica de cada grau", () => {
    expect(chordNotes({ root: 1, type: "maj" })).toEqual([
      "Do♯",
      "Mi♯",
      "Sol♯",
    ]);
    expect(chordNotes({ root: 0, type: "dim7" })).toEqual([
      "Do",
      "Mi♭",
      "Sol♭",
      "Si♭♭",
    ]);
    expect(chordNotes({ root: 6, type: "7♯9" }).at(-1)).toBe("Sol♯♯");
    expect(chordNotes({ root: 0, type: "9" }).at(-1)).toBe("Re");
  });
  it("identifica totes les lectures de la sèptima disminuïda simètrica", () => {
    const matches = identify([63, 66, 69, 72, 81]);
    expect(matches[0]).toEqual({ root: 3, type: "dim7" });
    expect(matches.map((c) => c.root).sort((a, b) => a - b)).toEqual([
      0, 3, 6, 9,
    ]);
    expect(identify([60, 72])).toEqual([]);
  });
});
describe("validació de voicings", () => {
  const dominant = { root: 0, type: "13" };
  it("detecta notes alienes i absències per classe tonal", () => {
    expect(validate({ root: 0, type: "maj" }, [60, 64, 66])).toMatchObject({
      correct: false,
      missing: [7],
      extra: [6],
    });
    expect(
      validate({ root: 0, type: "maj" }, [64, 67, 72], { inversion: 0 }).bassOK,
    ).toBe(false);
  });
  it("permet ometre cinquena justa, manté les quintes alterades i valida la tretzena", () => {
    expect(
      validate({ root: 0, type: "maj7" }, [60, 64, 71], { flexible: true })
        .correct,
    ).toBe(true);
    expect(
      validate({ root: 0, type: "maj7" }, [55, 60, 64, 71], {
        flexible: true,
        inversion: 2,
      }).correct,
    ).toBe(true);
    expect(
      validate({ root: 0, type: "m7♭5" }, [60, 63, 70], { flexible: true })
        .missing,
    ).toEqual([6]);
    expect(
      validate(dominant, [60, 64, 70, 81], { practical: true }).correct,
    ).toBe(true);
    expect(
      validate(dominant, [60, 64, 70, 74], { practical: true }).missing,
    ).toEqual([9]);
  });
  it("exigeix tercera, sèptima i extensió principal en el mode sense fonamental", () => {
    expect(validate(dominant, [64, 70, 81], { rootless: true }).correct).toBe(
      true,
    );
    expect(validate(dominant, [64, 67, 81], { rootless: true }).correct).toBe(
      false,
    );
    expect(
      validate(dominant, [60, 64, 70, 81], { rootless: true }).extra,
    ).toEqual([0]);
    expect(
      validate({ root: 0, type: "m" }, [63, 67], { rootless: true }).correct,
    ).toBe(false);
  });
  it("genera voicings pràctics o sense fonamental que superen la validació", () => {
    for (const { id: type } of TYPES) {
      const c = { root: 9, type };
      expect(
        validate(c, voicing(c, { style: "pràctic" }), { practical: true })
          .correct,
      ).toBe(true);
      expect(
        validate(c, voicing(c, { style: "sense fonamental" }), {
          rootless: true,
        }).correct,
      ).toBe(true);
    }
  });
  it("conserva notes comunes i cerca registres propers per a la conducció de veus", () => {
    expect(voiceLead([60, 64, 67], { root: 0, type: "maj" })).toEqual([
      60, 64, 67,
    ]);
    const jazz = PROGRESSIONS[0].chords;
    const next = voiceLead(voicing(jazz[0]), jazz[1]);
    expect(validate(jazz[1], next, { practical: true }).correct).toBe(true);
    expect(PROGRESSIONS.at(-1)?.chords).toHaveLength(12);
  });
});
