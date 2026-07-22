export function createParticlePool(capacity) {
  return {
    count: 0,
    items: Array.from({length: capacity}, () => ({x: 0, y: 0, vx: 0, vy: 0, life: 0, color: ''}))
  };
}

export function addParticle(pool, x, y, vx, vy, color) {
  if (pool.count >= pool.items.length) return false;
  const particle = pool.items[pool.count++];
  particle.x = x;
  particle.y = y;
  particle.vx = vx;
  particle.vy = vy;
  particle.life = 1;
  particle.color = color;
  return true;
}

export function advanceParticles(pool) {
  let active = 0;
  for (let index = 0; index < pool.count; index++) {
    const particle = pool.items[index];
    if (particle.life <= .05) continue;
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vy += .05;
    particle.life -= .06;
    if (active !== index) {
      pool.items[index] = pool.items[active];
      pool.items[active] = particle;
    }
    active++;
  }
  pool.count = active;
}

export function clearParticles(pool) {
  pool.count = 0;
}
