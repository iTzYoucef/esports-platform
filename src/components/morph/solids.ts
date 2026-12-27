import { bodyDistance, STICK } from "@/components/controller/model";

/**
 * The solids the water settles into, as signed distances (negative
 * inside), each fitting a box of HALF. They are sampled once onto a grid that
 * the shader reads as a 3D texture.
 */
export const HALF = [1.15, 1.15, 0.62] as const;
export const GRID = [84, 84, 46] as const;
/** The controller is modelled in its own, larger units. */
export const CONTROLLER_UNIT = 1.75;

type Distance = (x: number, y: number, z: number) => number;
type P2 = readonly [number, number];

const join = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - (h * h * k) / 4;
};
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Distance to a pipe through the given points, flat in depth. */
function pipe(points: P2[], radius: number): Distance {
  return (x, y, z) => {
    let best = Infinity;
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1], [bx, by] = points[i];
      const ex = bx - ax, ey = by - ay;
      const t = clamp01(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey));
      best = Math.min(best, (x - ax - ex * t) ** 2 + (y - ay - ey * t) ** 2);
    }
    return Math.sqrt(best + z * z) - radius;
  };
}

const ball = (cx: number, cy: number, r: number): Distance => (x, y, z) => Math.hypot(x - cx, y - cy, z) - r;

const slab = (x0: number, x1: number, cy: number, half: number): Distance => (x, y, z) => {
  const r = half * 0.75;
  const qx = Math.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + r, qy = Math.abs(y - cy) - half + r, qz = Math.abs(z) - 0.1 + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
};

/** Parts run together where they touch, like beads of the same liquid. */
const pour = (parts: Distance[], k = 0.07): Distance => (x, y, z) => parts.reduce((d, part) => join(d, part(x, y, z), k), 10);

/** Half of the cup's cross-section: radius and height, hollow on top. */
const CUP: P2[] = [
  [0, -0.96], [0.44, -0.96], [0.44, -0.76], [0.35, -0.7], [0.13, -0.62], [0.075, -0.5], [0.12, -0.41], [0.075, -0.31],
  [0.09, -0.16], [0.28, -0.06], [0.45, 0.16], [0.54, 0.48], [0.58, 0.94], [0.49, 0.94], [0.45, 0.5], [0.35, 0.22], [0, 0.08],
];

function trophy(x: number, y: number, z: number) {
  const r = Math.hypot(x, z);
  let best = Infinity, inside = false;
  for (let a = 0, b = CUP.length - 1; a < CUP.length; b = a++) {
    const [px, py] = CUP[a], [qx, qy] = CUP[b];
    // The edge along the axis is not a surface.
    if (px !== 0 || qx !== 0) {
      const ex = qx - px, ey = qy - py;
      const t = clamp01(((r - px) * ex + (y - py) * ey) / (ex * ex + ey * ey));
      best = Math.min(best, (r - px - ex * t) ** 2 + (y - py - ey * t) ** 2);
    }
    if (py > y !== qy > y && r < ((qx - px) * (y - py)) / (qy - py) + px) inside = !inside;
  }
  const cup = Math.sqrt(best) * (inside ? -1 : 1) - 0.012;
  const ring = Math.hypot(Math.hypot(Math.abs(x) - 0.58, (y - 0.46) * 0.92) - 0.27, z) - 0.052;
  // Only the outer part of the ring is a handle; inside the bowl it is cut away.
  return join(cup, Math.max(ring, 0.5 - r), 0.06);
}

function controller(x: number, y: number, z: number) {
  const u = CONTROLLER_UNIT, px = Math.abs(x * u), py = y * u, pz = z * u;
  let d = bodyDistance(px, py, pz);
  const cap = Math.max(Math.hypot(px - STICK.x, py - STICK.y) - 0.17, Math.abs(pz - 0.3) - 0.1) - 0.03;
  d = join(d, cap, 0.05);
  // Four beads on each side: the face buttons and the directional pad.
  const bx = Math.abs(px - 1.055), by = Math.abs(py - 0.417);
  const bead = Math.min(Math.hypot(bx - 0.251, by), Math.hypot(bx, by - 0.251));
  return join(d, Math.max(bead - 0.08, Math.abs(pz - 0.22) - 0.06) - 0.025, 0.04) / u;
}

const BRACKET_ENDS = [0.72, 0.24, -0.24, -0.72];
const TABLE_ROWS = [0.7, 0.235, -0.235, -0.7];
const GROUP_ROWS = [0.48, -0.48];

export const SOLIDS = {
  controller,
  trophy,
  bracket: pour([
    pipe([[-0.96, 0.72], [-0.45, 0.72], [-0.45, 0.24], [-0.96, 0.24]], 0.05),
    pipe([[-0.96, -0.24], [-0.45, -0.24], [-0.45, -0.72], [-0.96, -0.72]], 0.05),
    pipe([[-0.45, 0.48], [0.12, 0.48], [0.12, -0.48], [-0.45, -0.48]], 0.05),
    pipe([[0.12, 0], [0.6, 0]], 0.05),
    ...BRACKET_ENDS.map((y) => ball(-0.98, y, 0.095)),
    ball(0.8, 0, 0.26),
  ]),
  table: pour(TABLE_ROWS.flatMap((y, i) => [ball(-0.86, y, 0.15), slab(-0.56, 0.98 - i * 0.32, y, 0.115)])),
  groups: pour([
    ...GROUP_ROWS.map((cy) => pipe([[-1, cy - 0.33], [-0.28, cy - 0.33], [-0.28, cy + 0.33], [-1, cy + 0.33], [-1, cy - 0.33]], 0.042)),
    ...GROUP_ROWS.flatMap((cy) => [-0.81, -0.47].flatMap((x) => [ball(x, cy + 0.14, 0.095), ball(x, cy - 0.14, 0.095)])),
    pipe([[-0.28, 0.48], [0.14, 0.48], [0.14, -0.48], [-0.28, -0.48]], 0.05),
    pipe([[0.14, 0], [0.6, 0]], 0.05),
    ball(0.8, 0, 0.25),
  ], 0.05),
  drop: ball(0, 0, 0.56),
} satisfies Record<string, Distance>;
export type SolidName = keyof typeof SOLIDS;

/** Samples a solid slice by slice, so the caller can spread the work over several frames. */
export function* sample(name: SolidName): Generator<undefined, Float32Array> {
  const [nx, ny, nz] = GRID, distance: Distance = SOLIDS[name];
  const out = new Float32Array(nx * ny * nz);
  for (let k = 0, n = 0; k < nz; k++) {
    const z = ((k + 0.5) / nz) * 2 * HALF[2] - HALF[2];
    for (let j = 0; j < ny; j++) {
      const y = ((j + 0.5) / ny) * 2 * HALF[1] - HALF[1];
      for (let i = 0; i < nx; i++) out[n++] = distance(((i + 0.5) / nx) * 2 * HALF[0] - HALF[0], y, z);
    }
    yield;
  }
  return out;
}
