import type * as THREE from 'three';
import { Game, REGULARS, type GameEvent, type Refits, type Saved } from '../core/game.ts';
import { ING } from '../core/ingredients.ts';
import { RECIPES } from '../core/recipes.ts';
import { STOPS, type Level, type Order } from '../core/levels.ts';
import { PlayScene, type PlayLook, type Rect } from '../render/play.ts';
import { VOICES } from '../audio/audio.ts';
import type { App } from './app.ts';
import { button, h, pic, svg } from './dom.ts';
import { lessonFor, type Lesson } from './lessons.ts';

/** Every tip stays up at least this many seconds. */
const READ = 2;
const SOME = new Set<string>(['garlic', 'broccoli', 'sweetcorn']);
export interface PlaySpec {
  key: string; level: Level; title: string; sub: string; look: PlayLook; tune: string; refits: Refits; saved?: Saved;
  /** Seconds on the clock, for Rush mode only. */
  clock?: number;
  /** Not one of the 120: it has its own saved place, and dishes served here don't go in the cookbook. */
  visiting?: boolean;
  /** Teach the lesson that belongs to this main level. */
  lesson?: string;
  onWin: (g: Game, s: PlayScreen) => void;
  onQuit: () => void;
}

export class PlayScreen {
  el: HTMLElement; g: Game; view: PlayScene;
  private cards: HTMLElement[] = []; private msg = h('div', { class: 'msg', 'aria-live': 'polite' }); private leftEl = h('b');
  private clockEl?: HTMLElement; private help: Record<string, HTMLButtonElement> = {}; private paw = h('div', { class: 'paw' }, svg('paw'));
  private nextEl = h('div', { class: 'next' }); private mid = h('div', { class: 'mid' });
  private toastT = 0; private toast = ''; private acc = 0; private paused = false; private ended = false;
  private lesson: Lesson | null; private stepN = 0; private lessonT = 0; private stepDone = false;
  private saveT = 0; private cardLock = [0, 0, 0];
  timeLeft = 0; /** The player let the clock run out and is finishing for the fun of it. */ untimed = false; private ready = 0; private count?: HTMLElement; private overlay: HTMLElement | null = null; private lastTick = 0;
  private drag: { id: number; mode: 'tap' | 'tilt' | 'brush' | 'light'; sx: number; sy: number; x: number; y: number; wx: number; wz: number; tx: number; tz: number; moved: boolean; rim: boolean; t: number } | null = null;

  private app: App; private spec: PlaySpec;
  constructor(app: App, spec: PlaySpec) {
    this.app = app; this.spec = spec;
    this.g = new Game(spec.level, spec.refits, spec.saved);
    if (!spec.saved) this.g.tub.pour();
    this.view = new PlayScene(this.g, spec.look, app.env(spec.look.stop));
    this.view.calm = app.save.settings.calm;
    this.view.landed = () => app.snd.fx('board', 0.92 + Math.random() * 0.16, 0.7);
    this.lesson = spec.saved ? null : spec.clock ? null : lessonFor(spec.lesson ?? spec.key, app.save.seen);
    this.timeLeft = spec.clock ?? 0; if (spec.clock) { this.ready = 3; this.count = h('div', { class: 'count fancy', 'aria-live': 'assertive' }); }
    const r = spec.level.rules, L = (id: string, name: string, on: () => void) => { const b = button([svg(id), h('b', {}, name), h('small')], 'help', on); this.help[id] = b; return b; };
    void r;
    for (let i = 0; i < 3; i++) this.cards.push(h('div', { class: 'card' }));
    if (spec.clock) this.clockEl = h('div', { class: 'pill clock' }, svg('clock'), h('b'));
    this.el = h('div', { class: 'screen play' },
      h('div', { class: 'top' },
        h('div', { class: 'pill title' }, h('span', { class: 'fancy' }, spec.title), h('span', {}, spec.sub)),
        this.clockEl, h('div', { class: 'pill left' }, this.leftEl, h('span', {}, ' left')),
        button(svg('pause'), 'round', () => this.pause(), 'Pause')),
      h('div', { class: 'cards' }, ...this.cards), this.mid,
      h('div', { class: 'foot' }, this.msg, this.nextEl, h('div', { class: 'helps' },
        L('plug', 'Plug', () => this.helper('plug')), L('ladle', 'Ladle', () => this.helper('ladle')),
        L('saucer', 'Saucer', () => this.helper('saucer')), L('rinse', 'Rinse', () => this.helper('rinse')))),
      this.paw, this.count);
    this.el.addEventListener('pointerdown', (e) => this.down(e)); this.el.addEventListener('pointermove', (e) => this.move(e));
    this.el.addEventListener('pointerup', (e) => this.up(e)); this.el.addEventListener('pointercancel', () => { this.drag = null; });
    for (let s = 0; s < 3; s++) this.card(s);
    this.hud();
    app.snd.play(spec.tune, this.layers());
    if (this.g.full) this.showFull();
  }
  get scene(): THREE.Scene { return this.view.scene; }
  get cam(): THREE.Camera { return this.view.cam; }

