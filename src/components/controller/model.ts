import * as THREE from "three";

/** Everything on the pad that can be pressed. Compass points are the four face buttons. */
export type ButtonId = "south" | "east" | "west" | "north" | "up" | "down" | "left" | "right" | "touch" | "l1" | "r1";
/** How the pad sits at rest, and how many of its own units its frame shows. Shared with its particle version. */
export const REST = { x: -0.3, y: -0.26 };
export const UNITS = { width: 4, height: 2.75 };

export type StickId = "leftStick" | "rightStick";

const clamp = THREE.MathUtils.clamp;
const smoothstep = THREE.MathUtils.smoothstep;

/* ---- the body, inflated from its outline ---- */

/** One unit is 199 px of the front-view reference drawing, measured from its centre. */
const PX = 199;
const at2 = (px: number, py: number) => new THREE.Vector2((px - 600) / PX, (300 - py) / PX);

/** Right half of the front outline, clockwise from the top middle. */
const OUTLINE = [
  [600, 95], [680, 96], [735, 102], [790, 113], [850, 120], [878, 135], [897, 168], [915, 230], [930, 300], [937, 370],
  [938, 425], [932, 468], [918, 502], [900, 522], [878, 533], [854, 533], [838, 518], [822, 480], [804, 432], [789, 402],
  [770, 386], [742, 379], [700, 380], [600, 381],
].map(([x, y]) => at2(x, y));

/** Half-width of everything between the two white shells, at a given height: [y px, half-width px]. */
const SHELL_EDGE = [
  [90, 143], [118, 140], [175, 129], [228, 119], [240, 124], [255, 142], [275, 160], [300, 179], [330, 199], [365, 219],
  [400, 236], [435, 250], [470, 263], [500, 273], [540, 286],
];

/** Signed distance to the outline (positive inside), sampled once on a grid and looked up after that. */
const outline = (() => {
  const half = new THREE.SplineCurve(OUTLINE).getPoints(220);
  const loop = [...half, ...half.slice(1, -1).reverse().map((p) => new THREE.Vector2(-p.x, p.y))];
  const step = 0.02, x0 = -0.1, y0 = -1.4, nx = 105, ny = 135;
  let grid = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const x = x0 + i * step, y = y0 + j * step;
      let best = Infinity, inside = false;
      for (let a = 0, b = loop.length - 1; a < loop.length; b = a++) {
        const p = loop[a], q = loop[b];
        const ex = q.x - p.x, ey = q.y - p.y;
        const t = clamp(((x - p.x) * ex + (y - p.y) * ey) / (ex * ex + ey * ey || 1), 0, 1);
        best = Math.min(best, (x - p.x - ex * t) ** 2 + (y - p.y - ey * t) ** 2);
        if (p.y > y !== q.y > y && x < (ex * (y - p.y)) / ey + p.x) inside = !inside;
      }
      grid[i + nx * j] = Math.sqrt(best) * (inside ? 1 : -1);
    }
  // Distances crease along the middle of the grips; a light blur turns the crease into a crown.
  for (let pass = 0; pass < 5; pass++) {
    const next = grid.slice();
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const c = i + nx * j;
        if (grid[c] > 0.1) next[c] = (grid[c] * 4 + grid[c - 1] + grid[c + 1] + grid[c - nx] + grid[c + nx]) / 8;
      }
    grid = next;
  }
  return (x: number, y: number) => {
    const u = clamp((Math.abs(x) - x0) / step, 0, nx - 1.001), v = clamp((y - y0) / step, 0, ny - 1.001);
    const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, c = i + nx * j;
    return (grid[c] * (1 - fu) + grid[c + 1] * fu) * (1 - fv) + (grid[c + nx] * (1 - fu) + grid[c + nx + 1] * fu) * fv;
  };
})();

const STICK = { x: 0.538, y: -0.05 };
const ROUND = 0.4;

/** Middle of the body front to back: the grips sweep away from the player. */
const spine = (y: number) => -0.42 * smoothstep(-y, -0.1, 1.25);

