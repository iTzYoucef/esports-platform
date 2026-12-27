import * as THREE from "three";
import { bodyPoints, REST, UNITS } from "@/components/controller/model";
import { CLOUDS, type Cloud, type CloudName } from "./shapes";

const DEPTH = 1300;

const VERTEX = /* glsl */ `
  attribute float aLum; attribute float aFly;
  uniform float uSize;
  varying float vLum; varying float vFly;
  void main(){
    vLum = aLum; vFly = aFly;
    vec4 mv = modelViewMatrix * vec4(position, 1.);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (.65 + aLum * .7) * ${DEPTH.toFixed(1)} / -mv.z;
  }`;
const FRAGMENT = /* glsl */ `
  uniform float uAlpha; uniform vec3 uHot;
  varying float vLum; varying float vFly;
  void main(){
    float a = smoothstep(.5, .12, length(gl_PointCoord - .5));
    vec3 c = mix(vec3(.50, .47, .40), vec3(.95, .95, .98), vLum);
    gl_FragColor = vec4(mix(c, uHot, vFly * .8), a * uAlpha * (.2 + vLum * .95));
  }`;

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * One field of particles behind the page. Elements marked data-morph="<cloud>"
 * are its stops: whichever is nearest the middle of the window decides the
 * shape, its size and its place. Changing the attribute morphs in place.
 */
export class ParticleField {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(50, 1, 10, 4000);
  private points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private clouds = new Map<CloudName, Cloud>();
  private events = new AbortController();

  private count: number;
  private position: Float32Array;
  private velocity: Float32Array;
  private seed: Float32Array;
  private lum: Float32Array;
  private fly: Float32Array;

  private active: { el: HTMLElement; name: CloudName } | null = null;
  private place = { x: 0, y: 0 };
  private changedAt = -10;
  private pointer = { x: 0, y: 0 };
  /** How hard the pointer stirs: rises with movement, dies away once it rests. */
  private stir = 0;
  private time = 0;
  private last = 0;
  private frame = 0;

