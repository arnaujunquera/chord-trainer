import { useEffect, useRef, useState } from "react";
import { ROOTS, TYPES, chordName, type Chord } from "./music";
import { type Attempt, localDay } from "./history";
import "./secondary.css";

export type Phase =
  | "warmup"
  | "chords"
  | "inversions"
  | "progressions"
  | "improv";
const phases: { id: Phase; label: string }[] = [
  { id: "warmup", label: "Escalfament" },
  { id: "chords", label: "Construcció d’acords" },
  { id: "inversions", label: "Inversions" },
  { id: "progressions", label: "Progressions" },
  { id: "improv", label: "Improvisació" },
];
const defaults = [3, 5, 5, 5, 2],
  key = "chord-trainer.routine.v1";
function durations(): number[] {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null");
    if (
      Array.isArray(saved) &&
      saved.length === 5 &&
      saved.every((n) => Number.isInteger(n) && n >= 1 && n <= 60)
    )
      return saved;
  } catch {
    /* Recupera la rutina inicial si la preferència és il·legible. */
  }
  return defaults;
}
export function dailyPlan(
  level: number,
  records: Attempt[],
  day = localDay(Date.now()),
) {
  let seed = [...day].reduce(
    (a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0,
    7,
  );
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const root = Math.floor(random() * 12);
  const degrees = [0, 2, 4, 5, 7, 9, 11];
  const modeTypes = [
    ["maj", "maj7", "maj9", "add9", "maj13"],
    ["m", "m7", "m9", "madd9", "m11", "m13"],
    ["m", "m7", "madd9"],
    ["maj", "maj7", "maj9", "add9"],
    ["maj", "7", "9", "11", "13"],
    ["m", "m7", "m9", "m11"],
    ["m7♭5"],
  ];
  const pool: { chord: Chord; score: number }[] = [];
  const prior = records.filter((r) => localDay(r.at) < day);
  degrees.forEach((degree, i) =>
    TYPES.filter(
      (t) => t.level <= level && modeTypes[i].includes(t.id),
    ).forEach((t) => {
      const chord = { root: (root + degree) % 12, type: t.id };
      const trials = prior.filter(
        (r) => r.root === chord.root && r.type === chord.type,
      );
      const failures = trials.filter((r) => r.outcome !== "independent").length;
      const slow = trials.length
        ? trials.reduce((sum, r) => sum + Math.min(r.ms / 10000, 1), 0) /
          trials.length
        : 0;
      const weight =
        1 +
        (failures + 1) / (trials.length + 1) +
        slow +
        (t.level === level ? 0.5 : 0);
      pool.push({ chord, score: Math.pow(random(), 1 / weight) });
    }),
  );
  return {
    root,
    chords: pool
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((x) => x.chord),
  };
}
function clock(ms: number) {
  const sec = Math.ceil(Math.max(0, ms) / 1000);
  return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
}
interface Props {
  level: number;
  records: Attempt[];
  onPractice: (root: number, type: string, phase: Phase) => void;
}
export default function Routine({ level, records, onPractice }: Props) {
  const [mins, setMins] = useState(durations),
    [index, setIndex] = useState(-1),
    [elapsed, setElapsed] = useState(0);
  const [active, setActive] = useState(false),
    [challenge, setChallenge] = useState(-1),
    [config, setConfig] = useState(false);
  const origin = useRef(0),
    elapsedBefore = useRef(0),
    seen = useRef(new Set<string>());
  const currentPlan = dailyPlan(level, records);
  const fixed = useRef(currentPlan),
    callback = useRef(onPractice);
  callback.current = onPractice;
  const total = mins.reduce((a, b) => a + b) * 60000;
  const ends = mins.map(
    (_, i) => mins.slice(0, i + 1).reduce((a, b) => a + b) * 60000,
  );
  function launchPhase(i: number) {
    const plan = fixed.current,
      stage = phases[i].id;
    const c =
      stage === "warmup"
        ? { root: plan.root, type: "maj" }
        : stage === "progressions"
          ? { root: plan.root, type: "maj7" }
          : plan.chords[i % plan.chords.length];
    callback.current(c.root, c.type, stage);
  }
  function begin() {
    fixed.current = currentPlan;
    elapsedBefore.current = 0;
    origin.current = Date.now();
    setElapsed(0);
    setIndex(0);
    setActive(true);
    setChallenge(-1);
    launchPhase(0);
  }
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => {
      const t = elapsedBefore.current + Date.now() - origin.current;
      setElapsed(Math.min(total, t));
      const i = ends.findIndex((n) => t < n);
      if (i === -1) {
        setActive(false);
        setIndex(5);
      } else if (i !== index) {
        setIndex(i);
        launchPhase(i);
      }
    }, 250);
    return () => clearInterval(timer);
  }, [active, index, total]);
  function toggle() {
    if (active) {
      elapsedBefore.current += Date.now() - origin.current;
      setElapsed(elapsedBefore.current);
      setActive(false);
    } else {
      origin.current = Date.now();
      setActive(true);
      launchPhase(index);
    }
  }
  function beginChallenge() {
    fixed.current = currentPlan;
    seen.current = new Set(records.map((r) => r.id));
    setIndex(-1);
    setActive(false);
    setChallenge(0);
    const c = fixed.current.chords[0];
    callback.current(c.root, c.type, "chords");
  }
  useEffect(() => {
    if (challenge < 0 || challenge >= fixed.current.chords.length) return;
    const c = fixed.current.chords[challenge];
    const fresh = records.filter((r) => !seen.current.has(r.id));
    for (const r of fresh) seen.current.add(r.id);
    if (
      !fresh.some(
        (r) =>
          r.root === c.root &&
          r.type === c.type &&
          ["independent", "assisted"].includes(r.outcome),
      )
    )
      return;
    const next = challenge + 1;
    setChallenge(next);
    if (next < fixed.current.chords.length) {
      const c = fixed.current.chords[next];
      callback.current(c.root, c.type, "chords");
    }
  }, [challenge, records]);
  const inRoutine = index >= 0 && index < 5;
  const plan = challenge < 0 ? currentPlan : fixed.current;
  return (
    <aside className="daily-box">
      <div className="daily-content">
        <div className="sec-head">
          <h2>Rutina guiada</h2>
          <button disabled={inRoutine} onClick={() => setConfig(!config)}>
            {config ? "Tanca els ajustos" : "Ajusta la durada"}
          </button>
        </div>
        <div className="routine-phases">
          {phases.map((p, i) => (
            <label key={p.id} className={index === i ? "current" : ""}>
              {p.label}
              {config ? (
                <input
                  aria-label={"Minuts de " + p.label}
                  disabled={inRoutine}
                  type="number"
                  min={1}
                  max={60}
                  value={mins[i]}
                  onChange={(e) => {
                    const n = Math.max(
                      1,
                      Math.min(60, Math.round(Number(e.target.value))),
                    );
                    const updated = mins.map((v, k) => (i === k ? n : v));
                    setMins(updated);
                    localStorage.setItem(key, JSON.stringify(updated));
                  }}
                />
              ) : (
                <b>{mins[i]} min</b>
              )}
            </label>
          ))}
        </div>
        {inRoutine && (
          <>
            <progress max={total} value={elapsed} />
            <p role="status">
              {phases[index].label} · {clock(ends[index] - elapsed)} restants
            </p>
          </>
        )}
        {index === 5 && <p role="status">Rutina completada!</p>}
        <div className="sec-actions">
          {inRoutine ? (
            <>
              <button onClick={toggle}>
                {active ? "Pausa la rutina" : "Reprèn la rutina"}
              </button>
              <button
                onClick={() => {
                  setIndex(-1);
                  setActive(false);
                }}
              >
                Finalitza la rutina
              </button>
            </>
          ) : (
            <button className="sec-primary" onClick={begin}>
              Comença la rutina
            </button>
          )}
        </div>
        <h2>Repte del dia · {ROOTS[plan.root]} major</h2>
        <div className="seq-chips">
          {plan.chords.map((c, i) => (
            <span key={i} className={i === challenge ? "current" : ""}>
              {chordName(c)}
            </span>
          ))}
        </div>
        {challenge === plan.chords.length ? (
          <p role="status">Repte completat!</p>
        ) : challenge < 0 ? (
          <button disabled={inRoutine} onClick={beginChallenge}>
            Practica el repte
          </button>
        ) : (
          <button onClick={() => setChallenge(-1)}>Acaba el repte</button>
        )}
      </div>
    </aside>
  );
}
