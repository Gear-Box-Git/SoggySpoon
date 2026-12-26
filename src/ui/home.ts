import type * as THREE from 'three';
import { canExtra, EXTRA_PRICE, EXTRAS, REFIT_PRICE, REFITS } from '../core/economy.ts';
import { dayNumber, dayString, EPOCH, FESTIVALS, festivalTubs, inSeason, RUSH, twistFor } from '../core/extras.ts';
import { ING } from '../core/ingredients.ts';
import { mainSpec, STOPS, TOTAL_LEVELS, type Mood } from '../core/levels.ts';
import { RECIPES } from '../core/recipes.ts';
import { BoatScene, drawFlag } from '../render/boat.ts';
import { today } from '../save.ts';
import { longDate, MEDALS, type App } from './app.ts';
import { button, coin, h, pic, svg } from './dom.ts';

const drops = (m: Mood) => h('span', { class: 'drops ' + m.toLowerCase(), 'aria-label': m }, ...Array.from({ length: m === 'Calm' ? 1 : m === 'Busy' ? 2 : 3 }, () => svg('rinse')));
declare const VERSION: string;

export class HomeScreen {
  el: HTMLElement; view: BoatScene; private app: App; private sheet: HTMLElement | null = null; private purse = h('b'); private mid = h('div', { class: 'boatspot' });
  private playB: HTMLButtonElement; private navs: Record<string, HTMLElement> = {}; private lx: number | null = null; private month = ''; private party = 0;
  constructor(app: App, open?: string, party = false) {
    this.app = app; const s = app.save;
    this.view = new BoatScene(app.stop, s.refits, s.wear, app.env(app.stop)); this.view.calm = s.settings.calm;
    this.playB = button('', 'go', () => { app.snd.fx('bell'); if (app.resume()) return; if (app.next > TOTAL_LEVELS) this.open('map'); else app.level(app.next); });
    const nav = (id: string, icon: string, name: string) => (this.navs[id] = button([svg(icon), h('span', {}, name)], 'nav', () => { app.snd.fx('tap'); this.open(id); }));
    this.el = h('div', { class: 'screen home' },
      h('div', { class: 'top' }, button(svg('gear'), 'round', () => this.open('set'), 'Settings'), h('div', { class: 'pill purse' }, coin(), this.purse)),
      h('h1', { class: 'logo' }, h('span', {}, 'The Soggy'), h('span', {}, 'Spoon')), this.mid,
      h('div', { class: 'dock' }, this.playB, h('div', { class: 'navs' }, nav('map', 'map', 'Canal'), nav('book', 'book', 'Cookbook'), nav('yard', 'boat', 'Boatyard'), nav('out', 'sun', 'Outings'))));
    this.el.addEventListener('pointerdown', (e) => { if (!(e.target as HTMLElement).closest('button,.sheet,.veil')) this.lx = e.clientX; });
    this.el.addEventListener('pointermove', (e) => { if (this.lx !== null) { this.view.drag(((e.clientX - this.lx) / innerWidth) * 11); this.lx = e.clientX; } });
    for (const t of ['pointerup', 'pointercancel']) this.el.addEventListener(t, () => { this.lx = null; });
    this.fresh(); app.snd.play('home', Math.min(5, 1 + s.refits));
    if (open) this.open(open); if (party) this.party = 1;
  }
  get scene(): THREE.Scene { return this.view.scene; } get cam(): THREE.Camera { return this.view.cam; }
  resize(W: number, H: number): void { this.el.classList.toggle('wide', W > H * 1.05); const m = this.mid.getBoundingClientRect(), y = this.sheet?.dataset.id === 'yard';
    if (y && this.el.classList.contains('wide')) this.view.fit(W, H, (W - Math.min(W * 0.52, 560)) / 2, H * 0.58, W);
    else this.view.fit(W, H, W / 2, y ? H * 0.235 : m.top + m.height * 0.6, W);
  }
  update(dt: number): void { this.view.update(dt); if (this.party > 0 && (this.party -= dt) <= 0) this.finale(); }
  dispose(): void { this.view.dispose(); }
  back(): boolean | void { if (this.sheet) { this.close(); return; } return false; }
  private fresh(): void {
    const s = this.app.save, n = this.app.next, c = s.current?.key, all = n > TOTAL_LEVELS;
    this.purse.textContent = String(s.buttons);
    const line = c ? (/^\d+$/.test(c) ? `Carry on with level ${c}` : 'Carry on where you left off') : all ? 'Every tub is empty. Pick a favourite.' : `${STOPS[Math.floor((n - 1) / 20)].name}, level ${n}`;
    this.playB.replaceChildren(h('b', {}, svg('play'), 'Play'), h('small', {}, line, !all && !c ? drops(mainSpec(n, 1).mood) : ''));
    this.navs.yard.classList.toggle('new', s.refits < 6 && s.buttons >= REFIT_PRICE); this.navs.out.classList.toggle('new', n > 5 && !s.daily[today()]);
  }
  close(): void { this.sheet?.remove(); this.sheet = null; this.el.classList.remove('covered'); this.fresh(); this.resize(innerWidth, innerHeight); }
  private panel(id: string, title: string, ...kids: (Node | string)[]): HTMLElement {
    const old = this.sheet?.querySelector('.body')?.scrollTop ?? 0, same = this.sheet?.dataset.id === id; this.sheet?.remove();
    const body = h('div', { class: 'body' }, ...kids);
    this.sheet = h('div', { class: 'veil low' + (same ? ' still' : '') }, h('div', { class: 'sheet s-' + id }, h('header', {}, h('h2', {}, title), id === 'yard' ? h('div', { class: 'pill' }, coin(), h('b', {}, String(this.app.save.buttons))) : '', button(svg('close'), 'round', () => { this.app.snd.fx('tap'); this.close(); }, 'Close')), body)); this.sheet.dataset.id = id;
    this.sheet.addEventListener('click', (e) => { if (e.target === this.sheet) this.close(); });
    this.el.append(this.sheet); this.el.classList.add('covered'); this.resize(innerWidth, innerHeight); if (same) body.scrollTop = old; return body;
  }
  open(id: string): void { ({ map: () => this.map(), book: () => this.book(), yard: () => this.yard(), out: () => this.out(), rush: () => this.out('rush'), set: () => this.settings() } as Record<string, () => void>)[id]?.(); }

