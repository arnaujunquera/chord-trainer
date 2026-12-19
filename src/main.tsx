import { useEffect, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  AudioLines,
  ChartNoAxesColumn,
  Check,
  ChevronRight,
  CircleHelp,
  Clock3,
  Compass,
  Eye,
  Flame,
  Headphones,
  KeyboardMusic,
  Lightbulb,
  ListMusic,
  Maximize2,
  Moon,
  Pause,
  Piano as PianoIcon,
  Play,
  Plug,
  Radio,
  Settings2,
  SkipForward,
  SlidersHorizontal,
  Sun,
  Target,
  Timer,
  Volume2,
  X,
} from "lucide-react";
import { useInstrument } from "./instrument";
import Piano from "./Piano";
import {
  chordName,
  chordNotes,
  noteName,
  typeOf,
  voicing,
  pc,
  ROOTS,
  type Chord,
} from "./music";
import { useHistory } from "./history";
import {
  useTraining,
  defaults,
  levels,
  read,
  save,
  time,
  type Config,
} from "./training";
import Explorer from "./Explorer";
import Routine from "./Routine";
import Stats from "./Stats";
import Progressions from "./Progressions";
import Settings from "./Settings";
import Scope from "./Scope";
import "./style.css";
import "./secondary.css";

function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="dialogbody">
        <div className="cardhead">
          <h2>{title}</h2>
          <button aria-label="Tancar" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
