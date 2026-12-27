import * as THREE from "three";
import { REST, UNITS } from "@/components/controller/model";
import { CONTROLLER_UNIT, GRID, HALF, sample, type SolidName } from "./solids";

/** Distance from the eye to the solid, in its own units: the same lens as the 3D controller. */
const EYE = UNITS.height / 2 / Math.tan(THREE.MathUtils.degToRad(13)) / CONTROLLER_UNIT;
/** Half the drawn square, leaving room for liquid to bulge out of the solid's box. */
const REACH = 1.5;
const MORPH_TIME = 1.7;

const VERTEX = /* glsl */ `
  varying vec2 vAt;
  void main(){ vAt = position.xy * ${(REACH * 2).toFixed(2)}; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;

const FRAGMENT = /* glsl */ `
  precision highp float; precision highp sampler3D;
  varying vec2 vAt;
  uniform sampler3D tFrom, tTo;
  uniform float uMorph, uTime, uPull, uAlpha, uPixel, uWobble;
  uniform vec3 uPointer;
  uniform vec2 uStretch;
  uniform mat3 uTurn;
  const vec3 HALF = vec3(${HALF.map((v) => v.toFixed(3)).join(", ")});

  float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
  float solid(sampler3D t, vec3 p){
    vec3 q = clamp(p, -HALF * .985, HALF * .985);
    return texture(t, q / HALF * .5 + .5).r + length(p - q);
  }
  float goo;
  float map(vec3 p){
    // Moving water stretches along its path and thins across it.
    p.xy -= uStretch * dot(p.xy, uStretch) * .5;
    float d;
    if (uMorph <= 0.) d = solid(tFrom, p);
    else {
      // The old solid sinks into a churning pool while the new one rises out of it.
      float gone = smoothstep(0., .72, uMorph), come = 1. - smoothstep(.28, 1., uMorph);
      d = smin(solid(tFrom, p) + gone * gone * .9, solid(tTo, p) + come * come * .9, .03 + goo * .22);
      // Beads thrown clear of the pool, then pulled back into it.
      for (int i = 0; i < 6; i++) {
        float f = float(i), a = f * 1.047 + uTime * .9;
        float out_ = .3 + .72 * goo * (.7 + .3 * sin(f * 2.4));
        vec3 c = vec3(cos(a) * out_, sin(a) * out_ + .1 * sin(uTime * 3. + f), sin(uTime * 1.3 + f * 3.) * .14);
        d = smin(d, length(p - c) - (.10 + .09 * sin(f * 1.7 + 1.)) * smoothstep(0., .25, goo), .02 + .24 * goo);
      }
      d = smin(d, length(p) - .42 * goo + .2 * (1. - goo), .02 + .3 * goo);
    }
    // Three loose drops drift around it, touching now and then.
    for (int i = 0; i < 3; i++) {
      float f = float(i), a = uTime * (.35 + f * .07) + f * 2.2;
      vec3 c = vec3(cos(a) * 1.08, sin(a * 1.2) * .98, sin(a) * .3);
      d = smin(d, length(p - c) - .045 - .018 * f, .16);
    }
    float swell = .011 + .03 * goo + uWobble * .06;
    d += (sin(p.x * 5. + uTime * 2.2) * sin(p.y * 4. - uTime * 1.8) + .5 * sin(p.y * 9. + p.x * 3. - uTime * 3.4)) * swell;
    // The surface reaches out for the pointer.
    if (uPull > .01) d = smin(d, length(p - uPointer) - .13 * uPull, .02 + .42 * uPull);
    return d;
  }
  vec3 normalAt(vec3 p){
    vec2 e = vec2(.02, -.02);
    return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
  }
  /** An open sky over a lawn, with one window-shaped sun: the light every glossy button used to have. */
  vec3 sky(vec3 r){
    vec3 c = mix(vec3(.38, .76, .98), vec3(.93, .985, 1.), smoothstep(-.2, .85, r.y));
    c = mix(c, mix(vec3(.05, .56, .86), vec3(.36, .78, .42), smoothstep(-.45, -1., r.y)), smoothstep(.1, -.55, r.y));
    return c;
  }
  float sun(vec3 r){
    vec3 d = normalize(vec3(-.5, .72, .62)), s = normalize(cross(vec3(0., 1., 0.), d)), u = cross(d, s);
    float f = dot(r, d);
    if (f <= 0.) return 0.;
    vec2 q = abs(vec2(dot(r, s), dot(r, u)) / f) - vec2(.24, .17);
    return smoothstep(.05, -.05, max(q.x, q.y)) + .35 * smoothstep(.9, 1., dot(r, normalize(vec3(.7, .3, .5))));
  }
  void main(){
    goo = uMorph > 0. ? sin(uMorph * 3.14159) : 0.;
    vec3 eye = uTurn * vec3(0., 0., ${EYE.toFixed(4)});
    vec3 ray = uTurn * normalize(vec3(vAt, -${EYE.toFixed(4)}));
    // Only the stretch of the ray inside a sphere around the solid can hit anything.
    float b = dot(eye, ray), disc = b * b - dot(eye, eye) + ${(REACH * REACH * 1.05).toFixed(3)};
    if (disc < 0.) discard;
    float t = -b - sqrt(disc), end = -b + sqrt(disc), closest = 1e3, at = t;
    bool hit = false;
    for (int i = 0; i < 56; i++) {
      float d = map(eye + ray * t);
      if (d < closest) { closest = d; at = t; }
      if (d < .002) { hit = true; break; }
      t += d * .82;
      if (t > end) break;
    }
    // Rays that just miss fade out over one pixel, which smooths the outline.
    float edge = hit ? 1. : 1. - smoothstep(0., uPixel * 1.6, closest);
    if (edge <= 0.) discard;
    vec3 p = eye + ray * at, n = normalAt(p);
    mat3 back = transpose(uTurn);
    float facing = max(dot(n, -ray), 0.), rim = pow(1. - facing, 3.);

    // Follow the bent ray through the water to see how much of it there is.
    vec3 inside = refract(ray, n, .75);
    float deep = .04;
    for (int i = 0; i < 14; i++) {
      float d = -map(p + inside * deep);
      if (d < .004) break;
      deep += max(d, .015);
    }
    vec3 q = p + inside * deep, far = refract(inside, normalAt(q), 1.33);
    if (dot(far, far) < .01) far = reflect(inside, normalAt(q));

    vec3 through = sky(back * far);
    vec3 tint = exp(-deep * vec3(2.1, .55, .16));
    vec3 c = through * tint;
    // Light gathers where the surface curves in: the bright web on the bottom of a pool.
    float web = pow(.5 + .5 * sin(q.x * 13. + uTime * 1.5 + sin(q.y * 9. - uTime) * 1.6), 6.) * pow(.5 + .5 * sin(q.y * 11. - uTime * 1.2 + sin(q.x * 8.) * 1.4), 3.);
    c += vec3(.75, .95, 1.) * web * .5 * smoothstep(.05, .5, deep);

    // Air bubbles on their way up.
    for (int i = 0; i < 7; i++) {
      float f = float(i), run = fract(uTime * (.10 + .02 * f) + f * .37);
      vec3 b0 = vec3(sin(f * 4.1) * .62 + .04 * sin(uTime * 2. + f), run * 1.9 - .95, cos(f * 2.7) * .12);
      float size = .022 + .018 * fract(f * .61);
      vec3 o = p - b0;
      float m = dot(o, inside), gap = sqrt(max(dot(o, o) - m * m, 0.));
      if (m < 0. && -m < deep) {
        float ring = smoothstep(size, size * .82, gap);
        c = mix(c, vec3(1.), ring * (.18 + .7 * smoothstep(size * .55, size * .95, gap)));
      }
    }

    vec3 r = back * reflect(ray, n);
    c = mix(c, sky(r), .08 + .62 * rim);
    c = mix(c, vec3(.02, .42, .70), .55 * smoothstep(.5, 1., rim) * smoothstep(.3, -.6, (back * n).y));
    c += sun(r) * (.5 + .5 * rim);
    // Thin water lets the page show; edges and deep parts hold their colour.
    float body = clamp(.42 + deep * .75 + rim * .5 + sun(r), 0., 1.);
    gl_FragColor = vec4(min(c, 1.), body * edge * uAlpha);
  }`;

const ease = (t: number) => t * t * (3 - 2 * t);
const smooth = (a: number, b: number, v: number) => ease(Math.min(1, Math.max(0, (v - a) / (b - a))));

/**
 * One body of water behind the page. Elements marked data-morph="<solid>"
 * are its stops: whichever is nearest the middle of the window decides what it
 * sets into, how large and where. Changing the attribute reshapes it in place.
 */
export class Water {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.OrthographicCamera();
  private quad: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private solids = new Map<SolidName, THREE.Data3DTexture>();
  private casting: { name: SolidName; work: ReturnType<typeof sample> } | null = null;
  private events = new AbortController();

  private from: SolidName | null = null;
  private to: SolidName | null = null;
  private progress = 0;
  private stop: HTMLElement | null = null;
  private place = { x: 0, y: 0, size: 0 };
  private speed = { x: 0, y: 0, size: 0 };
  private stretch = new THREE.Vector2();
  private target = { x: 0, y: 0 };
  private turn = { x: 0, y: 0 };
  private pointer = { x: -1e4, y: -1e4 };
  private pull = 0;
  private wobble = 0;
  private lastScroll = 0;
  private spin = 0;

  private quality = Math.min(window.devicePixelRatio, 1.5);
  private slow = 0;
  private time = 0;
  private last = 0;
  private frame = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "high-performance" });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthTest: false, depthWrite: false,
      uniforms: {
        tFrom: { value: null }, tTo: { value: null }, uMorph: { value: 0 }, uTime: { value: 0 }, uPull: { value: 0 }, uAlpha: { value: 0 },
        uPixel: { value: 0.01 }, uWobble: { value: 0 }, uPointer: { value: new THREE.Vector3() }, uTurn: { value: new THREE.Matrix3() },
        uStretch: { value: new THREE.Vector2() },
      },
    }));
    this.quad.frustumCulled = false;
    this.quad.visible = false;
    this.scene.add(this.quad);

    const { signal } = this.events;
    window.addEventListener("resize", () => this.resize(), { signal });
    window.addEventListener("pointermove", (e) => (this.pointer = { x: e.clientX, y: e.clientY }), { signal, passive: true });
    window.addEventListener("pointerup", (e) => e.pointerType !== "mouse" && (this.pointer = { x: -1e4, y: -1e4 }), { signal });
    document.documentElement.addEventListener("pointerleave", () => (this.pointer = { x: -1e4, y: -1e4 }), { signal });
    document.addEventListener("visibilitychange", () => this.wake(), { signal });
    this.lastScroll = window.scrollY;
    this.resize();
    this.wake();
  }

  dispose() {
    this.events.abort();
    cancelAnimationFrame(this.frame);
    document.documentElement.style.removeProperty("--dissolve");
    this.solids.forEach((t) => t.dispose());
    this.quad.geometry.dispose();
    this.quad.material.dispose();
    this.renderer.dispose();
  }

  private resize() {
    const w = document.documentElement.clientWidth, h = window.innerHeight;
    this.renderer.setPixelRatio(this.quality);
    this.renderer.setSize(w, h);
    Object.assign(this.camera, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2, near: -1, far: 1 });
    this.camera.updateProjectionMatrix();
  }

  /** Works on one solid at a time, a few milliseconds per frame: first the one needed now, then the rest. */
  private cast(wanted: SolidName, elapsed: number) {
    if (!this.casting) {
      const others = [...document.querySelectorAll<HTMLElement>("[data-morph]")].map((el) => el.dataset.morph as SolidName);
      const name = [wanted, ...others, "bracket", "table", "groups"].find((n) => !this.solids.has(n as SolidName)) as SolidName | undefined;
      if (!name) return;
      this.casting = { name, work: sample(name) };
    }
    // Frames that already come slowly can spare more time each.
    const until = performance.now() + Math.min(40, Math.max(5, elapsed * 400));
    while (performance.now() < until) {
      const step = this.casting.work.next();
      if (!step.done) continue;
      const texture = new THREE.Data3DTexture(Uint16Array.from(step.value, THREE.DataUtils.toHalfFloat), ...GRID);
      texture.format = THREE.RedFormat;
      texture.type = THREE.HalfFloatType;
      texture.minFilter = texture.magFilter = THREE.LinearFilter;
      texture.needsUpdate = true;
      this.solids.set(this.casting.name, texture);
      this.casting = null;
      return;
    }
  }

  private wake() {
    if (this.frame || document.hidden) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    this.frame = 0;
    if (document.hidden) return;
    const elapsed = now - this.last;
    this.last = now;
    // On a slow graphics chip, draw fewer pixels rather than fewer frames.
    this.slow = elapsed > 24 && elapsed < 200 && !this.casting ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    if (this.slow > 20 && this.quality > 0.6) {
      this.quality = Math.max(0.6, this.quality * 0.75);
      this.slow = 0;
      this.resize();
    }
    this.step(Math.min(elapsed / 1000, 0.1));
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
    const { el, box } = stop, name = el.dataset.morph as SolidName;
    const w = document.documentElement.clientWidth, h = window.innerHeight;
    this.cast(name, dt);

    /* what it is */
    if (!this.from) {
      if (this.solids.has(name)) this.from = name;
    } else if (this.to) {
      // A new wish while still pouring: hurry this one along, then go again.
      this.progress += (dt / MORPH_TIME) * (this.to === name ? 1 : 2.2);
      if (this.progress >= 1) {
        this.from = this.to;
        this.to = null;
        this.progress = 0;
      }
    } else if (name !== this.from && this.solids.has(name)) this.to = name;

    /* where it is */
    const isDrop = name === "drop", isController = name === "controller";
    const gutter = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("scroll-padding-inline")) || Math.min(72, Math.max(20, w * 0.045));
    const scrolled = window.scrollY - this.lastScroll;
    this.lastScroll = window.scrollY;
    // Between sections it is a bead running down the edge of the page, at the height of your progress.
    const travelled = window.scrollY / Math.max(1, document.documentElement.scrollHeight - h);
    const target = isDrop
      ? { x: w / 2 - gutter / 2, y: h * (0.32 - 0.64 * travelled) }
      : { x: box.left + box.width / 2 - w / 2, y: h / 2 - box.top - box.height / 2 };
    const size = isController
      ? (box.height / Math.max(UNITS.height, (UNITS.width * box.height) / box.width)) * CONTROLLER_UNIT
      : isDrop ? gutter * 0.5 : Math.min(box.width, box.height) * 0.45;
    if (this.stop === el && !isDrop) {
      this.place.x += target.x - this.target.x;
      this.place.y += target.y - this.target.y;
    }
    if (!this.stop) this.place = { ...target, size };
    this.stop = el;
    this.target = target;
    // Loose springs: it overshoots, wobbles and settles, as water would.
    const steps = Math.ceil(dt / 0.012), slice = dt / steps;
    for (let n = 0; n < steps; n++)
      for (const [key, goal, stiff, drag] of [["x", target.x, 46, 7.5], ["y", target.y, 46, 7.5], ["size", size, 80, 7]] as const) {
        this.speed[key] += ((goal - this.place[key]) * stiff - this.speed[key] * drag) * slice;
        this.place[key] += this.speed[key] * slice;
      }
    this.place.size = Math.max(4, this.place.size);
    this.stretch.lerp(new THREE.Vector2(this.speed.x, this.speed.y - scrolled * 6).multiplyScalar(0.00055).clampLength(0, 0.55), 1 - Math.exp(-9 * dt));

    /* how it stands */
    this.spin += dt * 0.55;
    const lookX = this.pointer.x < 0 ? 0 : (this.pointer.x / w) * 2 - 1;
    const turnY = isController ? REST.y : name === "trophy" ? Math.sin(this.spin) * 0.7 : Math.sin(this.spin) * 0.22 + lookX * 0.3;
    const turnX = isController ? REST.x : name === "trophy" ? 0.2 : 0.14;
    const settle = 1 - Math.exp(-6 * dt);
    this.turn.y += (turnY - this.turn.y) * settle;
    this.turn.x += (turnX - this.turn.x) * settle;

    /* what touches it */
    const px = (this.pointer.x - w / 2 - this.place.x) / this.place.size, py = (h / 2 - this.pointer.y - this.place.y) / this.place.size;
    const opener = isController && el.dataset.solid !== undefined;
    const wants = isDrop || (opener && window.scrollY < 4) ? 0 : 1 - smooth(1.0, 1.4, Math.hypot(px, py));
    this.pull += (wants - this.pull) * (1 - Math.exp(-4 * dt));
    this.wobble += (Math.min(1, Math.abs(scrolled) / 60 + this.pull * 0.25) - this.wobble) * (1 - Math.exp(-5 * dt));

    // At the top the real pad is on show; scrolling turns it to water.
    const away = smooth(0.03, 0.2, window.scrollY / h);
    document.documentElement.style.setProperty("--dissolve", away.toFixed(3));

    const u = this.quad.material.uniforms;
    if (!this.from) return;
    u.tFrom.value = this.solids.get(this.from);
    u.tTo.value = this.solids.get(this.to ?? this.from);
    u.uMorph.value = this.to ? Math.min(1, this.progress) : 0;
    u.uTime.value = this.time;
    u.uPull.value = this.pull;
    u.uWobble.value = this.wobble;
    u.uStretch.value.copy(this.stretch);
    u.uPixel.value = 1 / (this.place.size * this.quality);
    u.uAlpha.value += ((opener ? Math.min(1, away * 1.6) : 1) - u.uAlpha.value) * (1 - Math.exp(-14 * dt));
    const turn = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(this.turn.x, this.turn.y, isController ? 0.05 : 0)).invert();
    u.uTurn.value.setFromMatrix4(turn);
    // Follow the pointer softly, or the liquid would jump to it.
    const goal = new THREE.Vector3(THREE.MathUtils.clamp(px, -1.3, 1.3), THREE.MathUtils.clamp(py, -1.3, 1.3), 0.22).applyMatrix4(turn);
    u.uPointer.value.lerp(goal, 1 - Math.exp(-9 * dt));

    this.quad.visible = u.uAlpha.value > 0.004;
    this.quad.position.set(this.place.x, this.place.y, 0);
    this.quad.scale.setScalar(this.place.size * REACH * 2);
    this.renderer.render(this.scene, this.camera);
  }
}
