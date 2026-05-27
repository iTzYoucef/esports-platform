import React from "react";

export const I = ({ d, s = 20, c = "" }: { d: string; s?: number; c?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={s} height={s} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={c}>
    {d.split("|").map((p, i) => <path key={i} d={p} />)}
  </svg>
);