  private map(): void {
    const { save, next } = this.app;
    const b = this.panel('map', 'The canal', h('p', { class: 'key' }, drops('Calm'), 'Calm', drops('Busy'), 'Busy', drops('Soggy'), 'Soggy'), ...STOPS.map((s, i) => {
      const a = i * 20 + 1, shut = next < a, done = Array.from({ length: 20 }, (_, k) => save.done[a + k]).filter(Boolean).length;
      return h('section', { class: 'stop st' + i + (shut ? ' shut' : '') }, h('div', { class: 'sh' }, h('h3', {}, s.name), h('span', {}, shut ? svg('lock') : `${done} of 20`)), h('p', {}, shut ? `Opens after level ${a - 1}` : s.rule),
        h('div', { class: 'lv' }, ...Array.from({ length: 20 }, (_, k) => { const n = a + k, m = save.done[n], ok = this.app.open(n); const e = button([h('b', {}, String(n)), m === 2 ? svg('star') : m ? svg('tick') : drops(mainSpec(n, 1).mood)], 'l' + (m ? ' done' : '') + (n === next ? ' now' : '') + (ok ? '' : ' no'), () => { if (ok) { this.app.snd.fx('bell'); this.app.level(n); } }, `Level ${n}${m === 2 ? ', finished with the bonus' : m ? ', finished' : ok ? '' : ', locked'}`); if (!ok) e.disabled = true; return e; })));
    }));
    b.querySelector('.now')?.scrollIntoView({ block: 'center' });
  }
  private book(): void {
    const got = this.app.save.dishes;
    this.panel('book', 'Dabs’s cookbook', h('p', {}, `${got.length} of ${RECIPES.length} dishes. Serve one and it goes in the book.`), ...STOPS.map((s, i) => h('section', {}, h('h3', {}, s.name), h('div', { class: 'dishes' }, ...RECIPES.filter((r) => r.stop === i).map((r) => {
      const has = got.includes(r.id);
      return button([h('div', { class: 'dp' }, pic('dish' + r.id, '', has ? '' : 'dim')), h('b', {}, has ? r.name : 'Not cooked yet')], 'dish' + (has ? '' : ' un'), () => { this.app.snd.fx('tap'); this.dish(r.id, has); });
    })))));
  }
  private dish(id: number, has: boolean): void {
    const r = RECIPES[id], v = h('div', { class: 'veil top2' }); const p = h('div', { class: 'panel' }, pic('dish' + id, '', 'hero' + (has ? '' : ' dim')), h('h2', {}, has ? r.name : 'Not cooked yet'), has ? h('div', { class: 'row' }, ...r.items.map((i) => pic(i, ING[i].name, 'ing'))) : '', h('p', {}, has ? r.note : `Someone at ${STOPS[r.stop].name} will ask for it around level ${r.stop * 20 + r.from}.`), button('Close', 'big', () => v.remove()));
    v.append(p); v.addEventListener('click', (e) => { if (e.target === v) v.remove(); }); this.sheet!.append(v);
  }
  private yard(): void {
    const s = this.app.save, n = s.refits, body: (Node | string)[] = [];
    if (n < REFITS.length) {
      const r = REFITS[n], ok = s.buttons >= REFIT_PRICE;
      body.push(h('div', { class: 'job' }, h('small', {}, `Next job, ${n + 1} of 6`), h('h3', {}, r.name), h('p', {}, r.looks), h('p', { class: 'gives' }, svg('star'), r.gives), h('div', { class: 'meter' }, h('i', { style: `width:${Math.min(100, (s.buttons / REFIT_PRICE) * 100)}%` }), h('span', {}, `${Math.min(s.buttons, REFIT_PRICE)} of ${REFIT_PRICE}`)), button([coin(), `${REFIT_PRICE}`, h('span', {}, ok ? 'Do the work' : `${REFIT_PRICE - s.buttons} more to go`)], 'big' + (ok ? '' : ' off'), () => ok && this.refit())));
    } else body.push(h('div', { class: 'job' }, h('h3', {}, 'Fully restored'), h('p', {}, 'Every plank, lamp and petal. She has never looked better.'), button('See her again', 'big', () => { this.close(); this.finale(); })));
    if (n) body.push(h('ul', { class: 'did' }, ...REFITS.slice(0, n).map((r) => h('li', {}, svg('tick'), h('div', {}, h('b', {}, r.name), h('span', {}, r.gives))))));
    const kinds = [['hat', 'Hats for Dabs'], ['flag', 'Flags'], ['paint', 'Boat colours']] as const;
    body.push(h('h3', { class: 'sp' }, 'Extras'), h('p', {}, `Only for looks, ${EXTRA_PRICE} buttons each.`));
    for (const [k, name] of kinds) {
      const none = button([k === 'hat' ? pic('hat-souwester') : h('div', { class: 'sw', style: k === 'paint' ? `background:${n ? '#1f7a56' : '#8b9c90'};border-color:${n ? '#f0c23f' : '#cfc9b4'}` : 'background:#eadbc0' }), h('span', {}, k === 'hat' ? 'Yellow sou’wester' : k === 'flag' ? 'No flag' : 'Own colours')], 'ex own' + (s.wear[k] ? '' : ' on'), () => this.wear(k, ''));
      body.push(h('h4', {}, name), h('div', { class: 'exs' }, none, ...EXTRAS.filter((e) => e.kind === k).map((e) => {
        const st = canExtra(s, e.id), own = st === 'owned'; let art: HTMLElement;
        if (k === 'hat') art = pic(e.id); else if (k === 'paint') art = h('div', { class: 'sw', style: `background:${e.a};border-color:${e.b}` }); else { const c = h('canvas', { width: 120, height: 78, class: 'fl' }); drawFlag(c.getContext('2d')!, e.id, 120, 78); art = c; }
        return button([art, h('span', {}, e.name), own ? '' : h('em', {}, coin(), String(EXTRA_PRICE))], 'ex' + (own ? ' own' : st === 'yes' ? '' : ' cant') + (s.wear[k] === e.id ? ' on' : ''), () => {
          if (own) this.wear(k, s.wear[k] === e.id ? '' : e.id);
          else if (st === 'yes') { s.buttons -= EXTRA_PRICE; s.extras.push(e.id); this.app.snd.fx('button'); this.wear(k, e.id); }
          else { this.app.snd.fx('covered'); this.note(st === 'poor' ? 'Not enough buttons yet. Finish another level.' : 'Dabs is keeping these buttons for the boat. Bonus buttons are for extras.'); }
        });
      })));
    }
    this.panel('yard', 'Boatyard', ...body);
  }
  private wear(k: 'hat' | 'flag' | 'paint', id: string): void { const s = this.app.save; s.wear[k] = id; this.app.keep(); this.app.snd.fx('tap'); this.view.build(s.refits, s.wear); this.yard(); }
  private refit(): void {
    const s = this.app.save; if (s.buttons < REFIT_PRICE || s.refits >= 6) return;
    s.buttons -= REFIT_PRICE; s.refits++; this.app.keep(); this.close(); this.app.snd.fx('hammer'); this.app.buzz(40);
    setTimeout(() => { this.view.build(s.refits, s.wear); this.view.celebrate(); this.app.snd.fx(s.refits === 2 ? 'lamp' : 'recipe'); this.app.snd.band(Math.min(5, 1 + s.refits)); this.note(`${REFITS[s.refits - 1].name}: ${REFITS[s.refits - 1].gives}`, 4500); if (s.refits === 6) this.party = 3.4; }, 750);
  }
  private finale(): void {
    this.view.celebrate(); this.app.snd.fx('win'); const s = this.app.save, v = h('div', { class: 'veil fin' });
    v.append(h('div', { class: 'panel' }, h('div', { class: 'faces' }, ...[0, 1, 5, 2, 3, 4].map((i) => pic('face' + i))), h('h2', {}, 'She’s good as new'), h('p', {}, 'The leaks are gone, the lamps are lit and the queue goes round the bend. Dabs can’t see it very well, but she says it smells right.'), h('p', { class: 'fine' }, `${Object.keys(s.done).length} tubs emptied, ${s.dishes.length} dishes cooked, ${Object.values(s.done).filter((x) => x === 2).length} without a rinse.`), h('p', { class: 'fine' }, 'Thank you for doing the finding.'), button('Back on deck', 'big', () => v.remove())));
    this.el.append(v);
  }
  private noteT = 0;
  private note(t: string, ms = 2800): void { this.el.querySelector('.note')?.remove(); const n = h('div', { class: 'note', role: 'status' }, t); this.el.append(n); clearTimeout(this.noteT); this.noteT = window.setTimeout(() => n.remove(), ms); }