/** Zero on the surface, negative inside. Roughly a distance close to the surface. */
function shell(x: number, y: number, z: number) {
  const grip = smoothstep(-y, -0.1, 0.8);
  const depth = 0.27 + 0.07 * grip;
  const edge = Math.max(ROUND - outline(x, y), 0) / ROUND;
  const lift = z - spine(y);
  // Fuller than an ellipse at the front, so the face stays broad and the sides turn quickly.
  let d = (Math.pow(Math.pow(edge, 2.3) + Math.pow(Math.abs(lift) / depth, 2.3), 1 / 2.3) - 1) * depth;
  // Soft swelling the stick sits in.
  const out = Math.hypot(Math.abs(x) - STICK.x, y - STICK.y) - 0.2, up = Math.abs(z - 0.1) - 0.1;
  d = blend(d, Math.min(Math.max(out, up), 0) + Math.hypot(Math.max(out, 0), Math.max(up, 0)) - 0.09, 0.12);
  return d;
}

/** Polynomial smooth minimum: joins two volumes with a soft fillet of size k. */
function blend(a: number, b: number, k: number) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - (h * h * k) / 4;
}

/** Height of the front surface under a point. */
function surfaceZ(x: number, y: number) {
  let lo = spine(y), hi = 0.8;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (shell(x, y, mid) > 0) hi = mid;
    else lo = mid;
  }
  return lo;
}

/** Surface nets: one vertex per cell the surface crosses, then a quad per crossed edge. */
function sculpt(step: number): THREE.BufferGeometry {
  const min = [-1.83, -1.32, -0.86], size = [3.66, 2.46, 1.26];
  const [nx, ny, nz] = size.map((s) => Math.ceil(s / step) + 1);
  const field = new Float32Array(nx * ny * nz);
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) field[at(i, j, k)] = shell(min[0] + i * step, min[1] + j * step, min[2] + k * step);

  const cell = new Int32Array(field.length).fill(-1);
  const position: number[] = [], normal: number[] = [], index: number[] = [];
  const e = 0.004;
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let sx = 0, sy = 0, sz = 0, crossings = 0;
        const edge = (i0: number, j0: number, k0: number, i1: number, j1: number, k1: number) => {
          const a = field[at(i + i0, j + j0, k + k0)], b = field[at(i + i1, j + j1, k + k1)];
          if (a < 0 === b < 0) return;
          const t = a / (a - b);
          sx += i0 + (i1 - i0) * t;
          sy += j0 + (j1 - j0) * t;
          sz += k0 + (k1 - k0) * t;
          crossings++;
        };
        for (let u = 0; u < 2; u++)
          for (let v = 0; v < 2; v++) {
            edge(0, u, v, 1, u, v);
            edge(u, 0, v, u, 1, v);
            edge(u, v, 0, u, v, 1);
          }
        if (!crossings) continue;
        const x = min[0] + (i + sx / crossings) * step, y = min[1] + (j + sy / crossings) * step, z = min[2] + (k + sz / crossings) * step;
        // Normals from the volume itself, so the surface shades smoothly at any mesh size.
        const n = new THREE.Vector3(
          shell(x + e, y, z) - shell(x - e, y, z),
          shell(x, y + e, z) - shell(x, y - e, z),
          shell(x, y, z + e) - shell(x, y, z - e)
        ).normalize();
        cell[at(i, j, k)] = position.length / 3;
        position.push(x, y, z);
        normal.push(n.x, n.y, n.z);
      }

  const quad = (a: number, b: number, c: number, d: number, flip: boolean) =>
    flip ? index.push(a, c, b, a, d, c) : index.push(a, b, c, a, c, d);
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const here = field[at(i, j, k)] < 0;
        if (here !== field[at(i + 1, j, k)] < 0)
          quad(cell[at(i, j - 1, k - 1)], cell[at(i, j, k - 1)], cell[at(i, j, k)], cell[at(i, j - 1, k)], !here);
        if (here !== field[at(i, j + 1, k)] < 0)
          quad(cell[at(i - 1, j, k - 1)], cell[at(i - 1, j, k)], cell[at(i, j, k)], cell[at(i, j, k - 1)], !here);
        if (here !== field[at(i, j, k + 1)] < 0)
          quad(cell[at(i - 1, j - 1, k)], cell[at(i, j - 1, k)], cell[at(i, j, k)], cell[at(i - 1, j, k)], !here);
      }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  geometry.setIndex(index);
  return geometry;
}

let body: THREE.BufferGeometry | null = null;
/** Sculpted once and kept: the solid pad and its particles are the same surface. */
const bodyGeometry = () => (body ??= sculpt(0.03));

