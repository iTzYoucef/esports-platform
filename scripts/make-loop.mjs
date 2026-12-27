#!/usr/bin/env node
/**
 * Turns one generated clip into a web-ready seamless loop.
 *
 *   node scripts/make-loop.mjs <input.mp4> <id> [--fade 1] [--black 0.06] [--height 720]
 *
 * The last <fade> seconds dissolve into the first ones, so the final frame meets
 * the opening frame. Levels below <black> are crushed to true #000000, and the
 * sound track is dropped. Needs ffmpeg on the PATH.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    fade: { type: "string", default: "1" },
    black: { type: "string", default: "0.06" },
    height: { type: "string", default: "720" },
    out: { type: "string", default: path.join(import.meta.dirname, "..", "public", "videos") },
  },
});
const [input, id] = positionals;
const [fade, black, height] = [values.fade, values.black, values.height].map(Number);
if (!input || !/^[a-z0-9-]+$/.test(id ?? "") || !(fade > 0) || !(black >= 0 && black < 0.5) || !(height > 0)) {
  console.error("Usage: node scripts/make-loop.mjs <input.mp4> <id> [--fade 1] [--black 0.06] [--height 720]");
  process.exit(1);
}

const run = (cmd, args) => execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
const duration = Number(run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "format=duration", "-of", "csv=p=0", input]));
if (!(duration > fade * 2)) {
  console.error(`The clip is ${duration}s long; it has to be longer than twice the fade (${fade * 2}s).`);
  process.exit(1);
}

mkdirSync(values.out, { recursive: true });
const file = (ext) => path.join(values.out, `${id}.${ext}`);

// Body starts after the fade; its tail dissolves into the clip's own opening.
const filter = [
  `[0:v]fps=24,scale=-2:${height},colorlevels=rimin=${black}:gimin=${black}:bimin=${black},split[a][b]`,
  `[a]trim=start=${fade},setpts=PTS-STARTPTS[body]`,
  `[b]trim=end=${fade},setpts=PTS-STARTPTS[head]`,
  `[body][head]xfade=transition=fade:duration=${fade}:offset=${duration - 2 * fade},format=yuv420p[v]`,
].join(";");
const base = ["-y", "-v", "error", "-i", input, "-filter_complex", filter, "-map", "[v]", "-an"];

run("ffmpeg", [...base, "-c:v", "libx264", "-preset", "slow", "-crf", "24", "-movflags", "+faststart", file("mp4")]);
run("ffmpeg", [...base, "-c:v", "libvpx-vp9", "-crf", "36", "-b:v", "0", "-row-mt", "1", "-cpu-used", "2", file("webm")]);
run("ffmpeg", ["-y", "-v", "error", "-i", file("mp4"), "-frames:v", "1", "-q:v", "5", file("jpg")]);

for (const ext of ["webm", "mp4", "jpg"]) console.log(`${file(ext)}  ${Math.round(statSync(file(ext)).size / 1024)} KB`);
console.log(`Now switch it on in src/data/videos.ts with clip("${id}").`);
