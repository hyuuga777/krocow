import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { D2R, clamp, lerp, mixHex, mod } from '../config/motion';
import { BRAND, FLAVORS, SPRITE_SHEET } from '../config/products';
import { applySprite, isMobileViewport } from '../utils/sprite';

export interface BarScreenState {
  x: number;
  y: number;
  h: number;
  rz?: number;
  ry?: number;
  rx?: number;
  z?: number;
  op?: number;
  sx?: number;
  sy?: number;
  shadow?: number;
}

export interface BarMeshHandle {
  g: THREE.Group;
  front: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;
  back: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;
  sh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  f: number;
  j: number | null;
}

interface FlavorTextures {
  front: THREE.CanvasTexture;
  back: THREE.CanvasTexture;
}

const POOL_SIZE = 11;
const FALLBACK_HALF_SPAN = 3;

export const BAR_ASPECT_HEIGHT =
  (FLAVORS[0].barBox[3] + SPRITE_SHEET.barPad * 2) /
  (FLAVORS[0].barBox[2] + SPRITE_SHEET.barPad * 2);

function createBagSurface(side: 1 | -1): THREE.PlaneGeometry {
  const sx = 30;
  const sy = 64;
  const g = new THREE.PlaneGeometry(1, BAR_ASPECT_HEIGHT, sx, sy);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  const crimpBand = 0.062;

  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    const ex = Math.abs(2 * u - 1);
    const ev = Math.min(v, 1 - v);
    let z: number;

    if (ev < crimpBand) {
      z = 0.006 + 0.006 * Math.abs(Math.sin(u * Math.PI * 34));
    } else {
      const across = Math.pow(Math.max(0, 1 - Math.pow(ex, 2.6)), 0.62);
      const along = Math.pow(clamp((ev - crimpBand) / 0.11), 0.7);
      z = 0.012 + 0.118 * across * along;
      z += 0.004 * Math.sin(u * 23 + v * 31) * across;
    }

    p.setZ(i, side * z);
    if (side < 0) uv.setX(i, 1 - u);
  }

  if (side < 0 && g.index) {
    const idx = g.index.array as Uint16Array | Uint32Array;
    for (let i = 0; i < idx.length; i += 3) {
      const tmp = idx[i];
      idx[i] = idx[i + 2];
      idx[i + 2] = tmp;
    }
  }

  g.computeVertexNormals();
  return g;
}

function createShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const x = c.getContext('2d');
  if (x) {
    const grad = x.createRadialGradient(64, 128, 4, 64, 128, 64);
    grad.addColorStop(0, 'rgba(30,18,40,.55)');
    grad.addColorStop(1, 'rgba(30,18,40,0)');
    x.setTransform(1, 0, 0, 2, 0, 0);
    x.fillStyle = grad;
    x.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(c);
}

export function lerpScreenState(a: BarScreenState, b: BarScreenState, t: number): BarScreenState {
  const get = (s: BarScreenState, key: keyof BarScreenState): number => {
    const v = s[key];
    if (v !== undefined) return v;
    return key === 'op' || key === 'shadow' ? 1 : 0;
  };
  return {
    x: lerp(get(a, 'x'), get(b, 'x'), t),
    y: lerp(get(a, 'y'), get(b, 'y'), t),
    h: lerp(get(a, 'h'), get(b, 'h'), t),
    rz: lerp(get(a, 'rz'), get(b, 'rz'), t),
    ry: lerp(get(a, 'ry'), get(b, 'ry'), t),
    rx: lerp(get(a, 'rx'), get(b, 'rx'), t),
    z: lerp(get(a, 'z'), get(b, 'z'), t),
    op: lerp(get(a, 'op'), get(b, 'op'), t),
    shadow: lerp(get(a, 'shadow'), get(b, 'shadow'), t),
  };
}

export function rectState(el: HTMLElement): BarScreenState {
  const r = el.getBoundingClientRect();
  return {
    x: r.left + r.width / 2,
    y: r.top + r.height / 2,
    h: r.height,
  };
}

