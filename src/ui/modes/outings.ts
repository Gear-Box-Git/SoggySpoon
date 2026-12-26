/** Outings: the daily tub, the festivals and Rush. How each one starts, ends and is listed. None of them pays buttons. */
import type { Mark } from '../../core/economy.ts';
import { dailyLevel, dayNumber, dayString, EPOCH, FESTIVALS, festivalLevel, festivalTubs, firstThree, inSeason, medal as medalFor, MEDAL_AT, RUSH, rushLevel, rushTime, twistFor, wonRosette, type Festival, type FestivalTub, type RushTub } from '../../core/extras.ts';
import { ING, type IngredientId } from '../../core/ingredients.ts';
import { STOPS, type Level, type Rules } from '../../core/levels.ts';
import { today, type Save } from '../../save.ts';
import { longDate, TUNES, type App } from '../app.ts';
import { button, h, pic, svg } from '../dom.ts';
import type { PlaySpec } from '../play.ts';
import { medal, rosette } from './art.ts';

export type Tab = 'daily' | 'fest' | 'rush';
export const MEDALS = ['', 'Bronze', 'Silver', 'Gold'];
/** Outings open once the first lessons are over. */
export const OPENS_AFTER = 5;
/** Festivals whose rosette has been won. */
export const prizes = (events: Record<string, unknown>): string[] => FESTIVALS.filter((f) => wonRosette(f, events)).map((f) => f.id);
export const rushOpen = (stop: number, next: number) => next > stop * 20 + 10;
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const day = ([m, d]: [number, number]) => `${d} ${MONTHS[m - 1]}`;

/** The main level that teaches a rule, for anyone who meets it on an outing first. */
function lessonFor(r: Rules, s: Save): string | undefined {
  const at = r.leaves ? 21 : r.dark ? 41 : r.seq ? 61 : r.rock ? 81 : r.ice ? 101 : 0;
  return at && !s.done[at] && !s.seen['l' + at] ? String(at) : undefined;
}
const RULE_ICON: Record<number, string> = { 0: 'saucer', 1: 'leaf', 2: 'lamp', 3: 'order', 4: 'wave', 5: 'flake' };
const RULE_TEXT = ['Nothing up its sleeve. Find, tilt and serve.', 'Leaves on the water. Swipe them aside.', 'After dark. Your lantern lights where you touch.', 'Numbered orders go left to right.', 'Passing boats will rock the tub.', 'Frozen over. Tap the ice to crack it.'];

const kindsIn = (l: Level): IngredientId[] => [...new Set(l.orders.flatMap((o) => o.items))];
const mark = (o: Record<string, Mark>, k: string, clean: boolean): void => { o[k] = clean || o[k] === 2 ? 2 : 1; };
type Start = Omit<PlaySpec, 'refits' | 'saved' | 'visiting'>;
const go = (app: App, spec: Start, again: () => void) => app.start({ ...spec, visiting: true, lesson: lessonFor(spec.level.rules, app.save) }, again);

// ---- playing -------------------------------------------------------------------
export function playDaily(app: App, date: string): void {
  const t = twistFor(date);
  go(app, { key: 'day ' + date, level: dailyLevel(date), title: 'Daily tub', sub: longDate(date), look: app.lookFor(t.stop), tune: TUNES[t.stop], onQuit: () => app.home('out'), onWin: (g, s) => {
    const now = today(), clean = !g.cleanLost, waiting = missed(app.save, now, date);
    mark(app.save.daily, date, clean); delete app.save.half['day ' + date]; app.keep(); app.snd.fx('win');
    s.show(h('div', { class: 'cheer' }, pic('face5')), h('h2', {}, date === now ? 'That’s today done' : 'Caught up'), h('div', { class: 'stamp' + (clean ? ' clean' : '') }, h('b', {}, String(+date.slice(8))), h('span', {}, MONTHS[+date.slice(5, 7) - 1].slice(0, 3)), svg(clean ? 'star' : 'tick')),
      h('p', {}, clean ? 'No rinse and no going back, so it gets a star.' : 'Stamped in the calendar.'),
      date === now ? h('p', { class: 'fine' }, `Tomorrow: ${twistFor(dayString(dayNumber(now) + 1)).name}.`) : '',
      waiting ? button(`Play ${longDate(waiting)}`, 'big', () => playDaily(app, waiting)) : '', button('Back to the calendar', 'big' + (waiting ? ' pale' : ''), () => app.home('out')), button('Back to the boat', 'big pale', () => app.home()));
  } }, () => playDaily(app, date));
}
/** The most recent tub still waiting, other than the one just played. */
function missed(s: Save, now: string, not: string): string | null { for (let n = dayNumber(now); n >= 0; n--) { const d = dayString(n); if (d !== not && !s.daily[d]) return d; } return null; }

