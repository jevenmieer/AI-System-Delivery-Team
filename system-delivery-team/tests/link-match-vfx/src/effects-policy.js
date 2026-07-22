export const EFFECT_LIMITS = Object.freeze({particlesPerTile: 12, maxParticles: 96, pathMs: 260, reducedPathMs: 80, hintMs: 1200, rejectMs: 180});

export function effectPolicy(reducedMotion) {
  return Object.freeze({
    particlesPerTile: reducedMotion ? 0 : EFFECT_LIMITS.particlesPerTile,
    maxParticles: EFFECT_LIMITS.maxParticles,
    pathMs: reducedMotion ? EFFECT_LIMITS.reducedPathMs : EFFECT_LIMITS.pathMs,
    hintMs: EFFECT_LIMITS.hintMs,
    rejectMs: EFFECT_LIMITS.rejectMs
  });
}

export function safeConsumeEffects(events, snapshot, consumer, onError = () => {}) {
  for (const event of events) {
    try { consumer(event, snapshot); }
    catch (error) { onError(error, event); }
  }
}
