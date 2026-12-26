/** Flat drawings for prizes: rosettes for festivals, medals for Rush. */
import type { Festival } from '../../core/extras.ts';

const BADGE: Record<string, string> = {
  blossom: [0, 72, 144, 216, 288].map((a) => `<ellipse cx="50" cy="36.5" rx="7.5" ry="9.5" fill="#f08eac" transform="rotate(${a} 50 47)"/>`).join('') + '<circle cx="50" cy="47" r="5" fill="#f3bd2e"/>',
  regatta: '<path d="M33 53h34l-6 9H39z" fill="#d8412f"/><path d="M49 31v20H35z" fill="#2a6fc4"/><path d="M52 36l12 15H52z" fill="#f2c53d"/>',
  pumpkin: '<path d="M50 35c1-4 3-6 6-6" stroke="#5d7a30" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="50" cy="49" rx="17" ry="13" fill="#e8761c"/><ellipse cx="50" cy="49" rx="9" ry="13" fill="#f59338"/><ellipse cx="50" cy="49" rx="2.6" ry="13" fill="#e8761c"/>',
  lantern: '<path d="M50 28v6" stroke="#3a2430" stroke-width="2.5"/><rect x="43" y="33" width="14" height="4" rx="1.5" fill="#3a2430"/><ellipse cx="50" cy="47.5" rx="14" ry="11.5" fill="#ff7a4a"/><ellipse cx="50" cy="47.5" rx="6" ry="11.5" fill="#ffd062"/><rect x="43" y="58" width="14" height="4" rx="1.5" fill="#3a2430"/>',
  midwinter: '<path d="M50 28l10 13h-5l8 10h-6l7 9H36l7-9h-6l8-10h-5z" fill="#1f7a56"/><rect x="47" y="59" width="6" height="5" fill="#7b5230"/><circle cx="47" cy="46" r="2" fill="#f2c53d"/><circle cx="54" cy="54" r="2" fill="#d8412f"/>',
};
const wrap = (cls: string, box: string, inside: string, label: string): HTMLElement => {
  const s = document.createElement('span'); s.className = cls;
  if (label) { s.setAttribute('role', 'img'); s.setAttribute('aria-label', label); } else s.setAttribute('aria-hidden', 'true');
  s.innerHTML = `<svg viewBox="${box}">${inside}</svg>`; return s;
};
/** A pleated ribbon rosette. One not yet won is a pencil outline of itself. */
export function rosette(f: Festival, won: boolean, label = ''): HTMLElement {
  const N = 18, c = f.rim;
  let ring = '';
  for (let i = 0; i < N; i++) ring += `<ellipse cx="50" cy="13.5" rx="7.6" ry="11" fill="${i % 2 ? c : '#fff8e6'}" stroke="${c}" stroke-width="1.2" transform="rotate(${(i * 360) / N} 50 47)"/>`;
  const tails = `<path d="M37 68l-10 44 11-6 7 10 8-44z" fill="${c}"/><path d="M63 68l10 44-11-6-7 10-8-44z" fill="${c}"/><path d="M41 74l-6 29M59 74l6 29" stroke="#ffffff70" stroke-width="3"/>`;
  return wrap('rosette' + (won ? ' won' : ''), '0 0 100 118', `${tails}${ring}<circle cx="50" cy="47" r="28" fill="${c}"/><circle cx="50" cy="47" r="24" fill="#fff8e6"/>${BADGE[f.id] ?? ''}`, label);
}
const METAL = [['', ''], ['#b8703a', '#e0a070'], ['#8a9aa6', '#dbe4ea'], ['#d99a16', '#ffdc6a']];
/** 0 is an empty place, then bronze, silver and gold. */
export function medal(m: number, label = ''): HTMLElement {
  if (!m) return wrap('medal none', '0 0 48 60', '<circle cx="24" cy="38" r="17" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="6 5"/>', label);
  const [d, l] = METAL[m];
  return wrap('medal', '0 0 48 60', `<path d="M10 2h12l8 22H18z" fill="#b52f25"/><path d="M38 2H26l-8 22h12z" fill="#d8412f"/><circle cx="24" cy="38" r="19" fill="${d}"/><circle cx="24" cy="38" r="15" fill="${l}"/><path d="M24 27l3.4 7 7.6 1-5.6 5.3 1.4 7.6L24 44.200l-6.800 3.700 1.400-7.600L13 35l7.600-1z" fill="${d}"/>`, label);
}
