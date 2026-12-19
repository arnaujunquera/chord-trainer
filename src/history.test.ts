import { it, expect } from "vitest";
import {
  summary,
  encodeHistory,
  decodeHistory,
  mergeRecords,
  historyCSV,
  type Attempt,
} from "./history";
const a: Attempt = {
  at: new Date(2026, 1, 7, 12).getTime(),
  root: 2,
  type: "m9",
  ms: 1600,
  outcome: "independent",
  session: "s",
  id: "1",
};
const b: Attempt = {
  ...a,
  id: "2",
  outcome: "assisted",
  ms: 800,
  at: new Date(2026, 1, 8, 12).getTime(),
};
it("calcula els temps, el domini i els dies consecutius", () => {
  expect(summary([a, b], b.at)).toMatchObject({
    total: 2,
    streak: 2,
    sessions: 1,
    independent: 1,
    assisted: 1,
    mean: 1200,
    median: 1200,
    best: 800,
    activeMs: 2400,
  });
});
it("recupera les dades persistides i combina duplicats", () => {
  expect(mergeRecords([a], decodeHistory(encodeHistory([a, b])))).toEqual([
    a,
    b,
  ]);
  expect(historyCSV([a])).toContain("m9");
});
it("rebutja dades malformades abans de fusionar-les", () => {
  expect(() => decodeHistory(encodeHistory([{ ...a, root: 12 }]))).toThrow();
  expect(() => decodeHistory("{}")).toThrow();
});
