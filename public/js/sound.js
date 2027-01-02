// Plays the Voices of the plants and the Nature Sounds. Tone.js is loaded by the page.

import { RECORDINGS, closeLoop, loudness } from "./nature.js";
import { clamp } from "./random.js";
import { pitch, voiceOf } from "./voice.js";

const QUIET = "sound-garden-quiet";
const MOST_NOTES = 14; // At the same time
const SHORTEST_GAP = 0.05; // Seconds between two notes
const LOOP_START = 0.1; // Seconds into the file

export class Sound {
  #notes = [];
  #loops = {};
  #once = {};
  #last = 0;
  #untilMix = 0;
  #untilOwl = 30;
  #started = false;

  constructor(button) {
    this.button = button;
    this.on = this.#remembered();
    button.addEventListener("click", () => this.turn(!this.on));
    this.#showButton();
    // Browsers only allow sound after the visitor has touched the page or pressed a key. A phone can refuse
    // a swipe and accept the next tap, and it stops the sound for a call, so every touch tries again.
    for (const name of ["pointerup", "touchend", "keydown", "click"]) addEventListener(name, () => this.#wake(), true);
    document.addEventListener("visibilitychange", () => this.#pauseOrGo());
  }

  #remembered() {
    try {
      return localStorage.getItem(QUIET) !== "yes";
    } catch {
      return true;
    }
  }

  turn(on) {
    this.on = on;
    try {
      localStorage.setItem(QUIET, on ? "no" : "yes");
    } catch {}
    this.#showButton();
    if (on) this.#start();
    this.#pauseOrGo();
  }

  #showButton() {
    this.button.setAttribute("aria-pressed", this.on);
  }

  #wake() {
    if (!this.on) return;
    this.#start();
    if (this.#started && Tone.getContext().rawContext.state !== "running") this.#pauseOrGo();
  }

  // A garden that nobody hears or sees uses no power
  #pauseOrGo() {
    if (!this.#started) return;
    const { rawContext } = Tone.getContext();
    // A phone may refuse; the next touch tries again
    (this.on && !document.hidden ? rawContext.resume() : rawContext.suspend()).catch(() => {});
  }

  #start() {
    if (this.#started || typeof Tone === "undefined") return;
    this.#started = true;
    // Without this, the silent switch of an iPhone also silences the garden
    if (navigator.audioSession) navigator.audioSession.type = "playback";
    Tone.start().catch(() => {});
    const out = new Tone.Limiter(-3).toDestination();
    const room = new Tone.Reverb({ decay: 3.6, preDelay: 0.03, wet: 0.34 }).connect(out);
    this.#notes = Array.from({ length: MOST_NOTES }, () => {
      const side = new Tone.Panner(0).connect(room);
      const synth = new Tone.FMSynth({ volume: -1, oscillator: { type: "sine" }, modulation: { type: "sine" } }).connect(side);
      return { synth, side, until: 0 };
    });
    for (const [name, { file, loop, level }] of Object.entries(RECORDINGS)) {
      const volume = new Tone.Gain(loop ? 0 : level).connect(out);
      const player = new Tone.Player({ url: `/assets/sounds/${file}`, onload: () => loop && this.#startLoop(player, loop), onerror: () => {} }).connect(volume);
      (loop ? this.#loops : this.#once)[name] = { player, volume, level };
    }
  }

  #startLoop(player, seconds) {
    const buffer = player.buffer.get();
    const rate = buffer.sampleRate;
    const start = Math.round(LOOP_START * rate);
    for (let i = 0; i < buffer.numberOfChannels; i++) closeLoop(buffer.getChannelData(i), start, start + Math.round(seconds * rate), rate);
    Object.assign(player, { loop: true, loopStart: LOOP_START, loopEnd: LOOP_START + seconds });
    player.start();
  }

  // One note of a plant. strength is 0 to 1, side is -1 for the left and 1 for the right.
  note(plant, strength, side, hour) {
    if (!this.#started || !this.on) return;
    const now = Tone.now();
    if (now - this.#last < SHORTEST_GAP) return;
    this.#last = now;
    // A free voice, or else the one that has faded the most
    const free = this.#notes.reduce((best, note) => (note.until < best.until ? note : best));
    const { colour, ring, rise, fall, loud } = voiceOf(plant.species);
    free.synth.set({
      harmonicity: colour, modulationIndex: ring * (0.5 + 0.8 * strength),
      envelope: { attack: rise, decay: fall, sustain: 0, release: 0.4 },
      modulationEnvelope: { attack: rise, decay: fall * 0.35, sustain: 0, release: 0.3 },
    });
    free.side.pan.setValueAtTime(clamp(side, -1, 1) * 0.8, now);
    free.synth.triggerAttackRelease(pitch(plant, hour), fall, now, (0.25 + 0.75 * clamp(strength)) * loud);
    free.until = now + fall;
  }

  #playOnce(name, loud, wait = 0) {
    const { player, volume, level } = this.#once[name] ?? {};
    if (!player?.loaded) return;
    volume.gain.value = level * loud;
    player.playbackRate = 0.92 + Math.random() * 0.14;
    player.start(Tone.now() + wait);
  }

  // Called for every frame. brushed are the plants that sound now, and bees tells how near a bee is.
  move(seconds, { brushed, width, weather, light, hour, pouring, struck, bees }) {
    for (const { plant, strength } of brushed) this.note(plant, strength, (plant.x / width) * 2 - 1, hour);
    if (!this.#started || !this.on) return;

    // Light is faster than sound
    if (struck) {
      const claps = Object.keys(this.#once).filter((name) => name.startsWith("thunder"));
      this.#playOnce(claps[Math.floor(Math.random() * claps.length)], 0.6 + Math.random() * 0.4, 0.5 + Math.random() * 2);
    }
    if ((this.#untilMix -= seconds) > 0) return;
    this.#untilMix = 0.2;
    const levels = loudness({ air: weather.air, night: light.night, sunshine: light.sun.shine, hour, pouring, bees });
    for (const [name, { volume, level }] of Object.entries(this.#loops)) volume.gain.rampTo(levels[name] * level, name === "water" ? 0.12 : name === "bees" ? 0.3 : 0.8);
    if ((this.#untilOwl -= 0.2) <= 0) {
      if (levels.crickets > 0.5) this.#playOnce("owl", 0.5 + Math.random() * 0.5);
      this.#untilOwl = 40 + Math.random() * 80;
    }
  }
}
