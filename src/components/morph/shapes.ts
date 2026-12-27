/**
 * Point clouds the particles pour into. Each is `count` particles packed as
 * [x, y, z, brightness], fitting a 2 x 2 box around the origin unless noted.
 */
export interface Cloud {
  data: Float32Array;
  /** Turns all the way round, sways gently, or stays put. */
  motion: "spin" | "sway" | "none";
}

type Point = [number, number, number, number];
type Sampler = () => Point;

const TAU = Math.PI * 2;
const rand = (a: number, b: number) => a + Math.random() * (b - a);

function fill(count: number, parts: [share: number, Sampler][]): Float32Array {
  const data = new Float32Array(count * 4);
  const total = parts.reduce((sum, [share]) => sum + share, 0);
  let i = 0;
  parts.forEach(([share, sample], n) => {
    const end = n === parts.length - 1 ? count : Math.min(count, i + Math.round((share / total) * count));
    for (; i < end; i++) data.set(sample(), i * 4);
  });
  return data;
}

/** A surface turned around the vertical axis; points of the profile are [radius, y]. */
function turned(profile: [number, number][], lum: number): Sampler {
  const pieces = profile.slice(1).map((b, i) => {
    const a = profile[i];
    return { a, b, area: ((a[0] + b[0]) / 2 + 0.01) * Math.hypot(b[0] - a[0], b[1] - a[1]) };
  });
  const total = pieces.reduce((s, p) => s + p.area, 0);
  return () => {
    let pick = Math.random() * total;
    const piece = pieces.find((p) => (pick -= p.area) <= 0) ?? pieces[pieces.length - 1];
    const t = Math.random(), angle = Math.random() * TAU;
    const r = piece.a[0] + (piece.b[0] - piece.a[0]) * t;
    return [Math.cos(angle) * r, piece.a[1] + (piece.b[1] - piece.a[1]) * t, Math.sin(angle) * r, lum * rand(0.55, 1)];
  };
}

function bar(x0: number, x1: number, y: number, half: number, lum: number): Sampler {
  return () => {
    // Denser on the outline, so it reads as a solid block.
    const edge = Math.random() < 0.45;
    const x = edge && Math.random() < 0.2 ? (Math.random() < 0.5 ? x0 : x1) : rand(x0, x1);
    const v = edge ? (Math.random() < 0.5 ? -half : half) : rand(-half, half);
    return [x, y + v, rand(-0.07, 0.07), lum * (edge ? 1 : 0.6)];
  };
}

function wire(points: [number, number][], lum = 0.8): Sampler {
  const legs = points.slice(1).map((b, i) => ({ a: points[i], b, length: Math.hypot(b[0] - points[i][0], b[1] - points[i][1]) }));
  const total = legs.reduce((s, l) => s + l.length, 0);
  return () => {
    let pick = Math.random() * total;
    const leg = legs.find((l) => (pick -= l.length) <= 0) ?? legs[legs.length - 1];
    const t = Math.random(), angle = Math.random() * TAU, r = 0.022;
    return [leg.a[0] + (leg.b[0] - leg.a[0]) * t + Math.cos(angle) * r, leg.a[1] + (leg.b[1] - leg.a[1]) * t + Math.sin(angle) * r, rand(-0.03, 0.03), lum * rand(0.7, 1)];
  };
}

function ball(x: number, y: number, radius: number, lum = 1): Sampler {
  return () => {
    const u = rand(-1, 1), angle = Math.random() * TAU, s = Math.sqrt(1 - u * u);
    return [x + radius * s * Math.cos(angle), y + radius * u, radius * s * Math.sin(angle), lum * rand(0.7, 1)];
  };
}

function trophy(count: number): Cloud {
  const cup = turned([[0.02, -0.08], [0.2, -0.04], [0.4, 0.14], [0.5, 0.42], [0.54, 0.78], [0.56, 0.9], [0.5, 0.9]], 0.95);
  const stem = turned([[0.07, -0.08], [0.06, -0.3], [0.1, -0.38], [0.06, -0.44], [0.08, -0.56]], 0.8);
  const base = turned([[0.08, -0.56], [0.34, -0.6], [0.36, -0.68], [0.42, -0.7], [0.42, -0.94], [0, -0.94]], 0.6);
  const handle: Sampler = () => {
    const side = Math.random() < 0.5 ? -1 : 1, a = rand(-1.75, 1.45), b = Math.random() * TAU, r = 0.036;
    const reach = 0.27 + Math.cos(b) * r;
    return [side * (0.52 + Math.cos(a) * reach), 0.5 + Math.sin(a) * reach * 1.08, Math.sin(b) * r, rand(0.6, 0.95)];
  };
  return { data: fill(count, [[5, cup], [1, stem], [2.4, base], [1.5, handle]]), motion: "spin" };
}

function bracket(count: number): Cloud {
  const y = [0.72, 0.24, -0.24, -0.72];
  return {
    data: fill(count, [
      [3, wire([[-0.98, y[0]], [-0.45, y[0]], [-0.45, y[1]], [-0.98, y[1]]])],
      [3, wire([[-0.98, y[2]], [-0.45, y[2]], [-0.45, y[3]], [-0.98, y[3]]])],
      [3, wire([[-0.45, 0.48], [0.12, 0.48], [0.12, -0.48], [-0.45, -0.48]])],
      [1.1, wire([[0.12, 0], [0.58, 0]])],
      ...y.map((v): [number, Sampler] => [0.5, ball(-0.98, v, 0.055, 0.8)]),
      [3, ball(0.78, 0, 0.21)],
    ]),
    motion: "sway",
  };
}

function table(count: number): Cloud {
  const rows = [0.66, 0.22, -0.22, -0.66];
  return {
    data: fill(count, rows.flatMap((y, i): [number, Sampler][] => [
      [0.8, ball(-0.82, y, 0.1, i === 0 ? 1 : 0.75)],
      [3 - i * 0.5, bar(-0.55, 0.95 - i * 0.32, y, 0.09, i === 0 ? 1 : 0.7)],
    ])),
    motion: "sway",
  };
}

function groups(count: number): Cloud {
  const frame = (cy: number) => wire([[-0.98, cy - 0.32], [-0.3, cy - 0.32], [-0.3, cy + 0.32], [-0.98, cy + 0.32], [-0.98, cy - 0.32]]);
  const seats = (cy: number) => [[-0.81, 0.13], [-0.47, 0.13], [-0.81, -0.13], [-0.47, -0.13]].map(([x, y]): [number, Sampler] => [0.6, ball(x, cy + y, 0.065, 0.85)]);
  return {
    data: fill(count, [
      [3, frame(0.48)], [3, frame(-0.48)], ...seats(0.48), ...seats(-0.48),
      [2.6, wire([[-0.3, 0.48], [0.14, 0.48], [0.14, -0.48], [-0.3, -0.48]])],
      [1, wire([[0.14, 0], [0.58, 0]])],
      [3, ball(0.78, 0, 0.21)],
    ]),
    motion: "sway",
  };
}

/** Loose dust across the whole window; its unit is half the window. */
function dust(count: number): Cloud {
  return { data: fill(count, [[1, () => [rand(-1.1, 1.1), rand(-1.1, 1.1), rand(-0.5, 0.5), rand(0.02, 0.3) * Math.random()]]]), motion: "none" };
}

export const CLOUDS = { trophy, bracket, table, groups, dust };
export type CloudName = keyof typeof CLOUDS | "controller";