export function playFestival(app: App, f: Festival, t: FestivalTub): void {
  go(app, { key: t.key, level: festivalLevel(f, t), title: f.name, sub: t.label, look: { ...app.lookFor(f.stop), extra: f.extra, tubRim: f.rim, stripe: f.stripe }, tune: 'fest', onQuit: () => app.home('fest'), onWin: (g, s) => {
    const ev = app.save.events, had = wonRosette(f, ev); mark(ev, t.key, !g.cleanLost); delete app.save.half[t.key]; app.keep();
    const won = wonRosette(f, ev), n = firstThree(f).filter((k) => ev[k]).length, next = festivalTubs(f, today()).find((x) => !ev[x.key]);
    app.snd.fx('win'); if (won && !had) setTimeout(() => app.snd.fx('recipe'), 700);
    s.show(h('div', { class: 'prize' + (won && !had ? ' new' : '') }, rosette(f, won, won ? f.prize : '')), h('h2', {}, won && !had ? f.prize : f.name),
      h('p', {}, won && !had ? 'All three tubs done, so this one’s yours. It’s pinned up with your prizes.' : won ? 'Another tub emptied, and the rosette is already yours.' : `${n} of 3 tubs done. ${3 - n === 1 ? 'One more wins' : 'Two more win'} the rosette.`),
      next ? button([svg('play'), next.label], 'big', () => playFestival(app, f, next)) : '', button('More festivals', 'big' + (next ? ' pale' : ''), () => app.home('fest')), button('Back to the boat', 'big pale', () => app.home()));
  } }, () => playFestival(app, f, t));
}

export function playRush(app: App, t: RushTub): void {
  const level = rushLevel(t), total = rushTime(t, level), i = RUSH.findIndex((x) => x.key === t.key);
  go(app, { key: t.key, level, title: 'Rush', sub: `Tub ${t.n}`, look: app.lookFor(t.stop), tune: TUNES[t.stop], clock: total, onQuit: () => app.home('rush'), onWin: (_g, s) => {
    const S = app.save, next = RUSH[i + 1], on = next && rushOpen(next.stop, app.next) ? next : null; app.snd.fx('win');
    const foot = [on ? button([svg('play'), `${STOPS[on.stop].name} ${on.n}`], 'big pale', () => playRush(app, on)) : '', button('More Rush tubs', 'big pale', () => app.home('rush'))];
    if (s.untimed) { s.show(h('div', { class: 'cheer' }, pic('face5')), h('h2', {}, 'Everyone’s fed'), h('p', {}, 'The clock gave up, but you didn’t. Beat it next time for a medal.'), button('Try it again', 'big', () => playRush(app, t)), ...foot); return; }
    const m = medalFor(s.timeLeft, total), used = Math.max(1, Math.round(total - s.timeLeft)), best = S.best[t.key];
    S.rush[t.key] = Math.max(S.rush[t.key] ?? 0, m); if (!best || used < best) S.best[t.key] = used; app.keep();
    s.show(h('div', { class: 'prize new' }, medal(m, MEDALS[m])), h('h2', {}, MEDALS[m]), h('p', { class: 'time' }, h('b', {}, clock(used)), best && used < best ? h('em', {}, 'New best') : best ? h('span', {}, `Best ${clock(best)}`) : ''),
      m < 3 ? h('p', {}, `${MEDALS[m + 1]} is ${clock(goal(total, m + 1))} or quicker.`) : h('p', {}, 'Too quick for Dabs to see. Mind you, most things are.'), button('Play it again', 'big', () => playRush(app, t)), ...foot);
  } }, () => playRush(app, t));
}
/** The slowest finish that still earns a medal, in seconds. */
const goal = (total: number, m: number) => Math.floor(total * (1 - MEDAL_AT[m]));

