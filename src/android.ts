/** Small notes to the Android app, sent only when it is there: when to drop the splash, and where a drag tilts the tub. */
export function tellAndroid(root: HTMLElement): void {
  const S = window.Shelf;
  if (!S) return;
  let was = '';
  const area = () => {
    const r = root.querySelector('.play .mid')?.getBoundingClientRect();
    const a: [number, number, number, number] = r ? [0, Math.round(r.top), innerWidth, Math.round(r.bottom)] : [0, 0, 0, 0];
    if (a.join() !== was) { was = a.join(); S.dragArea?.(...a); }
  };
  new MutationObserver(() => requestAnimationFrame(area)).observe(root, { childList: true });
  addEventListener('resize', () => requestAnimationFrame(area));
  // Two frames on, the first picture is on the glass.
  requestAnimationFrame(() => requestAnimationFrame(() => { area(); S.ready?.(); }));
}
