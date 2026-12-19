import { useState } from "react";
import { AudioLines, Volume2, RotateCcw, GraduationCap } from "lucide-react";
import {
  ROOTS,
  TYPES,
  chordName,
  chordNotes,
  typeOf,
  voicing,
  identify,
  noteName,
  pc,
  type Chord,
} from "./music";
import { useInstrument } from "./instrument";
import Piano from "./Piano";
export default function Explorer({
  instrument,
  practice,
  labels,
  full,
}: {
  instrument: ReturnType<typeof useInstrument>;
  practice: (c: Chord) => void;
  labels: boolean;
  full: boolean;
}) {
  const [root, R] = useState(0),
    [type, T] = useState("maj9"),
    [inv, I] = useState(0),
    [oct, O] = useState(3),
    [style, S] = useState<"complet" | "obert" | "pràctic" | "sense fonamental">(
      "complet",
    ),
    [intervals, V] = useState(true),
    [free, F] = useState(false);
  const c = { root, type },
    t = typeOf(c),
    names = chordNotes(c),
    notes = voicing(c, { octave: oct, inversion: inv, style }),
    name = (n: number) =>
      names[t.intervals.findIndex((i) => pc(root + i) === pc(n))] ??
      noteName(n);
  function reset() {
    R(0);
    T("maj9");
    I(0);
    O(3);
    S("complet");
    V(true);
    F(false);
  }
  return (
    <>
      <div className="explore-grid">
        <section className="panel explorer">
          <div className="eyebrow">
            <AudioLines size={16} /> ACORD SELECCIONAT
          </div>
          <div className="symbol">{chordName(c)}</div>
          <h3>{t.label}</h3>
          <p>{t.character}</p>
          <div className="actions">
            <button className="mint" onClick={() => instrument.play(notes)}>
              <Volume2 />
              Escoltar acord
            </button>
            <button onClick={() => instrument.play(notes, true)}>
              <AudioLines />
              Escoltar arpegi
            </button>
          </div>
        </section>
        <section className="panel sliders">
          <h2>Construeix l’acord</h2>
          <label>
            Fonamental <b>{ROOTS[root]}</b>
            <input
              type="range"
              min="0"
              max="11"
              step="1"
              value={root}
              onChange={(e) => R(+e.target.value)}
            />
          </label>
          <label>
            Tipus d’acord <b>{t.label}</b>
            <input
              type="range"
              min="0"
              max={TYPES.length - 1}
              step="1"
              value={TYPES.findIndex((x) => x.id === type)}
              onChange={(e) => {
                T(TYPES[+e.target.value].id);
                I(0);
              }}
            />
          </label>
          <div className="formgrid">
            <label>
              Inversió
              <select value={inv} onChange={(e) => I(+e.target.value)}>
                {Array.from(
                  { length: voicing(c, { style }).length },
                  (_, i) => (
                    <option key={i} value={i}>
                      {i ? i + "a inversió" : "Estat fonamental"}
                    </option>
                  ),
                )}
              </select>
            </label>
            <label>
              Octava
              <select value={oct} onChange={(e) => O(+e.target.value)}>
                {[1, 2, 3, 4, 5].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Voicing
            <select
              value={style}
              onChange={(e) => {
                S(e.target.value as typeof style);
                I(0);
              }}
            >
              {["complet", "pràctic", "obert", "sense fonamental"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        </section>
      </div>
      <section className="panel keyboard">
        <div className="cardhead">
          <h2>Disposició al piano</h2>
          <button onClick={reset}>
            <RotateCcw />
            Restablir a Cmaj9
          </button>
        </div>
        <Piano
          instrument={instrument}
          target={notes}
          root={root}
          solution
          labels={labels}
          full={full}
          base={Math.min(...notes)}
        />
        <div className="explore-info">
          <p>
            <small>NOTES</small>
            {names.join(" · ")}
          </p>
          <p>
            <small>MÀ ESQUERRA</small>
            {name(notes[0])}
          </p>
          <p>
            <small>MÀ DRETA</small>
            {notes.slice(1).map(name).join(" · ")}
          </p>
        </div>
        <div className="actions">
          <button onClick={() => V(!intervals)}>
            {intervals ? "Ocultar" : "Mostrar"} intervals
          </button>
          <button aria-pressed={free} onClick={() => F(!free)}>
            Detecció lliure
          </button>
          <button className="mint" onClick={() => practice(c)}>
            <GraduationCap />
            Practicar aquest acord
          </button>
        </div>
        {intervals && (
          <p>
            Fórmula {t.degrees.join(" – ")}　·　Semitons{" "}
            {t.intervals.join(" – ")}
          </p>
        )}
        {free && (
          <p aria-live="polite">
            Acords compatibles ·{" "}
            {identify(instrument.pressed).map(chordName).join(" / ") ||
              "Cap coincidència completa"}
          </p>
        )}
      </section>
    </>
  );
}
