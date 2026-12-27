import { NextResponse } from "next/server";
import { getCareers, getSummaries } from "@/lib/queries";

export async function GET() {
  const [careers, summaries] = await Promise.all([getCareers(), getSummaries()]);
  return NextResponse.json({
    players: careers.map((p) => ({ id: p.id, name: p.name, detail: p.country })),
    tournaments: summaries.map((t) => ({ id: t.id, name: t.name, detail: t.type })),
  });
}
