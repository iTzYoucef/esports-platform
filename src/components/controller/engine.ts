import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buildController, REST, UNITS, type Button, type ButtonId, type Controller, type StickId } from "./model";

interface Options {
  logo: HTMLImageElement | null;
  still: boolean;
  onPress: (id: ButtonId) => void;
  /** The part under the pointer, or null. */
  onHover: (id: ButtonId | null) => void;
  onGamepad: (connected: boolean) => void;
}

/** Standard-mapping gamepad button numbers. */
const PAD: Record<number, ButtonId> = { 0: "south", 1: "east", 2: "west", 3: "north", 4: "l1", 5: "r1", 12: "up", 13: "down", 14: "left", 15: "right", 17: "touch" };
const LEAN = 0.32;

const damp = THREE.MathUtils.damp;
const clamp = THREE.MathUtils.clamp;

let audio: AudioContext | null = null;
/** A short filtered tick. Only ever called from a real press, so browsers allow it. */
function click() {
  try {
    audio ??= new AudioContext();
    const length = Math.floor(audio.sampleRate * 0.025);
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.12));
    const source = new AudioBufferSourceNode(audio, { buffer });
    source.connect(new BiquadFilterNode(audio, { type: "lowpass", frequency: 2100 })).connect(new GainNode(audio, { gain: 0.12 })).connect(audio.destination);
    source.start();
  } catch {
    // Sound is a nicety; the button works without it.
  }
}

export class ControllerEngine {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(26, 1, 0.1, 40);
  private pad: Controller;
  private byId = new Map<ButtonId, Button>();
  private raycaster = new THREE.Raycaster();
  private events = new AbortController();
  private watchers: { disconnect(): void }[] = [];

  private spin = { x: REST.x, y: REST.y };
  private goal = { x: REST.x, y: REST.y };
  private look = { x: 0, y: 0 };
  private lean: Record<StickId, { x: number; y: number }> = { leftStick: { x: 0, y: 0 }, rightStick: { x: 0, y: 0 } };
  private heldStick: { id: StickId; x: number; y: number } | null = null;
  private turning: { x: number; y: number; from: { x: number; y: number } } | null = null;
  private pointerButton: ButtonId | null = null;
  private hovered: ButtonId | null = null;
  private releaseAt = 0;

  private gamepadDown = new Set<ButtonId>();
  private hasGamepad = false;
  private glow = new THREE.Color("#00a8ff");

  private frame = 0;
  private last = 0;
  private time = 0;
  private visible = false;
  private disposed = false;

  constructor(private host: HTMLElement, private options: Options) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1;
    host.append(this.renderer.domElement);
    this.renderer.domElement.style.cssText = "display:block;touch-action:pan-y";

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(room, 0.04).texture;
    this.scene.environmentIntensity = 0.62;
    room.dispose();
    pmrem.dispose();

    // One hard key from above, a cool edge from behind: the pad comes out of the dark.
    const key = new THREE.SpotLight("#ffffff", 120, 0, 0.5, 0.8, 2);
    key.position.set(-3.4, 5.2, 6);
    const rim = new THREE.SpotLight("#dfe6ff", 420, 0, 0.6, 1, 2);
    rim.position.set(4.6, 3.6, -4.5);
    const kick = new THREE.SpotLight("#ffe9cf", 150, 0, 0.6, 1, 2);
    kick.position.set(-5, -2.5, -3);
    this.scene.add(key, rim, kick);

    this.pad = buildController(options.logo);
    this.pad.buttons.forEach((b) => this.byId.set(b.id, b));
    this.scene.add(this.pad.root);

