import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { Instrument } from "./instrument";

const names = [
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
const black = (n: number) => [1, 3, 6, 8, 10].includes(n % 12);
const octave = (n: number) => Math.floor(n / 12) - 1;
const name = (n: number) => names[n % 12] + octave(n);
export interface PianoProps {
  instrument: Instrument;
  target?: number[];
  root?: number;
  solution?: boolean;
  allowed?: number[];
  evaluated?: boolean;
  labels?: boolean;
  full?: boolean;
  base?: number;
}

export default function Piano({
  instrument,
  target = [],
  allowed,
  root,
  solution = false,
  evaluated = false,
  labels = true,
  full = false,
  base = 48,
}: PianoProps) {
  const { pressed, sustained, press, release } = instrument;
  const [sticky, setSticky] = useState(false);
  const pointers = useRef(new Map<number, number>());
  const latched = useRef(new Set<number>());
  const tracked = [...pressed, ...sustained, ...(solution ? target : [])];
  const low = Math.min(...tracked),
    high = Math.max(...tracked);
  let first = base;
  if (low < first) first = Math.floor(low / 12) * 12;
  else if (high >= first + 36)
    first = Math.min(
      Math.floor(low / 12) * 12,
      Math.ceil((high - 35) / 12) * 12,
    );
  if (full) first = Math.min(21, low);
  let last = full ? Math.max(108, high) : Math.max(first + 35, high);
  first = Math.max(0, Math.min(first, 127));
  last = Math.min(127, last);
  if (black(first)) first--;
  if (black(last)) last++;
  const keys = Array.from({ length: last - first + 1 }, (_, i) => i + first);
  const whiteWidth = 1000 / keys.filter((n) => !black(n)).length;
  const height = 146;
  let whites = 0;
  const geometry = keys
    .map((n) => {
      const dark = black(n),
        w = dark ? whiteWidth * 0.6 : whiteWidth;
      const x = dark ? whites * whiteWidth - w / 2 : whites++ * whiteWidth;
      return { n, dark, w, x };
    })
    .sort((a, b) => +a.dark - +b.dark);
  const cells = new Set(allowed ?? target.map((n) => n % 12));
  const played = new Set([...pressed, ...sustained].map((n) => n % 12));
  const clearLatched = () => {
    for (const note of latched.current) release(note, "latch");
    latched.current.clear();
  };
  useEffect(() => {
    const clear = () => {
      pointers.current.forEach((n, id) => release(n, "pointer/" + id));
      pointers.current.clear();
      latched.current.forEach((n) => release(n, "latch"));
      latched.current.clear();
    };
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("blur", clear);
      clear();
    };
  }, [release]);
  const down = (e: ReactPointerEvent<SVGGElement>, n: number) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    if (sticky || e.shiftKey) {
      if (latched.current.has(n)) {
        release(n, "latch");
        latched.current.delete(n);
      } else {
        press(n, "latch");
        latched.current.add(n);
      }
      return;
    }
    pointers.current.set(e.pointerId, n);
    press(n, "pointer/" + e.pointerId);
  };
  const up = (id: number) => {
    const n = pointers.current.get(id);
    if (n !== undefined) {
      release(n, "pointer/" + id);
      pointers.current.delete(id);
    }
  };
  return (
    <div className="piano-instrument" style={{ minWidth: 0 }}>
      <svg
        role="group"
        aria-label="Piano interactiu"
        viewBox={"0 0 1000 " + height}
        preserveAspectRatio="none"
        style={{
          display: "block",
          width: "100%",
          height: "clamp(112px, 12vw, 172px)",
          touchAction: "none",
          userSelect: "none",
          background: "#222522",
          borderRadius: 7,
          overflow: "hidden",
        }}
        onPointerUp={(e) => up(e.pointerId)}
        onPointerCancel={(e) => up(e.pointerId)}
        onLostPointerCapture={(e) => up(e.pointerId)}
      >
        {geometry.map(({ n, dark, x, w }) => {
          const held = pressed.includes(n),
            ringing = sustained.includes(n),
            active = held || ringing;
          const expected = solution && target.includes(n);
          const alien = active && evaluated && !cells.has(n % 12);
          const correct = active && evaluated && cells.has(n % 12);
          const fundamental = (expected || correct) && root === n % 12;
          const missing = expected && evaluated && !played.has(n % 12);
          const fill = alien
            ? "#ed8384"
            : fundamental
              ? "#ecc86a"
              : correct
                ? "#5bc49a"
                : active
                  ? "#78ade5"
                  : missing
                    ? "#d0f0d7"
                    : expected
                      ? "#8bd0af"
                      : dark
                        ? "#262928"
                        : "#f0f1ec";
          const symbol = alien
            ? "×"
            : fundamental
              ? "◆"
              : correct
                ? "✓"
                : active
                  ? ringing
                    ? "◌"
                    : "●"
                  : missing
                    ? "○"
                    : expected
                      ? "·"
                      : "";
          const state = alien
            ? "aliena"
            : fundamental
              ? "fonamental"
              : correct
                ? "correcta"
                : held
                  ? "premuda"
                  : ringing
                    ? "sostinguda"
                    : missing
                      ? "pendent"
                      : expected
                        ? "de l’acord"
                        : "";
          const h = dark ? height * 0.63 : height,
            fg = dark && !active && !expected ? "#acb1ab" : "#27342c";
          const font = Math.min(dark ? 10 : 12, w * 0.39);
          return (
            <g
              key={n}
              role="button"
              aria-label={name(n) + (state ? ", " + state : "")}
              aria-pressed={held}
              data-note={n}
              onPointerDown={(e) => down(e, n)}
              style={{ cursor: "pointer" }}
            >
              <title>
                {name(n)}
                {state && " · " + state}
              </title>
              <rect
                x={x + 0.55}
                y={dark ? -1 : -2}
                width={w - 1.1}
                height={h + 1}
                rx={dark ? 2 : 3}
                fill={fill}
                stroke={missing ? "#46966b" : dark ? "#141816" : "#abb2a9"}
                strokeWidth={missing ? 2.8 : 0.9}
                strokeDasharray={missing ? "5 2" : undefined}
              />
              {dark && (
                <path
                  d={"M" + (x + 3) + "," + (h - 5) + " h" + (w - 6)}
                  stroke="#ffffff"
                  opacity=".14"
                  strokeWidth="2"
                />
              )}
              {!!symbol && (
                <text
                  x={x + w / 2}
                  y={h - (labels ? 29 : 14)}
                  fill={fg}
                  fontSize={Math.min(15, w * 0.58)}
                  textAnchor="middle"
                  aria-hidden="true"
                >
                  {symbol}
                </text>
              )}
              {labels && (
                <text
                  x={x + w / 2}
                  y={h - 12}
                  fill={fg}
                  opacity={dark ? 0.86 : 0.74}
                  fontFamily="system-ui,sans-serif"
                  fontSize={font}
                  fontWeight={n % 12 === 0 ? 700 : 500}
                  textAnchor="middle"
                  aria-hidden="true"
                >
                  {n % 12 === 0 ? name(n) : names[n % 12]}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          flexWrap: "wrap",
          marginTop: 10,
          fontSize: 12,
          opacity: 0.88,
        }}
      >
        <span>
          Ordinador · A–J, W E T Y U · {name(instrument.keyboardBase)}
        </span>
        <button
          type="button"
          aria-pressed={sticky}
          title="Conserva cada nota fins al clic següent per construir un acord amb el ratolí."
          onClick={() => {
            clearLatched();
            setSticky(!sticky);
          }}
          style={{
            background: "transparent",
            color: "inherit",
            border: "1px solid currentColor",
            borderRadius: 6,
            padding: "4px 8px",
            fontSize: 12,
            cursor: "pointer",
          }}
        >
          Retenir notes {sticky ? "✓" : "○"}
        </button>
      </div>
    </div>
  );
}