  constructor(private canvas: HTMLCanvasElement, hot: string) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "high-performance" });
    this.count = window.innerWidth < 800 ? 6500 : 17000;
    this.position = new Float32Array(this.count * 3);
    this.velocity = new Float32Array(this.count * 3);
    this.seed = Float32Array.from({ length: this.count }, Math.random);
    this.lum = new Float32Array(this.count);
    this.fly = new Float32Array(this.count);

    const geometry = new THREE.BufferGeometry();
    const live = (array: Float32Array, size: number) => new THREE.BufferAttribute(array, size).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("position", live(this.position, 3));
    geometry.setAttribute("aLum", live(this.lum, 1));
    geometry.setAttribute("aFly", live(this.fly, 1));
    this.points = new THREE.Points(geometry, new THREE.ShaderMaterial({
      vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthTest: false, depthWrite: false,
      uniforms: { uSize: { value: 2 }, uAlpha: { value: 0 }, uHot: { value: new THREE.Color(hot) } },
    }));
    this.points.frustumCulled = false;
    this.scene.add(this.points);

    const { signal } = this.events;
    window.addEventListener("resize", () => this.resize(), { signal });
    window.addEventListener("pointermove", (e) => {
      this.stir = Math.min(1, this.stir + Math.hypot(e.clientX - this.pointer.x, e.clientY - this.pointer.y) / 160);
      this.pointer = { x: e.clientX, y: e.clientY };
    }, { signal, passive: true });
    document.addEventListener("visibilitychange", () => this.wake(), { signal });
    this.resize();
    this.wake();
  }

  dispose() {
    this.events.abort();
    cancelAnimationFrame(this.frame);
    document.documentElement.style.removeProperty("--dissolve");
    this.points.geometry.dispose();
    this.points.material.dispose();
    this.renderer.dispose();
  }

  private resize() {
    const w = document.documentElement.clientWidth, h = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio, 1.75);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h);
    // One unit is one CSS pixel on the page's own plane.
    this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(h / 2 / DEPTH));
    this.camera.aspect = w / h;
    this.camera.position.z = DEPTH;
    this.camera.updateProjectionMatrix();
    this.points.material.uniforms.uSize.value = (w < 800 ? 2.2 : 2.7) * ratio;
  }

  private cloud(name: CloudName): Cloud {
    let cloud = this.clouds.get(name);
    if (!cloud) {
      cloud = name === "controller" ? { data: bodyPoints(this.count), motion: "none" } : CLOUDS[name](this.count);
      this.clouds.set(name, cloud);
    }
    return cloud;
  }

  private wake() {
    if (this.frame || document.hidden) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    this.frame = 0;
    if (document.hidden) return;
    this.step(Math.min((now - this.last) / 1000, 0.033));
    this.last = now;
    this.frame = requestAnimationFrame(this.tick);
  };

  /** The stop closest to the middle of the window; a stop inside another one wins. */
  private nearest() {
    const middle = window.innerHeight * 0.52;
    let best: { el: HTMLElement; box: DOMRect; gap: number } | null = null;
    for (const el of document.querySelectorAll<HTMLElement>("[data-morph]")) {
      const box = el.getBoundingClientRect();
      if (!box.width) continue;
      const gap = Math.max(box.top - middle, middle - box.bottom, 0);
      if (!best || gap < best.gap || (gap === best.gap && box.height < best.box.height)) best = { el, box, gap };
    }
    return best;
  }

  private step(dt: number) {
    const stop = this.nearest();
    if (!stop) return;
    this.time += dt;
    const w = document.documentElement.clientWidth, h = window.innerHeight;
    const { el, box } = stop;
    const name = el.dataset.morph as CloudName;
    const cloud = this.cloud(name);
    const isDust = name === "dust";
    const isController = name === "controller";

    const at = isDust ? { x: 0, y: 0 } : { x: box.left + box.width / 2 - w / 2, y: h / 2 - box.top - box.height / 2 };
    // The solid pad is framed to show this many of its own units; match it exactly.
    const scale = isController ? box.height / Math.max(UNITS.height, (UNITS.width * box.height) / box.width) : isDust ? 1 : Math.min(box.width, box.height) * 0.46;
    const { position: p, velocity: v, seed, lum, fly } = this;

    const first = !this.active;
    if (!this.active || this.active.el !== el || this.active.name !== name) {
      this.active = { el, name };
      this.changedAt = this.time;
    } else {
      // Same stop, page scrolled: carry the whole cloud along so it does not trail behind.
      const dx = at.x - this.place.x, dy = at.y - this.place.y;
      if (dx || dy) for (let i = 0; i < p.length; i += 3) { p[i] += dx; p[i + 1] += dy; }
    }
    this.place = at;
    const since = this.time - this.changedAt;

    const turn = isController ? REST.y : cloud.motion === "spin" ? this.time * 0.5 : cloud.motion === "sway" ? Math.sin(this.time * 0.5) * 0.45 : 0;
    const tilt = isController ? REST.x : cloud.motion === "none" ? 0 : -0.16;
    const cy = Math.cos(turn), sy = Math.sin(turn), cx = Math.cos(tilt), sx = Math.sin(tilt);
    const mx = this.pointer.x - w / 2, my = h / 2 - this.pointer.y;
    const sizeX = isDust ? w / 2 : scale, sizeY = isDust ? h / 2 : scale, sizeZ = isDust ? 300 : scale;
    const damping = Math.exp(-7 * dt);
    this.stir *= Math.exp(-2.2 * dt);
    const reach = this.stir > 0.02 ? Math.min(130, w * 0.13) ** 2 : 0;

    for (let i = 0; i < this.count; i++) {
      const j = i * 3, k = i * 4, s = seed[i];
      const x0 = cloud.data[k] * sizeX, y0 = cloud.data[k + 1] * sizeY, z0 = cloud.data[k + 2] * sizeZ;
      const x1 = x0 * cy + z0 * sy, z1 = z0 * cy - x0 * sy;
      const tx = at.x + x1, ty = at.y + y0 * cx - z1 * sx, tz = y0 * sx + z1 * cx;
      lum[i] += (cloud.data[k + 3] - lum[i]) * Math.min(1, dt * 4);
      if (first) {
        p[j] = tx; p[j + 1] = ty; p[j + 2] = tz;
        lum[i] = cloud.data[k + 3];
        continue;
      }
      // Each particle leaves on its own beat, so a shape pours into the next one.
      const pull = smooth(s * 0.55, s * 0.55 + 0.5, since) * (34 + s * 22);
      const dx = tx - p[j], dy = ty - p[j + 1], dz = tz - p[j + 2];
      const far = Math.min(1, (Math.abs(dx) + Math.abs(dy)) / 420);
      const swirl = far * 1500, a = s * 6.283;
      let ax = dx * pull + Math.sin(p[j + 1] * 0.006 + a + this.time) * swirl;
      let ay = dy * pull + Math.cos(p[j] * 0.006 + a + this.time) * swirl;
      const az = dz * pull + Math.sin((p[j] + p[j + 1]) * 0.004 + a) * swirl;
      // The pointer parts the cloud and stirs it.
      const ox = p[j] - mx, oy = p[j + 1] - my, near = ox * ox + oy * oy;
      if (near < reach) {
        const push = (1 - near / reach) * 75 * this.stir;
        ax += (ox - oy * 0.7) * push;
        ay += (oy + ox * 0.7) * push;
      }
      v[j] = (v[j] + ax * dt) * damping;
      v[j + 1] = (v[j + 1] + ay * dt) * damping;
      v[j + 2] = (v[j + 2] + az * dt) * damping;
      p[j] += v[j] * dt;
      p[j + 1] += v[j + 1] * dt;
      p[j + 2] += v[j + 2] * dt;
      const speed = Math.min(1, (Math.abs(v[j]) + Math.abs(v[j + 1])) / 1100);
      fly[i] += (speed - fly[i]) * Math.min(1, dt * 9);
    }

    // At the top the solid pad is on show; scrolling hands over to its particles.
    const opener = isController && el.dataset.solid !== undefined;
    const away = smooth(0.04, 0.24, window.scrollY / h);
    document.documentElement.style.setProperty("--dissolve", away.toFixed(3));
    const alpha = this.points.material.uniforms.uAlpha;
    alpha.value += ((opener ? away : 1) - alpha.value) * Math.min(1, dt * 14);

    const { position, aLum, aFly } = this.points.geometry.attributes;
    position.needsUpdate = aLum.needsUpdate = aFly.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
  }
}
