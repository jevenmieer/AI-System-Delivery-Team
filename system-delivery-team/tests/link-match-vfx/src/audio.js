const MAX_VOICES = 8;

const soundPlan = (eventType, payload = {}) => {
  const comboLift = Math.min(Math.max((payload.combo || 1) - 1, 0), 5) * 34;
  const plans = {
    TileSelected: [{frequency: 520, duration: .07, gain: .025}],
    PairRemoved: [
      {frequency: 610 + comboLift, duration: .08, gain: .035},
      {frequency: 760 + comboLift, delay: .055, duration: .12, gain: .032}
    ],
    PairRejected: [{frequency: 170, duration: .11, gain: .038, type: 'triangle'}],
    HintIssued: [{frequency: 720, duration: .13, gain: .03, type: 'sine'}],
    BoardReshuffled: [{frequency: 320, endFrequency: 650, duration: .18, gain: .028, type: 'triangle'}],
    Warning30: [{frequency: 440, duration: .16, gain: .034, type: 'triangle'}],
    Warning10: [
      {frequency: 360, duration: .11, gain: .036, type: 'triangle'},
      {frequency: 280, delay: .13, duration: .13, gain: .036, type: 'triangle'}
    ],
    GamePaused: [{frequency: 430, endFrequency: 250, duration: .16, gain: .026, type: 'sine'}],
    GameResumed: [{frequency: 300, endFrequency: 520, duration: .15, gain: .026, type: 'sine'}],
    GameWon: [
      {frequency: 520, duration: .14, gain: .032},
      {frequency: 660, delay: .09, duration: .17, gain: .03},
      {frequency: 840, delay: .19, duration: .24, gain: .028}
    ],
    GameLost: [
      {frequency: 330, duration: .16, gain: .026, type: 'triangle'},
      {frequency: 220, delay: .11, duration: .23, gain: .024, type: 'triangle'}
    ]
  };
  return plans[eventType] || null;
};

export function createAudioController({AudioContextCtor = globalThis.AudioContext || globalThis.webkitAudioContext} = {}) {
  let enabled = true;
  let volume = 1;
  let context = null;
  let masterGain = null;
  let failed = false;
  const voices = new Set();

  function applyMasterGain() {
    if (!masterGain || !context) return;
    masterGain.gain.setValueAtTime(enabled ? volume : 0, context.currentTime);
  }

  function ensureContext() {
    if (!enabled || !AudioContextCtor) return null;
    try {
      if (!context) context = new AudioContextCtor();
      if (!masterGain) {
        masterGain = context.createGain();
        masterGain.connect(context.destination);
        applyMasterGain();
      }
      if (context.state === 'suspended' && typeof context.resume === 'function') {
        const resumed = context.resume();
        resumed?.catch?.(() => { failed = true; });
      }
      return context;
    } catch {
      failed = true;
      return null;
    }
  }

  function playTone(ctx, tone) {
    if (voices.size >= MAX_VOICES) return false;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + (tone.delay || 0);
    const end = start + tone.duration;
    oscillator.type = tone.type || 'sine';
    oscillator.frequency.setValueAtTime(tone.frequency, start);
    if (tone.endFrequency) oscillator.frequency.linearRampToValueAtTime(tone.endFrequency, end);
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.linearRampToValueAtTime(tone.gain, start + .012);
    gain.gain.exponentialRampToValueAtTime(.0001, end);
    oscillator.connect(gain);
    gain.connect(masterGain);
    const voice = {oscillator, gain};
    voices.add(voice);
    oscillator.onended = () => {
      voices.delete(voice);
      oscillator.disconnect();
      gain.disconnect();
    };
    try {
      oscillator.start(start);
      oscillator.stop(end);
    } catch (error) {
      voices.delete(voice);
      try { oscillator.stop(ctx.currentTime); } catch {}
      try { oscillator.disconnect(); } catch {}
      try { gain.disconnect(); } catch {}
      throw error;
    }
    return true;
  }

  function play(eventType, payload = {}) {
    if (!enabled) return false;
    const plan = soundPlan(eventType, payload);
    if (!plan) return false;
    const ctx = ensureContext();
    if (!ctx) return false;
    try {
      let played = false;
      for (const tone of plan) played = playTone(ctx, tone) || played;
      return played;
    } catch {
      failed = true;
      return false;
    }
  }

  function setEnabled(next) {
    enabled = Boolean(next);
    try { applyMasterGain(); } catch { failed = true; }
    return enabled;
  }

  function setVolume(next) {
    const numeric = Number(next);
    if (Number.isFinite(numeric)) volume = Math.min(1, Math.max(0, numeric));
    try { applyMasterGain(); } catch { failed = true; }
    return volume;
  }

  function getState() {
    return {enabled, volume, initialized: context !== null, failed, activeVoices: voices.size};
  }

  return {get enabled() { return enabled; }, get volume() { return volume; }, setEnabled, setVolume, play, getState};
}

export function timerAudioEvents(snapshot, issued) {
  if (snapshot.phase !== 'active') return [];
  const events = [];
  if (snapshot.remainingMs <= 30000 && !issued.has(30)) { issued.add(30); events.push('Warning30'); }
  if (snapshot.remainingMs <= 10000 && !issued.has(10)) { issued.add(10); events.push('Warning10'); }
  return events;
}

export const audioLimits = {maxVoices: MAX_VOICES, maxDurationMs: 430};
