type Kid = Node | string | null | undefined | false;
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false) continue;
    if (k === 'class') e.className = String(v);
    else if (k === 'style') e.style.cssText = String(v);
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener);
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of kids) if (c) e.append(c);
  return e;
}
const P: Record<string, string> = {
  plug: '<circle cx="17" cy="35" r="10"/><path d="M17 26V12c0-5 3-7 7-7h12" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>',
  ladle: '<path d="M4 25h26c0 9-6 15-13 15S4 34 4 25z"/><path d="M29 27V11c0-4 2-6 6-6h5" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>',
  saucer: '<path fill-rule="evenodd" d="M24 11c12 0 20 5 20 12s-8 13-20 13S4 30 4 23s8-12 20-12zm0 7c-6 0-10 2-10 5s4 5 10 5 10-2 10-5-4-5-10-5z"/>',
  rinse: '<path d="M24 3c8 11 14 18 14 26a14 14 0 0 1-28 0c0-8 6-15 14-26z"/>',
  play: '<path d="M14 6l26 18-26 18z"/>', pause: '<rect x="10" y="8" width="10" height="32" rx="3"/><rect x="28" y="8" width="10" height="32" rx="3"/>',
  back: '<path d="M30 8L14 24l16 16" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>',
  close: '<path d="M11 11l26 26M37 11L11 37" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>',
  map: '<path d="M10 40c0-9 28-7 28-16S14 18 14 9" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><circle cx="10" cy="40" r="5"/><circle cx="14" cy="8" r="5"/>',
  book: '<path d="M24 11C18 6 10 6 5 8v30c6-2 13-2 19 3 6-5 13-5 19-3V8c-5-2-13-2-19 3z"/><path d="M24 12v28" stroke="var(--under,#1f5b45)" stroke-width="3"/>',
  boat: '<path d="M4 28h40l-5 12H10z"/><rect x="12" y="15" width="22" height="11" rx="2"/><rect x="28" y="6" width="5" height="10" rx="1"/>',
  sun: '<circle cx="24" cy="24" r="10"/><path d="M24 4v6M24 38v6M4 24h6M38 24h6M10 10l4 4M34 34l4 4M38 10l-4 4M14 34l-4 4" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>',
  more: '<path d="M8 14h32M8 24h32M8 34h32" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>',
  gear: '<path fill-rule="evenodd" d="M20 4h8l1 6 5 2 5-4 5 6-4 5 2 4 6 1v8l-6 1-2 4 4 5-6 5-5-3-4 2-1 6h-8l-1-6-4-2-5 3-6-5 4-5-2-4-5-1v-8l5-1 2-4-4-5 6-6 5 4 5-2zm4 13a8 8 0 1 0 0 16 8 8 0 0 0 0-16z"/>',
  clock: '<path fill-rule="evenodd" d="M24 4a20 20 0 1 1 0 40 20 20 0 0 1 0-40zm-3 9v13l9 7 3-4-6-5V13z"/>',
  flag: '<path d="M11 5v39" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="M13 7c9-4 15 5 26 0v19c-11 5-17-4-26 0z"/>',
  tick: '<path d="M9 25l10 11 20-24" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>',
  star: '<path d="M24 4l6 13 14 2-10 10 3 14-13-7-13 7 3-14L4 19l14-2z"/>',
  lock: '<path d="M14 22v-7a10 10 0 0 1 20 0v7" fill="none" stroke="currentColor" stroke-width="5"/><rect x="9" y="21" width="30" height="22" rx="5"/>',
  wait: '<path d="M12 6h24M12 42h24M15 6c0 10 18 12 18 18S15 32 15 42M33 6c0 10-18 12-18 18s18 8 18 18" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
  leaf: '<path d="M8 40C4 20 18 6 42 6c1 24-12 38-30 33"/><path d="M8 42L30 18" stroke="#0004" stroke-width="3" stroke-linecap="round"/>',
  lamp: '<path d="M17 14c0-9 14-9 14 0" fill="none" stroke="currentColor" stroke-width="4"/><path d="M12 14h24l3 6H9z"/><path fill-rule="evenodd" d="M12 22h24v16H12zm12 2c5 5 5 11 0 12-5-1-5-7 0-12z"/><rect x="9" y="39" width="30" height="5" rx="2"/>',
  order: '<text x="24" y="33" text-anchor="middle" font-family="Cabin" font-weight="700" font-size="25" textLength="42">123</text>',
  wave: '<path d="M4 18c7-9 13-9 20 0s13 9 20 0M4 34c7-9 13-9 20 0s13 9 20 0" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>',
  flake: '<path d="M24 5v38M7.500 14.500l33 19M40.500 14.500l-33 19M18 8l6 6 6-6M18 40l6-6 6 6" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
  paw: '<ellipse cx="24" cy="31" rx="13" ry="12"/><ellipse cx="9" cy="20" rx="4.5" ry="6"/><ellipse cx="19" cy="11" rx="4.5" ry="7"/><ellipse cx="31" cy="12" rx="4.5" ry="7"/><ellipse cx="40" cy="21" rx="4.5" ry="6"/>',
};
export function svg(name: string, cls = ''): HTMLElement { const s = document.createElement('span'); s.className = 'ic ' + cls; s.innerHTML = `<svg viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">${P[name]}</svg>`; return s; }
export const pic = (name: string, alt = '', cls = '') => h('img', { src: `assets/icons/${name}.webp`, alt, class: cls, draggable: 'false' });
export const button = (label: Kid | Kid[], cls: string, on: () => void, aria?: string) => h('button', { class: cls, type: 'button', onclick: on, 'aria-label': aria }, ...(Array.isArray(label) ? label : [label]));
export const coin = () => h('i', { class: 'coin' });
