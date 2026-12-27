"use client";
import { useState } from "react";
import FormatMark from "@/components/ui/FormatMark";

const FORMATS = [
  { type: "Cup", name: "Cup", cloud: "bracket", text: "Straight knockout. Lose once and you are out, so every match is a final." },
  { type: "League", name: "League", cloud: "table", text: "Everyone plays everyone. Three points for a win, one for a draw, and the table decides." },
  { type: "Group Stage + Knockout", name: "Groups and knockout", cloud: "groups", text: "Groups of four, then the best go through to a bracket. The way the big ones are played." },
];

/** Choosing a format reshapes the particles into it. */
export default function FormatPicker() {
  const [chosen, setChosen] = useState(0);
  return (
    <section className="wrap relative z-10 grid items-center gap-x-6 gap-y-6 py-20 lg:min-h-svh lg:grid-cols-12 lg:py-24">
      <div className="lg:col-span-6">
        <h2 className="melt display text-[clamp(2.1rem,4.3vw,4.1rem)]">Three ways to play</h2>
        <div className="mt-8 divide-y divide-border-subtle">
          {FORMATS.map((f, i) => (
            <div key={f.type} onPointerEnter={(e) => e.pointerType === "mouse" && setChosen(i)}>
              <button
                onClick={() => setChosen(i)} onFocus={() => setChosen(i)} aria-expanded={i === chosen}
                className={`display block w-full py-5 text-left text-[clamp(1.6rem,2.8vw,2.7rem)] transition-colors duration-300 ${i === chosen ? "text-accent-cyan" : "text-quiet hover:text-foreground"}`}
              >
                {f.name}
              </button>
              <div className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(.16,1,.3,1)] ${i === chosen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                <p className="max-w-lg overflow-hidden text-lg text-zinc-300"><span className="block pb-6">{f.text}</span></p>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div data-morph={FORMATS[chosen].cloud} className="flex h-[70vw] items-center justify-center lg:col-span-5 lg:col-start-8 lg:h-[min(36rem,70svh)]">
        <FormatMark type={FORMATS[chosen].type} className="morph-still w-3/4 text-bone" />
      </div>
    </section>
  );
}
