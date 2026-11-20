// Sound effects for scenes: a few short, soft sounds that go with what the picture does (a whoosh on a move,
// a swell as a storm grows, a breath of wind as air rushes in). They're quiet beside the voice (each file's
// loudest 50 ms sits 15 dB under the narrators' voice peaks, as the second study measured) and rounded:
// nothing sharp, nothing 8-bit (ruled 2026-11-16).
//
// They're recordings the designer picked by ear from the sound library (2026-11-19: CC0, sources in
// sounds/library/SOURCES.md), copied into sounds/ by tools/scene-sounds.py: levelled, and the whooshes
// softened and made in three lengths. Each is a small AAC file kept on the phone with the app.
//
// They follow the rules the voice does (docs/DECISIONS.md, the phone test), because they play the same way:
// as plain <audio>, which sounds with the silent switch on and never claims the phone's sound, so it can't
// stop the person's music. Every play gets a new player. An iPhone starts sound only from a tap, so a scene
// primes a player for every effect still to come in the tap that starts or resumes it (prime), and plays
// those later. They have their own switch in Profile, Animation sounds, on unless turned off (ruled
// 2026-11-19; Effects is the press sounds only, and stays off), and a sound that won't play is simply not
// heard: nothing waits for one.
import { getPrefs, picker } from './feel.js';

export const SOUNDS = {
  whoosh: 'A soft rush of air, rising and falling: a push or a zoom to another picture, a camera move. Made longer for a longer move.',
  cut: 'A short soft puff: a cut.',
  swell: 'A warm rising swell: something growing, a storm strengthening.',
  pop: 'A small round pop: a point or a name arriving.',
  chime: 'A few soft bell notes: a term worth remembering.',
  wind: 'A gust of wind that builds and dies away: air rushing in, winds blowing.',
  'wind-eerie': 'A colder, lonelier wind (a gust, a howl): for an uneasy moment.',
  fizz: 'A fizz with small crackles: water evaporating.',
  rumble: 'A far-off rumble of thunder: a storm cloud.',
};
export const SOUND_NAMES = Object.keys(SOUNDS);

