// =============================================================
//  Audio de la invitación (Web Audio API, sin archivos)
//  · Música: marcha solemne original en Re mayor (cuerdas, piano,
//    campanas, bajo y timbal) con reverberación de salón.
//  · Efectos: sello, papel, ráfaga, confeti, fuegos artificiales, campanitas.
//  Si existe assets/audio/musica.mp3 se usa esa canción en lugar de la
//  marcha (los efectos siguen sonando).
// =============================================================

const SONG_URL = 'assets/audio/musica.mp3';
const MASTER = 0.9;
const BPM = 66;
const BEAT = 60 / BPM;

const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

// Acordes (MIDI): bajo + voces
const CH = {
  D: [38, 57, 62, 66], Bm: [35, 54, 59, 62], G: [31, 55, 59, 62], A: [33, 52, 57, 61],
  Fm: [30, 54, 57, 61], // F#m
};
const PROG = ['D', 'Bm', 'G', 'A', 'D', 'Fm', 'G', 'A', 'Bm', 'G', 'D', 'A', 'G', 'A', 'D', 'D'];

// Melodía original: [tiempo, nota MIDI, duración] por compás
const MEL = [
  [[0, 74, 2], [2, 78, 1], [3, 76, 1]],
  [[0, 74, 1.5], [1.5, 73, 0.5], [2, 71, 2]],
  [[0, 71, 1], [1, 74, 1], [2, 79, 2]],
  [[0, 78, 1.5], [1.5, 76, 0.5], [2, 76, 2]],
  [[0, 74, 2], [2, 78, 1], [3, 81, 1]],
  [[0, 81, 1.5], [1.5, 78, 0.5], [2, 73, 2]],
  [[0, 74, 1], [1, 76, 1], [2, 79, 1], [3, 78, 1]],
  [[0, 76, 3], [3, 73, 1]],
  [[0, 74, 1], [1, 78, 1], [2, 83, 2]],
  [[0, 83, 1.5], [1.5, 81, 0.5], [2, 79, 2]],
  [[0, 78, 1], [1, 79, 1], [2, 81, 2]],
  [[0, 79, 1.5], [1.5, 78, 0.5], [2, 76, 2]],
  [[0, 71, 1], [1, 74, 1], [2, 79, 1.5], [3.5, 78, 0.5]],
  [[0, 76, 1], [1, 78, 1], [2, 79, 1], [3, 76, 1]],
  [[0, 78, 2], [2, 74, 2]],
  [[0, 74, 4]],
];
const PENTA = [74, 76, 78, 81, 83, 86, 88, 90, 93, 95];

export class Music {
  constructor() {
    this.muted = false;
    this.started = false;
    this.ac = null;
    this.el = null;
  }