/** Pick up a half-finished outing by its key. */
export function resumeOuting(app: App, key: string): boolean {
  if (key.startsWith('day ')) { playDaily(app, key.slice(4)); return true; }
  const f = FESTIVALS.find((x) => key.startsWith(x.id + ' ')), t = f && festivalTubs(f, today()).find((x) => x.key === key);
  if (!f || !t) return false; playFestival(app, f, t); return true;
}
const nameOf = (key: string): string => { if (key.startsWith('day ')) return `the ${longDate(key.slice(4))} tub`; const [id, y, n] = key.split(' '); return `${FESTIVALS.find((f) => f.id === id)?.name ?? 'the festival'}, ${+y > 2026 ? y : 'tub ' + n}`; };

// ---- the list ---------------------------------------------------------------------
type Panel = (id: string, title: string, ...kids: (Node | string)[]) => HTMLElement;
let month = '';
export function outings(app: App, panel: Panel, tab: Tab = 'daily', keepMonth = false): void {
  const s = app.save;
  if (app.next <= OPENS_AFTER) { panel('out', 'Outings', h('div', { class: 'job' }, h('p', {}, `Daily tubs, festivals and Rush open after level ${OPENS_AFTER}. There’s no hurry, and nothing here ever closes.`))); return; }
  if (!keepMonth) month = '';
  const T = (id: Tab, icon: string, name: string) => { const b = button([svg(icon), name], 'tab' + (id === tab ? ' on' : ''), () => { app.snd.fx('tap'); outings(app, panel, id); }); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(id === tab)); return b; };
  const half = Object.keys(s.half).reverse().find((k) => (tab === 'daily' ? k.startsWith('day ') : tab === 'fest' && FESTIVALS.some((f) => k.startsWith(f.id + ' '))));
  const b = panel('out', 'Outings', h('div', { class: 'tabs', role: 'tablist' }, T('daily', 'sun', 'Daily'), T('fest', 'flag', 'Festivals'), T('rush', 'clock', 'Rush')),
    half ? button([svg('wait'), h('span', {}, `Carry on with ${nameOf(half)}`)], 'big yel', () => { if (!resumeOuting(app, half)) { delete s.half[half]; outings(app, panel, tab); } }) : '',
    ...(tab === 'daily' ? daily(app, panel) : tab === 'fest' ? festivals(app) : rush(app)));
  if (!keepMonth) b.scrollTop = 0;
}

function daily(app: App, panel: Panel): Node[] {
  // A clock set before the first tub simply opens on the first tub.
  const s = app.save, real = today(), now = real < EPOCH ? EPOCH : real, t = twistFor(now), done = s.daily[now], cur = month || now.slice(0, 7);
  const y = +cur.slice(0, 4), m = +cur.slice(5), pad = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7, len = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const step = (k: number, name: string, shut: boolean) => { const b = button(svg('back'), 'round sm' + (k > 0 ? ' flip' : ''), () => { month = new Date(Date.UTC(y, m - 1 + k, 1)).toISOString().slice(0, 7); app.snd.fx('tap'); outings(app, panel, 'daily', true); }, name); b.disabled = shut; return b; };
  const total = Object.keys(s.daily).length;
  return [
    h('div', { class: 'job today' }, h('small', {}, new Date(now + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })),
      h('div', { class: 'twist' }, h('i', { class: 'tw st' + t.stop }, svg(RULE_ICON[t.stop])), h('div', {}, h('h3', {}, t.name), h('p', {}, t.name.startsWith('Big') ? 'The biggest tub of the week. Bring a biscuit.' : RULE_TEXT[t.stop]))),
      h('div', { class: 'kinds' }, ...kindsIn(dailyLevel(now)).map((i) => pic(i, ING[i].name))),
      button([svg(done ? 'tick' : 'play'), done ? 'Done. Play it again' : 'Play today’s tub'], 'big' + (done ? ' pale' : ''), () => playDaily(app, now)), h('p', { class: 'fine' }, 'The same tub for everyone, everywhere, today.')),
    h('div', { class: 'job' }, h('div', { class: 'mon' }, step(-1, 'Earlier', cur <= EPOCH.slice(0, 7)), h('b', {}, `${MONTHS[m - 1]} ${y}`), step(1, 'Later', cur >= now.slice(0, 7))),
      h('div', { class: 'cal' }, ...['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => h('i', {}, x)), ...Array.from({ length: pad }, () => h('span')), ...Array.from({ length: len }, (_, i) => {
        const d = `${cur}-${String(i + 1).padStart(2, '0')}`, ok = d >= EPOCH && d <= now, k = s.daily[d], b = button([String(i + 1), k ? svg(k === 2 ? 'star' : 'tick') : s.half['day ' + d] ? svg('wait') : ''], 'd' + (k ? ' done' : '') + (d === now ? ' now' : '') + (ok ? '' : ' no'), () => playDaily(app, d), `${longDate(d)}, ${twistFor(d).name}${k ? ', done' : ''}`);
        b.disabled = !ok; return b;
      })), h('p', { class: 'fine' }, total ? `${total} ${total === 1 ? 'tub' : 'tubs'} emptied. Missed one? It waits for you, and there’s no streak to lose.` : 'Missed one? It waits for you. There’s no streak to lose.')),
  ];
}

