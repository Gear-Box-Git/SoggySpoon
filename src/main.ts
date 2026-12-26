import { App } from './ui/app.ts';
import { clarity } from './dev/clarity.ts';
declare const DEV: boolean;
const a = new App(document.getElementById('app')!);
const q = new URLSearchParams(location.search);
if (DEV) (window as any).clarity = () => clarity(a);
a.level(+(q.get('level') ?? 1));