// Each kind of sound: the recordings that can play it, and how it lines up with the picture (the second
// study's measures, docs/research/kurzgesagt-study-2.md, 2.5):
//   align 'peak'   its loudest moment lands `lead` seconds before the picture's keyframe: a tick 40 ms ahead,
//                  a whoosh (lead 0) peaking with the move's fastest moment
//   align 'start'  it starts `lead` seconds before the keyframe and swells in: a process starting (rising
//                  air, wind, a storm growing) begins about 350 ms before the picture
// Each recording is a file in sounds/ with its own measures (tools/scene-sounds.py prints them): `peak`, when
// its loudest moment is (seconds in), and `len`, its body (how long it's within 10 dB of that). A kind plays
// one of its recordings at random, never the one it played last. A kind that `fit`s a move (the whoosh) has
// each recording in longer takes (`long`, stretched without changing pitch), and plays the take whose body is
// closest to how long the move takes, when the move is longer than the recording; and its keyframe is the
// move's middle (its fastest moment) unless the call says when its picture lands (`beat`).
// A scene asks for a kind by name on an action; the picture's keyframe is the action's moment plus its call's
// `beat` (in its part's description: a sign's board pops half a second after the call, a lens's circle
// arrives at 0.97 s). To change what plays a kind, change its files here (tools/scene-sounds.py makes them).
export const KINDS = {
  whoosh: { align: 'peak', lead: 0, fit: true, files: [
    { file: 'whoosh-1-soft-rush', peak: 0.677, len: 0.677, long: [{ file: 'whoosh-1-soft-rush-long', peak: 0.798, len: 1.07 }, { file: 'whoosh-1-soft-rush-longer', peak: 1.056, len: 1.336 }] },
    { file: 'whoosh-6-deep-fade', peak: 0.221, len: 0.496, long: [{ file: 'whoosh-6-deep-fade-long', peak: 0.316, len: 0.727 }, { file: 'whoosh-6-deep-fade-longer', peak: 0.43, len: 0.959 }] },
    { file: 'whoosh-7-long-low', peak: 0.838, len: 0.555, long: [{ file: 'whoosh-7-long-low-long', peak: 1.244, len: 0.824 }, { file: 'whoosh-7-long-low-longer', peak: 1.663, len: 1.079 }] },
    { file: 'whoosh-8-light-slow', peak: 0.721, len: 0.442, long: [{ file: 'whoosh-8-light-slow-long', peak: 1.072, len: 0.643 }, { file: 'whoosh-8-light-slow-longer', peak: 1.423, len: 0.852 }] },
  ] },
  cut: { align: 'peak', lead: 0.04, files: [
    { file: 'cut-1-low-puff', peak: 0.094, len: 0.109 },
    { file: 'cut-2-tiny-swish', peak: 0.051, len: 0.06 },
  ] },
  swell: { align: 'start', lead: 0.35, files: [
    { file: 'swell-1-cinematic', peak: 1.836, len: 1.46 },
  ] },
  pop: { align: 'peak', lead: 0.04, files: [
    { file: 'pop-1-round-drip', peak: 0.028, len: 0.075 },
    { file: 'pop-3-cartoon-clean', peak: 0.015, len: 0.035 },
    { file: 'pop-4-small-pop', peak: 0.022, len: 0.048 },
  ] },
  chime: { align: 'peak', lead: 0.04, files: [
    { file: 'chime-1-two-notes', peak: 0.078, len: 0.154 },
    { file: 'chime-7-glockenspiel', peak: 0.031, len: 0.433 },
  ] },
  wind: { align: 'start', lead: 0.35, files: [
    { file: 'wind-1-swelling-gust', peak: 1.913, len: 2.354 },
    { file: 'wind-2-gust', peak: 1.532, len: 1.756 },
    { file: 'wind-4-low-wind', peak: 0.732, len: 1.069 },
  ] },
  'wind-eerie': { align: 'start', lead: 0.35, files: [
    { file: 'wind-2-gust', peak: 1.532, len: 1.756 },
    { file: 'wind-5-howling', peak: 1.997, len: 2.407 },
  ] },
  fizz: { align: 'start', lead: 0.2, files: [
    { file: 'fizz-4-fizz-crackle', peak: 1.696, len: 2.054 },
  ] },
  rumble: { align: 'start', lead: 0.3, files: [
    { file: 'rumble-1-rolling', peak: 0.527, len: 2.655 },
    { file: 'rumble-2-steady', peak: 0.747, len: 2.383 },
    { file: 'rumble-3-distant', peak: 0.186, len: 1.179 },
    { file: 'rumble-4-rolling-far', peak: 1.94, len: 2.663 },
    { file: 'rumble-5-soft-thunder', peak: 2.083, len: 2.478 },
    { file: 'rumble-7-underwater', peak: 0.788, len: 2.108 },
    { file: 'rumble-8-storm', peak: 0.304, len: 1.75 },
    { file: 'rumble-9-clap-roll', peak: 0.174, len: 0.606 },
  ] },
};
// Every file a kind can play, takes and all, once each: what the phone keeps (sw.js) and the tests check.
export const SOUND_FILES = [...new Set(Object.values(KINDS).flatMap(K => K.files.flatMap(f => [f.file, ...(f.long || []).map(l => l.file)])))];

// One of a kind's recordings at random, never the one it played last.
const pickOne = picker();
export const chooseRecording = (name, random = Math.random) => (KINDS[name] ? pickOne(name, KINDS[name].files, random) : null);

