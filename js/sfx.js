// Dźwięki UI. Domyślnie syntezowane przez Web Audio API (zero plików).
// Żeby użyć własnych nagrań: wpisz ścieżki w SFX_FILES.
// Przeglądarki blokują audio do pierwszej interakcji (klik / klawisz),
// więc sam hover zagra dopiero po pierwszym kliknięciu na stronie.

export const SFX_FILES = {
  click: null, // np. 'assets/sfx/click.mp3'
  purr: null,  // np. 'assets/sfx/purr.mp3' (zapętlone)
};

let ctx = null;
const audioEls = {};

function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  return ctx;
}

export function initAudioUnlock() {
  const unlock = () => {
    getCtx().resume();
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
}

const ready = () => ctx && ctx.state === 'running';

function fileAudio(name, loop = false) {
  if (!SFX_FILES[name]) return null;
  if (!audioEls[name]) {
    audioEls[name] = new Audio(SFX_FILES[name]);
    audioEls[name].loop = loop;
  }
  return audioEls[name];
}

export function playClick() {
  const file = fileAudio('click');
  if (file) {
    const a = file.cloneNode();
    a.volume = 0.6;
    a.play().catch(() => {});
    return;
  }
  if (!ready()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(1800, t);
  osc.frequency.exponentialRampToValueAtTime(500, t + 0.03);
  gain.gain.setValueAtTime(0.06, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.06);
}

let purr = null;

export function startPurr() {
  const file = fileAudio('purr', true);
  if (file) { file.currentTime = 0; file.play().catch(() => {}); return; }
  if (!ready() || purr) return;

  const t = ctx.currentTime;
  // brązowy szum
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = last * 3.5;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 320;

  // modulacja amplitudy ~26 Hz = "mruczenie"
  const am = ctx.createGain();
  am.gain.value = 0.5;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 26;
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.value = 0.5;
  lfo.connect(lfoDepth).connect(am.gain);

  const out = ctx.createGain();
  out.gain.setValueAtTime(0, t);
  out.gain.linearRampToValueAtTime(0.7, t + 0.3);

  src.connect(lp).connect(am).connect(out).connect(ctx.destination);
  src.start(t);
  lfo.start(t);
  purr = { src, lfo, out };
}

export function stopPurr() {
  const file = audioEls.purr;
  if (file) { file.pause(); return; }
  if (!purr) return;
  const t = ctx.currentTime;
  const { src, lfo, out } = purr;
  out.gain.cancelScheduledValues(t);
  out.gain.setValueAtTime(out.gain.value, t);
  out.gain.linearRampToValueAtTime(0, t + 0.4);
  src.stop(t + 0.45);
  lfo.stop(t + 0.45);
  purr = null;
}
