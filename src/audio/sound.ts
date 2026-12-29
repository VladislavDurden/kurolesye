import type { Theme } from '../sim/mission';

const SCALES: Record<Theme | 'menu', { root: number; notes: number[][]; step: number }> = {
  menu: { root: 196, step: 0.34, notes: [[0, 3, 7, 10], [-4, 0, 3, 8], [-2, 2, 5, 9], [-5, 2, 7, 11]] },
  forest: { root: 174.6, step: 0.36, notes: [[0, 3, 7, 12], [-2, 2, 5, 10], [-4, 0, 3, 8], [0, 3, 7, 10]] },
  swamp: { root: 146.8, step: 0.44, notes: [[0, 1, 7, 8], [0, 3, 6, 10], [-2, 1, 5, 8], [0, 3, 7, 13]] },
  city: { root: 164.8, step: 0.26, notes: [[0, 4, 7, 4], [0, 4, 7, 12], [-3, 2, 5, 9], [-5, 2, 7, 11]] },
  sky: { root: 207.6, step: 0.5, notes: [[0, 4, 7, 11], [-3, 0, 4, 9], [2, 5, 9, 12], [-5, 2, 4, 7]] },
  office: { root: 155.6, step: 0.3, notes: [[0, 4, 7, 11], [0, 3, 7, 10], [-3, 2, 5, 9], [-5, 2, 6, 11]] },
  mist: { root: 138.6, step: 0.52, notes: [[0, 2, 7, 9], [-3, 0, 4, 7], [-5, 2, 5, 9], [0, 2, 7, 14]] },
  desert: { root: 164.8, step: 0.4, notes: [[0, 1, 5, 7], [0, 4, 7, 8], [-2, 1, 5, 10], [0, 1, 4, 7]] },
  bread: { root: 196, step: 0.3, notes: [[0, 4, 7, 9], [-3, 0, 4, 9], [2, 5, 9, 12], [-5, 2, 7, 11]] },
  old: { root: 185, step: 0.46, notes: [[0, 4, 9, 11], [-1, 4, 7, 11], [2, 6, 9, 13], [-3, 1, 4, 9]] },
  terrace: { root: 123.5, step: 0.42, notes: [[0, 3, 7, 10], [0, 2, 5, 10], [-4, 0, 3, 7], [-2, 2, 5, 8]] },
  cave: { root: 130.8, step: 0.48, notes: [[0, 3, 8, 11], [0, 2, 7, 8], [-4, 0, 3, 11], [-1, 2, 5, 8]] },
};