  resize(W: number, H: number): void {
    const wide = W > H * 1.05; this.el.classList.toggle('wide', wide);
    const m = this.mid.getBoundingClientRect(), r: Rect = { x: m.left, y: m.top, w: m.width, h: m.height };
    this.view.fit(W, H, r);
  }

  // ---- fingers ----------------------------------------------------------------
  private nd(e: PointerEvent): [number, number] { return [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2]; }
  private down(e: PointerEvent): void {
    if ((e.target as HTMLElement).closest('button,.panel') || this.paused || this.ready > 0 || this.g.full || this.g.won || this.drag) return;
    const [nx, ny] = this.nd(e), p = this.view.waterPoint(nx, ny, Math.max(this.g.tub.water, 0.4)), d = Math.hypot(p.x, p.z);
    if (d > 4.6) return;
    const rim = d > 2.95, r = this.g.level.rules;
    this.drag = { id: e.pointerId, mode: 'tap', sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, wx: p.x, wz: p.z, tx: this.g.tub.tiltX, tz: this.g.tub.tiltZ, moved: false, rim, t: performance.now() };
    if (!rim && r.dark && Math.hypot(p.x - this.g.light.x, p.z - this.g.light.z) > this.g.lightR * 0.8 && !this.onLit(nx, ny)) { this.g.moveLight(p.x, p.z); this.drag.mode = 'light'; }
  }
  private onLit(nx: number, ny: number): boolean { const { o, d } = this.view.rayAt(nx, ny); return this.g.litAt(o, d); }
  private move(e: PointerEvent): void {
    const D = this.drag; if (!D || D.id !== e.pointerId) return;
    const far = Math.hypot(e.clientX - D.sx, e.clientY - D.sy);
    const [nx, ny] = this.nd(e), y = Math.max(this.g.tub.water, 0.4), p = this.view.waterPoint(nx, ny, y);
    if (!D.moved && far > 11) {
      D.moved = true; const r = this.g.level.rules;
      if (D.mode === 'tap') D.mode = D.rim ? 'tilt' : r.leaves && this.g.tub.leaves.some((l) => Math.hypot(l.x - D.wx, l.z - D.wz) < 1.1) ? 'brush' : r.dark ? 'light' : 'tilt';
    }
    if (!D.moved && D.mode !== 'light') return;
    if (D.mode === 'tilt') { const k = 1 / (Math.min(innerWidth, 620) * 0.24); this.g.tub.setTilt(D.tx + (e.clientX - D.sx) * k, D.tz + (e.clientY - D.sy) * k); }
    else if (D.mode === 'brush') {
      const k = 24; if (this.g.tub.brush(p.x, p.z, Math.max(-9, Math.min(9, (p.x - D.wx) * k)), Math.max(-9, Math.min(9, (p.z - D.wz) * k))) && performance.now() - D.t > 170) { this.app.snd.fx('leaves', 0.9 + Math.random() * 0.3, 0.5); D.t = performance.now(); }
      this.did('brush');
    } else if (D.mode === 'light') { this.g.moveLight(p.x, p.z); this.did('light'); }
    D.x = e.clientX; D.y = e.clientY; D.wx = p.x; D.wz = p.z;
  }
  private up(e: PointerEvent): void {
    const D = this.drag; if (!D || D.id !== e.pointerId) return;
    this.drag = null;
    if (D.mode === 'tilt') {
      const t = this.g.tub; if (Math.hypot(t.tiltX, t.tiltZ) < 0.22) t.setTilt(0, 0);
      this.app.snd.fx('slosh', 0.9 + Math.random() * 0.2, 0.6); if (Math.hypot(t.tiltX, t.tiltZ) > 0.4) this.did('tilt'); return;
    }
    if (D.moved || D.mode === 'light') return;
    if (D.rim && Math.hypot(this.g.tub.tiltX, this.g.tub.tiltZ) > 0.1) { this.g.tub.setTilt(0, 0); this.app.snd.fx('slosh', 1, 0.5); return; }
    const [nx, ny] = this.nd(e), { o, d } = this.view.rayAt(nx, ny);
    this.g.tapRay(o, d);
  }
  helper(id: string): void {
    const g = this.g; if (this.paused || this.ready > 0 || g.won) return;
    if (id === 'plug' && !g.usePlug()) this.say(g.plugUsed ? 'The plug has been pulled already.' : '');
    if (id === 'ladle' && !g.useLadle()) this.say(g.ladleWait ? `The ladle is ready after ${g.ladleWait} more ${g.ladleWait === 1 ? 'order' : 'orders'}.` : 'Nothing to fetch just now.');
    if (id === 'saucer' && !g.useSaucer()) this.say('The saucer is already out.');
    if (id === 'rinse' && !g.useRinse()) this.say(g.rinseUsed ? 'The board has been rinsed already.' : 'There’s nothing on the board to rinse.');
  }

