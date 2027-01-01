import './styles/fonts.css';
import './styles/main.css';

import { clamp, easeInOut, mod } from './config/motion';
import { DEFAULT_FLAVOR_INDEX, FLAVORS, SPRITE_SHEET } from './config/products';
import { HeroArcController } from './animations/heroArc';
import { InsideStoryController } from './animations/insideStory';
import { IntroController } from './animations/intro';
import { SmoothScrollController } from './animations/smoothScroll';
import { WebGLBarEngine, lerpScreenState, rectState } from './animations/webglBars';
import { DemoCartStore } from './store/cart';
import { CartDrawerController } from './ui/cartDrawer';
import { NavigationController } from './ui/navigation';
import { PackBuilderController } from './ui/packBuilder';
import { ShopCardsController } from './ui/shopCards';
import { isMobileViewport, mustEl, prefersReducedMotion } from './utils/sprite';

document.documentElement.style.setProperty('--sheet', `url("${SPRITE_SHEET.url}")`);

const cartStore = new DemoCartStore();
const smoothScroll = new SmoothScrollController();
const navigation = new NavigationController(smoothScroll.cancel);
const cartDrawer = new CartDrawerController(cartStore, (sectionId) => {
  navigation.scrollToSection(sectionId);
});

const engine = new WebGLBarEngine(mustEl<HTMLCanvasElement>('#gl'));

let cardsAimed = false;

const shopCards = new ShopCardsController(
  (now) => engine.triggerPoke(now),
  (flavorId) => cartStore.addSingle(flavorId),
);

let currentFlavorIdx = DEFAULT_FLAVOR_INDEX;

const insideStory = new InsideStoryController(
  () => currentFlavorIdx,
  smoothScroll.cancel,
);

const packBuilder = new PackBuilderController(
  () => currentFlavorIdx,
  (flavorIds) => cartStore.addThreePack(flavorIds),
);

const heroArc = new HeroArcController(
  engine,
  (flavorIdx) => {
    currentFlavorIdx = flavorIdx;
    shopCards.setLiveFlavor(flavorIdx);
    insideStory.refreshFlavorStepHeading();
    packBuilder.onHeroFlavorChanged(flavorIdx);
    cardsAimed = false;
  },
  () => cartDrawer.isOpen,
);

engine.attachFallbackTargets(heroArc.arcEl, insideStory.inBarBox, (barJ) => {
  const k = Math.round(barJ - heroArc.target);
  if (k) heroArc.goTo(heroArc.target + k);
});

const intro = new IntroController((now) => {
  heroArc.startEntrance(now);
});

// Scroll reveals for section headings and shop cards
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.18 },
);
document.querySelectorAll('.rv, .fade').forEach((el) => revealObserver.observe(el));

function layout(): void {
  heroArc.measure();
  engine.measure();
  insideStory.fit();
  navigation.syncHighlight();
}

window.addEventListener('resize', layout);
window.addEventListener('scroll', navigation.updateFromScroll, { passive: true });

let lastNow = 0;

function renderFrame(now: number): void {
  const dt = Math.min(64, now - (lastNow || now));
  lastNow = now;

  smoothScroll.step(dt);
  heroArc.step(now, intro.entered);
  const { ir, q } = insideStory.updateScroll();

  const hr = heroArc.heroEl.getBoundingClientRect();
  const vh = window.innerHeight;
  const jT = Math.round(heroArc.target);
  const activeFlavor = mod(jT, FLAVORS.length);
  const reduce = prefersReducedMotion();

  if (engine.isFallbackMode) {
    engine.renderFallback(
      heroArc.pos,
      activeFlavor,
      (j) => heroArc.heroState(j, now, hr.top),
      insideStory.spinNow(now) + (reduce ? 0 : q * 720),
    );
    return;
  }

  if (!engine.isWebGLReady || !engine.trav) return;

  // Hero arc pool (every bar except the travelling bar)
  const heroOn = hr.bottom > -40;
  const p1 = clamp(1 - ir.top / vh);
  const base = Math.floor(heroArc.pos);
  engine.pool.forEach((b) => {
    b.g.visible = false;
    b.sh.visible = false;
    b.j = null;
  });

  if (heroOn) {
    for (let j = base - 5; j <= base + 5; j++) {
      if (j === jT) continue;
      const b = engine.pool[mod(j, engine.pool.length)];
      engine.setFlavor(b, mod(j, FLAVORS.length));
      b.j = j;
      const state = heroArc.heroState(j, now, hr.top);
      state.op = (state.op ?? 1) * (1 - clamp(p1 * 1.6));
      engine.place(b, state);
    }
  }

  // The single travelling bar: hero centre -> pinned inside -> storm -> matching shop card
  engine.setFlavor(engine.trav, activeFlavor);
  engine.trav.j = jT;

  const A = heroArc.heroState(jT, now, hr.top);
  const bob = reduce ? 0 : Math.sin((now / 2600) * Math.PI * 2) * 6;
  const B = rectState(insideStory.inBarBox);
  B.y += bob;
  B.rz = 14;
  B.ry = insideStory.spinNow(now) + (reduce ? 0 : q * 720);
  B.shadow = 1;

  const gr = shopCards.shopStageEl.getBoundingClientRect();
  const p3 = clamp((vh - gr.top) / (vh * 0.7));
  let state = A;
  if (p1 > 0) state = lerpScreenState(A, B, easeInOut(p1));
  if (p3 > 0) {
    const pk = shopCards.getPackEl(activeFlavor);
    const C = rectState(pk);
    const tl = shopCards.getTilt(activeFlavor);
    C.rz = 0;
    C.ry = Math.round((B.ry ?? 0) / 360) * 360 + tl.x * 14;
    C.rx = -tl.y * 14;
    C.z = 30;
    C.shadow = 0.7;

    if (!cardsAimed && isMobileViewport()) {
      cardsAimed = true;
      shopCards.centerCard(activeFlavor);
    }
    state = lerpScreenState(B, C, easeInOut(p3));
  } else {
    cardsAimed = false;
  }

  const [sx, sy] = engine.pokeScale(now);
  state.sx = sx;
  state.sy = sy;
  engine.place(engine.trav, state);
  engine.render();
}

function tick(now: number): void {
  window.requestAnimationFrame(tick);
  renderFrame(now);
}

// Initial state setup
layout();
heroArc.initDefaultDisplay();
shopCards.setLiveFlavor(DEFAULT_FLAVOR_INDEX);
navigation.updateFromScroll();

document.fonts
  .load('400 100px "Archivo Black"')
  .then(() => layout())
  .catch(() => {});

void Promise.all([
  engine.initTextures(() => {
    renderFrame(performance.now());
  }),
  document.fonts.ready,
]).then(() => intro.markReady());

window.requestAnimationFrame(tick);
intro.start();
