import { useId, memo } from "react";
function Scope({ intervals }: { intervals: number[] }) {
  const id = useId().replace(/:/g, "");
  const curves = Array.from({ length: 19 }, (_, j) =>
    Array.from({ length: 161 }, (_, i) => {
      const x = i * 2.7;
      const envelope = Math.pow(Math.sin((Math.PI * i) / 160), 1.1);
      const y =
        88 +
        envelope *
          (Math.sin(i * 0.071 + j * 0.119) * 37 +
            Math.sin(i * 0.137 + j * 0.23 + intervals.length) * 16 +
            Math.sin(i * 0.028) * 7) +
        (j - 9) * 2.1;
      return (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
    }).join(" "),
  );
  return (
    <svg
      className="scope"
      viewBox="0 0 432 178"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <pattern id={id} width="21" height="21" patternUnits="userSpaceOnUse">
          <path
            d="M21 0H0V21"
            fill="none"
            stroke="currentColor"
            opacity=".14"
          />
        </pattern>
        <linearGradient id={id + "g"}>
          <stop stopColor="#65c5a1" stopOpacity=".06" />
          <stop offset=".23" stopColor="#66bfa0" />
          <stop offset=".71" stopColor="#a5efbd" />
          <stop offset="1" stopColor="#77bda2" stopOpacity=".05" />
        </linearGradient>
      </defs>
      <rect width="432" height="178" fill={"url(#" + id + ")"} />
      <path
        d="M0 89H432"
        stroke="currentColor"
        opacity=".22"
        strokeDasharray="2 4"
      />
      {curves.map((d, i) => (
        <path
          key={i}
          d={d}
          fill="none"
          stroke={"url(#" + id + "g)"}
          strokeWidth={i % 4 === 0 ? "1.25" : ".8"}
        />
      ))}
    </svg>
  );
}

export default memo(Scope);