// Which take of a recording plays for a move `seconds` long: as recorded, unless the move is longer than its
// body, then the take whose body is closest to the move's length. `room`: how long before its keyframe it may
// start; a take that would have to start earlier is passed over while another fits.
export function takeFor(name, rec, seconds = 0, room = Infinity) {
  const K = KINDS[name];
  if (!K || !rec) return null;
  let take = rec;
  if (K.fit && rec.long && seconds > rec.len) {
    const lead = t => (K.align === 'peak' ? t.peak : 0) + K.lead;
    const all = [rec, ...rec.long], fits = all.filter(t => lead(t) <= room);
    const from = fits.length ? fits : [all.reduce((a, b) => (lead(b) < lead(a) ? b : a))];
    take = from.reduce((a, b) => (Math.abs(Math.log(b.len / seconds)) < Math.abs(Math.log(a.len / seconds)) ? b : a));
  }
  return { name, file: take.file, peak: take.peak, len: take.len };
}
export const pickSound = (name, seconds = 0, random = Math.random, room = Infinity) => takeFor(name, chooseRecording(name, random), seconds, room);

// When a sound should start, for a keyframe at `key` seconds: `sound` is a kind's name (its first recording)
// or a take (from pickSound or takeFor).
export function soundStart(sound, key) {
  const take = typeof sound === 'string' ? takeFor(sound, KINDS[sound] && KINDS[sound].files[0]) : sound;
  const K = take && KINDS[take.name];
  return K ? key - (K.align === 'peak' ? take.peak : 0) - K.lead : key;
}
const BASE = new URL('../sounds/', import.meta.url);
// A file's address: a file's name, or a kind's (its first recording).
export const soundUrl = name => new URL(`${KINDS[name] ? KINDS[name].files[0].file : name}.m4a`, BASE).href;

export class Effects {
  // on(): whether they may sound (Animation sounds in Profile, unless told otherwise).
  constructor({ on = () => getPrefs().animSounds !== false } = {}) {
    this.on = on;
    this.primed = new Map();   // file -> players made ready in a tap, oldest first
    this.playing = new Set();
    this.heard = [];           // every effect asked for, for the tests: { name, file, from, at, played }
  }

  // Inside a tap: a player for each sound named (a take, or a kind's name for one of its recordings; they may
  // repeat), started and stopped at once, so each can start later without a tap of its own.
  prime(sounds) {
    if (!this.on()) return;
    for (const list of this.primed.values()) for (const el of list) drop(el);
    this.primed.clear();
    for (const s of sounds) {
      const take = typeof s === 'string' ? pickSound(s) : s && KINDS[s.name] ? s : null;
      if (!take) continue;
      const f = take.file, el = make(f);
      try { const p = el.play(); if (p && p.catch) p.catch(() => {}); el.pause(); el.currentTime = 0; } catch { /* it will try again when played */ }
      if (!this.primed.has(f)) this.primed.set(f, []);
      this.primed.get(f).push(el);
    }
  }

  // Plays one, on a primed player if there is one, else a new one (which a phone may refuse: then it's not
  // heard). file: which of the kind's files (one at random unless told); from: seconds into it, for a sound
  // that is starting late (its moment has passed), so its loudest moment still lands where it should.
  play(name, file = null, from = 0) {
    const want = !!SOUNDS[name] && this.on();
    const f = want ? file || (pickSound(name) || {}).file : file;
    this.heard.push({ name, file: f || null, from, at: performance.now(), played: want });
    if (!want) return false;
    const list = this.primed.get(f);
    const el = (list && list.shift()) || make(f);
    this.playing.add(el);
    const done = () => { this.playing.delete(el); drop(el); };
    el.addEventListener('ended', done, { once: true });
    el.addEventListener('error', done, { once: true });
    try {
      el.currentTime = Math.max(0, from);
      const p = el.play();
      if (p && p.catch) p.catch(done);
    } catch { done(); return false; }
    return true;
  }

  // Pausing a scene silences what's sounding; nothing picks up again on resume (they're short).
  stop() {
    for (const el of this.playing) drop(el);
    this.playing.clear();
  }

  remove() {
    this.stop();
    for (const list of this.primed.values()) for (const el of list) drop(el);
    this.primed.clear();
  }
}

function make(file) {
  const el = document.createElement('audio');
  el.preload = 'auto';
  el.src = soundUrl(file);
  return el;
}
function drop(el) {
  try { el.pause(); el.removeAttribute('src'); el.load(); } catch { /* never started */ }
}
