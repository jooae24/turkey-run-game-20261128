// The game's rules and state, with no drawing and no browser in it: the turkey,
// the farmer chasing from behind, six hazards, corn, upgrades, goals and zones.
// step() advances one fixed step and returns what happened as bit flags, so the
// caller can react without the world knowing about screens or sound.
// The turkey auto-runs right; the world scrolls left under it. Distance in metres
// is scroll pixels divided by PX_PER_M.
import {
  CORN, ESCAPE_DISTANCE, FARMER, FEATHER, FIELD, GOALS, HAZARDS, HEART,
  LIVES, MAX_LIVES, PLAYER, POOL_SIZE, SPAWN, UPGRADES, ZONES,
} from './config.js';

export const KIND_KNIFE = 0;
export const KIND_OVEN = 1;
export const KIND_DOG = 2;
export const KIND_BALE = 3;
export const KIND_PITCHFORK = 4;
export const KIND_TRAP = 5;
export const KIND_CORN = 6;
export const KIND_GOLDEN_CORN = 7;
export const KIND_FEATHER = 8;
export const KIND_HEART = 9;

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_OVER = 4;
export const EVENT_WIN = 8;
export const EVENT_UPGRADE = 16;
export const EVENT_GOAL = 32;
export const EVENT_DODGE = 64;

/** Pixels of scroll per metre of distance. */
export const PX_PER_M = 24;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function zoneAt(distance) {
  for (let i = ZONES.length - 1; i >= 0; i -= 1) {
    if (distance >= ZONES[i].from) return i;
  }
  return 0;
}