  // ---- what just happened ----------------------------------------------------------
  private layers(): number { const s = this.g.served, n = this.g.total; return s >= n - 1 && n > 3 ? 5 : Math.min(4, 1 + s); }
  private on(e: GameEvent): void {
    const { g, view, app } = this, snd = app.snd;
    switch (e.t) {
      case 'pick': view.fly(e.item, e.slot); snd.fx(e.by === 'ladle' ? 'ladle' : 'plop', 0.92 + Math.random() * 0.2, 0.85); app.buzz(8); this.did('pick'); if (e.by === 'ladle') this.did('ladle'); break;
      case 'covered': view.wiggle(e.item); snd.fx('covered'); this.say(`That ${ING[g.tub.types[e.item]].name} is covered. Move what’s on top, or tilt.`); break;
      case 'notyet': { view.wiggle(e.item); snd.fx('covered'); const s = g.seats[e.seat]!; this.say(`${REGULARS[s.who]} wants the ${ING[g.wants(s.order)[0]].name} first.`); this.bump(e.seat); break; }
      case 'leaf': snd.fx('leaves', 1, 0.7); this.did('brush'); break;
      case 'lantern': this.did('light'); break;
      case 'crack': view.crack(e.cell, e.open); snd.fx(e.open ? 'smash' : 'crack', 0.9 + Math.random() * 0.25, 0.7); app.buzz(12); this.did('crack'); break;
      case 'freeze': break;
      case 'serve': {
        view.serve(this.servedItems.shift() ?? [], e.seat, e.order.dish);
        this.cardLock[e.seat] = 1.75; const c = this.cards[e.seat]; c.classList.add('done'); this.fill(c, e.who, e.order, e.order.items.map(() => true));
        setTimeout(() => { snd.fx('cook', 1, 0.8); }, 380); setTimeout(() => { snd.fx('served', [1, 9 / 8, 4 / 3, 3 / 2][e.served % 4]); snd.fx(VOICES[e.who], 0.95 + Math.random() * 0.1, 0.8); view.heart(e.seat); app.buzz(18); }, 1450);
        const d = e.order.dish;
        if (d !== undefined && !this.spec.visiting && !app.save.dishes.includes(d)) { app.save.dishes.push(d); this.newDishes.push(d); setTimeout(() => { snd.fx('recipe'); this.say(`New recipe: ${RECIPES[d].name}`, 3.2); }, 1500); }
        snd.band(this.layers()); this.did('serve'); break;
      }
      case 'arrive': view.guestIn(e.seat, e.who, false, 1.75); if (e.swapped) this.say(`${REGULARS[e.who]} nips to the front of the queue.`, 3); break;
      case 'full': setTimeout(() => this.showFull(), 520); break;
      case 'win': this.ended = true; app.snd.band(5); setTimeout(() => this.spec.onWin(g, this), 2500); break;
      case 'drain': snd.fx('drain'); this.did('plug'); this.say('The water runs out for the next two orders.', 3); break;
      case 'refill': snd.fx('rinse', 0.8, 0.6); break;
      case 'rinse': snd.fx('rinse'); view.resync(); this.did('rinse'); break;
      case 'saucer': snd.fx('saucer'); view.showSaucers(g.board.length - 6); this.did('saucer'); this.close(); break;
      case 'back': snd.fx('back'); view.resync(); for (let s = 0; s < 3; s++) { this.cardLock[s] = 0; this.cards[s].classList.remove('done'); } snd.band(this.layers()); this.close(); break;
      case 'horn': snd.fx('horn', 1, 0.6); view.boatT = 5; this.say('A boat is passing. Mind the wash!', 2.4); break;
      case 'ladleReady': snd.fx('bell', 1.2, 0.5); this.help.ladle.classList.add('pop'); setTimeout(() => this.help.ladle.classList.remove('pop'), 700); break;
      case 'miss': break;
    }
    this.saveT = 0.3;
  }
  newDishes: number[] = [];
  private servedItems: number[][] = [];
  private pump(): void {
    // Work out which items each serve used before the board is redrawn.
    const evs = this.g.events; if (!evs.length) return;
    const list = evs.splice(0);
    for (const e of list) if (e.t === 'serve') { const pool = this.boardBefore; this.servedItems.push(e.slots.map((s) => pool[s])); for (const s of e.slots) pool[s] = -1; } else if (e.t === 'pick') { while (this.boardBefore.length <= e.slot) this.boardBefore.push(-1); this.boardBefore[e.slot] = e.item; }
    for (const e of list) this.on(e);
    this.boardBefore = [...this.g.board];
    this.hud();
  }
  private boardBefore: number[] = [];