function festivals(app: App): Node[] {
  const s = app.save, now = today(), md = now.slice(5), at = (f: Festival) => `${String(f.from[0]).padStart(2, '0')}-${String(f.from[1]).padStart(2, '0')}`;
  // What's on comes first, then whichever comes round soonest.
  const list = [...FESTIVALS].sort((a, b) => +inSeason(b, now) - +inSeason(a, now) || +(at(a) < md) - +(at(b) < md) || at(a).localeCompare(at(b)));
  const won = FESTIVALS.filter((f) => wonRosette(f, s.events)).length;
  return [
    h('div', { class: 'shelf' }, h('div', { class: 'pins' }, ...FESTIVALS.map((f) => rosette(f, wonRosette(f, s.events), `${f.prize}${wonRosette(f, s.events) ? '' : ', not won yet'}`))), h('p', {}, won === FESTIVALS.length ? 'All five rosettes. Dabs has run out of drawing pins.' : `${won} of ${FESTIVALS.length} rosettes. Empty a festival’s first three tubs to win one.`)),
    ...list.map((f) => { const on = inSeason(f, now), n = firstThree(f).filter((k) => s.events[k]).length;
      return h('div', { class: 'fest', style: `--c:${f.rim}` }, h('div', { class: 'view', style: `background-image:url(assets/outings/${f.id}.webp)` }, on ? h('em', {}, `On now, until ${day(f.to)}`) : ''),
        h('div', { class: 'in' }, h('h3', {}, f.name), h('p', {}, f.blurb), h('div', { class: 'tubs' }, ...festivalTubs(f, now).map((t) => { const k = s.events[t.key]; return button([t.label, k ? svg(k === 2 ? 'star' : 'tick') : s.half[t.key] ? svg('wait') : ''], 'tub' + (k ? ' done' : ''), () => playFestival(app, f, t), `${f.name}, ${t.label}${k ? ', done' : ''}`); })),
          h('p', { class: 'fine' }, on ? (n === 3 ? 'Rosette won.' : 'Take your time. It stays open when the season ends.') : `Play it whenever you like. A new tub comes with the season on ${day(f.from)}.`))); }),
  ];
}

function rush(app: App): Node[] {
  const s = app.save, count = [3, 2, 1].map((m) => Object.values(s.rush).filter((x) => x === m).length);
  return [
    h('div', { class: 'shelf' }, h('div', { class: 'tally' }, ...[3, 2, 1].map((m, i) => h('div', {}, medal(m), h('b', {}, String(count[i])), h('span', {}, MEDALS[m])))), h('p', {}, 'Tubs against the clock, for when you fancy some pressure. The rest of the game has none.')),
    ...STOPS.map((st, i) => {
      const ok = rushOpen(i, app.next);
      return h('section', { class: 'stop rs st' + i + (ok ? '' : ' shut') }, h('div', { class: 'sh' }, h('h3', {}, st.name), ok ? '' : svg('lock')), ok ? '' : h('p', {}, `Opens after level ${i * 20 + 10}`),
        ok ? h('div', { class: 'three' }, ...RUSH.filter((t) => t.stop === i).map((t) => { const m = s.rush[t.key] ?? 0, total = rushTime(t, rushLevel(t)), best = s.best[t.key];
          return button([medal(m), h('b', {}, clock(total)), h('small', {}, best ? `Best ${clock(best)}` : 'Not tried')], 'rt', () => playRush(app, t), `${st.name} ${t.n}, ${clock(total)} on the clock${m ? `, ${MEDALS[m]}, best ${clock(best ?? 0)}` : ''}`); })) : '');
    }),
  ];
}
