import { PAD, TUNE, type Tune } from './tunes.ts';
/** Sound effects and the band. Every tune is five players who start together; serving orders brings them in one by one. */
const NAMES = ['plop', 'board', 'covered', 'cook', 'served', 'crack', 'smash', 'leaves', 'horn', 'slosh', 'drain', 'saucer', 'ladle', 'rinse', 'back', 'button', 'tap', 'full', 'recipe', 'win', 'bell', 'hammer', 'lamp', 'tick',
  'stilt', 'bram', 'teasel', 'burdock', 'dawdle'] as const;
export type Sfx = (typeof NAMES)[number];
/** Each regular's own small noise, in the order of REGULARS. */
export const VOICES: readonly Sfx[] = ['stilt', 'bram', 'teasel', 'burdock', 'dawdle'];
export const STEMS = ['bass', 'spoons', 'accordion', 'clarinet', 'full'] as const;
/** Where each player stands, left to right. */
const PLACE = [0, 0.35, -0.4, 0.12, -0.15];
/** Chimes written in C, moved to the key of whatever is playing. */
const KEYED = new Set<Sfx>(['served', 'recipe', 'win', 'button', 'lamp', 'full', 'back']);
const MUSIC = 0.6, DUCKED = 0.22;

export class Sound {
  ctx?: AudioContext;
  private sfx = new Map<string, AudioBuffer>();
  private bytes = new Map<string, Promise<AudioBuffer | null>>();
  private sg?: GainNode; private mg?: GainNode;
  /** The tune asked for, whether or not music is on or sound is unlocked yet. */
  private tune = ''; private t0 = 0; private job = 0;
  private nodes: { src: AudioBufferSourceNode; g: GainNode }[] = [];
  private layers = 1; private ducked = false;
  musicOn = true; soundOn = true;

  /** Browsers and WebView only allow sound after a touch. */
  unlock(): void {
    if (this.ctx) { if (this.ctx.state !== 'running' && !document.hidden) void this.ctx.resume(); return; }
    try {
      const x = (this.ctx = new AudioContext());
      this.sg = x.createGain(); this.mg = x.createGain();
      const c = x.createDynamicsCompressor(); c.threshold.value = -7; c.knee.value = 5; c.ratio.value = 14; c.attack.value = 0.002; c.release.value = 0.14;
      this.sg.connect(c); this.mg.connect(c); c.connect(x.destination);
      this.sg.gain.value = 0.8; this.mg.gain.value = this.ducked ? DUCKED : MUSIC;
      for (const s of NAMES) void this.get('sfx/' + s).then((b) => b && this.sfx.set(s, b));
      this.start();
    } catch { this.ctx = undefined; }
  }
  private get(name: string): Promise<AudioBuffer | null> {
    let p = this.bytes.get(name);
    if (!p) { p = fetch(`assets/audio/${name}.ogg`).then((r) => r.arrayBuffer()).then((b) => this.ctx!.decodeAudioData(b)).catch(() => null); this.bytes.set(name, p); }
    return p;
  }
  private stem(tune: string, stem: string, secs: number): Promise<AudioBuffer | null> {
    const k = `music/${tune}-${stem}`; let p = this.bytes.get(k);
    if (!p) { p = this.get(k).then((b) => { if (b) Sound.join(b, secs); return b; }); this.bytes.set(k, p); }
    return p;
  }
  /** Compression leaves the two ends of a loop slightly different. Fade the last moment into what comes just before the start, so they meet exactly. */
  static join(b: AudioBuffer, secs: number): void {
    const d = b.getChannelData(0), sr = b.sampleRate, a = Math.round(PAD * sr), z = Math.round((PAD + secs) * sr), n = Math.round(0.02 * sr);
    for (let i = 0; i < n; i++) { const w = (i + 1) / n; d[z - n + i] = d[z - n + i] * (1 - w) + d[a - n + i] * w; }
  }
  fx(n: Sfx, rate = 1, vol = 1): void {
    const b = this.sfx.get(n);
    if (!b || !this.ctx || !this.soundOn || this.ctx.state !== 'running') return;
    if (KEYED.has(n) && this.nodes.length) rate *= 2 ** (TUNE[this.tune as Tune].key / 12);
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(this.sg!); s.start();
    if (n === 'win') this.hush(b.duration / rate);
  }
  /** Start a tune with the first few players. Asking for the tune already playing only changes who plays. */
  play(tune: string, layers: number): void {
    if (this.tune === tune) { this.band(layers); return; }
    this.stop(0.6); this.layers = layers; this.tune = tune; this.start();
  }
  private start(): void {
    const tune = this.tune, job = ++this.job;
    if (!this.ctx || !this.musicOn || !(tune in TUNE)) return;
    // Only the tune in use stays in memory.
    for (const k of [...this.bytes.keys()]) if (k.startsWith('music/') && !k.startsWith(`music/${tune}-`)) this.bytes.delete(k);
    const secs = TUNE[tune as Tune].secs;
    void Promise.all(STEMS.map((s) => this.stem(tune, s, secs))).then((bufs) => {
      if (job !== this.job || !this.ctx) return;
      const x = this.ctx, t = (this.t0 = x.currentTime + 0.08);
      this.nodes = bufs.map((b, i) => {
        const src = x.createBufferSource(), g = x.createGain(), p = x.createStereoPanner();
        // Files carry a little spare sound at both ends, so the loop points sit well inside.
        if (b) { src.buffer = b; src.loop = true; src.loopStart = PAD; src.loopEnd = Math.round((PAD + secs) * b.sampleRate) / b.sampleRate; }
        g.gain.value = i < this.layers ? 1 : 0; p.pan.value = PLACE[i];
        src.connect(g).connect(p).connect(this.mg!); src.start(t, PAD);
        return { src, g };
      });
    });
  }
  /** Change who is playing. Newcomers come in on the next beat; anyone leaving fades out. */
  band(n: number): void {
    const was = this.layers; this.layers = n;
    if (!this.ctx || !this.nodes.length || n === was) return;
    const now = this.ctx.currentTime, beat = TUNE[this.tune as Tune].beat, next = Math.max(now, this.t0 + Math.ceil((now - this.t0) / beat) * beat - 0.03);
    this.nodes.forEach((x, i) => { if ((i < n) !== (i < was)) { x.g.gain.cancelScheduledValues(now); x.g.gain.setTargetAtTime(i < n ? 1 : 0, i < n ? next : now, i < n ? 0.03 : 0.35); } });
  }
  duck(on: boolean): void { this.ducked = on; if (this.ctx) { this.mg!.gain.cancelScheduledValues(this.ctx.currentTime); this.mg!.gain.setTargetAtTime(on ? DUCKED : MUSIC, this.ctx.currentTime, 0.2); } }
  /** The band stops to let the winning flourish through, then picks up again. */
  private hush(secs: number): void {
    const g = this.mg!.gain, t = this.ctx!.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, 0.05); g.setTargetAtTime(this.ducked ? DUCKED : MUSIC, t + secs * 0.85, 0.5);
  }
  stop(fade = 0.4): void {
    this.job++;
    if (this.ctx) for (const n of this.nodes) { const t = this.ctx.currentTime; n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(0, t, fade / 3); try { n.src.stop(t + fade * 1.5); } catch { /* already stopped */ } }
    this.nodes = []; this.tune = '';
  }
  setMusic(on: boolean): void {
    if (on === this.musicOn) return;
    this.musicOn = on; const t = this.tune; if (!on) { this.stop(); this.tune = t; } else this.start();
  }
  sleep(on: boolean): void { if (this.ctx) void (on ? this.ctx.suspend() : this.ctx.resume()); }
}
