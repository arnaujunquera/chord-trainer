import { useMemo, useRef, useState } from "react";
import { ROOTS, TYPES, chordName } from "./music";
import {
  type Attempt,
  encodeHistory,
  historyCSV,
  localDay,
  summary,
} from "./history";
import "./secondary.css";

const seconds = (ms: number | null) =>
  ms === null
    ? "—"
    : (ms / 1000).toLocaleString("ca", { maximumFractionDigits: 2 }) + " s";
const ratio = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const percent = (a: number, b: number) => (b ? ratio(a, b) + " %" : "—");
const duration = (ms: number) =>
  ms >= 3600000
    ? Math.floor(ms / 3600000) +
      " h " +
      Math.floor((ms % 3600000) / 60000) +
      " min"
    : ms >= 60000
      ? Math.floor(ms / 60000) + " min"
      : seconds(ms);
function download(name: string, data: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type })),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}
function bucket(
  rows: Attempt[],
  key: (r: Attempt) => string,
): Map<string, Attempt[]> {
  const groups = new Map<string, Attempt[]>();
  for (const r of rows) {
    const id = key(r);
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id)!.push(r);
  }
  return groups;
}
function mastery(rows: Attempt[]) {
  return ratio(
    rows.filter((r) => r.outcome === "independent").length,
    rows.length,
  );
}
export default function Stats({
  records,
  importJSON,
}: {
  records: Attempt[];
  importJSON: (s: string) => void;
}) {
  const [message, setMessage] = useState(""),
    [point, setPoint] = useState<string | null>(null);
  const [trend, setTrend] = useState("encerts"),
    [group, setGroup] = useState("arrel");
  const upload = useRef<HTMLInputElement>(null);
  const s = useMemo(() => summary(records), [records]);
  const cells = useMemo(
    () => bucket(records, (r) => r.root + "|" + r.type),
    [records],
  );
  const grouped = useMemo(
    () => bucket(records, (r) => (group === "arrel" ? ROOTS[r.root] : r.type)),
    [records, group],
  );
  const days = useMemo(
    () =>
      [...bucket(records, (r) => localDay(r.at))].sort(([a], [b]) =>
        a.localeCompare(b),
      ),
    [records],
  );
  const difficult = [...cells.values()]
    .sort(
      (a, b) =>
        mastery(a) - mastery(b) ||
        (summary(b).mean ?? 0) - (summary(a).mean ?? 0),
    )
    .slice(0, 6);
  const late = days
    .slice(-20)
    .map(([date, rows]) => ({
      date,
      value: trend === "encerts" ? mastery(rows) : summary(rows).mean,
    }));
  const max =
    trend === "encerts" ? 100 : Math.max(1, ...late.map((d) => d.value ?? 0));
  const metrics = [
    ["Acords practicats", s.total],
    ["Encerts independents", percent(s.independent, s.total)],
    ["Resolts amb ajuda", percent(s.assisted, s.total)],
    ["Dies consecutius", s.streak],
    ["Temps mitjà", seconds(s.mean)],
    ["Temps medià", seconds(s.median)],
    ["Millor temps", seconds(s.best)],
    ["Temps de pràctica", duration(s.activeMs)],
  ];
  return (
    <section className="secondary">
      <div className="stat-metrics">
        {metrics.map(([label, value]) => (
          <div key={label} className="sec-card">
            <small>{label}</small>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="sec-card">
        <div className="sec-head">
          <h2>Evolució de la pràctica</h2>
          <select
            aria-label="Mètrica del gràfic"
            value={trend}
            onChange={(e) => setTrend(e.target.value)}
          >
            <option value="encerts">Encerts independents</option>
            <option value="velocitat">Temps mitjà de resposta</option>
          </select>
        </div>
        {late.length ? (
          <div
            className="trend-chart"
            role="list"
            aria-label="Últims vint dies de pràctica"
          >
            {late.map((d) => (
              <div role="listitem" key={d.date} className="trend-day">
                <strong>
                  {trend === "encerts" ? d.value + "%" : seconds(d.value)}
                </strong>
                <div>
                  <i
                    style={{
                      height:
                        (d.value === null
                          ? 0
                          : Math.max(2, (d.value / max) * 100)) + "%",
                    }}
                  />
                </div>
                <small>
                  {d.date.slice(8)}/{d.date.slice(5, 7)}
                </small>
              </div>
            ))}
          </div>
        ) : (
          <p>
            Completa el primer exercici per veure l’evolució dels encerts i del
            temps de resposta.
          </p>
        )}
      </div>
      <div className="sec-card">
        <h2>Mapa de domini</h2>
        <p>
          Percentatge d’encerts independents per acord. Selecciona una cel·la
          per consultar-ne els intents.
        </p>
        <div className="heat-scroll">
          <table className="heat-table">
            <thead>
              <tr>
                <th>Tipus</th>
                {ROOTS.map((r) => (
                  <th key={r}>{r}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TYPES.map((t) => (
                <tr key={t.id}>
                  <th>{t.id === "maj" ? "Major" : t.id}</th>
                  {ROOTS.map((r, i) => {
                    const key = i + "|" + t.id,
                      rows = cells.get(key) ?? [],
                      value = mastery(rows);
                    const label =
                      chordName({ root: i, type: t.id }) +
                      " · " +
                      (rows.length
                        ? value + " % · " + rows.length + " intents"
                        : "Pendent de pràctica");
                    return (
                      <td key={r}>
                        <button
                          aria-label={label}
                          title={label}
                          className={
                            "heat-cell heat-" +
                            (rows.length
                              ? value < 40
                                ? "low"
                                : value < 80
                                  ? "mid"
                                  : "high"
                              : "none")
                          }
                          onClick={() => setPoint(label)}
                        >
                          {rows.length ? value : "·"}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="heat-key">
          <span>· Pendent</span>
          <span className="heat-low">0–39 %</span>
          <span className="heat-mid">40–79 %</span>
          <span className="heat-high">80–100 %</span>
        </div>
        {point && <p role="status">{point}</p>}
      </div>
      <div className="sec-pair">
        <div className="sec-card">
          <div className="sec-head">
            <h2>Domini</h2>
            <select
              value={group}
              aria-label="Agrupa el domini"
              onChange={(e) => setGroup(e.target.value)}
            >
              <option value="arrel">Per fonamental</option>
              <option value="tipus">Per tipus</option>
            </select>
          </div>
          {[...grouped].map(([label, rows]) => (
            <div className="mastery-row" key={label}>
              <span>{label}</span>
              <progress max={100} value={mastery(rows)} />
              <b>{mastery(rows)} %</b>
            </div>
          ))}
          {!records.length && <p>Encara no hi ha acords practicats.</p>}
        </div>
        <div className="sec-card">
          <h2>Acords més difícils</h2>
          {difficult.map((rows) => (
            <div className="mastery-row" key={chordName(rows[0])}>
              <b>{chordName(rows[0])}</b>
              <span>{rows.length} intents</span>
              <strong>{mastery(rows)} %</strong>
            </div>
          ))}
          {!difficult.length && (
            <p>Els acords que necessiten repàs apareixeran aquí.</p>
          )}
        </div>
      </div>
      <div className="sec-card">
        <h2>Historial de sessions</h2>
        {[...bucket(records, (r) => r.session).values()]
          .sort((a, b) => b[b.length - 1].at - a[a.length - 1].at)
          .slice(0, 12)
          .map((rows) => (
            <div className="mastery-row" key={rows[0].session}>
              <span>
                {new Date(rows[0].at).toLocaleString("ca", {
                  dateStyle: "short",
                  timeStyle: "short",
                })}
              </span>
              <span>{rows.length} exercicis</span>
              <b>{mastery(rows)} %</b>
            </div>
          ))}
        <div className="sec-actions">
          <button
            onClick={() =>
              download(
                "chord-trainer.json",
                encodeHistory(records),
                "application/json",
              )
            }
          >
            Exporta JSON
          </button>
          <button onClick={() => upload.current?.click()}>Importa JSON</button>
          <button
            onClick={() =>
              download(
                "historial.csv",
                historyCSV(records),
                "text/csv;charset=utf-8",
              )
            }
          >
            Exporta CSV
          </button>
        </div>
        <input
          ref={upload}
          hidden
          type="file"
          accept=".json,application/json"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            try {
              importJSON(await file.text());
              setMessage(
                "Historial incorporat. Els intents duplicats es conserven una sola vegada.",
              );
            } catch {
              setMessage(
                "No s’ha pogut importar el fitxer. Comprova que sigui un historial JSON de Chord Trainer.",
              );
            }
          }}
        />
        <p role="status">{message}</p>
      </div>
    </section>
  );
}
