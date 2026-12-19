import { useCallback, useEffect, useState } from "react";
import { TYPES } from "./music";

export type Outcome = "independent" | "assisted" | "skipped" | "timeout";
export interface Attempt {
  id: string;
  session: string;
  at: number;
  root: number;
  type: string;
  outcome: Outcome;
  errors?: number;
  ms: number;
}
export type NewAttempt = Omit<Attempt, "id" | "at">;
export const historyKey = "chord-trainer.history.v1";
const outcomes: Outcome[] = ["independent", "assisted", "skipped", "timeout"];
const validTypes = new Set(TYPES.map((type) => type.id));

function isAttempt(value: unknown): value is Attempt {
  if (!value || typeof value !== "object") return false;
  const a = value as Attempt;
  return (
    typeof a.id === "string" &&
    a.id.length > 0 &&
    typeof a.session === "string" &&
    a.session.length > 0 &&
    Number.isInteger(a.at) &&
    a.at >= 0 &&
    a.at <= 8640000000000000 &&
    Number.isInteger(a.root) &&
    a.root >= 0 &&
    a.root < 12 &&
    validTypes.has(a.type) &&
    outcomes.includes(a.outcome) &&
    Number.isFinite(a.ms) &&
    a.ms >= 0 &&
    (a.errors === undefined || (Number.isInteger(a.errors) && a.errors >= 0))
  );
}
export function encodeHistory(records: Attempt[]) {
  return JSON.stringify({ version: 1, records }, null, 2);
}
export function decodeHistory(json: string): Attempt[] {
  const data = JSON.parse(json);
  if (
    data?.version !== 1 ||
    !Array.isArray(data.records) ||
    !data.records.every(isAttempt)
  ) {
    throw new Error(
      "El fitxer ha de contenir un historial de Chord Trainer de versió 1.",
    );
  }
  return mergeRecords([], data.records);
}
export function mergeRecords(a: Attempt[], b: Attempt[]): Attempt[] {
  return [...new Map([...a, ...b].map((row) => [row.id, row])).values()].sort(
    (x, y) => x.at - y.at,
  );
}
function readStorage(): Attempt[] {
  try {
    return decodeHistory(
      localStorage.getItem(historyKey) ?? '{"version":1,"records":[]}',
    );
  } catch {
    return [];
  }
}
export function useHistory() {
  const [records, setRecords] = useState<Attempt[]>(readStorage);
  const save = useCallback((incoming: Attempt[]) => {
    setRecords((current) => {
      const updated = mergeRecords(
        mergeRecords(current, readStorage()),
        incoming,
      );
      try {
        localStorage.setItem(historyKey, encodeHistory(updated));
      } catch {
        /* Conserva els intents en memòria per poder exportar-los. */
      }
      return updated;
    });
  }, []);
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key === historyKey || e.key === null) setRecords(readStorage());
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const record = useCallback(
    (a: NewAttempt) =>
      save([{ ...a, id: crypto.randomUUID(), at: Date.now() }]),
    [save],
  );
  const importJSON = useCallback(
    (json: string) => save(decodeHistory(json)),
    [save],
  );
  return { records, record, importJSON };
}
export const localDay = (at: number) => {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export function summary(records: Attempt[], now = Date.now()) {
  const completed = records.filter(
    (r) => r.outcome === "independent" || r.outcome === "assisted",
  );
  const times = completed.map((r) => r.ms).sort((a, b) => a - b);
  const n = times.length;
  const days = new Set(records.map((r) => localDay(r.at)));
  const cursor = new Date(now);
  cursor.setHours(12, 0, 0, 0);
  if (!days.has(localDay(+cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(localDay(+cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return {
    total: records.length,
    independent: records.filter((r) => r.outcome === "independent").length,
    assisted: completed.filter((r) => r.outcome === "assisted").length,
    mean: n ? times.reduce((a, b) => a + b, 0) / n : null,
    median: n
      ? (times[Math.floor((n - 1) / 2)] + times[Math.floor(n / 2)]) / 2
      : null,
    best: n ? times[0] : null,
    activeMs: records.reduce((sum, r) => sum + r.ms, 0),
    streak,
    sessions: new Set(records.map((r) => r.session)).size,
  };
}
export function historyCSV(records: Attempt[]) {
  const cell = (s: unknown) =>
    '"' +
    String(s)
      .replace(/^[=+@\-\t\r]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  return (
    "\uFEFF" +
    [
      [
        "Data",
        "Sessió",
        "Fonamental (0=Do)",
        "Tipus",
        "Resultat",
        "Temps (ms)",
      ],
      ...records.map((r) => [
        new Date(r.at).toISOString(),
        r.session,
        r.root,
        r.type,
        r.outcome,
        r.ms,
      ]),
    ]
      .map((row) => row.map(cell).join(","))
      .join("\r\n")
  );
}
