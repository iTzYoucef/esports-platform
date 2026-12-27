const LABEL = { W: "Win", D: "Draw", L: "Loss" };
const STYLE = { W: "bg-accent-cyan text-ink", D: "bg-white/25 text-foreground", L: "bg-live text-white" };

/** Last five results, oldest on the left. Expects newest-first input. */
export default function Form({ results }: { results: ("W" | "D" | "L")[] }) {
  const recent = results.slice(0, 5).reverse();
  if (recent.length === 0) return <span className="text-zinc-400">No matches</span>;
  return (
    <span className="inline-flex gap-0.5 sm:gap-1">
      {recent.map((r, i) => (
        <span key={i} title={LABEL[r]} className={`inline-flex size-5 sm:size-6 items-center justify-center rounded text-xs font-bold ${STYLE[r]}`}>{r}</span>
      ))}
    </span>
  );
}
