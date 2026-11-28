// The screenshot scenes behind ?shot=cover|chase|title|escape|caught. Each one
// plays the real rules forward from a fresh world for a fixed distance, steered
// by a simple autopilot (jump the low hazards, duck the high knives, dash through
// the oven flames and when the farmer closes in, chase corn when it is safe), so
// the frame is what a real game looks like and the same seed always gives the
// same frame.
import { FIELD, PLAYER, STEP } from './config.js';
import {
  EVENT_OVER, EVENT_WIN, KIND_BALE, KIND_CORN, KIND_DOG, KIND_GOLDEN_CORN, KIND_KNIFE, KIND_OVEN, KIND_PITCHFORK, KIND_TRAP,
} from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const GROUND = FIELD.groundY;

/** The autopilot's input for one step: what a skilled player would press.
 *  Jumps are timed by time-to-contact, not distance: a jump stays airborne
 *  about 0.68 s, so jumping too early for a slow hazard lands the turkey
 *  right on top of it. With `opts.noGapDash`, the pilot never dashes to keep
 *  the farmer away: the gap shrinks, which is what a screenshot hunt wants
 *  when it is looking for a frame with the farmer right behind the turkey. */
export function autopilot(state, opts = {}) {
  const player = state.player;
  const px = player.x + player.width / 2;
  const scroll = PLAYER.runSpeed * (state.upgradeFlags.boots ? 1.25 : 1);
  let jump = false;
  let duck = false;
  let dash = false;

  // Dash when the farmer is closing in — early, not at the last metre — and
  // spend a full charge rather than waste a feather pickup on a full meter.
  if (!opts.noGapDash) {
    if (state.farmerGap < 10 && player.dashCharges > 0) dash = true;
    if (player.dashCharges >= 3 && state.farmerGap < 20) dash = true;
  }

  let nearest = null;
  let nearestDist = Infinity;
  for (const thing of state.things) {
    if (!thing.active || thing.kind > KIND_TRAP) continue;
    const dist = thing.x - px;
    if (dist > -40 && dist < nearestDist) {
      nearestDist = dist;
      nearest = thing;
    }
  }

  /** Seconds until `thing` reaches the turkey, from its closing speed. */
  function timeToContact(thing, dist) {
    let closing = scroll;
    if (thing.kind === KIND_KNIFE) closing = -thing.vx + scroll * 0.4;
    else if (thing.kind === KIND_DOG) closing = -thing.vx + scroll * 0.5;
    else if (thing.kind === KIND_BALE) closing = -thing.vx + scroll;
    return dist / Math.max(60, closing);
  }

  if (nearest) {
    const ttc = timeToContact(nearest, nearestDist);
    // Jump late for slow, wide hazards: the pass under the turkey takes
    // longer than the air time left from an early jump. Ovens are widest,
    // so their jump is latest; erupting ovens are dashed through instead.
    const jumpAt = nearest.kind === KIND_OVEN ? 0.15
      : nearest.kind === KIND_TRAP || nearest.kind === KIND_PITCHFORK ? 0.22 : 0.24;
    if (ttc < 0.34) {
      if (nearest.kind === KIND_KNIFE) {
        // Low knife (near the ground): jump it. High knife: duck under it —
        // jumping would carry the turkey straight into the blade.
        if (nearest.y > GROUND - 60 && player.onGround && ttc < jumpAt) jump = true;
        else if (nearest.y <= GROUND - 60) duck = true;
      } else if (nearest.kind === KIND_OVEN && nearest.phase === 1) {
        // An erupting oven: dash straight through the flame if able.
        if (player.dashCharges > 0) dash = true;
        else if (player.onGround) jump = true;
      } else if (nearest.kind === KIND_OVEN) {
        // An idle oven: hop over it before it erupts.
        if (player.onGround && ttc < jumpAt) jump = true;
      } else if (player.onGround && ttc < jumpAt) {
        jump = true;
      }
    }
    // A second hazard right behind the first: stay airborne (double jump) —
    // but never jump into a high knife, which is cleared by staying low, and
    // only while FALLING: a double jump fired while still rising is wasted
    // and leaves nothing for the hazard that follows.
    const highKnife = nearest.kind === KIND_KNIFE && nearest.y <= GROUND - 60;
    const eruptingOven = nearest.kind === KIND_OVEN && nearest.phase === 1;
    if (player.vy > 0 && nearestDist < 140 && ttc < 0.3 && state.upgradeFlags.flap && !highKnife && !eruptingOven) {
      jump = true;
    }
  }

  // Chase corn when nothing dangerous is near — and never jump for corn while
  // a knife is in the air ahead, or the jump flies into the blade.
  if (!nearest || nearestDist > 320) {
    let knifeAhead = false;
    for (const thing of state.things) {
      if (!thing.active || thing.kind !== KIND_KNIFE) continue;
      const dist = thing.x - px;
      if (dist > -40 && dist < 420) { knifeAhead = true; break; }
    }
    if (!knifeAhead) {
      for (const thing of state.things) {
        if (!thing.active || (thing.kind !== KIND_CORN && thing.kind !== KIND_GOLDEN_CORN)) continue;
        const dist = thing.x - px;
        if (dist > 0 && dist < 200 && thing.y < GROUND - 120 && player.onGround) {
          jump = true;
          break;
        }
      }
    }
  }

  return { jump, duck, dash };
}