  private out(at?: string): void {
    const { save: s, next } = this.app, now = today();
    if (next <= 5) { this.panel('out', 'Outings', h('div', { class: 'job' }, h('p', {}, 'Daily tubs, festivals and Rush open after level 5. There’s no hurry, and nothing here ever closes.'))); return; }
    const d0 = Math.max(0, dayNumber(now)), cur = this.month || now.slice(0, 7), first = cur + '-01', pad = (new Date(first + 'T00:00:00Z').getUTCDay() + 6) % 7, len = new Date(Date.UTC(+cur.slice(0, 4), +cur.slice(5), 0)).getUTCDate();
    const step = (k: number) => { const d = new Date(Date.UTC(+cur.slice(0, 4), +cur.slice(5) - 1 + k, 1)); this.month = d.toISOString().slice(0, 7); this.out(); };
    const cal = h('div', { class: 'cal' }, ...['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => h('i', {}, x)), ...Array.from({ length: pad }, () => h('span')), ...Array.from({ length: len }, (_, i) => { const day = `${cur}-${String(i + 1).padStart(2, '0')}`, ok = day >= EPOCH && day <= dayString(d0), m = s.daily[day]; const b = button([String(i + 1), m ? svg(m === 2 ? 'star' : 'tick') : ''], 'd' + (m ? ' done' : '') + (day === now ? ' now' : '') + (ok ? '' : ' no'), () => { if (ok) this.app.daily(day); }, longDate(day)); b.disabled = !ok; return b; }));
    const b = this.panel('out', 'Outings',
      h('div', { class: 'job' }, h('small', {}, longDate(now)), h('h3', {}, 'Daily tub'), h('p', {}, `${twistFor(now).name}. The same tub for everyone today.`), button([svg(s.daily[now] ? 'tick' : 'play'), s.daily[now] ? 'Done. Play it again' : 'Play today’s tub'], 'big', () => this.app.daily(now)),
        h('div', { class: 'mon' }, button(svg('back'), 'round sm', () => step(-1), 'Earlier'), h('b', {}, new Date(first + 'T12:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })), button(svg('back'), 'round sm flip', () => step(1), 'Later')), cal, h('p', { class: 'fine' }, 'Missed one? It waits for you. There’s no streak to lose.')),
      h('h3', { class: 'sp' }, 'Festivals'), ...[...FESTIVALS].sort((a, c) => +inSeason(c, now) - +inSeason(a, now)).map((f) => { const won = [1, 2, 3].every((n) => s.events[`${f.id} 2026 ${n}`]); return h('div', { class: 'fest', style: `--c:${f.rim}` }, h('div', { class: 'ros' + (won ? ' won' : '') }, svg('star')), h('div', {}, h('h3', {}, f.name, inSeason(f, now) ? h('em', {}, 'On now') : ''), h('p', {}, won ? f.prize + ' won' : f.blurb), h('div', { class: 'tubs' }, ...festivalTubs(f, now).map((t) => button([t.label, s.events[t.key] ? svg(s.events[t.key] === 2 ? 'star' : 'tick') : ''], 'tub' + (s.events[t.key] ? ' done' : ''), () => this.app.festival(f, t)))))); }),
      h('h3', { class: 'sp', id: 'rush' }, 'Rush mode'), h('p', {}, 'Tubs against the clock, for when you fancy some pressure. The rest of the game has no clock.'),
      ...STOPS.map((st, i) => { const ok = next > i * 20 + 10; return h('div', { class: 'rr' }, h('b', {}, st.name), h('div', { class: 'tubs' }, ...(ok ? RUSH.filter((t) => t.stop === i).map((t) => button([`${t.n}`, s.rush[t.key] ? h('span', { class: 'md m' + s.rush[t.key], 'aria-label': MEDALS[s.rush[t.key]] }, svg('star')) : ''], 'tub' + (s.rush[t.key] ? ' done' : ''), () => this.app.rush(t))) : [h('span', { class: 'fine' }, `Opens after level ${i * 20 + 10}`)]))); }));
    if (at) b.querySelector('#' + at)?.scrollIntoView();
  }
  private settings(): void {
    let sure = false; const w = button('Start the whole game again', 'big pale', () => { if (!sure) { sure = true; w.textContent = 'Really? This clears everything. Tap again.'; w.classList.add('warn'); } else this.app.wipe(); });
    this.panel('set', 'Settings', this.app.toggles(), h('div', { class: 'job' }, h('h3', {}, 'About'), h('p', {}, `The Soggy Spoon ${VERSION}. Free, with no ads, nothing to buy and no connection needed. Your progress stays on this device.`), h('p', { class: 'fine' }, 'Typefaces: Cabin by Impallari Type and Holtwood One SC by Vernon Adams, SIL Open Font License. Drawing: three.js, MIT licence. Everything else was made for this game.')), w);
  }
}