export class WebGLBarEngine {
  readonly canvas: HTMLCanvasElement;
  readonly renderer: THREE.WebGLRenderer | null;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(30, 1, 10, 10000);
  readonly raycaster = new THREE.Raycaster();
  readonly pool: BarMeshHandle[] = [];
  readonly trav: BarMeshHandle | null = null;

  private readonly geoFront = createBagSurface(1);
  private readonly geoBack = createBagSurface(-1);
  private readonly geoShadow = new THREE.PlaneGeometry(1.25, BAR_ASPECT_HEIGHT * 1.04);
  private readonly shadowTex = createShadowTexture();
  private readonly textures: FlavorTextures[] = [];

  private vw = window.innerWidth;
  private vh = window.innerHeight;
  private ready = false;
  private fallbackActive = false;
  private pokeAt = -1e9;

  // 2D DOM fallback elements when WebGL is unavailable
  private fallbackArcEls: HTMLElement[] = [];
  private fallbackInEl: HTMLElement | null = null;
  private arcContainer: HTMLElement | null = null;
  private inBarContainer: HTMLElement | null = null;
  private onFallbackSelect: ((j: number) => void) | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      renderer = null;
    }
    this.renderer = renderer;

    if (renderer) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.NoToneMapping;
      const pmrem = new THREE.PMREMGenerator(renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();

      this.scene.add(new THREE.AmbientLight(0xffffff, 0.55));
      const key = new THREE.DirectionalLight(0xffffff, 1.1);
      key.position.set(-0.6, 0.9, 1.4);
      this.scene.add(key);

      for (let i = 0; i < POOL_SIZE; i++) {
        this.pool.push(this.makeBar());
      }
      this.trav = this.makeBar();

      canvas.addEventListener('webglcontextlost', (event) => {
        event.preventDefault();
        this.activateFallback();
      });
    }
  }

  get isWebGLReady(): boolean {
    return Boolean(this.renderer && this.ready && !this.fallbackActive);
  }

  get isFallbackMode(): boolean {
    return this.fallbackActive;
  }

  attachFallbackTargets(
    arcEl: HTMLElement,
    inBarEl: HTMLElement,
    onSelectBarIndex: (j: number) => void,
  ): void {
    this.arcContainer = arcEl;
    this.inBarContainer = inBarEl;
    this.onFallbackSelect = onSelectBarIndex;
    if (!this.renderer) {
      this.activateFallback();
    }
  }

  private activateFallback(): void {
    if (this.fallbackActive) return;
    this.fallbackActive = true;
    this.ready = false;
    document.body.classList.remove('gl');
    document.body.classList.add('no-gl');
    this.canvas.style.display = 'none';

    if (this.arcContainer && this.fallbackArcEls.length === 0) {
      const count = FALLBACK_HALF_SPAN * 2 + 1;
      for (let i = 0; i < count; i++) {
        const el = document.createElement('div');
        el.className = 'fb-bar spr';
        el.dataset.slot = String(i);
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          const jAttr = el.dataset.j;
          if (jAttr != null && this.onFallbackSelect) {
            this.onFallbackSelect(Number(jAttr));
          }
        });
        this.arcContainer.appendChild(el);
        this.fallbackArcEls.push(el);
      }
    }

    if (this.inBarContainer && !this.fallbackInEl) {
      const el = document.createElement('div');
      el.className = 'fb-in-bar spr';
      this.inBarContainer.appendChild(el);
      this.fallbackInEl = el;
    }
  }

  private makeBar(): BarMeshHandle {
    const createMat = () =>
      new THREE.MeshPhysicalMaterial({
        map: null,
        transparent: true,
        alphaTest: 0.5,
        roughness: 0.45,
        metalness: 0,
        clearcoat: 0.5,
        clearcoatRoughness: 0.32,
        envMapIntensity: 0.42,
      });

    const g = new THREE.Group();
    g.rotation.order = 'ZYX';
    const front = new THREE.Mesh(this.geoFront, createMat());
    const back = new THREE.Mesh(this.geoBack, createMat());
    g.add(front, back);

    const sh = new THREE.Mesh(
      this.geoShadow,
      new THREE.MeshBasicMaterial({
        map: this.shadowTex,
        transparent: true,
        depthWrite: false,
      }),
    );
    sh.renderOrder = -1;
    this.scene.add(g, sh);

    const handle: BarMeshHandle = { g, front, back, sh, f: -1, j: null };
    front.userData.bar = handle;
    back.userData.bar = handle;
    return handle;
  }

  async initTextures(onReady?: () => void): Promise<void> {
    if (!this.renderer) {
      this.activateFallback();
      return;
    }

    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = SPRITE_SHEET.url;
      await img.decode();

      await Promise.all(
        [
          '400 40px "Archivo Black"',
          '400 20px "DM Mono"',
          '500 20px "DM Mono"',
          '700 20px Inter',
        ].map((font) => document.fonts.load(font).catch(() => {})),
      );

      const scaleX = img.naturalWidth / SPRITE_SHEET.width;
      const density = 1.5;

      FLAVORS.forEach((flavor, index) => {
        const b = flavor.barBox;
        const pad = SPRITE_SHEET.barPad;
        const sx = (b[0] - pad) * scaleX;
        const sy = (b[1] - pad) * scaleX;
        const sw = (b[2] + pad * 2) * scaleX;
        const shh = (b[3] + pad * 2) * scaleX;
        const W = Math.round((b[2] + pad * 2) * density * 0.75);
        const H = Math.round(W * BAR_ASPECT_HEIGHT);

        // Front wrapper texture
        const fc = document.createElement('canvas');
        fc.width = W;
        fc.height = H;
        const fctx = fc.getContext('2d');
        if (fctx) {
          fctx.drawImage(img, sx, sy, sw, shh, 0, 0, W, H);
        }

        // Back wrapper procedural nutrition / ingredients / barcode texture
        const bc = document.createElement('canvas');
        bc.width = W;
        bc.height = H;
        const x = bc.getContext('2d');
        if (x) {
          x.save();
          x.translate(W, 0);
          x.scale(-1, 1);
          x.drawImage(img, sx, sy, sw, shh, 0, 0, W, H);
          x.restore();

          x.globalCompositeOperation = 'source-atop';
          const band = H * 0.075;
          x.fillStyle = flavor.color;
          x.globalAlpha = 0.9;
          x.fillRect(0, band, W, H - band * 2);
          x.globalAlpha = 0.35;
          x.fillRect(0, 0, W, band);
          x.fillRect(0, H - band, W, band);
          x.globalAlpha = 1;

          const sheen = x.createLinearGradient(0, 0, W, 0);
          sheen.addColorStop(0, 'rgba(0,0,0,.10)');
          sheen.addColorStop(0.28, 'rgba(255,255,255,.14)');
          sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
          sheen.addColorStop(0.8, 'rgba(0,0,0,.04)');
          sheen.addColorStop(1, 'rgba(0,0,0,.14)');
          x.fillStyle = sheen;
          x.fillRect(0, band, W, H - band * 2);

          const ink = mixHex(flavor.color, '#1c1a1f', 0.78);
          x.fillStyle = ink;
          x.textAlign = 'center';
          x.textBaseline = 'alphabetic';
          x.font = `400 ${W * 0.085}px "Archivo Black"`;
          x.fillText(BRAND.name, W / 2, H * 0.15);
          x.font = `500 ${W * 0.042}px "DM Mono"`;
          x.fillText(`${flavor.name.toUpperCase()} · ${flavor.weightLabel}`, W / 2, H * 0.185);

          // Nutrition panel
          const px = W * 0.15;
          const pw = W * 0.7;
          const py = H * 0.215;
          const ph = H * 0.36;
          const r = W * 0.03;
          x.fillStyle = 'rgba(255,255,255,.92)';
          x.beginPath();
          x.roundRect(px, py, pw, ph, r);
          x.fill();

          x.fillStyle = '#1c1a1f';
          x.textAlign = 'left';
          x.font = `400 ${W * 0.058}px "Archivo Black"`;
          x.fillText('NUTRIÇÃO', px + W * 0.04, py + H * 0.04);
          x.font = `400 ${W * 0.032}px "DM Mono"`;
          x.fillText(flavor.servingSizeLabel, px + W * 0.04, py + H * 0.064);

          let yy = py + H * 0.083;
          x.fillRect(px + W * 0.04, yy, pw - W * 0.08, H * 0.004);
          yy += H * 0.008;

          flavor.nutrition.forEach((row) => {
            yy += H * 0.034;
            x.font = `${row.emphasize ? 500 : 400} ${W * 0.04}px "DM Mono"`;
            x.textAlign = 'left';
            x.fillText(row.label, px + W * 0.04, yy);
            x.textAlign = 'right';
            x.fillText(row.value, px + pw - W * 0.04, yy);
            x.globalAlpha = 0.25;
            x.fillRect(px + W * 0.04, yy + H * 0.008, pw - W * 0.08, 1.5);
            x.globalAlpha = 1;
          });

          // Ingredients
          x.fillStyle = ink;
          x.textAlign = 'left';
          x.font = `500 ${W * 0.036}px "DM Mono"`;
          x.fillText('INGREDIENTES', W * 0.15, H * 0.62);
          x.font = `400 ${W * 0.034}px "DM Mono"`;
          const words = flavor.ingredients.split(' ');
          let line = '';
          let ly = H * 0.645;
          words.forEach((word) => {
            const candidate = line ? `${line} ${word}` : word;
            if (x.measureText(candidate).width > W * 0.7) {
              x.fillText(line, W * 0.15, ly);
              ly += H * 0.022;
              line = word;
            } else {
              line = candidate;
            }
          });
          x.fillText(line, W * 0.15, ly);

          // Barcode
          const bx = W * 0.27;
          const by = H * 0.735;
          const bw = W * 0.46;
          const bh = H * 0.07;
          x.fillStyle = 'rgba(255,255,255,.92)';
          x.beginPath();
          x.roundRect(bx - W * 0.03, by - H * 0.01, bw + W * 0.06, bh + H * 0.04, W * 0.02);
          x.fill();

          x.fillStyle = '#1c1a1f';
          let seed = index * 97 + 13;
          const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
          for (let cx = bx; cx < bx + bw; ) {
            const barW = (1 + Math.floor(rnd() * 3)) * W * 0.006;
            if (rnd() > 0.4) x.fillRect(cx, by, barW, bh);
            cx += barW + W * 0.005;
          }
          x.font = `400 ${W * 0.026}px "DM Mono"`;
          x.textAlign = 'center';
          x.fillText(flavor.barcode, W / 2, by + bh + H * 0.022);

          x.fillStyle = ink;
          x.font = `500 ${W * 0.034}px "DM Mono"`;
          x.fillText(BRAND.tagline, W / 2, H * 0.885);
        }

        const makeTex = (canvasEl: HTMLCanvasElement) => {
          const t = new THREE.CanvasTexture(canvasEl);
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = 8;
          return t;
        };

        this.textures[index] = { front: makeTex(fc), back: makeTex(bc) };
      });

      this.ready = true;
      document.body.classList.remove('no-gl');
      document.body.classList.add('gl');
      onReady?.();
    } catch (err) {
      console.error('Bar textures failed; switching to 2D fallback', err);
      this.activateFallback();
    }
  }

  measure(): void {
    this.vw = window.innerWidth;
    this.vh = window.innerHeight;
    if (!this.renderer || this.fallbackActive) return;

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobileViewport() ? 1.75 : 2));
    this.renderer.setSize(this.vw, this.vh, false);
    this.canvas.style.height = `${this.vh}px`;
    const d = clamp(1500 * Math.min(this.vw / 1440, this.vh / 900), 1000, 2200);
    this.camera.aspect = this.vw / this.vh;
    this.camera.fov = (2 * Math.atan(this.vh / 2 / d)) / D2R;
    this.camera.position.set(0, 0, d);
    this.camera.near = 10;
    this.camera.far = d * 4;
    this.camera.updateProjectionMatrix();
  }

  setFlavor(bar: BarMeshHandle, flavorIdx: number): void {
    const tex = this.textures[flavorIdx];
    if (bar.f === flavorIdx || !tex) return;
    bar.f = flavorIdx;
    bar.front.material.map = tex.front;
    bar.back.material.map = tex.back;
    bar.front.material.needsUpdate = true;
    bar.back.material.needsUpdate = true;
  }

  place(bar: BarMeshHandle, state: BarScreenState): void {
    const k = state.h / BAR_ASPECT_HEIGHT;
    bar.g.position.set(state.x - this.vw / 2, this.vh / 2 - state.y, state.z ?? 0);
    bar.g.scale.set(k * (state.sx ?? 1), k * (state.sy ?? 1), k);
    bar.g.rotation.set(
      (state.rx ?? 0) * D2R,
      (state.ry ?? 0) * D2R,
      -(state.rz ?? 0) * D2R,
    );
    const op = state.op ?? 1;
    bar.front.material.opacity = op;
    bar.back.material.opacity = op;
    bar.g.visible = op > 0.01;

    const sh = bar.sh;
    sh.visible = bar.g.visible;
    sh.position.set(
      state.x - this.vw / 2,
      this.vh / 2 - state.y - state.h * 0.05,
      (state.z ?? 0) - state.h * 0.32,
    );
    sh.scale.set(k * Math.max(0.3, Math.abs(Math.cos((state.ry ?? 0) * D2R))), k, 1);
    sh.rotation.z = -(state.rz ?? 0) * D2R;
    sh.material.opacity = 0.5 * op * (state.shadow ?? 1);
  }

  triggerPoke(now: number): void {
    this.pokeAt = now;
  }

  pokeScale(now: number): [number, number] {
    const t = (now - this.pokeAt) / 500;
    if (t < 0 || t > 1) return [1, 1];
    const keys: readonly [number, number, number][] = [
      [0, 1, 1],
      [0.3, 1.06, 0.93],
      [0.6, 0.97, 1.04],
      [1, 1, 1],
    ];
    for (let n = 1; n < keys.length; n++) {
      if (t <= keys[n][0]) {
        const a = keys[n - 1];
        const b = keys[n];
        const s = (t - a[0]) / (b[0] - a[0]);
        return [lerp(a[1], b[1], s), lerp(a[2], b[2], s)];
      }
    }
    return [1, 1];
  }

  hitBar(e: PointerEvent): BarMeshHandle | null {
    if (!this.isWebGLReady || !this.trav) return null;
    const r = this.canvas.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const ndc = new THREE.Vector2(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -(((e.clientY - r.top) / r.height) * 2 - 1),
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const meshes: THREE.Object3D[] = [];
    for (const bar of [...this.pool, this.trav]) {
      if (bar.g.visible && bar.j != null) {
        meshes.push(bar.front, bar.back);
      }
    }
    const hit = this.raycaster.intersectObjects(meshes, false)[0];
    return hit ? (hit.object.userData.bar as BarMeshHandle) : null;
  }

  render(): void {
    if (!this.renderer || !this.ready || this.fallbackActive) return;
    this.renderer.render(this.scene, this.camera);
  }

  renderFallback(
    pos: number,
    activeFlavorIdx: number,
    getHeroState: (j: number) => BarScreenState,
    insideSpinDeg: number,
  ): void {
    if (!this.fallbackActive) return;
    const base = Math.round(pos);
    this.fallbackArcEls.forEach((el, idx) => {
      const j = base + (idx - FALLBACK_HALF_SPAN);
      const flavIdx = mod(j, FLAVORS.length);
      const state = getHeroState(j);
      const width = state.h / BAR_ASPECT_HEIGHT;
      applySprite(el, FLAVORS[flavIdx].barBox, SPRITE_SHEET.barPad);
      el.dataset.j = String(j);
      el.style.width = `${width}px`;
      el.style.height = `${state.h}px`;
      el.style.transform = `translate(${state.x - width / 2}px, ${state.y - state.h / 2}px) rotate(${state.rz ?? 0}deg)`;
      el.style.opacity = String(state.op ?? 1);
      el.style.zIndex = String(20 - Math.round(Math.abs(j - pos) * 4));
    });

    if (this.fallbackInEl) {
      applySprite(this.fallbackInEl, FLAVORS[activeFlavorIdx].barBox, SPRITE_SHEET.barPad);
      this.fallbackInEl.style.transform = `rotate(14deg) perspective(900px) rotateY(${insideSpinDeg}deg)`;
    }
  }
}