/** Run the world forward until `stop` says so; returns the events seen. */
function simulate(world, stop, maxSeconds) {
  const limit = Math.floor(maxSeconds / STEP);
  for (let index = 0; index < limit; index += 1) {
    const input = autopilot(world.state);
    const events = world.step(STEP, input, false);
    if (events & EVENT_OVER) return { over: true, won: false };
    if (events & EVENT_WIN) return { over: true, won: true };
    if (stop(world.state)) return { over: false, won: false };
  }
  return { over: false, won: false };
}

/** Score how good the current frame looks as a screenshot: more hazards on
 *  screen is better, the farmer visible behind the turkey better still, and
 *  the turkey mid-jump best of all. */
function frameScore(state) {
  // Never pick a frame where the turkey is invulnerable: it flickers at low
  // opacity right after a hit, and the hero must be clearly visible.
  if (state.player.invulnerable > 0) return -1;
  let hazards = 0;
  for (const thing of state.things) {
    if (thing.active && thing.kind <= KIND_TRAP && thing.x > -80 && thing.x < FIELD.width + 40) hazards += 1;
  }
  let score = hazards * 10;
  // The closer the farmer, the better the frame: he is visible once the gap
  // drops under ~16 m, and right behind the turkey under ~11 m — a frame
  // with the farmer in it is worth more than one extra hazard on screen.
  if (state.farmerGap < 11) score += 40;
  else if (state.farmerGap < 16) score += 25;
  score += Math.max(0, 16 - state.farmerGap);
  if (!state.player.onGround) score += 3;
  return score;
}

function snapshotState(world) {
  return JSON.parse(JSON.stringify(world.state));
}

function restoreState(world, snap) {
  const state = world.state;
  for (const key of Object.keys(snap)) state[key] = snap[key];
}

/**
 * Keep playing forward up to `maxSeconds` and keep the best-looking frame
 * (densest action, farmer visible): the staged screenshot is the game at its
 * busiest, not the first frame past the target distance. If the run ends
 * during the hunt, the best frame so far is restored.
 */
function huntDense(world, maxSeconds, opts = {}) {
  let best = snapshotState(world);
  let bestScore = frameScore(world.state);
  const limit = Math.floor(maxSeconds / STEP);
  for (let index = 0; index < limit; index += 1) {
    const input = autopilot(world.state, opts);
    const events = world.step(STEP, input, false);
    if (events & (EVENT_OVER | EVENT_WIN)) break;
    const score = frameScore(world.state);
    if (score > bestScore) {
      bestScore = score;
      best = snapshotState(world);
    }
  }
  restoreState(world, best);
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Scenes: cover (late-game kitchen, farmer phase 3),
 * chase (mid-game barn, farmer phase 2), title, escape (a won run), caught
 * (a run that ends caught, for the end screen).
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'title') {
    for (let index = 0; index < 5 / STEP; index += 1) {
      world.step(STEP, { jump: false, duck: false, dash: false }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'caught') {
    // A panicked turkey that never jumps: the farmer catches it quickly.
    for (let index = 0; index < 600 / STEP; index += 1) {
      const events = world.step(STEP, { jump: false, duck: false, dash: false }, false);
      if (events & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  if (name === 'escape') {
    const result = simulate(world, () => false, 600);
    return { screen: result.won ? SCREEN_WIN : SCREEN_OVER, best: world.state.score };
  }
  if (name === 'chase') {
    simulate(world, (state) => state.distance >= 700, 300);
    // Hunt with a pilot that never dashes for distance, so the farmer
    // closes in and is actually visible chasing the turkey.
    huntDense(world, 25, { noGapDash: true });
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  // Default: cover — the late game, kitchen zone, farmer phase 3.
  simulate(world, (state) => state.distance >= 1350, 300);
  huntDense(world, 20, { noGapDash: true });
  return { screen: SCREEN_PLAY, best: world.state.score };
}
