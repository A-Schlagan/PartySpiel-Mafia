// Ton ueber WebAudio: nach dem ersten Tippen laeuft er auf allen Handys, auch ohne weitere Geste
let ctx;
const buffers = {};
const channels = {};
const played = {};

const SERVER_KEYS = {
  night_start_sound: 'night_start', mafia_wake: 'mafia_wake', mafia_sleep_sound: 'mafia_sleep',
  doctor_wake: 'doctor_wake', doctor_sleep_sound: 'doctor_sleep', detective_wake: 'detective_wake',
  detective_sleep_sound: 'detective_sleep', lady_wake: 'lady_wake', lady_wake_sound: 'lady_wake',
  lady_sleep_sound: 'lady_sleep', morning: 'morning'
};

const context = () => (ctx ||= new (window.AudioContext || window.webkitAudioContext)());
const load = (path) => (buffers[path] ||= fetch(`/sounds/${path}.mp3`)
  .then((r) => r.arrayBuffer())
  .then((data) => new Promise((ok, bad) => context().decodeAudioData(data, ok, bad)))
  .catch((e) => { delete buffers[path]; throw e; }));

export const prime = (path) => { load(path).catch(() => {}); };

export function unlock() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback'; // iOS: Stummschalter ignorieren
    const c = context();
    if (c.state !== 'running') {
      c.resume();
      const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0);
    }
  } catch { /* kein Ton moeglich */ }
}
['pointerdown', 'touchend', 'keydown'].forEach((e) => window.addEventListener(e, unlock, true));

export function stop(channel) {
  const c = channels[channel];
  if (c) { c.id++; try { c.source?.stop(); } catch { /* schon zu Ende */ } }
}

export function play(path, channel = 'fx', offset = 0) {
  stop(channel);
  const c = (channels[channel] ||= { id: 0 });
  const id = c.id;
  const asked = performance.now();
  played[path] = asked;
  load(path).then((buffer) => {
    if (c.id !== id || context().state !== 'running') return;
    const late = (performance.now() - asked) / 1000;
    c.source = context().createBufferSource();
    c.source.buffer = buffer;
    c.source.connect(context().destination);
    c.source.start(0, Math.min(offset + (channel === 'film' ? late : 0), buffer.duration));
  }).catch((e) => console.log('Ton nicht geladen:', path, e));
}

export const recent = (path, ms) => performance.now() - (played[path] ?? -1e9) < ms;

export function playServerSound(key, lang) {
  if (key === 'gunshoot') return play('fx/shots');
  const name = SERVER_KEYS[key];
  if (name) play(`${lang?.startsWith('ru') ? 'ru' : 'de'}/${name}`, 'voice');
}

export function preload(lang) {
  const l = lang?.startsWith('ru') ? 'ru' : 'de';
  [...new Set(Object.values(SERVER_KEYS))].forEach((n) => load(`${l}/${n}`).catch(() => {}));
  ['shots', 'glass', 'reveal', 'stamp', 'flight'].forEach((n) => load(`fx/${n}`).catch(() => {}));
}
