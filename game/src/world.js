// Harvest Moon Run — the rules and the state, with no drawing and no browser
// in it: the turkey, the farmer closing in behind, fences, hay bales, the oven,
// falling carving knives, corn to grab, stamina dashes, three zones and the
// 1,000 m escape. step() advances one fixed step and returns what happened as
// bit flags, so the caller can react without the world knowing about screens.
import {
  EVENT_CORN,
  EVENT_ESCAPED,
  EVENT_HIT,
  EVENT_NONE,
  EVENT_OVER,
  FARMER,
  FINISH_METRES,
  GROUND_Y,
  PALETTE,
  PLAYER,
  PX_PER_METRE,
  STAMINA,
  STEP,
  TURKEY,
  TURKEY_X,
  ZONES,
} from './config.js';
import { mulberry32, range } from './random.js';

// Re-export the event flags so callers only need this module.
export { EVENT_CORN, EVENT_ESCAPED, EVENT_HIT, EVENT_NONE, EVENT_OVER } from './config.js';

export const KIND_FENCE = 'fence';
export const KIND_HAY = 'hay';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_CORN = 'corn';

/** The zone the turkey is running through at this distance. */
export function zoneAt(distance) {
  for (let index = 0; index < ZONES.length; index += 1) {
    if (distance < ZONES[index].to) return index;
  }
  return ZONES.length - 1;
}

function boxOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const state = {
    seed,
    time: 0,
    distance: 0,
    scrollPx: 0,
    speed: PLAYER.baseSpeed,
    score: 0,
    cornCollected: 0,
    lives: PLAYER.lives,
    stamina: STAMINA.max,
    gap: FARMER.startGap,
    dashing: false,
    invulnerable: 0,
    shake: 0,
    result: null,
    zone: 0,
    obstacleTimer: 1.1,
    cornTimer: 0.6,
    knifeTimer: 2.2,
    ovenSpawned: false,
    turkey: { feetY: GROUND_Y, vy: 0, grounded: true, runPhase: 0 },
    obstacles: [],
    corns: [],
    knives: [],
    particles: [],
    fireflies: [],
  };
  for (let index = 0; index < 26; index += 1) {
    state.fireflies.push({
      x: rng() * 1280,
      y: 90 + rng() * 320,
      phase: rng() * Math.PI * 2,
      speed: 0.4 + rng() * 0.8,
    });
  }

  function reset() {
    state.time = 0;
    state.distance = 0;
    state.scrollPx = 0;
    state.speed = PLAYER.baseSpeed;
    state.score = 0;
    state.cornCollected = 0;
    state.lives = PLAYER.lives;
    state.stamina = STAMINA.max;
    state.gap = FARMER.startGap;
    state.dashing = false;
    state.invulnerable = 0;
    state.shake = 0;
    state.result = null;
    state.zone = 0;
    state.obstacleTimer = 1.1;
    state.cornTimer = 0.6;
    state.knifeTimer = 2.2;
    state.ovenSpawned = false;
    state.turkey.feetY = GROUND_Y;
    state.turkey.vy = 0;
    state.turkey.grounded = true;
    state.turkey.runPhase = 0;
    state.obstacles.length = 0;
    state.corns.length = 0;
    state.knives.length = 0;
    state.particles.length = 0;
  }

  function spawnObstacle() {
    const zone = state.zone;
    const roll = rng();
    let kind = KIND_FENCE;
    let width = 46;
    let height = 62;
    if (!state.ovenSpawned && state.distance > 300 && state.distance < 360) {
      kind = KIND_OVEN;
      width = 96;
      height = 104;
      state.ovenSpawned = true;
    } else if (zone === 2 && roll < 0.22) {
      kind = KIND_OVEN;
      width = 96;
      height = 104;
    } else if (roll < 0.45) {
      kind = KIND_HAY;
      width = 74;
      height = 56;
    }
    state.obstacles.push({ kind, x: 1360, width, height, passed: false });
  }

  function spawnCornArc() {
    const high = rng() < 0.45;
    const baseX = 1360;
    const baseY = high ? GROUND_Y - 150 : GROUND_Y - 34;
    for (let index = 0; index < 3; index += 1) {
      state.corns.push({ x: baseX + index * 44, y: baseY, taken: false });
    }
  }

  function spawnKnife() {
    state.knives.push({
      x: 520 + rng() * 680,
      y: -70,
      vy: 520 + state.distance * 0.35 + rng() * 120,
      stuck: 0,
    });
  }

  function burst(x, y, color, count) {
    for (let index = 0; index < count; index += 1) {
      state.particles.push({
        x,
        y,
        vx: range(rng, -140, 140),
        vy: range(rng, -220, -40),
        life: 0.7,
        color,
      });
    }
  }

  function stumble(events) {
    state.lives -= 1;
    state.gap -= FARMER.lungeOnHit;
    state.invulnerable = 1.4;
    state.shake = 0.35;
    burst(TURKEY_X + 30, state.turkey.feetY - 30, PALETTE.turkeyFeather, 14);
    return events | EVENT_HIT;
  }

  /**
   * One fixed step. `input` carries jumpPressed (edge) and dashHeld. With
   * `harmless` set (the title screen's living backdrop) the world scrolls and
   * things spawn, but nothing can hurt the turkey and nothing scores.
   */
  function step(dt, input, harmless) {
    let events = EVENT_NONE;
    if (state.result !== null) return EVENT_OVER;
    state.time += dt;
    const progress = Math.min(1, state.distance / FINISH_METRES);
    state.zone = zoneAt(state.distance);

    // The dash: extra speed and room from the farmer, paid for in stamina.
    const wantDash = input.dashHeld && state.stamina > 4 && state.turkey.grounded;
    state.dashing = wantDash;
    if (wantDash) {
      state.stamina = Math.max(0, state.stamina - STAMINA.drainPerSecond * dt);
      state.gap = Math.min(320, state.gap + FARMER.dashPushbackPerSecond * dt);
    } else {
      state.stamina = Math.min(STAMINA.max, state.stamina + STAMINA.regenPerSecond * dt);
    }
    state.speed = PLAYER.baseSpeed + progress * (PLAYER.topSpeed - PLAYER.baseSpeed)
      + (state.dashing ? TURKEY.dashSpeedBonus : 0);

    // The farmer never stops: he gains ground every second, faster late on.
    state.gap -= (FARMER.gainPerSecond + progress * 3) * dt;

    // Jump physics: a short hop clears a fence, a full one clears the oven.
    const turkey = state.turkey;
    if (input.jumpPressed && turkey.grounded) {
      turkey.vy = TURKEY.jumpVelocity;
      turkey.grounded = false;
    }
    if (!turkey.grounded) {
      turkey.vy += TURKEY.gravity * dt;
      turkey.feetY += turkey.vy * dt;
      if (turkey.feetY >= GROUND_Y) {
        turkey.feetY = GROUND_Y;
        turkey.vy = 0;
        turkey.grounded = true;
      }
    }
    turkey.runPhase += dt * (state.dashing ? 16 : 11);

    const scroll = state.speed * dt;
    state.scrollPx += scroll;
    state.distance += scroll / PX_PER_METRE;
    state.score = Math.floor(state.distance) * PLAYER.metreScore
      + state.cornCollected * PLAYER.cornScore;

    if (state.invulnerable > 0) state.invulnerable = Math.max(0, state.invulnerable - dt);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);

    // Spawning: obstacles get closer together as the run gets faster, knives
    // only fall once the cornfield opens, corn arcs keep the dash honest.
    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0) {
      spawnObstacle();
      state.obstacleTimer = range(rng, 0.85, 1.5) * (1 - progress * 0.25);
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnCornArc();
      state.cornTimer = range(rng, 1.1, 2.1);
    }
    if (state.zone >= 1) {
      if (state.knives.length === 0) state.knifeTimer = Math.min(state.knifeTimer, 0.4);
      state.knifeTimer -= dt;
      if (state.knifeTimer <= 0) {
        spawnKnife();
        state.knifeTimer = range(rng, 1.0, 1.9) * (1 - progress * 0.3);
      }
    }

    const turkeyTop = turkey.feetY - TURKEY.height;
    for (let index = state.obstacles.length - 1; index >= 0; index -= 1) {
      const obstacle = state.obstacles[index];
      obstacle.x -= scroll;
      if (obstacle.x + obstacle.width < -40) {
        state.obstacles.splice(index, 1);
        continue;
      }
      if (harmless || state.invulnerable > 0) continue;
      const top = GROUND_Y - obstacle.height;
      if (boxOverlap(TURKEY_X + 8, turkeyTop + 6, TURKEY.width - 16, TURKEY.height - 6,
        obstacle.x, top, obstacle.width, obstacle.height)
        && turkey.feetY > top - 6) {
        events = stumble(events);
        state.obstacles.splice(index, 1);
      }
    }

    for (let index = state.corns.length - 1; index >= 0; index -= 1) {
      const corn = state.corns[index];
      corn.x -= scroll;
      if (corn.x < -40) {
        state.corns.splice(index, 1);
        continue;
      }
      if (harmless) continue;
      if (boxOverlap(TURKEY_X, turkeyTop, TURKEY.width, TURKEY.height, corn.x - 14, corn.y - 14, 28, 28)) {
        corn.taken = true;
        state.cornCollected += 1;
        state.gap = Math.min(320, state.gap + FARMER.cornPushback);
        burst(corn.x, corn.y, '#f2c94c', 6);
        events |= EVENT_CORN;
        state.corns.splice(index, 1);
      }
    }

    for (let index = state.knives.length - 1; index >= 0; index -= 1) {
      const knife = state.knives[index];
      if (knife.stuck > 0) {
        knife.stuck -= dt;
        if (knife.stuck <= 0) state.knives.splice(index, 1);
        continue;
      }
      knife.y += knife.vy * dt;
      if (knife.y >= GROUND_Y - 58) {
        knife.y = GROUND_Y - 58;
        knife.stuck = 0.55;
        continue;
      }
      if (harmless || state.invulnerable > 0) continue;
      if (boxOverlap(TURKEY_X + 10, turkeyTop + 4, TURKEY.width - 20, TURKEY.height - 4,
        knife.x - 8, knife.y, 16, 58)) {
        events = stumble(events);
        state.knives.splice(index, 1);
      }
    }

    for (let index = state.particles.length - 1; index >= 0; index -= 1) {
      const particle = state.particles[index];
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 500 * dt;
      if (particle.life <= 0) state.particles.splice(index, 1);
    }
    for (const firefly of state.fireflies) {
      firefly.phase += dt * firefly.speed;
      firefly.x -= scroll * 0.08;
      if (firefly.x < -10) firefly.x = 1290;
    }

    if (!harmless) {
      if (state.distance >= FINISH_METRES) {
        state.result = 'escaped';
        return events | EVENT_ESCAPED | EVENT_OVER;
      }
      if (state.lives <= 0 || state.gap <= FARMER.catchGap) {
        state.result = 'caught';
        return events | EVENT_OVER;
      }
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