  // ---- words and cards --------------------------------------------------------------
  say(t: string, secs = 2.6): void { if (!t) return; this.toast = t; this.toastT = secs; this.words(); }
  private words(): void {
    let t = this.toastT > 0 ? this.toast : '';
    if (!t && this.lesson) t = this.lesson.steps[this.stepN]?.text ?? '';
    if (!t && !this.g.won) for (const s of this.g.seats) { if (!s) continue; const m = this.g.missing(s.order); if (m.length === 1) { const n = ING[m[0]].name; t = `${REGULARS[s.who]} needs one more ${n}`; if (!s.order.items.some((i, k) => i === m[0] && s.order.items.indexOf(i) !== k)) t = `${REGULARS[s.who]} just needs ${SOME.has(m[0]) ? 'some' : /^[aeio]/.test(n) ? 'an' : 'a'} ${n}`; break; } }
    if (this.msg.textContent !== t) this.msg.textContent = t;
    this.msg.classList.toggle('on', !!t); this.msg.classList.toggle('teach', !!this.lesson && this.toastT <= 0);
  }
  private fill(c: HTMLElement, who: number, o: Order, ticks: boolean[]): void {
    const turn = o.seq ? ticks.indexOf(false) : -1, dish = o.dish !== undefined && !this.spec.visiting && !this.app.save.dishes.includes(o.dish);
    c.replaceChildren(
      h('div', { class: 'who' }, pic('face' + who), h('span', {}, REGULARS[who])),
      h('div', { class: 'wants' }, ...o.items.map((i, k) => h('div', { class: 'want' + (ticks[k] ? ' got' : '') + (k === turn ? ' turn' : '') + (o.seq && !ticks[k] && k !== turn ? ' later' : '') }, pic(i, ING[i].name), o.seq && !ticks[k] ? h('em', {}, String(k + 1)) : null, ticks[k] ? svg('tick', 'tk') : null))),
      dish ? h('div', { class: 'newdish' }, svg('star'), 'New recipe') : '');
    c.classList.toggle('seq', !!o.seq); c.classList.remove('gone');
  }
  private card(s: number): void {
    const seat = this.g.seats[s], c = this.cards[s];
    if (this.cardLock[s] > 0) return;
    c.classList.remove('done');
    if (!seat) { c.classList.add('gone'); return; }
    this.fill(c, seat.who, seat.order, this.g.ticks(seat.order));
  }
  private bump(s: number): void { const c = this.cards[s]; c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
  private hud(): void {
    const g = this.g; this.leftEl.textContent = String(g.left);
    for (let s = 0; s < 3; s++) this.card(s);
    const set = (id: string, sub: string, off: boolean) => { const b = this.help[id]; b.lastChild!.textContent = sub; b.classList.toggle('off', off); };
    set('plug', g.plugUsed ? 'used' : '1 left', g.plugUsed); set('rinse', g.rinseUsed ? 'used' : '1 left', g.rinseUsed);
    set('ladle', g.ladleWait ? `${g.ladleWait} ${g.ladleWait === 1 ? 'order' : 'orders'}` : 'Ready', g.ladleWait > 0);
    set('saucer', g.saucerUsed ? 'used' : 'Ready', g.saucerUsed);
    const n = g.nextOrder;
    if (g.refits.bell && n) { this.nextEl.replaceChildren(h('span', {}, 'Next'), ...n.items.map((i) => pic(i, ING[i].name))); this.nextEl.classList.add('on'); } else this.nextEl.classList.remove('on');
    this.words();
  }

  // ---- lessons ----------------------------------------------------------------------
  private did(what: string): void {
    const L = this.lesson; if (!L) return;
    const s = L.steps[this.stepN]; if (!s || s.until !== what || this.stepDone) return;
    if (s.times && s.times > 1) { s.times--; return; }
    if (this.lessonT < READ) { this.stepDone = true; return; }   // done at once: leave the words up long enough to read
    this.nextStep();
  }
  private nextStep(): void {
    const L = this.lesson!; this.stepN++; this.lessonT = 0; this.stepDone = false;
    if (this.stepN >= L.steps.length) { this.app.save.seen[L.id] = 1; this.lesson = null; }
    this.words();
  }
  private point(dt: number): void {
    this.lessonT += dt; if (this.stepDone && this.lesson && this.lessonT >= READ) this.nextStep();
    const s = this.lesson?.steps[this.stepN];
    let x = -99, y = -99, on = false, cls = '';
    if (s && !this.paused && !this.g.full && this.lessonT > 0.8 && !(this.drag?.moved)) {
      const W = innerWidth, H = innerHeight, m = this.mid.getBoundingClientRect(), cx = m.left + m.width / 2;
      if (s.hand === 'item') { const i = this.easy(); if (i >= 0) { const p = this.view.itemScreen(i, W, H); x = p.x; y = p.y; on = true; cls = 'tap'; } }
      else if (s.hand === 'rim') { const p = this.view.toScreen(this.view.tubG.position.clone().setY(2).setZ(3.3), W, H), k = (this.lessonT % 2.4) / 2.4; x = cx - m.width * 0.22 + Math.min(1, k * 1.5) * m.width * 0.42; y = p.y; on = k < 0.85; }
      else if (s.hand === 'swipe') { const p = this.view.toScreen(this.view.tubG.position.clone().setY(1.5), W, H), k = (this.lessonT % 2) / 2; x = cx - 10 + Math.min(1, k * 1.5) * m.width * 0.3; y = p.y - Math.min(1, k * 1.5) * 26; on = k < 0.85; }
      else if (s.hand === 'middle') { const p = this.view.toScreen(this.view.tubG.position.clone().setY(1.5).setX(1.2), W, H); x = p.x; y = p.y; on = true; cls = 'tap'; }
      else if (s.hand) { const r = this.help[s.hand].getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height * 0.45; on = true; cls = 'tap'; }
      if (s.secs && this.lessonT > s.secs) this.did(s.until);
    }
    this.paw.className = 'paw ' + (on ? 'on ' : '') + cls; if (on) this.paw.style.transform = `translate(${x}px,${y}px)`;
  }
  /** Something the first customers want that is in plain sight. */
  private easy(): number {
    for (const s of this.g.seats) if (s) for (const t of this.g.wants(s.order)) for (let i = 0; i < this.g.tub.n; i++) if (this.g.tub.types[i] === t && this.g.reachable(i)) return i;
    return -1;
  }

  // ---- panels ------------------------------------------------------------------------
  close(): void { this.overlay?.remove(); this.overlay = null; this.paused = false; this.app.snd.duck(false); }
  show(...kids: (Node | string)[]): HTMLElement { this.close(); const p = h('div', { class: 'panel' }, ...kids); this.overlay = h('div', { class: 'veil' + (this.spec.clock && !this.g.won ? ' blind' : '') }, p); this.el.append(this.overlay); return p; }
  private showFull(): void {
    if (!this.g.full || this.overlay) return;
    this.app.snd.fx('full'); const g = this.g;
    this.show(h('h2', {}, 'The board is full'), h('p', {}, 'Nothing here finishes an order.'),
      !g.saucerUsed ? button('Open the saucer', 'big', () => g.useSaucer() && this.pump()) : '',
      g.saucerUsed && !g.rinseUsed ? button('Rinse the board', 'big', () => { this.close(); g.useRinse(); this.pump(); }) : '',
      button('Go back to the last order served', 'big yel', () => { g.goBack(); this.pump(); }),
      h('p', { class: 'fine' }, g.saucerUsed ? 'It’s free. Going back again steps further.' : 'Both are free.'));
  }
  pause(): void {
    if (this.g.won || this.overlay) return;
    this.paused = true; this.app.snd.duck(true); this.keep();
    const p = this.show(h('h2', {}, 'Tea break'), h('p', {}, `${this.spec.title}, ${this.spec.sub}`),
      button([svg('play'), 'Carry on'], 'big', () => this.close()),
      button('Step back one order', 'big yel', () => { this.close(); this.g.goBack(); this.pump(); }),
      button('Start this tub again', 'big pale', () => { this.forget(); this.app.restart(); }),
      this.app.toggles(), button([svg('back'), 'Leave'], 'big pale', () => this.quit()));
    if (!this.g.canGoBack) (p.children[3] as HTMLElement).remove();
    this.paused = true; this.app.snd.duck(true);
  }
  quit(): void { this.keep(); this.close(); this.spec.onQuit(); }
  hold(): void { this.paused = true; }
  back(): void { if (this.timeUp && !this.untimed) { this.close(); this.spec.onQuit(); } else if (this.overlay && !this.g.full && !this.g.won) this.close(); else if (this.g.full && this.overlay) this.quit(); else this.pause(); }
  private forget(): void { if (this.spec.visiting) delete this.app.save.half[this.spec.key]; else { delete this.app.save.half[this.spec.key]; if (this.app.save.current?.key === this.spec.key) this.app.save.current = undefined; } }
  /** An old level played again while a new one waits half full keeps its own place. */
  private aside(): boolean { const S = this.app.save, c = S.current?.key; return !!c && c !== this.spec.key && !S.done[+c]; }
  /** Save the tub as it stands. */
  keep(): void {
    if (this.g.won || this.spec.clock) return;
    if (this.g.served || this.g.board.some((b) => b >= 0)) {
      if (this.spec.visiting) { const H = this.app.save.half; delete H[this.spec.key]; H[this.spec.key] = this.g.save(); for (const k of Object.keys(H).slice(0, -4)) delete H[k]; }
      else if (this.aside()) this.app.save.half[this.spec.key] = this.g.save();
      else this.app.save.current = { key: this.spec.key, saved: this.g.save() };
    }
    this.app.keep();
  }

  /** Rush: three, two, one while the food pours in, then the clock. It stops for pauses and for a full board. */
  private tick(dt: number): void {
    if (this.ready > 0) {
      const n = Math.ceil(this.ready); if (this.count!.textContent !== String(n)) { this.count!.textContent = String(n); this.app.snd.fx('tick'); }
      if ((this.ready -= dt) <= 0) { this.count!.textContent = 'Go!'; this.count!.classList.add('go'); this.app.snd.fx('bell'); }
      return;
    }
    if (this.ended || this.g.full) return;
    this.timeLeft -= dt; const s = Math.ceil(this.timeLeft); if (s <= 5 && s !== this.lastTick && s > 0) { this.lastTick = s; this.app.snd.fx('tick'); }
    if (this.timeLeft > 0) return;
    this.timeLeft = 0; this.drag = null; this.app.snd.fx('full');
    this.show(h('h2', {}, 'Time’s up'), h('p', {}, `${this.g.served} of ${this.g.total} orders served. Try again as often as you like.`), button('Try again', 'big', () => this.app.restart()), button('Finish it without the clock', 'big yel', () => { this.untimed = true; this.close(); this.clockEl!.classList.add('off'); }), button('Leave', 'big pale', () => { this.close(); this.spec.onQuit(); }));
    this.timeUp = true; this.paused = true;
  }
  private timeUp = false;
  update(dt: number): void {
    if (!this.paused) {
      this.acc += Math.min(dt, 0.1); let n = 0;
      while (this.acc >= 1 / 60 && n++ < 5) { this.g.step(); this.acc -= 1 / 60; }
      if (n >= 5) this.acc = 0;
      if (this.spec.clock && !this.untimed) this.tick(dt);
    }
    if (this.clockEl) { const s = Math.max(0, Math.ceil(this.timeLeft)); this.clockEl.lastChild!.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; this.clockEl.classList.toggle('low', s <= 10 && !this.untimed); }
    this.pump();
    for (let s = 0; s < 3; s++) if (this.cardLock[s] > 0 && (this.cardLock[s] -= dt) <= 0) { this.card(s); this.cards[s].classList.add('fresh'); setTimeout(() => this.cards[s].classList.remove('fresh'), 400); }
    if (this.toastT > 0 && (this.toastT -= dt) <= 0) this.words();
    if (this.saveT > 0 && (this.saveT -= dt) <= 0) this.keep();
    this.view.update(this.paused ? 0 : Math.min(dt, 0.05));
    this.point(dt);
  }
  dispose(): void { this.view.dispose(); }
}
void STOPS;