/** The pad as [x, y, z, brightness] points: white shells bright, black middle dim. */
export function bodyPoints(count: number): Float32Array {
  const { position } = bodyGeometry().attributes;
  const data = new Float32Array(count * 4);
  const seam = SHELL_EDGE.map(([py, w]) => [at2(0, py).y, w / PX]);
  for (let i = 0; i < count; i++) {
    const n = Math.floor(Math.random() * position.count);
    // Off the mesh's own grid, or the points line up in rows.
    const loose = () => (Math.random() - 0.5) * 0.034;
    const x = position.getX(n) + loose(), y = position.getY(n) + loose(), z = position.getZ(n);
    const width = (seam.find(([edge]) => edge <= y) ?? seam[seam.length - 1])[1];
    const white = Math.abs(x) > width || (y > at2(0, 240).y && z > 0);
    data.set([x, y, z, white ? 0.65 + Math.random() * 0.35 : 0.12 + Math.random() * 0.2], i * 4);
  }
  return data;
}

/** Two-tone shell in one material: the seam and light strip are drawn per pixel, so they stay sharp. */
function shellMaterial(light: { value: THREE.Color }) {
  // The seam as evenly spaced samples, low to high.
  const low = at2(0, 540).y, high = at2(0, 90).y;
  const seam = new THREE.SplineCurve(SHELL_EDGE.map(([y, w]) => new THREE.Vector2(w / PX, at2(0, y).y)).reverse()).getPoints(400);
  const edges = Array.from({ length: 96 }, (_, i) => {
    const y = low + ((high - low) * i) / 95;
    return seam.reduce((best, p) => (Math.abs(p.y - y) < Math.abs(best.y - y) ? p : best)).x;
  });
  const material = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.5 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uLight = light;
    shader.uniforms.uEdge = { value: edges };
    shader.defines = { ...shader.defines, EDGE_STEPS: edges.length, EDGE_LOW: low.toFixed(4), EDGE_SPAN: (high - low).toFixed(4) };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vBody;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvBody = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vBody;
        uniform vec3 uLight;
        uniform float uEdge[EDGE_STEPS];
        // Distance outwards from the seam between the black middle and the white shell.
        float bodyEdge(){
          float at = clamp((vBody.y - EDGE_LOW) / EDGE_SPAN, 0., 1.) * float(EDGE_STEPS - 1);
          int i = int(min(floor(at), float(EDGE_STEPS - 2)));
          return (abs(vBody.x) - mix(uEdge[i], uEdge[i + 1], at - float(i))) * .8;
        }`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float bEdge = bodyEdge();
        float bAA = fwidth(bEdge) + .0015;
        float bWhite = smoothstep(-bAA, bAA, bEdge);
        diffuseColor.rgb = mix(vec3(.014, .015, .02), vec3(.72, .73, .755), bWhite);
        diffuseColor.rgb *= mix(.25, 1., smoothstep(.004, .004 + bAA * 2., abs(bEdge)));`
      )
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(.56, .48, bWhite);")
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        float bStrip = 1. - smoothstep(.011, .011 + bAA * 1.5, abs(bEdge + .013));
        bStrip *= smoothstep(.31, .37, vBody.y) * (1. - smoothstep(.9, .96, vBody.y)) * step(0., vBody.z);
        totalEmissiveRadiance += uLight * bStrip * 1.15;`
      );
  };
  return material;
}

/* ---- parts ---- */

function canvasTexture(size: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  draw(canvas.getContext("2d")!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Draws one of the site's own 24-unit icons, "|"-separated paths, as a decal. */
const iconTexture = (icon: string, colour: string) =>
  canvasTexture(192, (ctx) => {
    ctx.scale(8, 8);
    ctx.strokeStyle = colour;
    ctx.lineWidth = 2.1;
    ctx.lineCap = ctx.lineJoin = "round";
    for (const d of icon.split("|")) ctx.stroke(new Path2D(d));
  });

function roundedShape(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2).quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r).quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2).quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r).quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}

const extrude = (shape: THREE.Shape, depth: number, bevel: number) =>
  new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 12 });

/** A turned part, standing along z. Points are [radius, height]. */
function lathe(points: [number, number][], segments = 48) {
  return new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), segments).rotateX(Math.PI / 2);
}

export interface Button {
  id: ButtonId;
  group: THREE.Group;
  /** Position at rest; pressing moves it along its own axis. */
  rest: THREE.Vector3;
  axis: THREE.Vector3;
  travel: number;
  material: THREE.MeshPhysicalMaterial;
}

export interface Controller {
  root: THREE.Group;
  buttons: Button[];
  sticks: Record<StickId, THREE.Group>;
  /** Invisible, slightly oversized shapes to aim at; userData.button or userData.stick names the part. */
  targets: THREE.Mesh[];
  light: THREE.Color;
}

/** Touchpad: a panel that follows the body's curve, with its own thin edge. */
function touchpad() {
  const top = at2(0, 98).y, bottom = at2(0, 240).y, corner = 0.085;
  const cols = 48, rows = 36;
  const position: number[] = [], uv: number[] = [], index: number[] = [];
  for (let sheet = 0; sheet < 2; sheet++)
    for (let r = 0; r <= rows; r++) {
      // Rows bunch up at the bottom, where the corners turn.
      const v = 1 - (1 - r / rows) ** 1.8;
      const y = bottom + (top - bottom) * (1 - v);
      const up = y - bottom;
      const w = THREE.MathUtils.lerp(112, 137, up / (top - bottom)) / PX - (up < corner ? corner - Math.sqrt(corner ** 2 - (corner - up) ** 2) : 0);
      for (let c = 0; c <= cols; c++) {
        const x = w * ((c / cols) * 2 - 1);
        position.push(x, y, surfaceZ(x, y) + (sheet ? -0.03 : 0.014));
        uv.push(c / cols, 1 - v);
      }
    }
  const id = (sheet: number, r: number, c: number) => sheet * (rows + 1) * (cols + 1) + r * (cols + 1) + c;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) index.push(id(0, r, c), id(0, r + 1, c), id(0, r, c + 1), id(0, r, c + 1), id(0, r + 1, c), id(0, r + 1, c + 1));
  const face = new THREE.BufferGeometry();
  face.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  face.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  face.setIndex([...index]);
  for (let r = 0; r < rows; r++) {
    index.push(id(0, r, 0), id(1, r, 0), id(0, r + 1, 0), id(0, r + 1, 0), id(1, r, 0), id(1, r + 1, 0));
    index.push(id(0, r, cols), id(0, r + 1, cols), id(1, r, cols), id(1, r, cols), id(0, r + 1, cols), id(1, r + 1, cols));
  }
  for (let c = 0; c < cols; c++) index.push(id(0, rows, c), id(1, rows, c), id(0, rows, c + 1), id(0, rows, c + 1), id(1, rows, c), id(1, rows, c + 1));
  face.setIndex(index);
  face.computeVertexNormals();
  return face;
}

/** The four face buttons keep the shapes players know by touch. */
const SHAPES: Partial<Record<ButtonId, string>> = {
  north: "M12 4.6 20 18.4H4Z",
  east: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z",
  south: "M5.5 5.5 18.5 18.5|M18.5 5.5 5.5 18.5",
  west: "M5 5H19V19H5Z",
};

export function buildController(logo: HTMLImageElement | null): Controller {
  const root = new THREE.Group();
  const light = { value: new THREE.Color("#fff100") };
  const buttons: Button[] = [];
  const targets: THREE.Mesh[] = [];
  const unseen = new THREE.MeshBasicMaterial({ visible: false });

  root.add(new THREE.Mesh(bodyGeometry(), shellMaterial(light)));

  const plastic = (color: string, roughness = 0.4) => new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat: 0.4, clearcoatRoughness: 0.3 });
  const outlineRing = new THREE.MeshStandardMaterial({ color: "#5b5f6b", roughness: 0.6 });
  const black = new THREE.MeshPhysicalMaterial({ color: "#0c0d11", roughness: 0.42, clearcoat: 0.3 });
  const addButton = (id: ButtonId, geometry: THREE.BufferGeometry, material: THREE.MeshPhysicalMaterial, at: THREE.Vector3, target: THREE.BufferGeometry, travel = 0.03, axis = new THREE.Vector3(0, 0, -1)) => {
    const group = new THREE.Group();
    group.position.copy(at);
    group.add(new THREE.Mesh(geometry, material));
    const pad = new THREE.Mesh(target, unseen);
    pad.userData.button = id;
    group.add(pad);
    targets.push(pad);
    root.add(group);
    buttons.push({ id, group, rest: at.clone(), axis, travel, material });
    return group;
  };
  const decal = (parent: THREE.Object3D, texture: THREE.Texture, w: number, h: number, x: number, y: number, z: number, tilt = 0) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: texture, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 })
    );
    mesh.position.set(x, y, z);
    mesh.rotation.x = tilt;
    parent.add(mesh);
    return mesh;
  };
  /** Sits a flat part on the body, leaning the way the body leans there. */
  const lean = (x: number, y: number) => new THREE.Euler(Math.atan2(surfaceZ(x, y + 0.06) - surfaceZ(x, y - 0.06), 0.12), Math.atan2(surfaceZ(x - 0.06, y) - surfaceZ(x + 0.06, y), 0.12), 0);

  // Face buttons: clear, almost flat discs, each in a dark ring.
  const dome: [number, number][] = [[0.104, -0.08], [0.104, 0.012], [0.1, 0.022], [0.088, 0.028], [0.05, 0.032], [0, 0.033]];
  const cluster = { x: 1.055, y: 0.417, reach: 0.251 };
  const compass: [ButtonId, number, number][] = [["north", 0, 1], ["south", 0, -1], ["west", -1, 0], ["east", 1, 0]];
  for (const [id, dx, dy] of compass) {
    const x = cluster.x + dx * cluster.reach, y = cluster.y + dy * cluster.reach, z = surfaceZ(x, y);
    const group = addButton(id, lathe(dome), plastic("#c9ccd6", 0.25), new THREE.Vector3(x, y, z + 0.008), lathe([[0, -0.02], [0.125, -0.02], [0.125, 0.08], [0, 0.08]], 20));
    group.rotation.copy(lean(x, y));
    decal(group, iconTexture(SHAPES[id]!, "#5d6170"), 0.15, 0.15, 0, 0, 0.035);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.0055, 8, 56), outlineRing);
    ring.position.set(x, y, z + 0.006);
    ring.rotation.copy(group.rotation);
    root.add(ring);
  }

  // Directional pad: four separate keys, each pointing at the middle.
  const keyShape = (grow: number) => {
    const w = 0.1 + grow, top = 0.286 + grow, waist = 0.15, tip = 0.042 - grow, r = 0.045;
    const s = new THREE.Shape();
    s.moveTo(-w + r, top).lineTo(w - r, top).quadraticCurveTo(w, top, w, top - r);
    s.lineTo(w, waist + 0.02).quadraticCurveTo(w, waist - 0.01, w - 0.022, waist - 0.035);
    s.lineTo(0.02, tip + 0.012).quadraticCurveTo(0, tip, -0.02, tip + 0.012);
    s.lineTo(-w + 0.022, waist - 0.035).quadraticCurveTo(-w, waist - 0.01, -w, waist + 0.02);
    s.lineTo(-w, top - r).quadraticCurveTo(-w, top, -w + r, top);
    return s;
  };
  const arrow = canvasTexture(96, (ctx) => {
    ctx.fillStyle = "#6b6f7d";
    ctx.beginPath();
    ctx.moveTo(48, 34);
    ctx.lineTo(68, 60);
    ctx.lineTo(28, 60);
    ctx.fill();
  });
  const arrows: [ButtonId, number][] = [["up", 0], ["left", Math.PI / 2], ["down", Math.PI], ["right", -Math.PI / 2]];
  for (const [id, turn] of arrows) {
    const mid = new THREE.Vector2(0, 0.17).rotateAround(new THREE.Vector2(), turn);
    const x = -cluster.x + mid.x, y = cluster.y + mid.y;
    const place = (geometry: THREE.BufferGeometry) => geometry.rotateZ(turn).translate(-mid.x, -mid.y, 0);
    const at = new THREE.Vector3(x, y, surfaceZ(x, y));
    const tilt = lean(x, y);
    const group = addButton(id, place(extrude(keyShape(-0.016), 0.012, 0.012)), plastic("#c9ccd6", 0.25), at, place(new THREE.BoxGeometry(0.22, 0.25, 0.1).translate(0, 0.17, 0.03)));
    group.rotation.copy(tilt);
    const mark = decal(group, arrow, 0.11, 0.11, mid.x * 0.42, mid.y * 0.42, 0.0265);
    mark.rotation.z = turn;
    const rim = new THREE.Mesh(place(new THREE.ShapeGeometry(keyShape(0.008), 12)), outlineRing);
    rim.position.copy(at).add(new THREE.Vector3(0, 0, 0.004));
    rim.rotation.copy(tilt);
    root.add(rim);
  }

  addButton("touch", touchpad(), plastic("#d9dbe2", 0.5), new THREE.Vector3(), new THREE.BoxGeometry(1.2, 0.68, 0.2).translate(0, 0.66, surfaceZ(0, 0.6)), 0.012);

  // Two small capsules beside the touchpad.
  for (const side of [-1, 1]) {
    const x = side * 0.794, y = at2(0, 143).y;
    const pill = new THREE.Mesh(extrude(roundedShape(0.07, 0.14, 0.035), 0.008, 0.008), plastic("#c9ccd6", 0.3));
    const edge = new THREE.Mesh(new THREE.ShapeGeometry(roundedShape(0.098, 0.168, 0.049), 12), outlineRing);
    pill.position.set(x, y, surfaceZ(x, y));
    edge.position.set(x, y, surfaceZ(x, y) + 0.004);
    pill.rotation.copy(lean(x, y));
    edge.rotation.copy(pill.rotation);
    root.add(pill, edge);
  }

  // Shoulder buttons rise from behind the top edge and press down.
  for (const [id, side] of [["l1", -1], ["r1", 1]] as const) {
    const cap = extrude(roundedShape(0.42, 0.24, 0.06), 0.24, 0.03).translate(0, 0, -0.17).rotateZ(side * -0.09);
    addButton(id, cap, new THREE.MeshPhysicalMaterial({ color: "#0e1014", roughness: 0.38, clearcoat: 0.4 }), new THREE.Vector3(side * 1.055, 0.87, -0.03), new THREE.BoxGeometry(0.5, 0.32, 0.34), 0.03, new THREE.Vector3(0, -1, 0));
  }

  // Middle column: speaker holes, the site's own mark, and the mute bar.
  const speaker = canvasTexture(256, (ctx) => {
    ctx.fillStyle = "#000";
    for (const [row, count] of [[104, 5], [152, 4]]) for (let i = 0; i < count; i++) {
      ctx.beginPath();
      ctx.arc(128 + (i - (count - 1) / 2) * 48, row, 15, 0, 7);
      ctx.fill();
    }
  });
  const middle = (py: number) => ({ y: at2(0, py).y, z: surfaceZ(0, at2(0, py).y) + 0.007, tilt: lean(0, at2(0, py).y).x });
  const holes = middle(266);
  decal(root, speaker, 0.27, 0.27, 0, holes.y, holes.z, holes.tilt);
  if (logo?.naturalWidth) {
    const mark = canvasTexture(256, (ctx) => {
      const scale = 232 / Math.max(logo.naturalWidth, logo.naturalHeight);
      const w = logo.naturalWidth * scale, h = logo.naturalHeight * scale;
      ctx.drawImage(logo, 128 - w / 2, 128 - h / 2, w, h);
      ctx.globalCompositeOperation = "source-in";
      ctx.fillStyle = "#a9adba";
      ctx.fillRect(0, 0, 256, 256);
    });
    const spot = middle(308);
    decal(root, mark, 0.17, 0.17, 0, spot.y, spot.z, spot.tilt);
  }
  const mute = new THREE.Mesh(extrude(roundedShape(0.15, 0.024, 0.012), 0.006, 0.006), new THREE.MeshStandardMaterial({ color: "#3a3d46", roughness: 0.5 }));
  const bar = middle(346);
  mute.position.set(0, bar.y, bar.z);
  root.add(mute);

  // Sticks: a wide cap with a raised grip ring around a shallow dish.
  const rubber = new THREE.MeshPhysicalMaterial({ color: "#1d1f26", roughness: 0.62 });
  const cap = lathe([[0.07, -0.05], [0.075, 0.1], [0.1, 0.125], [0.178, 0.14], [0.196, 0.156], [0.2, 0.176], [0.196, 0.194], [0.184, 0.204], [0.168, 0.204], [0.15, 0.194], [0.136, 0.184], [0.122, 0.182], [0.09, 0.176], [0.05, 0.172], [0, 0.171]], 72);
  const well = lathe([[0.232, 0], [0.23, 0.012], [0.222, 0.018], [0.214, 0.012], [0.208, -0.03], [0, -0.05]], 72);
  const sticks = {} as Record<StickId, THREE.Group>;
  for (const [id, side] of [["leftStick", -1], ["rightStick", 1]] as const) {
    const z = surfaceZ(STICK.x, STICK.y);
    const hole = new THREE.Mesh(well, black);
    hole.position.set(side * STICK.x, STICK.y, z + 0.004);
    const group = new THREE.Group();
    group.position.set(side * STICK.x, STICK.y, z - 0.06);
    group.add(new THREE.Mesh(cap, rubber));
    const pad = new THREE.Mesh(lathe([[0, 0], [0.215, 0], [0.215, 0.23], [0, 0.23]], 24), unseen);
    pad.userData.stick = id;
    group.add(pad);
    targets.push(pad);
    root.add(hole, group);
    sticks[id] = group;
  }

  return { root, buttons, sticks, targets, light: light.value };
}
