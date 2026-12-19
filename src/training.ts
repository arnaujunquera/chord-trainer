import { useEffect, useRef, useState } from "react";
import { TYPES, validate, pc, type Chord, voicing } from "./music";
import type { Attempt } from "./history";
export const levels = [
  "Tríades",
  "Sèptimes",
  "Novenes",
  "Extensions avançades",
  "Inversions i voicings",
];
export interface Config {
  level: number;
  roots: number[];
  types: string[];
  mode: string;
  key: number;
  count: number;
  minutes: number;
  limit: number;
  stable: number;
  delay: number;
  auto: boolean;
  hints: boolean;
  flexible: boolean;
  rootless: boolean;
  practical: boolean;
  strict: boolean;
  pedal: boolean;
}
export const defaults: Config = {
  level: 3,
  roots: Array.from({ length: 12 }, (_, i) => i),
  types: [],
  mode: "Aleatori adaptatiu",
  key: 0,
  count: 12,
  minutes: 0,
  limit: 0,
  stable: 250,
  delay: 900,
  auto: true,
  hints: false,
  flexible: false,
  rootless: false,
  practical: false,
  strict: false,
  pedal: false,
};
export function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem("ct." + key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
}
export function save(key: string, value: unknown) {
  try {
    localStorage.setItem("ct." + key, JSON.stringify(value));
  } catch {
    /* L’emmagatzematge pot estar desactivat. */
  }
}
export function pick(
  c: Config,
  records: Attempt[],
  index: number,
  last?: Chord,
): Chord {
  const types = TYPES.filter((t) =>
    c.types.length
      ? c.types.includes(t.id)
      : c.level === 5
        ? t.level >= 2
        : t.level === c.level,
  );
  const roots = c.roots;
  let pool = roots.flatMap((root) => types.map((t) => ({ root, type: t.id })));
  if (c.mode === "Tonalitat fixa") {
    const scale = new Set([0, 2, 4, 5, 7, 9, 11].map((n) => pc(n + c.key)));
    const ranks = pool.map(
      (ch) =>
        TYPES.find((t) => t.id === ch.type)!.intervals.filter(
          (i) => !scale.has(pc(ch.root + i)),
        ).length + (scale.has(ch.root) ? 0 : 12),
    );
    const best = Math.min(...ranks);
    pool = pool.filter((_, i) => ranks[i] === best);
  }
  if (c.mode === "Cercle de quintes") {
    const ordered = Array.from({ length: 12 }, (_, i) =>
      pc(c.key + i * 7),
    ).filter((n) => roots.includes(n));
    pool = pool.filter((x) => x.root === ordered[index % ordered.length]);
  }
  const scores = pool.map((ch) => {
    const h = records.filter((a) => a.root === ch.root && a.type === ch.type);
    return {
      ch,
      weight:
        1 +
        (h.length
          ? h.reduce(
              (s, a) =>
                s +
                (a.outcome === "independent" ? 0 : 4) +
                (a.errors ?? 0) +
                Math.min(a.ms / 12000, 2),
              0,
            ) / h.length
          : 0),
      failed: h.some((a) => a.outcome !== "independent" || (a.errors ?? 0) > 0),
    };
  });
  let choices =
    c.mode === "Repàs dels errors" && scores.some((s) => s.failed)
      ? scores.filter((s) => s.failed)
      : scores;
  if (choices.length > 1)
    choices = choices.filter(
      (s) => s.ch.root !== last?.root || s.ch.type !== last.type,
    );
  let r = Math.random() * choices.reduce((s, v) => s + v.weight, 0);
  return (
    (choices.find((s) => (r -= s.weight) <= 0) ?? choices[0])?.ch ?? {
      root: 2,
      type: "m9",
    }
  );
}
export function canValidate(locked: boolean, down: number) {
  return !locked && down > 0;
}
export function useTraining(
  cfg: Config,
  notes: number[],
  physical: number[],
  active: boolean,
  records: Attempt[],
  record: (a: Omit<Attempt, "at" | "id">) => void,
) {
  const [ch, setChord] = useState<Chord>(() =>
    cfg.level === 3 &&
    !cfg.types.length &&
    cfg.roots.includes(2) &&
    cfg.mode === "Aleatori adaptatiu"
      ? { root: 2, type: "m9" }
      : pick(cfg, records, 0),
  );
  const [session, setSession] = useState(() => crypto.randomUUID()),
    [index, setIndex] = useState(0),
    [paused, setPaused] = useState(false),
    [done, setDone] = useState(false),
    [success, setSuccess] = useState(false),
    [locked, setLocked] = useState(false),
    [hint, setHint] = useState(false),
    [solution, setSolution] = useState(false);
  const elapsed = useRef(0),
    attemptMs = useRef(0),
    latched = useRef(false),
    [clock, setClock] = useState(0);
  const errors = useRef(0);
  const practical = cfg.practical || cfg.level === 5;
  const rootless = cfg.rootless || (cfg.level === 5 && index % 3 === 1);
  const style = rootless
    ? "sense fonamental"
    : practical
      ? "pràctic"
      : "complet";
  const strict = cfg.strict || cfg.level === 5,
    inversion = strict
      ? (index + 1) % voicing(ch, { style }).length
      : undefined;
  const options = { flexible: cfg.flexible, practical, rootless, inversion };
  const check = validate(ch, notes, options);
  const alien = check.extra.length > 0;
  useEffect(() => {
    if (!active || paused || done || success || locked || !alien) return;
    const t = setTimeout(() => {
      errors.current++;
    }, 1000);
    return () => clearTimeout(t);
  }, [active, paused, done, success, locked, alien, ch]);
  const held = physical.length + notes.length;
  useEffect(() => {
    if (!held) setLocked(false);
  }, [held, locked]);
  function reset(next?: Chord, settings = cfg) {
    errors.current = 0;
    setSession(crypto.randomUUID());
    setIndex(0);
    setDone(false);
    setPaused(false);
    setSuccess(false);
    setHint(false);
    setSolution(false);
    setLocked(held > 0);
    setChord(next ?? pick(settings, records, 0));
    latched.current = false;
    elapsed.current = 0;
    attemptMs.current = 0;
    setClock(0);
  }
  function log(outcome: Attempt["outcome"]) {
    if (latched.current) return;
    latched.current = true;
    record({
      root: ch.root,
      type: ch.type,
      session,
      ms: Math.round(attemptMs.current),
      errors: errors.current,
      outcome,
    });
  }
  function advance(reason: "skipped" | "timeout" = "skipped") {
    if (paused || done) return;
    if (!success) log(reason);
    errors.current = 0;
    if (index + 1 >= cfg.count) {
      setDone(true);
      return;
    }
    setChord(pick(cfg, records, index + 1, ch));
    setIndex(index + 1);
    setHint(false);
    setSolution(false);
    setSuccess(false);
    latched.current = false;
    attemptMs.current = 0;
    setLocked(held > 0);
  }
  const latest = useRef({ advance, log, success });
  latest.current = { advance, log, success };
  useEffect(() => {
    if (!active || paused || done) return;
    let last = performance.now();
    const t = setInterval(() => {
      const now = performance.now(),
        delta = now - last;
      last = now;
      elapsed.current += delta;
      if (!latest.current.success) attemptMs.current += delta;
      setClock(elapsed.current);
      if (cfg.minutes && elapsed.current >= cfg.minutes * 60000) {
        if (!latest.current.success) latest.current.log("timeout");
        setDone(true);
      } else if (
        cfg.limit &&
        !latest.current.success &&
        attemptMs.current >= cfg.limit * 1000
      )
        latest.current.advance("timeout");
    }, 100);
    return () => clearInterval(t);
  }, [active, paused, done, cfg.limit, cfg.minutes]);
  const key = notes.join(",");
  useEffect(() => {
    if (
      !active ||
      paused ||
      done ||
      success ||
      !canValidate(locked, notes.length) ||
      !check.correct
    )
      return;
    const t = setTimeout(() => {
      if (latched.current) return;
      latest.current.log(solution ? "assisted" : "independent");
      setSuccess(true);
    }, cfg.stable);
    return () => clearTimeout(t);
  }, [
    active,
    paused,
    done,
    success,
    locked,
    key,
    check.correct,
    cfg.stable,
    solution,
    ch,
  ]);
  useEffect(() => {
    if (!success || !cfg.auto || paused || !active || done || held) return;
    const t = setTimeout(() => latest.current.advance(), cfg.delay);
    return () => clearTimeout(t);
  }, [success, cfg.auto, cfg.delay, paused, done, held, active]);
  return {
    ch,
    rootless,
    index,
    session,
    success,
    paused,
    done,
    locked,
    hint,
    solution,
    inversion: options.inversion,
    check,
    clock,
    reset,
    advance,
    setPaused,
    setHint,
    setSolution,
  };
}
export const time = (ms: number) =>
  Math.floor(ms / 60000)
    .toString()
    .padStart(2, "0") +
  ":" +
  Math.floor((ms / 1000) % 60)
    .toString()
    .padStart(2, "0");
