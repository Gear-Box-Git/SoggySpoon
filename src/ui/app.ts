import * as THREE from 'three';
import { Sound } from '../audio/audio.ts';
import { reward, REFITS, REFIT_PRICE, type Mark } from '../core/economy.ts';
import type { Festival, FestivalTub, RushTub } from '../core/extras.ts';
import { fingerprint, type Game, type Refits } from '../core/game.ts';
import { INGREDIENTS } from '../core/ingredients.ts';
import { mainLevel, NEW_AT, STOPS, TOTAL_LEVELS } from '../core/levels.ts';
import { RECIPES } from '../core/recipes.ts';
import { cabinColour } from '../render/boat.ts';
import { makeEnv } from '../render/env.ts';
import { fresh, load, store, type Save } from '../save.ts';
import { button, coin, h, pic, svg } from './dom.ts';
import { HomeScreen } from './home.ts';
import { playDaily, playFestival, playRush } from './modes/outings.ts';
import { PlayScreen, type PlaySpec } from './play.ts';

export interface Screen { el: HTMLElement; scene?: THREE.Scene; cam?: THREE.Camera; resize?(W: number, H: number): void; update?(dt: number): void; dispose?(): void; back?(): boolean | void; keep?(): void; }
export const TUNES = ['wharf', 'bend', 'lock', 'kiln', 'tunnel', 'frost'];
export const longDate = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });

export class App {
  save: Save = load(); snd = new Sound(); r: THREE.WebGLRenderer; cur?: Screen; root: HTMLElement;
  private envs = new Map<string, THREE.Texture>(); private last = 0; private again?: () => void;
  private ratio = Math.min(devicePixelRatio, 2); private slow = 0; private fast = 0;