export function createWorld(random) {
  const player = {
    x: PLAYER.x, y: FIELD.groundY - PLAYER.height, width: PLAYER.width, height: PLAYER.height,
    vy: 0, onGround: true, ducking: false, dashing: false, dashTime: 0,
    dashCharges: PLAYER.dashCharges, invulnerable: 0, doubleJumpUsed: false,
    runCycle: 0,
  };
  const things = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    things.push({
      active: false, kind: KIND_KNIFE, x: 0, y: 0, width: 0, height: 0,
      vx: 0, vy: 0, spin: 0, angle: 0, timer: 0, phase: 0, scored: false, lunged: false,
    });
  }
  const state = {
    player, things,
    score: 0, best: 0, lives: LIVES, maxLives: LIVES,
    distance: 0, zone: 0, farmerPhase: 1, farmerGap: FARMER.startGap,
    corn: 0, goldenCorn: 0, knivesDodged: 0, hazardsDodged: 0,
    combo: 0, multiplier: 1, elapsed: 0, scoreFrac: 0,
    upgrades: [], upgradeFlags: {},
    goalsDone: {}, goals: GOALS.map((g) => g.id),
    spawned: {},
    lastClosing: 0,
    spawnTimer: 1.2, cornTimer: 0.5, featherTimer: SPAWN.featherInterval,
    heartTimer: SPAWN.heartInterval, farmerThrowTimer: FARMER.throwInterval[0],
    farmerAnim: 0, overReason: '', shake: 0,
  };

  function reset() {
    player.y = FIELD.groundY - PLAYER.height;
    player.vy = 0;
    player.onGround = true;
    player.ducking = false;
    player.dashing = false;
    player.dashTime = 0;
    player.dashCharges = PLAYER.dashCharges;
    player.invulnerable = 0;
    player.doubleJumpUsed = false;
    player.runCycle = 0;
    for (const thing of things) thing.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.maxLives = LIVES;
    state.distance = 0;
    state.zone = 0;
    state.farmerPhase = 1;
    state.farmerGap = FARMER.startGap;
    state.corn = 0;
    state.goldenCorn = 0;
    state.knivesDodged = 0;
    state.hazardsDodged = 0;
    state.combo = 0;
    state.multiplier = 1;
    state.elapsed = 0;
    state.scoreFrac = 0;
    state.upgrades = [];
    state.upgradeFlags = {};
    state.goalsDone = {};
    state.spawned = {};
    state.lastClosing = 0;
    state.spawnTimer = 1.2;
    state.cornTimer = 0.5;
    state.featherTimer = SPAWN.featherInterval;
    state.heartTimer = SPAWN.heartInterval;
    state.farmerThrowTimer = FARMER.throwInterval[0];
    state.farmerAnim = 0;
    state.overReason = '';
    state.shake = 0;
  }

  function freeThing() {
    for (let index = 0; index < things.length; index += 1) {
      if (!things[index].active) return things[index];
    }
    return null;
  }

  function scrollSpeed() {
    let speed = PLAYER.runSpeed;
    if (state.upgradeFlags.boots) speed *= 1.25;
    if (player.dashing) speed += PLAYER.dashSpeed;
    return speed;
  }

  function spawnInterval() {
    return Math.max(
      SPAWN.intervalMin,
      SPAWN.interval - state.distance * SPAWN.intervalPerMetre,
    );
  }

  function pickHazardKind() {
    const zone = state.zone;
    const pool = ['knife', 'bale', 'pitchfork', 'trap'];
    if (zone >= 1) pool.push('dog', 'dog');
    if (zone >= 1) pool.push('pitchfork');
    if (zone >= 2) pool.push('oven', 'oven', 'knife');
    pool.push('knife');
    return pool[Math.floor(random() * pool.length)];
  }

  function spawnHazard() {
    const thing = freeThing();
    if (thing === null) return 0;
    const kindName = pickHazardKind();
    state.spawned[kindName] = (state.spawned[kindName] || 0) + 1;
    const spec = HAZARDS[kindName];
    const scroll = scrollSpeed();
    // Closing speed: how fast this hazard reaches the turkey. The spawn
    // director spaces the next hazard by arrival time, so a fast knife
    // spawned after a slow pitchfork cannot catch up and arrive with it.
    let closing = scroll;
    if (kindName === 'knife') closing = spec.speed + state.distance * 0.08 + scroll * 0.4;
    else if (kindName === 'dog') closing = spec.speed + state.distance * 0.05 + scroll * 0.5;
    else if (kindName === 'bale') closing = spec.speed + state.distance * 0.06 + scroll;
    thing.active = true;
    thing.scored = false;
    thing.lunged = false;
    thing.timer = 0;
    thing.phase = 0;
    thing.angle = 0;
    thing.spin = (random() * 4 - 2) * 3;
    thing.x = FIELD.width + 40;
    switch (kindName) {
      case 'knife': {
        thing.kind = KIND_KNIFE;
        thing.width = spec.width;
        thing.height = spec.height;
        // Two flight lines, each with its own answer: low (jump it) or high
        // (stay down — a jump would carry the turkey straight into it).
        const low = random() < 0.5;
        thing.y = low ? FIELD.groundY - 26 : FIELD.groundY - 150;
        thing.vx = -(spec.speed + state.distance * 0.08);
        thing.vy = 0;
        break;
      }
      case 'oven': {
        thing.kind = KIND_OVEN;
        thing.width = spec.width;
        thing.height = spec.height;
        thing.y = FIELD.groundY - thing.height;
        thing.vx = 0;
        thing.vy = 0;
        thing.timer = 1.4 + random() * 0.8;
        break;
      }
      case 'dog': {
        thing.kind = KIND_DOG;
        thing.width = spec.width;
        thing.height = spec.height;
        thing.y = FIELD.groundY - thing.height;
        thing.vx = -(spec.speed + state.distance * 0.05);
        thing.vy = 0;
        break;
      }
      case 'bale': {
        thing.kind = KIND_BALE;
        thing.width = spec.width;
        thing.height = spec.height;
        thing.y = FIELD.groundY - thing.height;
        thing.vx = -(spec.speed + state.distance * 0.06);
        thing.vy = 0;
        break;
      }
      case 'pitchfork': {
        thing.kind = KIND_PITCHFORK;
        thing.width = spec.width;
        thing.height = spec.height;
        thing.y = FIELD.groundY - thing.height;
        thing.vx = 0;
        thing.vy = 0;
        break;
      }
      default: {
        thing.kind = KIND_TRAP;
        thing.width = spec.width;
        thing.height = spec.height;
        thing.y = FIELD.groundY - thing.height;
        thing.vx = 0;
        thing.vy = 0;
        thing.timer = 0;
        break;
      }
    }
    return closing;
  }

  function spawnCorn(golden) {
    const thing = freeThing();
    if (thing === null) return;
    thing.active = true;
    thing.kind = golden ? KIND_GOLDEN_CORN : KIND_CORN;
    thing.width = CORN.size;
    thing.height = CORN.size;
    thing.x = FIELD.width + 40;
    const height = Math.floor(random() * 3);
    thing.y = height === 0 ? FIELD.groundY - 40
      : height === 1 ? FIELD.groundY - 130 : FIELD.groundY - 210;
    thing.vx = 0;
    thing.vy = 0;
    thing.timer = 0;
  }

  function spawnFeather() {
    const thing = freeThing();
    if (thing === null) return;
    thing.active = true;
    thing.kind = KIND_FEATHER;
    thing.width = FEATHER.size;
    thing.height = FEATHER.size;
    thing.x = FIELD.width + 40;
    thing.y = FIELD.groundY - 150 - random() * 80;
    thing.vx = 0;
    thing.vy = 0;
  }

  function spawnHeart() {
    const thing = freeThing();
    if (thing === null) return;
    thing.active = true;
    thing.kind = KIND_HEART;
    thing.width = HEART.size;
    thing.height = HEART.size;
    thing.x = FIELD.width + 40;
    thing.y = FIELD.groundY - 150;
    thing.vx = 0;
    thing.vy = 0;
  }

  /** A pitchfork the farmer hurls from behind; it arcs and sticks in the ground.
   *  Only thrown while the farmer is close enough to be seen (gap under 14 m),
   *  aimed to land just ahead of the turkey — and never while another
   *  pitchfork is already waiting ahead, so they cannot cluster. */
  function farmerThrow() {
    // Never throw while any hazard is already waiting just ahead, so a thrown
    // pitchfork cannot land right behind another obstacle.
    for (const thing of things) {
      if (thing.active && thing.kind <= KIND_TRAP && thing.x > player.x && thing.x < player.x + 450) return;
    }
    const thing = freeThing();
    if (thing === null) return;
    state.spawned.pitchfork = (state.spawned.pitchfork || 0) + 1;
    thing.active = true;
    thing.kind = KIND_PITCHFORK;
    thing.width = HAZARDS.pitchfork.width;
    thing.height = HAZARDS.pitchfork.height;
    const startX = player.x - state.farmerGap * PX_PER_M + 60;
    const targetX = player.x + 100 + random() * 120;
    const flightTime = 0.8;
    thing.x = startX;
    thing.y = FIELD.groundY - 240;
    thing.vx = (targetX - startX) / flightTime;
    thing.vy = -560;
    thing.phase = 1; // 1 = flying, 0 = stuck
    thing.timer = 0;
  }

  function grantUpgrade(id) {
    const def = UPGRADES.find((u) => u.id === id);
    if (!def || state.upgradeFlags[id]) return 0;
    state.upgradeFlags[id] = true;
    state.upgrades.push(id);
    if (id === 'plating') state.maxLives = Math.min(MAX_LIVES, state.maxLives + 1);
    if (id === 'dash') player.dashCharges = Math.min(3, player.dashCharges + 1);
    return EVENT_UPGRADE;
  }

  function checkGoal(id) {
    if (state.goalsDone[id]) return 0;
    state.goalsDone[id] = true;
    state.score += 100 * state.multiplier;
    return EVENT_GOAL;
  }

  function addScore(base) {
    state.score += Math.round(base * state.multiplier);
  }

  function hitPlayer(events) {
    if (player.invulnerable > 0 || player.dashing) return events;
    if (state.upgradeFlags.lucky && state.lives === 1) {
      // Lucky Foot spends itself instead of the last heart.
      state.upgradeFlags.lucky = false;
      state.upgrades = state.upgrades.filter((u) => u !== 'lucky');
      player.invulnerable = PLAYER.invulnerable;
      state.farmerGap = Math.min(FARMER.startGap, state.farmerGap + 6);
      return events | EVENT_HIT;
    }
    state.lives -= 1;
    state.combo = 0;
    state.multiplier = 1;
    state.farmerGap = Math.max(0, state.farmerGap - FARMER.hitGain);
    player.invulnerable = PLAYER.invulnerable;
    state.shake = 0.35;
    if (state.lives <= 0) {
      state.overReason = 'lives';
      return events | EVENT_HIT | EVENT_OVER;
    }
    return events | EVENT_HIT;
  }

  /**
   * One fixed step. `input` is { jump, duck, dash } edge flags for this step.
   * With `harmless` set (the title screen's backdrop) the world scrolls and
   * spawns, but nothing touches the player and nothing scores.
   */
  function step(dt, input, harmless) {
    let events = 0;
    state.elapsed += dt;
    const scroll = scrollSpeed();
    state.distance += (scroll * dt) / PX_PER_M;
    state.zone = zoneAt(state.distance);
    state.farmerPhase = state.zone + 1;

    // The farmer closes in; the turkey outruns him by running cleanly, and
    // pulls further ahead with dashes and golden corn.
    const repellent = state.upgradeFlags.repellent ? 0.75 : 1;
    state.farmerGap -= FARMER.closeSpeed[state.farmerPhase - 1] * repellent * dt;
    state.farmerGap = Math.min(FARMER.startGap, state.farmerGap + FARMER.outrun * dt);
    if (input.duck) state.farmerGap -= FARMER.idleGain * dt;
    if (player.dashing) state.farmerGap += 2.2 * dt * 10 * 0.1;
    if (!harmless && state.farmerGap <= FARMER.catchGap) {
      state.overReason = 'farmer';
      return events | EVENT_OVER;
    }

    // Upgrades arrive at distance milestones.
    for (const def of UPGRADES) {
      if (state.distance >= def.at) events |= grantUpgrade(def.id);
    }

    // Goals.
    if (state.distance >= 500) events |= checkGoal('barn');
    if (state.distance >= 1000) events |= checkGoal('kitchen');
    if (state.corn >= 40) events |= checkGoal('corn40');
    if (state.knivesDodged >= 25) events |= checkGoal('dodge25');

    // --- Player physics ---
    player.ducking = input.duck && player.onGround;
    player.height = player.ducking ? 34 : PLAYER.height;
    if (player.onGround) player.y = FIELD.groundY - player.height;
    if (input.jump) {
      if (player.onGround) {
        player.vy = -PLAYER.jumpSpeed;
        player.onGround = false;
        player.doubleJumpUsed = false;
      } else if (state.upgradeFlags.flap && !player.doubleJumpUsed) {
        player.vy = -PLAYER.doubleJumpSpeed;
        player.doubleJumpUsed = true;
      }
    }
    if (input.dash && player.dashCharges > 0 && !player.dashing) {
      player.dashing = true;
      player.dashTime = PLAYER.dashTime;
      player.dashCharges -= 1;
      state.farmerGap = Math.min(FARMER.startGap, state.farmerGap + 3);
    }
    if (player.dashing) {
      player.dashTime -= dt;
      if (player.dashTime <= 0) player.dashing = false;
    }
    if (!player.onGround) {
      player.vy += PLAYER.gravity * dt;
      player.y += player.vy * dt;
      if (player.y >= FIELD.groundY - player.height) {
        player.y = FIELD.groundY - player.height;
        player.vy = 0;
        player.onGround = true;
      }
    }
    player.runCycle += dt * (player.onGround ? 14 : 4);
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    state.farmerAnim += dt;

    // --- Spawning: hazards are spaced by ARRIVAL time at the turkey, so a
    // fast knife spawned after a slow pitchfork cannot catch up with it.
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      const closing = spawnHazard();
      if (closing > 0) {
        const travel = (FIELD.width + 40 - PLAYER.x) / closing;
        const prevTravel = state.lastClosing > 0
          ? (FIELD.width + 40 - PLAYER.x) / state.lastClosing : travel;
        const baseGap = Math.max(0.8, 1.0 - state.distance * 0.0001);
        state.spawnTimer = Math.min(2.2, Math.max(0.5, baseGap + prevTravel - travel));
        state.lastClosing = closing;
      } else {
        state.spawnTimer += spawnInterval();
      }
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnCorn(random() < 0.12);
      if (random() < 0.4) spawnCorn(false);
      state.cornTimer += SPAWN.cornInterval * (0.7 + random() * 0.6);
    }
    state.featherTimer -= dt;
    if (state.featherTimer <= 0) {
      spawnFeather();
      state.featherTimer += SPAWN.featherInterval * (0.8 + random() * 0.4);
    }
    state.heartTimer -= dt;
    if (state.heartTimer <= 0 && state.lives < state.maxLives) {
      spawnHeart();
      state.heartTimer += SPAWN.heartInterval;
    } else if (state.heartTimer <= 0) {
      state.heartTimer += SPAWN.heartInterval;
    }
    // The farmer hurls a pitchfork when he is close — but not when he is
    // right on the turkey's tail (under 5 m he is reaching to grab it), and
    // the timer is reset even when he is too far to throw, so it can never
    // run up a deficit and then unload a volley of throws in a single second.
    state.farmerThrowTimer -= dt;
    if (state.farmerThrowTimer <= 0) {
      if (!harmless && state.farmerGap < 14 && state.farmerGap >= 5) {
        farmerThrow();
        state.farmerThrowTimer += FARMER.throwInterval[state.farmerPhase - 1] * (0.85 + random() * 0.3);
      } else {
        state.farmerThrowTimer = 0.5;
      }
    }

    // --- Things: move, animate, collide ---
    for (let index = 0; index < things.length; index += 1) {
      const thing = things[index];
      if (!thing.active) continue;
      const baseVx = thing.vx;
      switch (thing.kind) {
        case KIND_KNIFE: {
          thing.x += (baseVx - scroll * 0.4) * dt;
          thing.angle += thing.spin * dt;
          break;
        }
        case KIND_DOG: {
          if (!thing.lunged && thing.x < player.x + 320) {
            thing.lunged = true;
            thing.vy = -540;
          }
          if (thing.lunged && thing.y < FIELD.groundY - thing.height) {
            thing.vy += 2400 * dt;
            thing.y += thing.vy * dt;
          } else if (thing.lunged) {
            thing.y = FIELD.groundY - thing.height;
            thing.vy = 0;
          }
          thing.x += (baseVx - scroll * 0.5) * dt;
          thing.runCycle = (thing.runCycle || 0) + dt * 18;
          break;
        }
        case KIND_BALE: {
          thing.x += (baseVx - scroll) * dt;
          thing.angle += dt * 6;
          break;
        }
        case KIND_OVEN: {
          thing.x -= scroll * dt;
          thing.timer -= dt;
          // Cycle: idle (timer>0.5) -> warning (0.5..0) -> erupt (phase 1, 0.7 s) -> idle.
          if (thing.phase === 0 && thing.timer <= 0.5 && thing.timer > 0) thing.phase = 2;
          else if (thing.phase === 2 && thing.timer <= 0) {
            thing.phase = 1;
            thing.timer = 0.7;
          } else if (thing.phase === 1 && thing.timer <= 0) {
            thing.phase = 0;
            thing.timer = 1.4 + random() * 0.9;
          }
          break;
        }
        case KIND_PITCHFORK: {
          if (thing.phase === 1) {
            thing.vy += 1400 * dt;
            thing.x += thing.vx * dt;
            thing.y += thing.vy * dt;
            thing.angle += dt * 9;
            if (thing.y >= FIELD.groundY - thing.height) {
              thing.y = FIELD.groundY - thing.height;
              thing.phase = 0;
              thing.angle = 0.15;
              thing.vx = 0;
              thing.vy = 0;
            }
          } else {
            thing.x -= scroll * dt;
          }
          break;
        }
        case KIND_TRAP: {
          thing.x -= scroll * dt;
          if (!thing.lunged && thing.x - player.x < 130 && thing.x > player.x) {
            thing.lunged = true;
            thing.timer = 0.25;
          }
          if (thing.lunged && thing.timer > 0) {
            thing.timer -= dt;
            if (thing.timer <= 0) thing.phase = 1;
          }
          break;
        }
        default: {
          // Corn, golden corn, feather, heart: drift left with the world.
          thing.x -= scroll * dt;
          thing.timer += dt;
          if (state.upgradeFlags.magnet) {
            const dx = player.x + player.width / 2 - (thing.x + thing.width / 2);
            const dy = player.y + player.height / 2 - (thing.y + thing.height / 2);
            const d = Math.hypot(dx, dy);
            if (d < 260 && d > 1) {
              thing.x += (dx / d) * 520 * dt;
              thing.y += (dy / d) * 520 * dt;
            }
          }
          break;
        }
      }

      // Off the left edge: a dodged hazard scores.
      if (thing.x + thing.width < -60) {
        thing.active = false;
        if (!harmless && !thing.scored) {
          thing.scored = true;
          if (thing.kind === KIND_KNIFE) {
            state.knivesDodged += 1;
            state.hazardsDodged += 1;
            state.combo += 1;
            state.multiplier = Math.min(5, 1 + Math.floor(state.combo / 8));
            addScore(HAZARDS.knife.score);
            events |= EVENT_DODGE;
          } else if (thing.kind <= KIND_TRAP) {
            state.hazardsDodged += 1;
            state.combo += 1;
            state.multiplier = Math.min(5, 1 + Math.floor(state.combo / 8));
            const spec = [HAZARDS.knife, HAZARDS.oven, HAZARDS.dog, HAZARDS.bale, HAZARDS.pitchfork, HAZARDS.trap][thing.kind];
            addScore(spec.score);
            events |= EVENT_DODGE;
          }
        }
        continue;
      }
      if (harmless) continue;

      // Collisions with the player.
      const hazard = thing.kind <= KIND_TRAP;
      if (hazard) {
        let hitBox = thing;
        if (thing.kind === KIND_OVEN && thing.phase === 1) {
          // The erupting flame is the danger, not the oven body.
          hitBox = { x: thing.x + 8, y: thing.y - HAZARDS.oven.flameHeight, width: thing.width - 16, height: HAZARDS.oven.flameHeight + thing.height };
        } else if (thing.kind === KIND_OVEN) {
          hitBox = { x: thing.x + 4, y: thing.y + 30, width: thing.width - 8, height: thing.height - 30 };
        } else if (thing.kind === KIND_TRAP && thing.phase !== 1) {
          continue; // An unset trap is flat on the ground: run over it.
        }
        if (overlaps(player, hitBox)) {
          if (player.dashing) {
            // A dash smashes straight through a hazard: no hit, scores a dodge.
            thing.active = false;
            state.hazardsDodged += 1;
            state.combo += 1;
            state.multiplier = Math.min(5, 1 + Math.floor(state.combo / 8));
            const spec = [HAZARDS.knife, HAZARDS.oven, HAZARDS.dog, HAZARDS.bale, HAZARDS.pitchfork, HAZARDS.trap][thing.kind];
            addScore(spec.score);
            events |= EVENT_DODGE;
            continue;
          }
          thing.active = false;
          events = hitPlayer(events);
          if (events & EVENT_OVER) return events;
        }
        continue;
      }
      if (overlaps(player, thing)) {
        thing.active = false;
        if (thing.kind === KIND_CORN) {
          state.corn += 1;
          state.combo += 1;
          state.multiplier = Math.min(5, 1 + Math.floor(state.combo / 8));
          addScore(CORN.points * (state.upgradeFlags.beak ? 2 : 1));
          events |= EVENT_CORN;
        } else if (thing.kind === KIND_GOLDEN_CORN) {
          state.corn += 1;
          state.goldenCorn += 1;
          state.farmerGap = Math.min(FARMER.startGap, state.farmerGap + CORN.goldenGap);
          state.combo += 2;
          state.multiplier = Math.min(5, 1 + Math.floor(state.combo / 8));
          addScore(CORN.goldenPoints * (state.upgradeFlags.beak ? 2 : 1));
          events |= EVENT_CORN;
        } else if (thing.kind === KIND_FEATHER) {
          player.dashCharges = Math.min(3, player.dashCharges + 1);
          addScore(5);
          events |= EVENT_CORN;
        } else if (thing.kind === KIND_HEART) {
          state.lives = Math.min(state.maxLives, state.lives + 1);
          addScore(25);
          events |= EVENT_CORN;
        }
      }
    }

    // Distance score ticks up as the turkey runs (fractional part carried over).
    if (!harmless) {
      state.scoreFrac += (scroll * dt) / PX_PER_M;
      const whole = Math.floor(state.scoreFrac);
      state.score += whole;
      state.scoreFrac -= whole;
    }

    // Escape!
    if (!harmless && state.distance >= ESCAPE_DISTANCE) {
      events |= checkGoal('escape');
      return events | EVENT_WIN;
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
