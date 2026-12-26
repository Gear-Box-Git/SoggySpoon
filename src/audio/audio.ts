/** Sound effects and the band. Every tune is five stems that start together; serving orders brings players in. */
export type Sfx = 'plop' | 'board' | 'covered' | 'cook' | 'served' | 'crack' | 'smash' | 'leaves' | 'horn' | 'slosh' | 'drain' | 'saucer' | 'ladle' | 'rinse' | 'back' | 'button' | 'tap' | 'full' | 'recipe' | 'win' | 'bell' | 'hammer' | 'lamp' | 'tick';
export const STEMS = ['bass', 'spoons', 'accordion', 'clarinet', 'full'] as const;

export class Sound {
  ctx?: AudioContext;
  private sfx = new Map<string, AudioBuffer>();
  private bytes = new Map<string, Promise<AudioBuffer | null>>();
  private sg?: GainNode; private mg?: GainNode;
  private tune = ''; private nodes: { src: AudioBufferSourceNode; g: GainNode }[] = [];
  private layers = 1; private want = '';
  musicOn = true; soundOn = true;

  /** Browsers and WebView only allow sound after a touch. */
  unlock(): void {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !document.hidden) void this.ctx.resume(); return; }
    try {
      this.ctx = new AudioContext();
      this.sg = this.ctx.createGain(); this.mg = this.ctx.createGain();
      const c = this.ctx.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 4;
      this.sg.connect(c); this.mg.connect(c); c.connect(this.ctx.destination);
      this.sg.gain.value = 0.9; this.mg.gain.value = 0.55;
      const all: Sfx[] = ['plop', 'board', 'covered', 'cook', 'served', 'crack', 'smash', 'leaves', 'horn', 'slosh', 'drain', 'saucer', 'ladle', 'rinse', 'back', 'button', 'tap', 'full', 'recipe', 'win', 'bell', 'hammer', 'lamp', 'tick'];
      for (const s of all) void this.get('sfx/' + s).then((b) => b && this.sfx.set(s, b));
      if (this.want) { const w = this.want; this.want = ''; this.play(w, this.layers); }
    } catch { this.ctx = undefined; }
  }
  private get(name: string): Promise<AudioBuffer | null> {
    let p = this.bytes.get(name);
    if (!p) { p = fetch(`assets/audio/${name}.ogg`).then((r) => r.arrayBuffer()).then((b) => this.ctx!.decodeAudioData(b)).catch(() => null); this.bytes.set(name, p); }
    return p;
  }
  fx(n: Sfx, rate = 1, vol = 1): void {
    const b = this.sfx.get(n);
    if (!b || !this.ctx || !this.soundOn || this.ctx.state !== 'running') return;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(this.sg!); s.start();
  }
  /** Start a tune with the first few players. Asking for the tune already playing only changes who plays. */
  play(tune: string, layers: number): void {
    this.layers = layers;
    if (!this.ctx) { this.want = tune; return; }
    if (this.tune === tune) { this.band(layers); return; }
    this.stop(0.6); this.tune = tune;
    void Promise.all(STEMS.map((s) => this.get(`music/${tune}-${s}`))).then((bufs) => {
      if (this.tune !== tune || !this.ctx || !this.musicOn) return;
      const t = this.ctx.currentTime + 0.08;
      this.nodes = bufs.map((b, i) => {
        const src = this.ctx!.createBufferSource(), g = this.ctx!.createGain();
        if (b) { src.buffer = b; src.loop = true; }
        g.gain.value = 0; g.gain.setTargetAtTime(i < this.layers ? 1 : 0, t, 0.25);
        src.connect(g).connect(this.mg!); src.start(t);
        return { src, g };
      });
      // Only the tune in use stays in memory.
      for (const k of [...this.bytes.keys()]) if (k.startsWith('music/') && !k.startsWith(`music/${tune}-`)) this.bytes.delete(k);
    });
  }
  band(n: number): void {
    this.layers = n;
    if (this.ctx) this.nodes.forEach((x, i) => x.g.gain.setTargetAtTime(i < n ? 1 : 0, this.ctx!.currentTime, 0.35));
  }
  duck(on: boolean): void { if (this.ctx) this.mg!.gain.setTargetAtTime(on ? 0.22 : 0.55, this.ctx.currentTime, 0.2); }
  stop(fade = 0.4): void {
    if (this.ctx) for (const n of this.nodes) { n.g.gain.setTargetAtTime(0, this.ctx.currentTime, fade / 3); try { n.src.stop(this.ctx.currentTime + fade * 1.5); } catch { /* already stopped */ } }
    this.nodes = []; this.tune = '';
  }
  setMusic(on: boolean): void { this.musicOn = on; const t = this.tune || this.want; if (!on) { this.stop(); this.want = t; } else if (t && !this.nodes.length) { this.tune = ''; this.play(t, this.layers); } }
  sleep(on: boolean): void { if (this.ctx) void (on ? this.ctx.suspend() : this.ctx.resume()); }
}
