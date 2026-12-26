import { TOTAL_LEVELS } from './levels.ts';
export const PAY_FINISH = 2, PAY_CLEAN = 1, REFIT_PRICE = 40, EXTRA_PRICE = 6;
export interface Refit { name: string; gives: string; looks: string; }
export const REFITS: readonly Refit[] = [
  { name: 'Paint and patches', gives: 'The ladle is ready again after 2 orders, not 3.', looks: 'Green and red paint, sound planks and a proper sign.' },
  { name: 'Lanterns', gives: 'Your lantern lights a wider pool.', looks: 'Lit portholes and warm lamps along the roof.' },
  { name: 'Queue bell', gives: 'See which order is coming next.', looks: 'A brass bell and a striped awning over the hatch.' },
  { name: 'Rope fenders', gives: 'Passing boats rock the tub less.', looks: 'Rope fenders, a red jug and a crate of veg on the roof.' },
  { name: 'Pot-belly stove', gives: 'One patch of ice starts melted at Frost Fair.', looks: 'A stove below deck and smoke from a new chimney.' },
  { name: 'Flowers and bunting', gives: 'The saucer holds two.', looks: 'A roof garden, and flags from bow to stern.' },
];
export type ExtraKind = 'hat' | 'flag' | 'paint';
export interface Extra { id: string; kind: ExtraKind; name: string; a?: string; b?: string; }
/** Twenty things that are only for looks. */
export const EXTRAS: readonly Extra[] = [
  { id: 'hat-captain', kind: 'hat', name: 'Captain’s cap' }, { id: 'hat-straw', kind: 'hat', name: 'Straw boater' },
  { id: 'hat-bobble', kind: 'hat', name: 'Bobble hat' }, { id: 'hat-chef', kind: 'hat', name: 'Chef’s puff' },
  { id: 'hat-pirate', kind: 'hat', name: 'Pirate hat' }, { id: 'hat-crown', kind: 'hat', name: 'Paper crown' }, { id: 'hat-teapot', kind: 'hat', name: 'Teapot' },
  { id: 'flag-spoon', kind: 'flag', name: 'Crossed spoons', a: '#1f5b45', b: '#fff3d0' }, { id: 'flag-fish', kind: 'flag', name: 'Big fish', a: '#2a6fc4', b: '#ffffff' },
  { id: 'flag-star', kind: 'flag', name: 'Wharf star', a: '#d8412f', b: '#f2c53d' }, { id: 'flag-moon', kind: 'flag', name: 'Night moon', a: '#2b2f5e', b: '#ffe7a3' },
  { id: 'flag-heart', kind: 'flag', name: 'Warm heart', a: '#fff3e6', b: '#e0406a' }, { id: 'flag-carrot', kind: 'flag', name: 'Good carrot', a: '#ffe08a', b: '#f0761a' },
  { id: 'paint-plum', kind: 'paint', name: 'Plum and gold', a: '#6a2c6e', b: '#f2c53d' }, { id: 'paint-sky', kind: 'paint', name: 'Kingfisher blue', a: '#1f78a8', b: '#f58a3c' },
  { id: 'paint-rose', kind: 'paint', name: 'Rose garden', a: '#c4506e', b: '#fff0dc' }, { id: 'paint-coal', kind: 'paint', name: 'Coal and brass', a: '#343a42', b: '#d9a637' },
  { id: 'paint-lemon', kind: 'paint', name: 'Lemon curd', a: '#e3ae22', b: '#2a5f86' }, { id: 'paint-mint', kind: 'paint', name: 'Mint cream', a: '#6fb99a', b: '#c8504a' }, { id: 'paint-brick', kind: 'paint', name: 'Kiln brick', a: '#a5482f', b: '#f3dcae' },
];
/** 1 = finished, 2 = finished without Rinse or going back. */
export type Mark = 1 | 2;
export interface Purse { buttons: number; done: Record<string, Mark>; refits: number; extras: string[]; }

export function reward(before: Mark | undefined, clean: boolean): number {
  return (before ? 0 : PAY_FINISH) + (clean && before !== 2 ? PAY_CLEAN : 0);
}
/** The first job is open from the start. Each later one waits for its stop to be finished, so the last is the end of the canal. */
export function refitOpen(p: Purse): boolean { return p.refits < 1 || (p.refits < REFITS.length && !!p.done[(p.refits + 1) * 20]); }
export function canRefit(p: Purse): boolean { return refitOpen(p) && p.buttons >= REFIT_PRICE; }
/** Buttons that can go on extras without ever leaving the boat unaffordable. */
export function spare(p: Purse): number {
  const toEarn = (TOTAL_LEVELS - Object.keys(p.done).length) * PAY_FINISH;
  return p.buttons + toEarn - (REFITS.length - p.refits) * REFIT_PRICE;
}
export function canExtra(p: Purse, id: string): 'yes' | 'owned' | 'poor' | 'saving' {
  if (p.extras.includes(id)) return 'owned';
  if (p.buttons < EXTRA_PRICE) return 'poor';
  return spare(p) >= EXTRA_PRICE ? 'yes' : 'saving';
}
