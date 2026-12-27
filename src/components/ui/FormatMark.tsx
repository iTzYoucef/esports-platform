/** Small diagram of how a tournament format works. */
export default function FormatMark({ type, className = "" }: { type: string; className?: string }) {
  return (
    <svg viewBox="0 0 120 80" className={className} fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" aria-hidden>
      {type === "Cup" && (
        <>
          <path d="M6 10H34V30H6M6 50H34V70H6M34 20H64V60H34M64 40H92" />
          <circle cx="102" cy="40" r="9" fill="currentColor" stroke="none" />
        </>
      )}
      {type === "League" && (
        <>
          {[12, 31, 50, 69].map((y, i) => (
            <g key={y}>
              <circle cx="14" cy={y} r="5" fill="currentColor" stroke="none" />
              <path d={`M30 ${y}H${112 - i * 20}`} strokeWidth="7" />
            </g>
          ))}
        </>
      )}
      {type !== "Cup" && type !== "League" && (
        <>
          <rect x="5" y="6" width="34" height="28" rx="3" />
          <rect x="5" y="46" width="34" height="28" rx="3" />
          <path d="M39 20H66V60H39M66 40H92" />
          <circle cx="102" cy="40" r="9" fill="currentColor" stroke="none" />
        </>
      )}
    </svg>
  );
}
