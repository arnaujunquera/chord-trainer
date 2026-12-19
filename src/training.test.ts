import { describe, expect, it } from "vitest";
import { canValidate, defaults, pick } from "./training";
import type { Attempt } from "./history";
describe("Seqüenciació de la pràctica", () => {
  it("bloqueja els encerts mentre les tecles de l’exercici anterior continuen premudes", () => {
    expect(canValidate(true, 5)).toBe(false);
    expect(canValidate(false, 0)).toBe(false);
    expect(canValidate(false, 5)).toBe(true);
  });
  it("recorre les fonamentals seleccionades en ordre de quintes", () => {
    const cfg = {
      ...defaults,
      mode: "Cercle de quintes",
      roots: [0, 2, 7],
      types: ["m9"],
    };
    expect([0, 1, 2, 3].map((i) => pick(cfg, [], i).root)).toEqual([
      0, 7, 2, 0,
    ]);
  });
  it("concentra el repàs en els acords amb dificultats", () => {
    const record: Attempt = {
      id: "a",
      at: 10,
      session: "s",
      root: 3,
      type: "m9",
      ms: 20000,
      outcome: "timeout",
    };
    expect(
      pick({ ...defaults, mode: "Repàs dels errors" }, [record], 0),
    ).toEqual({ root: 3, type: "m9" });
  });
});