  constructor(root: HTMLElement) {
    this.root = root;
    const c = h('canvas'); root.append(c);
    this.r = new THREE.WebGLRenderer({ canvas: c, antialias: true, powerPreference: 'high-performance' });
    this.r.toneMapping = THREE.NeutralToneMapping; this.r.toneMappingExposure = 0.86;
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap;
    this.snd.musicOn = this.save.settings.music; this.snd.soundOn = this.save.settings.sound;
    addEventListener('resize', () => this.size());
    addEventListener('pointerdown', () => this.snd.unlock(), true); addEventListener('pointerup', () => this.snd.unlock(), true);
    document.addEventListener('visibilitychange', () => { this.snd.sleep(document.hidden); if (document.hidden) { this.cur?.keep?.(); this.keep(); } });
    c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.cur?.keep?.(); this.keep(); location.reload(); });
    (window as unknown as { goBack: () => boolean }).goBack = () => this.back();
    (window as unknown as { app: App }).app = this;
    requestAnimationFrame((t) => this.loop(t));
  }
  env(stop: number): THREE.Texture { const k = stop === 2 ? 'n' : 'd'; let e = this.envs.get(k); if (!e) { e = makeEnv(this.r, k === 'n'); this.envs.set(k, e); } return e; }
  size(): void { this.r.setPixelRatio(this.ratio); this.r.setSize(innerWidth, innerHeight); this.cur?.resize?.(innerWidth, innerHeight); }
  go(s: Screen): void { const o = this.cur; this.cur = s; o?.el.remove(); o?.dispose?.(); this.root.append(s.el); this.size(); }
  private loop(t: number): void {
    const dt = Math.min(0.1, (t - this.last) / 1000); this.last = t; const c = this.cur;
    if (c && !(window as unknown as { hold?: boolean }).hold) {
      c.update?.(dt); if (c.scene && c.cam) this.r.render(c.scene, c.cam);
      // Draw fewer pixels on a phone that can't keep up, more again if it can.
      if (dt > 0.024) { this.slow++; this.fast = 0; } else { this.fast++; this.slow = Math.max(0, this.slow - 0.5); }
      if (this.slow > 45 && this.ratio > 1) { this.ratio = Math.max(1, this.ratio - 0.25); this.slow = -60; this.size(); }
      if (this.slow > 90 && this.r.shadowMap.enabled && this.ratio <= 1) { this.slow = -1e9; this.r.shadowMap.type = THREE.BasicShadowMap; c.scene?.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m?.isMaterial) m.needsUpdate = true; }); }
    }
    requestAnimationFrame((x) => this.loop(x));
  }
  buzz(ms: number): void { if (!this.save.settings.buzz) return; try { if (window.Shelf) window.Shelf.buzz(ms); else navigator.vibrate?.(ms); } catch { /* no motor */ } }
  keep(): void { store(this.save); }
  back(): boolean { return this.cur?.back?.() !== false; }
  restart(): void { this.again?.(); }

  // ---- progress ----------------------------------------------------------------
  get next(): number { for (let n = 1; n <= TOTAL_LEVELS; n++) if (!this.save.done[n]) return n; return TOTAL_LEVELS + 1; }
  open(n: number): boolean { return n <= this.next; }
  get stop(): number { return Math.min(5, Math.floor((this.next - 1) / 20)); }
  get refits(): Refits { const r = this.save.refits; return { ladle: r > 0, lantern: r > 1, bell: r > 2, fenders: r > 3, stove: r > 4, saucer: r > 5 }; }
  wipe(): void { const s = this.save.settings; this.save = fresh(); this.save.settings = s; this.keep(); this.home(); }

  // ---- places --------------------------------------------------------------------
  home(sheet?: string, party = false): void { const s = new HomeScreen(this, sheet, party); this.go(s); s.toCurrent(); }
  start(spec: Omit<PlaySpec, 'refits' | 'saved'>, again: () => void): void {
    this.again = again;
    const c = this.save.current, was = spec.visiting ? this.save.half[spec.key] : c && c.key === spec.key ? c.saved : this.save.half[spec.key];
    // A tub saved before an update changed its contents starts afresh.
    const saved = was && was.orders === fingerprint(spec.level) ? was : undefined;
    let s: PlayScreen;
    try { s = new PlayScreen(this, { ...spec, refits: this.refits, saved }); } catch { if (spec.visiting) delete this.save.half[spec.key]; else { delete this.save.half[spec.key]; this.save.current = undefined; } s = new PlayScreen(this, { ...spec, refits: this.refits }); }
    this.go(s);
  }
  lookFor(stop: number) { const p = this.save.wear.paint, r = this.save.refits; return { stop, cabin: r || p ? cabinColour(r, p) : '#6f857a', stripe: '#d8412f' }; }
  level(n: number): void {
    const stop = Math.floor((n - 1) / 20), k = ((n - 1) % 20) + 1, L = mainLevel(n), first = k === 1 && !this.save.seen['s' + stop];
    this.start({ key: String(n), level: L, title: STOPS[stop].name, sub: 'Level ' + n, look: this.lookFor(stop), tune: TUNES[stop], onWin: (g, s) => this.won(n, g, s), onQuit: () => this.home() }, () => this.level(n));
    const s = this.cur as PlayScreen, fresh3 = INGREDIENTS.filter((g) => g.stop === stop);
    if (first && stop > 0) {
      s.show(h('div', { class: 'kicker' }, `Stop ${stop + 1} of 6`), h('h2', {}, STOPS[stop].name), h('p', {}, STOPS[stop].blurb), h('p', { class: 'rule' }, STOPS[stop].rule), h('div', { class: 'row' }, ...fresh3.map((g) => pic(g.id, g.name, 'ing'))), h('p', { class: 'fine' }, 'New in the tub at this stop'), button('Moor up and open', 'big', () => { s.close(); this.save.seen['s' + stop] = 1; this.keep(); }));
      s.hold();
    } else if (stop > 0) fresh3.forEach((g, i) => { if (NEW_AT[i] === k && i && !this.save.done[n]) s.say(`New in the tub: ${g.plural}`, 3.4); });
  }
  private won(n: number, g: Game, s: PlayScreen): void {
    const clean = !g.cleanLost, pay = reward(this.save.done[n], clean), was = this.save.done[n], stop = Math.floor((n - 1) / 20);
    this.save.done[n] = (clean || was === 2 ? 2 : 1) as Mark; this.save.buttons += pay; delete this.save.half[String(n)]; if (this.save.current?.key === String(n)) this.save.current = undefined; this.keep();
    const refit = this.save.refits < REFITS.length && this.save.buttons >= REFIT_PRICE, last = n === TOTAL_LEVELS, left = this.next > TOTAL_LEVELS;
    this.snd.fx('win'); if (pay) setTimeout(() => this.snd.fx('button'), 700);
    s.show(
      h('div', { class: 'cheer' }, pic('face5')), h('h2', {}, n % 20 === 0 && !last ? 'Cast off!' : last ? 'The end of the canal' : 'Everyone’s fed'),
      last ? h('p', {}, 'Six stops, 120 tubs and not one hungry customer. Dabs is having a sit down.') : n % 20 === 0 ? h('p', {}, `That’s ${STOPS[stop].name} done. Next stop: ${STOPS[stop + 1].name}.`) : '',
      h('div', { class: 'pay' }, h('div', { class: was ? 'old' : '' }, h('b', {}, coin(), '2'), h('span', {}, 'Finished')), h('div', { class: clean ? (was === 2 ? 'old' : '') : 'no' }, h('b', {}, coin(), '1'), h('span', {}, clean ? 'No rinse, no going back' : 'Next time: no rinse, no going back'))),
      ...this.found(s), h('p', { class: 'fine' }, pay ? `You have ${this.save.buttons} buttons` : 'You already have these buttons'),
      refit ? button([svg('boat'), `Fix the boat: ${REFITS[this.save.refits].name}`], 'big yel', () => this.home('yard')) : '',
      !last && this.open(n + 1) ? button([svg('play'), `Level ${n + 1}`], 'big', () => this.level(n + 1)) : left || last ? button('Back to the boat', 'big', () => this.home()) : '',
      last || left ? '' : button('Back to the boat', 'big pale', () => this.home()));
  }
  private found(s: PlayScreen): Node[] { return s.newDishes.slice(0, 3).map((d) => h('div', { class: 'found' }, pic('dish' + d), h('div', {}, h('small', {}, 'New in Dabs’s cookbook'), h('b', {}, RECIPES[d].name)))); }
  daily(date: string): void { playDaily(this, date); }
  festival(f: Festival, t: FestivalTub): void { playFestival(this, f, t); }
  rush(t: RushTub): void { playRush(this, t); }
  /** Carry on with a main level left half full. Unfinished outings wait in the outings sheet. */
  resume(): boolean {
    const k = this.save.current?.key; if (!k) return false;
    if (!/^\d+$/.test(k) || !this.open(+k)) { this.save.current = undefined; return false; }
    this.level(+k); return true;
  }
  toggles(): HTMLElement {
    const S = this.save.settings, t = (k: keyof typeof S, name: string, on?: () => void) => { const b = button([h('span', {}, name), h('i')], 'tog' + (S[k] ? ' on' : ''), () => { S[k] = !S[k]; b.classList.toggle('on', S[k]); b.setAttribute('aria-pressed', String(S[k])); on?.(); this.keep(); this.snd.fx('tap'); }); b.setAttribute('aria-pressed', String(S[k])); return b; };
    return h('div', { class: 'togs' }, t('music', 'Music', () => this.snd.setMusic(S.music)), t('sound', 'Sounds', () => { this.snd.soundOn = S.sound; }), t('buzz', 'Buzz', () => this.buzz(25)), t('calm', 'Less motion', () => { const v = (this.cur as unknown as { view?: { calm: boolean } }).view; if (v) v.calm = S.calm; }));
  }
}
