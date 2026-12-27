import { getTournamentById } from "@/lib/tournament-store";

const escapeText = (s: string) => s.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n");
const day = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, "");

export async function GET(request: Request) {
  const url = new URL(request.url);
  const t = await getTournamentById(url.searchParams.get("id") || "");
  const start = new Date(`${t?.startDate}T00:00:00Z`);
  if (!t || Number.isNaN(start.getTime())) return new Response("Not found", { status: 404 });

  const body = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//esports-dz//tournaments//EN", "BEGIN:VEVENT",
    `UID:${t.id}@esports-dz`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d{3}/g, "")}`,
    `DTSTART;VALUE=DATE:${day(start)}`,
    `DTEND;VALUE=DATE:${day(new Date(start.getTime() + 86400000))}`,
    `SUMMARY:${escapeText(t.name)}`,
    `DESCRIPTION:${escapeText(`${t.game ? `${t.game}. ` : ""}${t.type}, ${t.matchFormat}`)}`,
    `URL:${url.origin}/tournaments/${t.id}`,
    "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");

  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="tournament.ics"',
    },
  });
}
