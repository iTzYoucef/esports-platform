/** One pip per place in the draw, filled as players register. */
export default function Places({ taken, max }: { taken: number; max: number }) {
  return (
    <div>
      <div className="text-sm"><span className="font-semibold">{taken}</span> of {max} places taken</div>
      <div className="mt-2 flex max-w-56 flex-wrap gap-1" aria-hidden>
        {max <= 64
          ? Array.from({ length: max }, (_, i) => (
              <span key={i} className={`size-2.5 rounded-full ${i < taken ? "bg-accent-cyan" : "bg-white/20"}`} />
            ))
          : <span className="h-2.5 w-full rounded-full bg-white/20"><span className="block h-full rounded-full bg-accent-cyan" style={{ width: `${(taken / max) * 100}%` }} /></span>}
      </div>
    </div>
  );
}
