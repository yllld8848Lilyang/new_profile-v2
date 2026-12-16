// All sounds are filtered noise. No samples, pitches, or network requests.
export function createSound() {
  let context, master, outdoors, airFilter, foley, noise;
  let enabled = false;
  let active = false;
  let indoors = 0;
  let leftFoot = false;
  let lastStep = -1;
  let lastTick = -1;
  let sleepTimer;
  const playing = new Set();
  const random = (a, b) => a + Math.random() * (b - a);

  function level(output, value) {
    const node = context.createGain();
    node.gain.value = value;
    node.connect(output);
    return node;
  }

  function filter(output, type, frequency, q) {
    const node = context.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    node.connect(output);
    return node;
  }

  function stereo(output, pan) {
    if (!context.createStereoPanner) return output;
    const node = context.createStereoPanner();
    node.pan.value = pan;
    node.connect(output);
    return node;
  }

  // A smooth, irregular envelope with matching start/end values. The short
  // attack and long tail of a wave differ from a passing gust in the willow.
  function swells(seconds, count, wave) {
    const envelope = new Float32Array(Math.ceil(seconds * 80) + 1);
    const n = envelope.length - 1;
    for (let i = 0; i < count; i++) {
      const start = Math.floor(n * (i + random(0, .48)) / count);
      const length = Math.ceil((n / count) * random(.75, 1.65));
      const peak = random(.51, .94);
      const crest = wave ? random(.14, .35) : random(.36, .61);
      for (let j = 0; j < length; j++) {
        const t = j / length;
        const a = t < crest ? t / crest : (1 - t) / (1 - crest);
        envelope[(start + j) % n] += peak * a * a * (3 - 2 * a);
      }
    }
    envelope[n] = envelope[0];
    return t => {
      const x = t * n;
      const i = Math.floor(x);
      return envelope[i] + (envelope[i + 1] - envelope[i]) * (x - i);
    };
  }

  function wash(seconds, count, wave, pan, amount, low, high) {
    const env = swells(seconds, count, wave);
    const ripples = swells(seconds, count * 9, true);
    const frames = Math.round(seconds * context.sampleRate);
    const buffer = context.createBuffer(1, frames, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) {
      const t = i / frames;
      const pressure = (wave ? .055 : .34) + env(t) * (.72 + ripples(t) * .46);
      data[i] = random(-1, 1) * pressure;
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = level(stereo(airFilter, pan), amount);
    source.connect(filter(filter(gain, 'lowpass', high, .15), 'highpass', low, .12));
    source.start();
  }

  function initialize() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return false;
    context = new Context();
    master = level(context.destination, 0);
    outdoors = level(master, 1 - .78 * indoors);
    airFilter = filter(outdoors, 'lowpass', 5900 - 5150 * indoors, .1);
    foley = level(master, 1);
    // Unsynchronised layers of air, lapping water, and the fine edge of foam.
    wash(13.43, 5, false, .18, .14, 120, 680);
    wash(10.67, 6, true, -.63, .112, 210, 1190);
    wash(8.81, 8, true, -.23, .032, 1090, 3800);
    const rate = context.sampleRate;
    noise = context.createBuffer(1, Math.ceil(rate * 1.5), rate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = random(-1, 1);
    return true;
  }

  function room(t) {
    if (!Number.isFinite(t)) return;
    t = Math.min(1, Math.max(0, t));
    if (t === indoors) return;
    indoors = t;
    if (!context || !active) return;
    outdoors.gain.setTargetAtTime(1 - .78 * t, context.currentTime, .095);
    airFilter.frequency.setTargetAtTime(5900 - 5150 * t, context.currentTime, .1);
  }

  function stopEffects() {
    for (const source of playing) {
      source.stop();
      source.disconnect();
    }
    playing.clear();
  }

  // A fresh offset and fresh filter are used for every contact. Each sound
  // releases its nodes once, including when muted halfway through the action.
  function contact(delay, duration, hz, q, amount, pan, attack = .002, finish = hz) {
    const when = context.currentTime + delay;
    const source = context.createBufferSource();
    source.buffer = noise;
    const gain = level(stereo(foley, pan), 0);
    const band = filter(gain, 'bandpass', hz, q);
    if (finish !== hz) {
      band.frequency.setValueAtTime(hz, when);
      band.frequency.exponentialRampToValueAtTime(finish, when + duration);
    }
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(amount, when + attack);
    gain.gain.exponentialRampToValueAtTime(.00005, when + duration);
    source.connect(band);
    source.onended = () => {
      playing.delete(source);
      source.disconnect();
      band.disconnect();
      gain.disconnect();
    };
    playing.add(source);
    source.start(when, random(0, .62), duration);
  }

  function play(name) {
    if (!active || context.state !== 'running') return;
    const now = context.currentTime;
    const detune = random(.91, 1.08);
    switch (name) {
      case 'step': {
        if (now - lastStep < .12) return;
        lastStep = now;
        leftFoot = !leftFoot;
        const pan = leftFoot ? -.15 : .15;
        contact(0, .147, 148 * detune, .78, .44, pan, .008, 92);
        contact(.023, .14, 610 * detune, .63, .083, pan, .013, 380);
        contact(.045, .157, 2640 * detune, .8, .036 * (1 - .74 * indoors), pan, .024, 1350);
        break;
      }
      case 'tick':
        if (now - lastTick < .026) return;
        lastTick = now;
        contact(0, .032, 2510 * detune, 1.53, .188, -.08, .0007);
        contact(.007, .049, 670 * detune, 1.1, .183, -.08, .001);
        break;
      case 'drop':
        // The plastic shell strikes the tray, bounces, then settles.
        for (const [delay, strength] of [[0,1], [.092,.52], [.148,.28], [.184,.12]]) {
          contact(delay, .09, 408 * detune, 1.64, .53 * strength, -.13, .001, 311);
          contact(delay, .057, 1880 * detune, 1.26, .24 * strength, -.13, .001);
        }
        break;
      case 'pop':
        contact(0, .032, 3200 * detune, .93, .11, 0, .001);
        contact(.004, .128, 510 * detune, 1.91, .48, 0, .004, 140);
        contact(.01, .164, 1500, .53, .096, 0, .018, 620);
        break;
      case 'door':
        contact(0, .074, 1280 * detune, 1.74, .222, .23, .001);
        contact(.036, .117, 236, 1.2, .35, .16, .004);
        contact(.067, .61, 318 * detune, 1.85, .172, .18, .16, 191);
        contact(.105, .548, 910 * detune, 2.43, .065, .11, .144, 520);
        contact(.499, .197, 144 * detune, .87, .33, .06, .01);
        break;
    }
  }

  function sync() {
    if (!context) return;
    const next = enabled && !document.hidden && document.hasFocus();
    if (active === next) return;
    active = next;
    clearTimeout(sleepTimer);
    const now = context.currentTime;
    master.gain.cancelScheduledValues(now);
    if (active) {
      outdoors.gain.setTargetAtTime(1 - .78 * indoors, now, .025);
      airFilter.frequency.setTargetAtTime(5900 - 5150 * indoors, now, .025);
      master.gain.setTargetAtTime(.51, now, .05);
      context.resume().catch(() => {});
    } else {
      stopEffects();
      master.gain.setTargetAtTime(0, now, .004);
      sleepTimer = setTimeout(() => {
        if (!active) context.suspend().catch(() => {});
      }, 40);
    }
  }

  function toggle() {
    if (!context) {
      try {
        if (!initialize()) return false;
      } catch {
        if (context) context.close().catch(() => {});
        context = null;
        return false;
      }
      document.addEventListener('visibilitychange', sync);
      window.addEventListener('focus', sync);
      window.addEventListener('blur', sync);
      window.addEventListener('pageshow', sync);
    }
    enabled = !enabled;
    sync();
    return enabled;
  }
  return {toggle, play, room};
}