const tabs = [
  {
    name: "Entrenador",
    icon: KeyboardMusic,
    title: "Entrenador d’acords",
    sub: "Practica el reconeixement i la construcció d’acords al piano.",
  },
  {
    name: "Explorador",
    icon: Compass,
    title: "Explorador d’acords",
    sub: "Explora les notes, els intervals i les disposicions de cada acord.",
  },
  {
    name: "Progressions",
    icon: ListMusic,
    title: "Entrenador de progressions",
    sub: "Practica els canvis d’acord i la conducció de veus.",
  },
  {
    name: "Estadístiques",
    icon: ChartNoAxesColumn,
    title: "Estadístiques",
    sub: "Consulta la teva evolució i el domini de cada acord.",
  },
];
function App() {
  const piano = useInstrument(),
    history = useHistory();
  const [progressKey, PK] = useState(0),
    [tab, T] = useState(0),
    [modal, M] = useState(""),
    [config, C] = useState<Config>(() => ({
      ...defaults,
      ...read("config", defaults),
    })),
    [light, L] = useState(() => read("light", false)),
    [labels, B] = useState(() => read("labels", true)),
    [full, F] = useState(() => read("full", false)),
    [routine, D] = useState(false),
    [simNote, N] = useState(60),
    [simVel, V] = useState(90);
  const notes = config.pedal
    ? [...new Set([...piano.pressed, ...piano.sustained])].sort((a, b) => a - b)
    : piano.pressed;
  const tr = useTraining(
      config,
      notes,
      piano.pressed,
      tab === 0 && !modal,
      history.records,
      history.record,
    ),
    ch = tr.ch,
    def = typeOf(ch);
  const recent = history.records.filter((a) => a.session === tr.session),
    hits = recent.filter((a) => a.outcome === "independent").length;
  const practical = config.practical || config.level === 5;
  const target = voicing(ch, {
    octave: 3,
    inversion: tr.inversion,
    style: tr.rootless ? "sense fonamental" : practical ? "pràctic" : "complet",
  });
  const names = chordNotes(ch);
  useEffect(() => {
    if (tr.success) piano.success();
  }, [tr.success, piano.success]);
  useEffect(() => {
    document.documentElement.dataset.theme = light ? "light" : "dark";
    save("light", light);
  }, [light]);
  function practice(c: Chord) {
    const next = {
      ...config,
      level: typeOf(c).level,
      roots: [c.root],
      types: [c.type],
      key: c.root,
    };
    C(next);
    T(0);
    tr.reset(c, next);
  }
  function choose(cfg: Config) {
    C(cfg);
    save("config", cfg);
    tr.reset(undefined, cfg);
    M("");
  }
  const hint = tr.solution
    ? target
        .map(
          (n) =>
            names[def.intervals.findIndex((i) => pc(i + ch.root) === pc(n))],
        )
        .join(" · ")
    : tr.hint || config.hints
      ? "Fonamental " + ROOTS[ch.root] + " · " + def.degrees.join(" – ")
      : "";
  const lastRecord = recent.at(-1);
  const status = tr.done
    ? "Sessió completada"
    : tr.paused
      ? "Sessió en pausa"
      : tr.success
        ? "Correcte!"
        : tr.locked
          ? "Allibera totes les tecles"
          : notes.length
            ? notes.map((n) => noteName(n, true)).join(" · ")
            : "Esperant notes";
  const nav = (i: number) => {
    T(i);
    M("");
  };
  return (
    <>
      <header className="top">
        <div className="topinner">
          <a className="brand" href="#entrenador" onClick={() => nav(0)}>
            <span className="brandmark">
              <PianoIcon size={24} />
            </span>
            Chord Trainer
          </a>
          <nav aria-label="Navegació principal">
            {tabs.map((t, i) => (
              <button
                key={i}
                className={tab === i ? "selected" : ""}
                onClick={() => nav(i)}
              >
                <t.icon />
                {t.name}
              </button>
            ))}
          </nav>
          <div className="utilities">
            <button
              title={light ? "Mode fosc" : "Mode clar"}
              aria-label={light ? "Mode fosc" : "Mode clar"}
              onClick={() => L(!light)}
            >
              {light ? <Moon /> : <Sun />}
            </button>
            <button
              aria-label="Pantalla completa"
              onClick={async () => {
                try {
                  if (document.fullscreenElement)
                    await document.exitFullscreen();
                  else await document.documentElement.requestFullscreen();
                } catch {
                  M("fullscreen");
                }
              }}
            >
              <Maximize2 />
            </button>
          </div>
        </div>
      </header>
      <main>
        <div className="pagehead">
          <div>
            <div className="eyebrow">
              <span className="tinyline" /> ESTUDI DE PIANO
            </div>
            <h1>{tabs[tab].title}</h1>
            <p>{tabs[tab].sub}</p>
          </div>
          <button
            className={"midibtn " + (piano.connected ? "online" : "")}
            onClick={() => M("midi")}
          >
            <span className="dot" />
            {piano.connected ? "MIDI connectat" : "MIDI desconnectat"}
            <Plug />
          </button>
        </div>
        {tab === 0 && (
          <>
            <div className="trainer-grid">
              <section
                className={"panel challenge " + (tr.success ? "won" : "")}
              >
                <div className="cardhead">
                  <span className="eyebrow">
                    <Target /> ACORD OBJECTIU
                  </span>
                  <span className="level">
                    <i />
                    Nivell {config.level} · {levels[config.level - 1]}
                  </span>
                </div>
                <div className="challenge-body">
                  <div className="chordtext">
                    <div className="symbol">{chordName(ch)}</div>
                    <h3>
                      {ROOTS[ch.root]} · {def.label}
                    </h3>
                    {tr.inversion !== undefined && (
                      <small>
                        Baix obligatori ·{" "}
                        {
                          names[
                            def.intervals.findIndex(
                              (i) => pc(i + ch.root) === pc(target[0]),
                            )
                          ]
                        }
                      </small>
                    )}
                    {tr.rootless &&
                      def.intervals.some((i) => i === 10 || i === 11) && (
                        <small>Voicing sense fonamental</small>
                      )}
                  </div>
                  <Scope intervals={def.intervals} />
                </div>
                <div className="feedback" aria-live="polite">
                  {tr.success ? <Check className="success-check" aria-hidden="true" /> : <span className="dot" />}
                  {status}
                  {tr.success && lastRecord && (
                    <span>
                      {" "}
                      ·{" "}
                      {(lastRecord.ms / 1000).toLocaleString("ca", {
                        maximumFractionDigits: 2,
                      })}{" "}
                      s ·{" "}
                      {lastRecord.outcome === "assisted"
                        ? "Amb ajuda"
                        : "Encert independent"}
                    </span>
                  )}
                  {hint && <span className="hint">{hint}</span>}
                  {tr.solution && config.level === 5 && (
                    <span>
                      Mà esquerra · {noteName(target[0], true)}　 Mà dreta ·{" "}
                      {target
                        .slice(1)
                        .map((n) => noteName(n, true))
                        .join(" · ")}
                    </span>
                  )}
                </div>
                <div className="actions challenge-actions">
                  <button className="mint" onClick={() => piano.play(target)}>
                    <Volume2 />
                    Escoltar acord
                  </button>
                  <button
                    disabled={tr.success || tr.done}
                    onClick={() => tr.setHint(!tr.hint)}
                  >
                    <Lightbulb />
                    {tr.hint ? "Ocultar pista" : "Mostrar pista"}
                  </button>
                  <button
                    disabled={tr.success || tr.done}
                    onClick={() => tr.setSolution(true)}
                  >
                    <Eye />
                    Mostrar solució
                  </button>
                </div>
              </section>
              <section className="panel session">
                <div className="cardhead">
                  <h2>
                    <Activity />
                    Sessió actual
                  </h2>
                  <button
                    className="iconbtn"
                    aria-label="Configurar pràctica"
                    onClick={() => M("settings")}
                  >
                    <SlidersHorizontal />
                  </button>
                </div>
                <div className="progressline">
                  <span>Exercici</span>
                  <strong>
                    {String(Math.min(tr.index + 1, config.count)).padStart(
                      2,
                      "0",
                    )}{" "}
                    <em>/ {String(config.count).padStart(2, "0")}</em>
                  </strong>
                </div>
                <progress
                  value={tr.done ? config.count : tr.index + 1}
                  max={config.count}
                />
                <div className="metrics">
                  <div>
                    <small>
                      <Target /> Encerts
                    </small>
                    <b>{hits}</b>
                  </div>
                  <div>
                    <small>
                      <Clock3 /> Temps
                    </small>
                    <b>{time(tr.clock)}</b>
                  </div>
                </div>
                <div className="session-controls">
                  {tr.done ? (
                    <button className="primary" onClick={() => tr.reset()}>
                      <Play />
                      Nova sessió
                    </button>
                  ) : (
                    <>
                      <button
                        className="pause"
                        onClick={() => tr.setPaused(!tr.paused)}
                      >
                        {tr.paused ? <Play /> : <Pause />}
                        {tr.paused ? "Reprendre" : "Pausar sessió"}
                      </button>
                      <button
                        disabled={tr.paused}
                        title={tr.success ? "Següent acord" : "Saltar acord"}
                        aria-label={
                          tr.success ? "Següent acord" : "Saltar acord"
                        }
                        onClick={() => tr.advance()}
                      >
                        <SkipForward />
                      </button>
                    </>
                  )}
                </div>
              </section>
            </div>
            <section className="panel keyboard">
              <div className="cardhead">
                <div>
                  <div className="eyebrow">
                    <span className="tinyline" /> INSTRUMENT
                  </div>
                  <h2>Teclat interactiu</h2>
                </div>
                <div className="keytools">
                  <button
                    aria-pressed={labels}
                    onClick={() => {
                      B(!labels);
                      save("labels", !labels);
                    }}
                  >
                    Etiquetes
                  </button>
                  <button
                    onClick={() => {
                      F(!full);
                      save("full", !full);
                    }}
                  >
                    {full ? "88 tecles" : "3 octaves"} <SlidersHorizontal />
                  </button>
                </div>
              </div>
              <Piano
                instrument={piano}
                target={target}
                root={ch.root}
                solution={tr.solution}
                allowed={def.intervals
                  .filter(
                    (i) =>
                      !(
                        tr.rootless &&
                        i === 0 &&
                        !target.some((n) => pc(n) === ch.root)
                      ),
                  )
                  .map((i) => pc(ch.root + i))}
                evaluated={notes.length > 0 || tr.solution}
                labels={labels}
                full={full}
              />
              <div className="legend">
                {[
                  "Fonamental",
                  "Correcta",
                  "Premuda",
                  "Incorrecta",
                  "Falta",
                ].map((l, i) => (
                  <span key={l}>
                    <i className={"k" + i} />
                    {l}
                  </span>
                ))}
              </div>
            </section>
          </>
        )}
        {tab === 1 && (
          <Explorer
            instrument={piano}
            practice={practice}
            labels={labels}
            full={full}
          />
        )}
        {tab === 2 && (
          <Progressions
            initialRoot={progressKey}
            notes={notes}
            play={piano.play}
            record={history.record}
            keyboard={(chord) => (
              <Piano instrument={piano} labels={labels} full={full}
                target={voicing(chord)} root={chord.root} evaluated={notes.length > 0} />
            )}
          />
        )}
        {tab === 3 && (
          <Stats records={history.records} importJSON={history.importJSON} />
        )}
        <section className="routinewrap panel">
          <button
            className="routine-toggle"
            aria-expanded={routine}
            onClick={() => D(!routine)}
          >
            <span className="routine-icon">
              <Timer />
            </span>
            <span>
              <b>Pràctica diària</b>
              <small>Rutina guiada i repte del dia</small>
            </span>
            <ChevronRight
              style={{ transform: routine ? "rotate(90deg)" : "" }}
            />
          </button>
          <div hidden={!routine}>
            <Routine
              level={read("config", defaults).level}
              records={history.records}
              onPractice={(r, t, p) => {
                if (p === "progressions") {
                  PK(r);
                  T(2);
                  return;
                }
                if (p === "improv") {
                  T(1);
                  return;
                }
                const next = {
                  ...config,
                  strict: p === "inversions",
                  types: [],
                  level: p === "warmup" ? 1 : read("config", defaults).level,
                };
                C(next);
                tr.reset({ root: r, type: t }, next);
                T(0);
              }}
            />
          </div>
        </section>
        <footer>
          <span>
            <Headphones /> Estudi de piano
          </span>
          <button onClick={() => M("help")}>
            <CircleHelp /> Guia del teclat
          </button>
        </footer>
      </main>
      {modal && (
        <Dialog
          close={() => M("")}
          title={
            modal === "midi"
              ? "Connexió MIDI"
              : modal === "settings"
                ? "Configuració de la pràctica"
                : modal === "help"
                  ? "Guia del teclat"
                  : "Pantalla completa"
          }
        >
          {modal === "settings" ? (
            <Settings config={config} onSave={choose} />
          ) : modal === "midi" ? (
            <div className="settings">
              <p>
                Connecta el piano per USB i permet l’accés als dispositius MIDI
                del navegador.
              </p>
              <button className="mint" onClick={() => void piano.connect()}>
                <Plug />
                Connectar dispositiu MIDI
              </button>
              {piano.error && <p role="status">{piano.error}</p>}
              <label>
                Entrada MIDI
                <select
                  value={piano.device}
                  onChange={(e) => piano.selectDevice(e.target.value)}
                >
                  <option value="">Teclat virtual</option>
                  {piano.inputs
                    .filter((x) => x.id !== "sim")
                    .map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                  <option value="sim">Dispositiu MIDI simulat</option>
                </select>
              </label>
              {piano.device === "sim" && (
                <>
                  <div className="formgrid">
                    <label>
                      Nota MIDI
                      <input
                        type="number"
                        min="0"
                        max="127"
                        value={simNote}
                        onChange={(e) =>
                          N(Math.max(0, Math.min(127, +e.target.value)))
                        }
                      />
                    </label>
                    <label>
                      Velocitat
                      <input
                        type="number"
                        value={simVel}
                        min="1"
                        max="127"
                        onChange={(e) =>
                          V(Math.max(1, Math.min(127, +e.target.value)))
                        }
                      />
                    </label>
                  </div>
                  <div className="actions">
                    <button
                      onClick={() => piano.simulate([144, simNote, simVel])}
                    >
                      Prémer nota
                    </button>
                    <button onClick={() => piano.simulate([128, simNote, 0])}>
                      Alliberar nota
                    </button>
                    <button
                      aria-pressed={piano.pedal}
                      onClick={() =>
                        piano.simulate([176, 64, piano.pedal ? 0 : 127])
                      }
                    >
                      Sustain
                    </button>
                  </div>
                  <p>Notes premudes · {piano.pressed.join(", ") || "—"}</p>
                </>
              )}
            </div>
          ) : modal === "help" ? (
            <p>
              Pots tocar les tecles del piano amb el ratolí o amb diversos dits.
              Prem A, S, D, F, G, H i J per tocar les tecles blanques de Do a
              Si. W, E, T, Y i U corresponen a les negres. Activa «Retenir
              notes» per construir un acord clicant una tecla rere l’altra. El
              dispositiu MIDI simulat també permet mantenir cada nota premuda
              fins que l’alliberis.
            </p>
          ) : (
            <p>
              El navegador ha denegat la pantalla completa. Obre l’aplicació en
              una pestanya pròpia.
            </p>
          )}
        </Dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