  // ---------- Control ----------
  async start() {
    if (this.started) return;
    this.started = true;
    this.#unlock();
    if (!this.ac) return;
    if (await this.#trySong()) return;
    this.#startMarch();
  }

  setMuted(m) {
    this.muted = m;
    if (this.el) this.el.muted = m;
    if (this.ac) { this.resume(); this.master.gain.setTargetAtTime(m ? 0 : MASTER, this.ac.currentTime, 0.12); }
    if (!m && !this.started) this.start();
  }

  /** Reanuda el audio si el navegador lo dejó en pausa (se llama en cada toque) */
  resume() {
    if (this.ac && this.ac.state === 'suspended' && !document.hidden) this.ac.resume();
  }

  /** Pausa/reanuda al ocultar la pestaña */
  setPaused(p) {
    if (!this.ac) return;
    if (p) { this.ac.suspend(); this.el?.pause(); }
    else { this.ac.resume(); if (this.el && this.started) this.el.play().catch(() => {}); }
  }

  /** Efecto de sonido por nombre */
  sfx(name, opt = {}) {
    if (!this.ac || this.muted) return;
    try {
      switch (name) {
        case 'seal': return this.#seal();
        case 'paper': return this.#paper();
        case 'whoosh': return this.#whoosh();
        case 'popper': return this.#popper();
        case 'chime': return this.#chime();
        case 'spark': return this.#spark(opt.power ?? 1, opt.far ?? 0);
        case 'click': return this.#click();
        default: return undefined;
      }
    } catch { /* sin audio */ }
  }

  // ---------- Infraestructura ----------
  #unlock() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ac = new AC();
      this.ac = ac;
      if (ac.state === 'suspended') ac.resume();

      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25;
      comp.connect(ac.destination);
      this.master = ac.createGain();
      this.master.gain.value = this.muted ? 0 : MASTER;
      this.master.connect(comp);

      // Reverberación de salón (impulso generado)
      this.verb = ac.createConvolver();
      this.verb.buffer = this.#impulse(3.2, 2.6);
      const verbOut = ac.createGain(); verbOut.gain.value = 0.55;
      this.verb.connect(verbOut); verbOut.connect(this.master);

      this.musicBus = ac.createGain(); this.musicBus.gain.value = 0;
      this.musicBus.connect(this.master);
      this.musicSend = ac.createGain(); this.musicSend.gain.value = 0.45;
      this.musicBus.connect(this.musicSend); this.musicSend.connect(this.verb);

      this.sfxBus = ac.createGain(); this.sfxBus.gain.value = 0.85;
      this.sfxBus.connect(this.master);
      this.sfxSend = ac.createGain(); this.sfxSend.gain.value = 0.35;
      this.sfxBus.connect(this.sfxSend); this.sfxSend.connect(this.verb);

      this.noiseBuf = this.#noise(2);
    } catch { this.ac = null; }
  }

  #impulse(sec, decay) {
    const ac = this.ac, len = Math.floor(ac.sampleRate * sec);
    const buf = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  #noise(sec) {
    const ac = this.ac, len = Math.floor(ac.sampleRate * sec);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  async #trySong() {
    try {
      const head = await fetch(SONG_URL, { method: 'HEAD' });
      if (!head.ok) return false;
      const el = new Audio(SONG_URL);
      el.loop = true; el.volume = 0.75; el.muted = this.muted;
      await el.play();
      this.el = el;
      return true;
    } catch { return false; }
  }

  // ---------- Instrumentos ----------
  #env(g, at, a, peak, d, sustainEnd) {
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + a);
    g.gain.exponentialRampToValueAtTime(0.0001, sustainEnd ?? at + a + d);
  }

  /** Piano/campana: fundamental + armónicos con caída natural */
  #bell(m, at, dur, vol, bus = this.musicBus) {
    const ac = this.ac, out = ac.createGain();
    this.#env(out, at, 0.008, vol, dur + 1.4);
    out.connect(bus);
    [[1, 1], [2, 0.32], [3, 0.12], [4.01, 0.05]].forEach(([mul, v]) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = hz(m) * mul;
      g.gain.value = v;
      o.connect(g); g.connect(out);
      o.start(at); o.stop(at + dur + 1.6);
    });
  }

  /** Cuerdas: sierras desafinadas con filtro y ataque lento */
  #strings(notes, at, dur, vol) {
    const ac = this.ac, out = ac.createGain();
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1300; lp.Q.value = 0.4;
    out.gain.setValueAtTime(0.0001, at);
    out.gain.exponentialRampToValueAtTime(vol, at + 0.9);
    out.gain.setValueAtTime(vol, at + dur - 0.2);
    out.gain.exponentialRampToValueAtTime(0.0001, at + dur + 1.1);
    lp.connect(out); out.connect(this.musicBus);
    for (const m of notes) {
      for (const det of [-7, 6]) {
        const o = ac.createOscillator();
        o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = det;
        o.connect(lp); o.start(at); o.stop(at + dur + 1.2);
      }
    }
  }

  #bass(m, at, dur, vol) {
    const ac = this.ac, g = ac.createGain();
    this.#env(g, at, 0.03, vol, dur);
    g.connect(this.musicBus);
    for (const [type, v] of [['sine', 1], ['triangle', 0.35]]) {
      const o = ac.createOscillator(), og = ac.createGain();
      o.type = type; o.frequency.value = hz(m); og.gain.value = v;
      o.connect(og); og.connect(g); o.start(at); o.stop(at + dur + 0.1);
    }
  }

  #timpani(at, vol = 0.5) {
    const ac = this.ac, o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(110, at);
    o.frequency.exponentialRampToValueAtTime(55, at + 0.5);
    this.#env(g, at, 0.005, vol, 1.3);
    o.connect(g); g.connect(this.musicBus);
    o.start(at); o.stop(at + 1.4);
    this.#noiseHit(at, 0.12, 'lowpass', 400, vol * 0.4, this.musicBus);
  }

  #noiseHit(at, dur, type, freq, vol, bus = this.sfxBus, freqEnd) {
    const ac = this.ac, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = this.noiseBuf;
    f.type = type; f.frequency.setValueAtTime(freq, at);
    if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, at + dur);
    this.#env(g, at, Math.min(0.01, dur / 4), vol, dur);
    s.connect(f); f.connect(g); g.connect(bus);
    s.start(at, Math.random()); s.stop(at + dur + 0.05);
  }

  // ---------- Marcha ----------
  #startMarch() {
    const ac = this.ac;
    this.musicBus.gain.setValueAtTime(0, ac.currentTime);
    this.musicBus.gain.linearRampToValueAtTime(1, ac.currentTime + 3);
    let bar = 0, t = ac.currentTime + 0.3;
    const schedule = () => {
      while (t < ac.currentTime + 1.5) {
        this.#bar(bar % PROG.length, t, Math.floor(bar / PROG.length));
        t += BEAT * 4; bar++;
      }
    };
    schedule();
    this.timer = setInterval(schedule, 250);
  }

  #bar(i, t, loop) {
    const ch = CH[PROG[i]];
    const intro = loop === 0 && i < 2;
    // Cuerdas
    this.#strings(ch.slice(1), t, BEAT * 4, 0.022);
    // Bajo: fundamental y quinta
    this.#bass(ch[0], t, BEAT * 2, 0.22);
    this.#bass(ch[0] + 7, t + BEAT * 2, BEAT * 2, 0.15);
    // Arpegio de piano en corcheas
    const arp = [ch[1] + 12, ch[2] + 12, ch[3] + 12, ch[2] + 12];
    for (let k = 0; k < 8; k++) this.#bell(arp[k % 4], t + k * BEAT / 2, 0.4, 0.035);
    // Melodía (entra después de la introducción)
    if (!intro) for (const [b, m, d] of MEL[i]) this.#bell(m, t + b * BEAT, d * BEAT, 0.11);
    // Timbal al inicio de cada frase
    if (i % 4 === 0) this.#timpani(t, i === 0 ? 0.55 : 0.35);
    if (i === 15) { this.#timpani(t + BEAT * 2, 0.3); this.#timpani(t + BEAT * 3, 0.4); }
  }

  // ---------- Efectos ----------
  #seal() {
    const t = this.ac.currentTime;
    this.#noiseHit(t, 0.05, 'highpass', 2500, 0.5);
    this.#noiseHit(t + 0.03, 0.08, 'bandpass', 1200, 0.35);
    const o = this.ac.createOscillator(), g = this.ac.createGain();
    o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.12);
    this.#env(g, t, 0.004, 0.35, 0.15);
    o.connect(g); g.connect(this.sfxBus); o.start(t); o.stop(t + 0.2);
    this.#bell(86, t + 0.05, 0.3, 0.05, this.sfxBus);
  }

  #paper() {
    const t = this.ac.currentTime;
    const ac = this.ac, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = this.noiseBuf;
    f.type = 'bandpass'; f.Q.value = 0.9;
    f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(2600, t + 1.0);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    s.connect(f); f.connect(g); g.connect(this.sfxBus);
    s.start(t); s.stop(t + 1.2);
  }

  #whoosh() {
    const t = this.ac.currentTime;
    this.#noiseHit(t, 1.2, 'bandpass', 300, 0.3, this.sfxBus, 3200);
    // Acorde de arpa ascendente
    [62, 66, 69, 74, 78, 81, 86].forEach((m, k) => this.#bell(m, t + 0.1 + k * 0.08, 0.6, 0.05, this.sfxBus));
  }

  #popper() {
    const t = this.ac.currentTime;
    for (const dt of [0, 0.12, 0.27]) {
      this.#noiseHit(t + dt, 0.09, 'lowpass', 3500, 0.55);
      const o = this.ac.createOscillator(), g = this.ac.createGain();
      o.frequency.setValueAtTime(160, t + dt); o.frequency.exponentialRampToValueAtTime(45, t + dt + 0.15);
      this.#env(g, t + dt, 0.003, 0.45, 0.2);
      o.connect(g); g.connect(this.sfxBus); o.start(t + dt); o.stop(t + dt + 0.25);
    }
    // Lluvia de campanitas
    for (let k = 0; k < 14; k++) {
      this.#bell(PENTA[(Math.random() * PENTA.length) | 0], t + 0.25 + Math.random() * 1.4, 0.4, 0.035, this.sfxBus);
    }
  }

  #chime() {
    const t = this.ac.currentTime;
    this.#bell(81, t, 0.5, 0.045, this.sfxBus);
    this.#bell(86, t + 0.12, 0.7, 0.04, this.sfxBus);
  }

  #spark(power, far) {
    const t = this.ac.currentTime, v = 0.25 * power * (1 - far * 0.6);
    // Estallido lejano + chisporroteo
    const o = this.ac.createOscillator(), g = this.ac.createGain(), lp = this.ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 600;
    o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(35, t + 0.4);
    this.#env(g, t, 0.005, v, 0.5);
    o.connect(lp); lp.connect(g); g.connect(this.sfxBus); o.start(t); o.stop(t + 0.6);
    this.#noiseHit(t, 0.12, 'lowpass', 2000, v * 0.8);
    for (let k = 0; k < 10; k++) {
      this.#noiseHit(t + 0.25 + Math.random() * 0.8, 0.02, 'highpass', 4000 + Math.random() * 3000, v * 0.35);
    }
  }

  #click() {
    this.#bell(93, this.ac.currentTime, 0.08, 0.02, this.sfxBus);
  }
}
