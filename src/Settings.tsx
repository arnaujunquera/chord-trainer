import { useState } from "react";
import { ROOTS, TYPES } from "./music";
import { type Config, levels } from "./training";
export default function Settings({
  config,
  onSave,
}: {
  config: Config;
  onSave: (c: Config) => void;
}) {
  const [c, S] = useState(config);
  function set<K extends keyof Config>(k: K, v: Config[K]) {
    S({ ...c, [k]: v });
  }
  const numeric = (
    key: "count" | "minutes" | "limit" | "stable" | "delay",
    label: string,
    min: number,
    max: number,
  ) => (
    <label>
      {label}
      <input
        type="number"
        value={c[key]}
        min={min}
        max={max}
        required
        onChange={(e) => set(key, Number(e.target.value))}
      />
    </label>
  );
  return (
    <form
      className="settings"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(c);
      }}
    >
      <label>
        Nivell
        <select
          value={c.level}
          onChange={(e) => S({ ...c, level: +e.target.value, types: [] })}
        >
          {levels.map((n, i) => (
            <option value={i + 1} key={n}>
              {i + 1} · {n}
            </option>
          ))}
        </select>
      </label>
      <fieldset>
        <legend>Fonamentals</legend>
        <div className="choices">
          {ROOTS.map((n, i) => (
            <button
              type="button"
              key={n}
              aria-pressed={c.roots.includes(i)}
              onClick={() =>
                set(
                  "roots",
                  c.roots.includes(i)
                    ? c.roots.length > 1
                      ? c.roots.filter((v) => v !== i)
                      : c.roots
                    : [...c.roots, i],
                )
              }
            >
              {n}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>
          Tipus d’acords · totes les varietats del nivell per defecte
        </legend>
        <div className="choices">
          {TYPES.filter((t) =>
            c.level === 5 ? t.level >= 2 : t.level === c.level,
          ).map((t) => (
            <button
              type="button"
              key={t.id}
              aria-pressed={c.types.includes(t.id)}
              onClick={() =>
                set(
                  "types",
                  c.types.includes(t.id)
                    ? c.types.filter((v) => v !== t.id)
                    : [...c.types, t.id],
                )
              }
            >
              {t.label}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="formgrid">
        <label>
          Ordre de pràctica
          <select value={c.mode} onChange={(e) => set("mode", e.target.value)}>
            {[
              "Aleatori adaptatiu",
              "Tonalitat fixa",
              "Cercle de quintes",
              "Repàs dels errors",
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Tonalitat
          <select value={c.key} onChange={(e) => set("key", +e.target.value)}>
            {ROOTS.map((v, i) => (
              <option value={i} key={i}>
                {v}
              </option>
            ))}
          </select>
        </label>
        {numeric("count", "Exercicis", 1, 500)}
        {numeric("minutes", "Durada en minuts (0 = lliure)", 0, 240)}
        {numeric("limit", "Límit per acord en segons (0 = lliure)", 0, 600)}
        {numeric("stable", "Estabilitat (ms)", 50, 3000)}
        {numeric("delay", "Retard d’avanç (ms)", 0, 10000)}
      </div>
      {(
        [
          ["auto", "Avanç automàtic"],
          ["hints", "Pistes automàtiques"],
          ["pedal", "Avalua també les notes de sustain"],
          ["strict", "Exigeix el baix de la inversió indicada"],
          ["flexible", "Permet ometre la cinquena justa"],
          ["practical", "Voicing pràctic amb extensions opcionals"],
          [
            "rootless",
            "Voicing avançat sense fonamental (sèptimes i extensions)",
          ],
        ] as const
      ).map(([k, l]) => (
        <label className="check" key={k}>
          <input
            type="checkbox"
            checked={c[k]}
            onChange={(e) => set(k, e.target.checked)}
          />
          {l}
        </label>
      ))}
      <button className="primary">Aplica i inicia la sessió</button>
    </form>
  );
}