export class Sound {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private fx!: GainNode;
  private mus!: GainNode;
  private noise!: AudioBuffer;
  private theme: Theme | 'menu' = 'menu';
  private next = 0;
  private beat = 0;
  private last: Record<string, number> = {};
  volFx = 0.7;
  volMusic = 0.45;

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const C = window.AudioContext;
    if (!C) return;
    const c = (this.ctx = new C());
    this.master = c.createGain();
    this.master.gain.value = 0.6;
    this.master.connect(c.destination);
    this.fx = c.createGain();
    this.mus = c.createGain();
    const low = c.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 1900;
    const dl = c.createDelay(1);
    dl.delayTime.value = 0.33;
    const fb = c.createGain();
    fb.gain.value = 0.34;
    this.mus.connect(low);
    low.connect(this.master);
    low.connect(dl);
    dl.connect(fb);
    fb.connect(dl);
    dl.connect(this.master);
    this.fx.connect(this.master);
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.volumes();
    this.next = c.currentTime + 0.1;
    setInterval(() => this.music(), 90);
  }

  volumes(): void {
    if (!this.ctx) return;
    this.fx.gain.value = this.volFx;
    this.mus.gain.value = this.volMusic * 0.5;
  }

  setTheme(t: Theme | 'menu'): void {
    this.theme = t;
    this.beat = 0;
  }

  private music(): void {
    const c = this.ctx!;
    if (c.state !== 'running') return;
    if (this.next < c.currentTime - 1) this.next = c.currentTime;
    while (this.next < c.currentTime + 0.25) {
      const s = SCALES[this.theme];
      const bar = Math.floor(this.beat / 16) % s.notes.length;
      const chord = s.notes[bar];
      const i = this.beat % 16;
      const f = (n: number) => s.root * Math.pow(2, n / 12);
      if (i === 0) this.tone(f(chord[0] - 12), 0.16, s.step * 15, 'triangle', this.next, this.mus);
      const pat = [0, 2, 1, 3, -1, 2, 1, -1, 0, 3, 2, 1, -1, 3, -1, 2][(i + (Math.floor(this.beat / 64) % 3)) % 16];
      if (pat >= 0) this.tone(f(chord[pat] + (i % 8 === 6 ? 12 : 0)), 0.075, s.step * 1.7, 'triangle', this.next, this.mus, 4);
      if (i % 4 === 2 && bar % 2) this.tone(f(chord[(i + bar) % 4] + 12), 0.03, s.step * 3, 'sine', this.next, this.mus, -6);
      if (this.theme === 'city' && i % 4 === 0) this.tone(f(chord[0] - 24), 0.12, 0.12, 'square', this.next, this.mus);
      this.next += s.step;
      this.beat++;
    }
  }

  private tone(f: number, v: number, len: number, type: OscillatorType, at?: number, to?: AudioNode, detune = 0, slide = 0): void {
    const c = this.ctx;
    if (!c) return;
    const t = at ?? c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + len);
    o.detune.value = detune;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g);
    g.connect(to ?? this.fx);
    o.start(t);
    o.stop(t + len + 0.02);
  }

  private hiss(v: number, len: number, freq: number, q = 1, delay = 0): void {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime + delay;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    const b = c.createBiquadFilter();
    b.type = 'bandpass';
    b.frequency.value = freq;
    b.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(b);
    b.connect(g);
    g.connect(this.fx);
    s.start(t, Math.random() * 0.5);
    s.stop(t + len);
  }

  private gate(k: string, ms: number): boolean {
    const n = performance.now();
    if (n - (this.last[k] ?? 0) < ms) return false;
    this.last[k] = n;
    return true;
  }

  play(id: string): void {
    if (!this.ctx) return;
    switch (id) {
      case 'ui':
        this.tone(520, 0.08, 0.06, 'square');
        return;
      case 'no':
        if (this.gate(id, 200)) this.tone(140, 0.12, 0.16, 'square');
        return;
      case 'hit':
        if (this.gate(id, 55)) this.hiss(0.22, 0.09, 700 + Math.random() * 500, 1.4);
        return;
      case 'shoot':
        if (this.gate(id, 60)) this.tone(760 + Math.random() * 200, 0.06, 0.12, 'triangle', undefined, undefined, 0, 0.5);
        return;
      case 'kok':
        this.tone(900, 0.14, 0.05, 'square');
        this.hiss(0.3, 0.16, 2400, 2);
        this.tone(300, 0.1, 0.3, 'triangle', this.ctx.currentTime + 0.06, undefined, 0, 0.5);
        return;
      case 'calm':
        [523, 659, 784].forEach((f, i) => this.tone(f, 0.08, 0.3, 'sine', this.ctx!.currentTime + i * 0.09));
        return;
      case 'croak':
        if (this.gate(id, 160)) for (let i = 0; i < 3; i++) this.tone(120 + i * 8, 0.16, 0.11, 'sawtooth', this.ctx.currentTime + i * 0.12, undefined, 0, 0.7);
        return;
      case 'cast':
        if (!this.gate(id, 80)) return;
        this.tone(330, 0.09, 0.4, 'sine', undefined, undefined, 0, 2.4);
        this.hiss(0.08, 0.4, 3000, 1);
        return;
      case 'place':
        this.hiss(0.3, 0.14, 300, 1);
        this.tone(180, 0.14, 0.12, 'triangle');
        return;
      case 'built':
        [392, 523, 659].forEach((f, i) => this.tone(f, 0.09, 0.24, 'triangle', this.ctx!.currentTime + i * 0.11));
        return;
      case 'drop':
        if (this.gate(id, 240)) this.tone(980, 0.035, 0.08, 'triangle');
        return;
      case 'chop':
        if (!this.gate(id, 130)) return;
        this.tone(210 + Math.random() * 50, 0.1, 0.06, 'triangle', undefined, undefined, 0, 0.5);
        this.hiss(0.12, 0.05, 900, 1.2);
        return;
      case 'felled':
        if (this.gate(id, 200)) this.hiss(0.26, 0.5, 420, 0.7);
        return;
      case 'spill':
        this.tone(520, 0.07, 0.14, 'triangle', undefined, undefined, 0, 1.7);
        return;
      case 'taken':
        if (this.gate(id, 140)) this.tone(420, 0.07, 1.1, 'sine', undefined, undefined, 0, 2.2);
        return;
      case 'fall':
        this.hiss(0.5, 0.8, 160, 0.6);
        return;
      case 'alarm':
        for (let i = 0; i < 2; i++) this.tone(620, 0.1, 0.18, 'square', this.ctx.currentTime + i * 0.24, undefined, 0, 0.8);
        return;
      case 'level':
        [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.1, 0.35, 'triangle', this.ctx!.currentTime + i * 0.1));
        return;
      case 'page':
        this.hiss(0.16, 0.25, 1800, 0.8);
        return;
      case 'goal':
        [659, 880].forEach((f, i) => this.tone(f, 0.08, 0.3, 'sine', this.ctx!.currentTime + i * 0.13));
        return;
      case 'win':
        [392, 494, 587, 784, 988].forEach((f, i) => this.tone(f, 0.12, 0.7, 'triangle', this.ctx!.currentTime + i * 0.16));
        return;
      case 'lose':
        [392, 349, 311, 233].forEach((f, i) => this.tone(f, 0.12, 0.8, 'triangle', this.ctx!.currentTime + i * 0.26));
        return;
      case 'pick':
        [988, 1318].forEach((f, i) => this.tone(f, 0.07, 0.2, 'sine', this.ctx!.currentTime + i * 0.07));
        return;
      case 'bow':
        [293, 440, 392, 523, 440].forEach((f, i) => this.tone(f, 0.08, 0.6, 'sawtooth', this.ctx!.currentTime + i * 0.4, undefined, 8));
    }
  }

  babble(pitch: number, len: number): void {
    const c = this.ctx;
    if (!c || !this.gate('babble', 160)) return;
    const n = Math.max(2, Math.min(9, Math.round(len / 5)));
    for (let i = 0; i < n; i++) {
      const f = pitch * (0.85 + Math.random() * 0.35);
      const t = c.currentTime + i * 0.085;
      this.tone(f, 0.07, 0.075, 'square', t, undefined, 0, 0.9);
      this.tone(f * 2.4, 0.03, 0.06, 'sine', t);
    }
  }
}
