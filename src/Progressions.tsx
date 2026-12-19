import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  PROGRESSIONS,
  ROOTS,
  TYPES,
  chordName,
  noteName,
  transpose,
  validate,
  voiceLead,
  voicing,
  type Chord,
} from "./music";
import type { NewAttempt } from "./history";
import "./secondary.css";

type Sequence = { name: string; chords: Chord[] };
const customKey = "chord-trainer.progressions.v1";
const types = new Set(TYPES.map((t) => t.id));
function saved(): Sequence[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(customKey) ?? "[]");
    if (!Array.isArray(data)) return [];
    return data.filter(
      (p): p is Sequence =>
        p &&
        typeof p.name === "string" &&
        Array.isArray(p.chords) &&
        p.chords.length > 0 &&
        p.chords.every(
          (c: Chord) =>
            c &&
            Number.isInteger(c.root) &&
            c.root >= 0 &&
            c.root < 12 &&
            types.has(c.type),
        ),
    );
  } catch {
    return [];
  }
}
function pulse(ctx: AudioContext | null, accent: boolean) {
  if (!ctx || ctx.state !== "running") return;
  const osc = ctx.createOscillator(),
    gain = ctx.createGain(),
    t = ctx.currentTime;
  osc.frequency.value = accent ? 1300 : 850;
  gain.gain.setValueAtTime(0.13, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.05);
}
interface Props {
  notes: number[];
  play: (notes: number[]) => void;
  record: (row: NewAttempt) => void;
  keyboard?: (chord: Chord) => ReactNode;
  initialRoot?: number;
}
export default function Progressions({
  notes,
  play,
  record,
  keyboard,
  initialRoot = 0,
}: Props) {
  const [custom, setCustom] = useState(saved),
    [selected, select] = useState(0),
    [key, setKey] = useState(initialRoot);
  const [bpm, setBpm] = useState(80),
    [beats, setBeats] = useState(4);
  const [rhythm, setRhythm] = useState(false),
    [metronome, setMetronome] = useState(false),
    [loop, setLoop] = useState(false);
  const [running, run] = useState(false),
    [index, setIndex] = useState(0),
    [beat, setBeat] = useState(0),
    [pass, setPass] = useState(0);
  const [feedback, message] = useState(""),
    [ok, setOk] = useState(false),
    [waiting, wait] = useState(false);
  const [edit, setEdit] = useState(false),
    [draft, setDraft] = useState<Chord[]>([]),
    [name, setName] = useState("");
  const [draftRoot, setDraftRoot] = useState(0),
    [draftType, setDraftType] = useState("maj7");
  const ctx = useRef<AudioContext | null>(null),
    started = useRef(0),
    session = useRef(""),
    locked = useRef(false),
    hasNotes = useRef(false);
  const seq = [...PROGRESSIONS, ...custom];
  const chords = seq[selected].chords.map((c) => transpose(c, key));
  const chord = chords[index] ?? chords[0],
    previous = index > 0 ? chords[index - 1] : pass ? chords.at(-1) : undefined;
  const next = chords[index + 1] ?? (loop ? chords[0] : undefined);
  const match = validate(chord, notes, {});
  const signature = [...new Set(notes)].sort((a, b) => a - b).join(",");
  hasNotes.current = notes.length > 0;
  function start() {
    if (!ctx.current) ctx.current = new AudioContext();
    void ctx.current.resume();
    started.current = performance.now();
    session.current = crypto.randomUUID();
    locked.current = false;
    setIndex(0);
    setPass(0);
    setBeat(0);
    setOk(false);
    wait(hasNotes.current);
    message("");
    run(true);
    if (metronome) pulse(ctx.current, true);
  }
  function advance() {
    if (index === chords.length - 1 && !loop) {
      run(false);
      message("Progressió completada.");
      return;
    }
    if (index === chords.length - 1) setPass((n) => n + 1);
    setIndex((index + 1) % chords.length);
    setBeat(0);
    setOk(false);
    wait(hasNotes.current);
    locked.current = false;
    started.current = performance.now();
  }
  function store(outcome: NewAttempt["outcome"]) {
    if (locked.current) return;
    locked.current = true;
    record({
      ...chord,
      session: session.current,
      outcome,
      ms: Math.round(performance.now() - started.current),
    });
  }
  useEffect(() => {
    if (!notes.length) wait(false);
  }, [notes.length]);
  useEffect(() => {
    if (!running || waiting || locked.current || !match.correct) return;
    const timer = window.setTimeout(() => {
      if (locked.current) return;
      store("independent");
      setOk(true);
      message("Correcte!");
      if (!rhythm) advance();
    }, 250);
    return () => clearTimeout(timer);
  }, [signature, running, index, pass, waiting, match.correct, rhythm]);
  const onBeat = useRef(() => {});
  onBeat.current = () => {
    const nextBeat = (beat + 1) % beats;
    if (!nextBeat && rhythm) {
      if (!locked.current) {
        store("timeout");
        message("Compàs completat sense encert.");
      }
      advance();
    } else setBeat(nextBeat);
    if (metronome) pulse(ctx.current, nextBeat === 0);
  };
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => onBeat.current(), 60000 / bpm);
    return () => clearInterval(timer);
  }, [bpm, running]);
  useEffect(
    () => () => {
      void ctx.current?.close();
    },
    [],
  );
  const currentVoicing = voicing(chord),
    target = next ? voiceLead(currentVoicing, next) : [];
  const common = Array.from(
    new Set(
      currentVoicing.filter((n) => target.includes(n)).map((n) => noteName(n)),
    ),
  );
  function save() {
    const entry = { name: name.trim(), chords: draft };
    if (!entry.name || !entry.chords.length) return;
    const revised = [...custom, entry];
    localStorage.setItem(customKey, JSON.stringify(revised));
    setCustom(revised);
    select(PROGRESSIONS.length + custom.length);
    setIndex(0);
    setEdit(false);
    message("Progressió desada.");
  }
  return (
    <section className="secondary">
      <div className="sec-card">
        <div className="sec-controls">
          <label>
            Progressió
            <select
              value={selected}
              disabled={running}
              onChange={(e) => {
                select(+e.target.value);
                setIndex(0);
                setPass(0);
                message("");
              }}
            >
              {seq.map((p, i) => (
                <option key={i} value={i}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Tonalitat
            <select
              disabled={running}
              value={key}
              onChange={(e) => setKey(+e.target.value)}
            >
              {ROOTS.map((r, i) => (
                <option key={r} value={i}>
                  {r}
                </option>
              ))}
            </select>
          </label>
          <label>
            Mode
            <select
              disabled={running}
              value={rhythm ? "ritme" : "lliure"}
              onChange={(e) => setRhythm(e.target.value === "ritme")}
            >
              <option value="lliure">Lliure</option>
              <option value="ritme">Rítmic</option>
            </select>
          </label>
          <label>
            BPM
            <input
              type="number"
              min={30}
              max={240}
              value={bpm}
              onChange={(e) =>
                setBpm(Math.min(240, Math.max(30, Number(e.target.value))))
              }
            />
          </label>
          <label>
            Temps per acord
            <select
              disabled={running}
              value={beats}
              onChange={(e) => setBeats(+e.target.value)}
            >
              {[1, 2, 3, 4, 6, 8].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="sec-actions">
          <label>
            <input
              type="checkbox"
              checked={metronome}
              onChange={(e) => setMetronome(e.target.checked)}
            />{" "}
            Metrònom
          </label>
          <label>
            <input
              type="checkbox"
              checked={loop}
              onChange={(e) => setLoop(e.target.checked)}
            />{" "}
            En bucle
          </label>
          <button
            disabled={running}
            onClick={() => {
              setEdit(!edit);
              setName(seq[selected].name + " · variant");
              setDraft([...seq[selected].chords]);
            }}
          >
            Edita la progressió
          </button>
        </div>
      </div>
      {edit && (
        <div className="sec-card">
          <h2>Editor de progressions</h2>
          <label>
            Nom{" "}
            <input
              maxLength={70}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <div className="seq-chips">
            {draft.map((c, i) => (
              <button
                key={i}
                aria-label={
                  "Suprimeix " + chordName(c) + " de la posició " + (i + 1)
                }
                onClick={() => setDraft(draft.filter((_, k) => k !== i))}
              >
                {chordName(c)} ×
              </button>
            ))}
          </div>
          <div className="sec-controls">
            <label>
              Fonamental
              <select
                value={draftRoot}
                onChange={(e) => setDraftRoot(+e.target.value)}
              >
                {ROOTS.map((r, i) => (
                  <option key={r} value={i}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Tipus
              <select
                value={draftType}
                onChange={(e) => setDraftType(e.target.value)}
              >
                {TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
            <button
              onClick={() =>
                setDraft([...draft, { root: draftRoot, type: draftType }])
              }
            >
              Afegeix acord
            </button>
            <button disabled={!name.trim() || !draft.length} onClick={save}>
              Desa la progressió
            </button>
          </div>
        </div>
      )}
      <div className="sec-card seq-stage">
        <div className="progression-list" aria-label="Progressió completa">
          {chords.map((item, position) => (
            <span key={position} className={position === index ? "progression-item current" : "progression-item"} aria-current={position === index ? "step" : undefined}>
              <small>{position + 1}</small> {chordName(item)}
            </span>
          ))}
        </div>
        <div className="seq-row">
          <div>
            <small>Anterior</small>
            <strong>{previous ? chordName(previous) : "—"}</strong>
          </div>
          <div className="seq-current">
            <small>
              Acord actual · {index + 1} / {chords.length}
            </small>
            <strong>{chordName(chord)}</strong>
          </div>
          <div>
            <small>Següent</small>
            <strong>{next ? chordName(next) : "Fi"}</strong>
          </div>
        </div>
        <div
          className="beat-track"
          aria-label={"Temps " + (beat + 1) + " de " + beats}
        >
          {Array.from({ length: beats }, (_, i) => (
            <i key={i} className={running && i === beat ? "on" : ""} />
          ))}
        </div>
        <p role="status">
          {waiting && running
            ? "Allibera totes les tecles."
            : ok && running
              ? "Correcte!"
              : feedback ||
                (rhythm
                  ? "Cada compàs marca el canvi d’acord."
                  : "Toca l’acord per avançar.")}
        </p>
        <div className="sec-actions">
          <button
            className="sec-primary"
            onClick={() =>
              running ? (run(false), message("Pràctica aturada.")) : start()
            }
            disabled={edit}
          >
            {running ? "Atura la pràctica" : "Comença la progressió"}
          </button>
          <button onClick={() => play(currentVoicing)}>Escolta l’acord</button>
        </div>
      </div>
      {keyboard?.(chord)}
      {next && (
        <div className="sec-card">
          <h2>Conducció de veus</h2>
          <p>
            {common.length
              ? "Mantén " + common.join(" i ") + ". "
              : "Desplaça els dits cap a les notes més properes. "}
            Per arribar a {chordName(next)}, prova aquesta disposició.
          </p>
          <div className="seq-chips">
            {target.map((n) => (
              <span key={n}>{noteName(n, true)}</span>
            ))}
          </div>
          <button onClick={() => play(target)}>
            Escolta la disposició següent
          </button>
        </div>
      )}
    </section>
  );
}
