import { App } from './ui/app.ts';
import { tellAndroid } from './android.ts';
import { clarity } from './dev/clarity.ts';
declare const DEV: boolean;
const boot = async () => {
  try { await Promise.all([document.fonts.load('40px Holtwood'), document.fonts.load('16px Cabin'), document.fonts.load('700 16px Cabin')]); } catch { /* fall back to system type */ }
  const a = new App(document.getElementById('app')!);
  if (DEV) (window as unknown as { clarity: () => unknown }).clarity = () => clarity(a);
  a.home();
  document.getElementById('hello')?.remove();
  tellAndroid(a.root);
};
void boot();