    this.listen();
    const resize = new ResizeObserver(() => this.resize());
    resize.observe(host);
    const seen = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      this.wake();
    });
    seen.observe(host);
    this.watchers.push(resize, seen);
    this.resize();
  }

  /** Colour of the light strip. */
  setLight(colour: string) {
    this.glow.set(colour);
    this.wake();
  }

  setStill(still: boolean) {
    this.options.still = still;
    this.wake();
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.events.abort();
    this.watchers.forEach((w) => w.disconnect());
    this.scene.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      node.geometry.dispose();
      const material = node.material as THREE.MeshStandardMaterial;
      material.map?.dispose();
      material.dispose();
    });
    this.scene.environment?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.host;
    if (!w || !h) return;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    // Step back until the whole pad fits, whichever way the frame is tight.
    const tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.camera.position.set(0, 0, Math.max(UNITS.height / 2 / tan, UNITS.width / 2 / tan / this.camera.aspect));
    this.camera.updateProjectionMatrix();
    this.draw(0);
  }

  /* ---- pointer ---- */

  private pick(e: PointerEvent): { button?: ButtonId; stick?: StickId; body: boolean } {
    const box = this.renderer.domElement.getBoundingClientRect();
    const point = new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2);
    this.raycaster.setFromCamera(point, this.camera);
    const hit = this.raycaster.intersectObject(this.pad.root, true)[0]?.object;
    // A part counts even when the shell in front of its oversized target is hit first.
    const target = this.raycaster.intersectObjects(this.pad.targets, false)[0]?.object;
    const facing = Math.cos(this.spin.y) * Math.cos(this.spin.x) > 0;
    return { button: facing ? target?.userData.button : undefined, stick: facing ? target?.userData.stick : undefined, body: Boolean(hit) };
  }

  private listen() {
    const canvas = this.renderer.domElement;
    const { signal } = this.events;

    window.addEventListener("pointermove", (e) => {
      if (e.pointerType === "mouse") {
        this.look.x = (e.clientX / window.innerWidth) * 2 - 1;
        this.look.y = (e.clientY / window.innerHeight) * 2 - 1;
      }
    }, { signal, passive: true });

    canvas.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      const { button, stick, body } = this.pick(e);
      if (!body && !button && !stick) return;
      canvas.setPointerCapture(e.pointerId);
      if (button) {
        this.pointerButton = button;
        click();
      } else if (stick) this.heldStick = { id: stick, x: e.clientX, y: e.clientY };
      else this.turning = { x: e.clientX, y: e.clientY, from: { ...this.goal } };
      this.wake();
    }, { signal });

    canvas.addEventListener("pointermove", (e) => {
      if (this.heldStick) {
        const reach = this.host.clientHeight * 0.08;
        const dx = (e.clientX - this.heldStick.x) / reach, dy = (e.clientY - this.heldStick.y) / reach;
        const over = Math.max(1, Math.hypot(dx, dy));
        this.lean[this.heldStick.id] = { x: dx / over, y: dy / over };
      } else if (this.turning) {
        this.goal.y = this.turning.from.y + (e.clientX - this.turning.x) * 0.009;
        this.goal.x = clamp(this.turning.from.x + (e.clientY - this.turning.y) * 0.007, -1.3, 0.9);
      } else if (e.pointerType === "mouse") {
        const { button, stick, body } = this.pick(e);
        canvas.style.cursor = button ? "pointer" : stick || body ? "grab" : "";
        this.hover(button ?? null);
      }
      this.wake();
    }, { signal });

    const release = (e: PointerEvent) => {
      const pressed = this.pointerButton;
      this.pointerButton = null;
      if (this.heldStick) this.lean[this.heldStick.id] = { x: 0, y: 0 };
      this.heldStick = null;
      if (this.turning) this.releaseAt = this.time + 1.6;
      this.turning = null;
      // Letting go elsewhere cancels, as with any button.
      if (pressed && e.type === "pointerup" && this.pick(e).button === pressed) this.options.onPress(pressed);
      this.wake();
    };
    canvas.addEventListener("pointerup", release, { signal });
    canvas.addEventListener("pointercancel", release, { signal });
    canvas.addEventListener("pointerleave", () => this.hover(null), { signal });

    window.addEventListener("gamepadconnected", () => this.wake(), { signal });
    document.addEventListener("visibilitychange", () => this.wake(), { signal });
  }

  private hover(id: ButtonId | null) {
    if (id === this.hovered) return;
    this.hovered = id;
    this.options.onHover(id);
  }

  /* ---- a real gamepad ---- */

  private readGamepad() {
    const pad = navigator.getGamepads?.().find((p) => p?.connected && p.mapping === "standard");
    if (Boolean(pad) !== this.hasGamepad) {
      this.hasGamepad = Boolean(pad);
      this.options.onGamepad(this.hasGamepad);
      this.gamepadDown.clear();
      this.lean = { leftStick: { x: 0, y: 0 }, rightStick: { x: 0, y: 0 } };
    }
    if (!pad) return;

    const free = document.hasFocus() && !document.querySelector("dialog[open]");
    for (const [index, id] of Object.entries(PAD)) {
      const down = Boolean(pad.buttons[Number(index)]?.pressed);
      if (down && !this.gamepadDown.has(id)) {
        this.gamepadDown.add(id);
        if (free) {
          click();
          this.options.onPress(id);
        }
      } else if (!down) this.gamepadDown.delete(id);
    }
    if (!this.heldStick) {
      const axis = (i: number) => (Math.abs(pad.axes[i] ?? 0) < 0.12 ? 0 : pad.axes[i]);
      this.lean.leftStick = { x: axis(0), y: axis(1) };
      this.lean.rightStick = { x: axis(2), y: axis(3) };
    }
  }

  /* ---- drawing ---- */

  private wake() {
    if (this.frame || this.disposed || !this.visible || document.hidden) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    this.frame = 0;
    if (this.disposed || !this.visible || document.hidden) return;
    this.readGamepad();
    const moving = this.draw(Math.min((now - this.last) / 1000, 0.05));
    this.last = now;
    // With motion off, frames are only drawn while something is settling.
    if (!this.options.still || moving || this.hasGamepad) this.frame = requestAnimationFrame(this.tick);
  };

  private draw(dt: number) {
    const { still } = this.options;
    this.time += dt;
    if (this.releaseAt && this.time > this.releaseAt) {
      this.releaseAt = 0;
      // Come home the short way round.
      this.spin.y -= Math.round((this.goal.y - REST.y) / (Math.PI * 2)) * Math.PI * 2;
      this.goal = { ...REST };
    }

    let left = 0;
    const ease = (from: number, to: number, rate: number) => {
      const next = still && !this.turning && rate < 10 ? to : damp(from, to, rate, dt);
      left = Math.max(left, Math.abs(to - next));
      return next;
    };
    const follow = still || this.turning || this.releaseAt ? 0 : 1;
    this.spin.x = ease(this.spin.x, this.goal.x + this.look.y * 0.1 * follow, this.turning ? 18 : 4);
    this.spin.y = ease(this.spin.y, this.goal.y + this.look.x * 0.2 * follow, this.turning ? 18 : 4);
    this.pad.root.rotation.set(this.spin.x, this.spin.y, still ? 0.05 : 0.05 + Math.sin(this.time * 0.6) * 0.018);
    this.pad.root.position.y = 0.06 + (still ? 0 : Math.sin(this.time * 0.9) * 0.045);

    for (const b of this.pad.buttons) {
      const down = this.pointerButton === b.id || this.gamepadDown.has(b.id);
      const depth = ease(b.group.userData.depth ?? 0, down ? b.travel : 0, 38);
      b.group.userData.depth = depth;
      b.group.position.copy(b.rest).addScaledVector(b.axis, depth);
      const lit = ease(b.material.emissiveIntensity, down ? 0.9 : this.hovered === b.id ? 0.4 : 0, 16);
      b.material.emissive.copy(this.glow);
      b.material.emissiveIntensity = lit;
    }
    for (const id of ["leftStick", "rightStick"] as const) {
      const { rotation } = this.pad.sticks[id];
      rotation.x = ease(rotation.x, this.lean[id].y * LEAN, 24);
      rotation.y = ease(rotation.y, this.lean[id].x * LEAN, 24);
    }
    this.pad.light.lerp(this.glow, dt ? 1 - Math.exp(-6 * dt) : 1);

    this.renderer.render(this.scene, this.camera);
    return left > 0.0005;
  }
}
