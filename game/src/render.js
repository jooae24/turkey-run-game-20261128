// All drawing: the farmyard, barn and kitchen backdrops, the turkey, the farmer,
// the six hazards, the pickups, the dense HUD and the title / pause / end screens.
// Everything is drawn with canvas primitives: no image assets, no network.
import {
  ESCAPE_DISTANCE, FIELD, FONT, FONT_DISPLAY, GOALS, HAZARDS, PALETTE, UPGRADES, ZONES,
} from './config.js';
import {
  KIND_BALE, KIND_CORN, KIND_DOG, KIND_FEATHER, KIND_GOLDEN_CORN, KIND_HEART,
  KIND_KNIFE, KIND_OVEN, KIND_PITCHFORK, KIND_TRAP, PX_PER_M,
} from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;
export const SCREEN_WIN = 4;

const HAZARD_NAMES = [
  ['knife', 'CARVING KNIFE'],
  ['oven', 'OVEN'],
  ['dog', 'FARM DOG'],
  ['bale', 'HAY BALE'],
  ['pitchfork', 'PITCHFORK'],
  ['trap', 'BEAR TRAP'],
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, align, bold, font) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${font || FONT}`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(8, 14);
  ctx.bezierCurveTo(0, 8, 0, 2, 4, 2);
  ctx.bezierCurveTo(6, 2, 8, 4, 8, 6);
  ctx.bezierCurveTo(8, 4, 10, 2, 12, 2);
  ctx.bezierCurveTo(16, 2, 16, 8, 8, 14);
  ctx.closePath();
  ctx.fillStyle = filled ? PALETTE.heart : 'rgba(255,255,255,0.18)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function drawCornIcon(ctx, x, y, size, golden) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = golden ? '#ffd94d' : PALETTE.gold;
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.32, size * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = golden ? '#b8860b' : '#a87b1f';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = 'rgba(120,70,0,0.35)';
  for (let row = -1; row <= 1; row += 1) {
    for (let col = -1; col <= 1; col += 1) {
      ctx.beginPath();
      ctx.arc(col * size * 0.14, row * size * 0.22, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#5d8a2a';
  ctx.beginPath();
  ctx.moveTo(-size * 0.3, size * 0.42);
  ctx.lineTo(0, size * 0.2);
  ctx.lineTo(size * 0.3, size * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFeatherIcon(ctx, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.5);
  ctx.fillStyle = color || '#e8e0d0';
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.28, size * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.5);
  ctx.lineTo(0, size * 0.55);
  ctx.stroke();
  ctx.restore();
}

/** The turkey, drawn facing right, with a running cycle, tail fan and wattle. */
function drawTurkey(ctx, x, y, width, height, cycle, ducking, dashing, blink) {
  ctx.save();
  // Invulnerability blink: the turkey flickers at low opacity, never
  // vanishes — the player (and a screenshot) must always see the hero.
  if (blink) ctx.globalAlpha = 0.4;
  ctx.translate(x + width / 2, y + height);
  const run = Math.sin(cycle);
  const bodyH = ducking ? height * 0.62 : height;
  const bodyW = width * 0.95;
  // Tail fan.
  ctx.fillStyle = PALETTE.turkeyTail[0];
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.34);
    ctx.fillStyle = PALETTE.turkeyTail[i + 2];
    ctx.beginPath();
    ctx.ellipse(-bodyW * 0.42, -bodyH * 0.85, 7, bodyH * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Legs.
  ctx.strokeStyle = '#e8a33c';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const legSwing = ducking ? 0 : run * 7;
  ctx.beginPath();
  ctx.moveTo(-8, -bodyH * 0.25);
  ctx.lineTo(-8 + legSwing, -2);
  ctx.moveTo(8, -bodyH * 0.25);
  ctx.lineTo(8 - legSwing, -2);
  ctx.stroke();
  // Body.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(0, -bodyH * 0.55, bodyW / 2, bodyH * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.ellipse(4, -bodyH * 0.62, bodyW / 4, bodyH * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = '#6b3d20';
  ctx.beginPath();
  ctx.ellipse(-4, -bodyH * 0.55, bodyW * 0.26, bodyH * 0.3, -0.4 + (dashing ? -0.9 : run * 0.08), 0, Math.PI * 2);
  ctx.fill();
  // Neck and head.
  const headX = bodyW * 0.42;
  const headY = -bodyH * 1.02 + (ducking ? bodyH * 0.3 : 0);
  ctx.strokeStyle = PALETTE.turkeyBody;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(bodyW * 0.28, -bodyH * 0.9);
  ctx.quadraticCurveTo(bodyW * 0.45, -bodyH * 1.0, headX, headY + 4);
  ctx.stroke();
  ctx.fillStyle = PALETTE.turkeyHead;
  ctx.beginPath();
  ctx.arc(headX, headY, 11, 0, Math.PI * 2);
  ctx.fill();
  // Beak.
  ctx.fillStyle = '#e8a33c';
  ctx.beginPath();
  ctx.moveTo(headX + 8, headY - 2);
  ctx.lineTo(headX + 22, headY + 3);
  ctx.lineTo(headX + 8, headY + 6);
  ctx.closePath();
  ctx.fill();
  // Wattle.
  ctx.fillStyle = PALETTE.wattle;
  ctx.beginPath();
  ctx.ellipse(headX + 10, headY + 10, 4, 7, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(headX + 3, headY - 3, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The farmer, chasing from the left, pitchfork in hand, angrier each phase. */
function drawFarmer(ctx, x, y, phase, anim) {
  const run = Math.sin(anim * 14);
  ctx.save();
  ctx.translate(x, y);
  // Legs.
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -52);
  ctx.lineTo(-6 + run * 12, 0);
  ctx.moveTo(6, -52);
  ctx.lineTo(6 - run * 12, 0);
  ctx.stroke();
  // Body: shirt + apron.
  ctx.fillStyle = PALETTE.farmerShirt;
  roundRect(ctx, -20, -108, 40, 58, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerApron;
  roundRect(ctx, -15, -88, 30, 40, 6);
  ctx.fill();
  // Arm + pitchfork, raised when close.
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(14, -96);
  ctx.lineTo(34, -118);
  ctx.stroke();
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(34, -118);
  ctx.lineTo(52, -160);
  ctx.stroke();
  ctx.strokeStyle = '#c9ced6';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(52 + i * 6, -160);
    ctx.lineTo(56 + i * 7, -176);
    ctx.stroke();
  }
  // Head + hat.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(0, -122, 14, 0, Math.PI * 2);
  ctx.fill();
  // Angry brows by phase: the higher the phase, the redder the face.
  ctx.fillStyle = phase >= 3 ? '#d94f3d' : '#3a2a1a';
  ctx.fillRect(-10, -134, 9, 3);
  ctx.fillRect(2, -134, 9, 3);
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(-5, -126, 2, 0, Math.PI * 2);
  ctx.arc(5, -126, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(0, -134, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-12, -152, 24, 18);
  ctx.restore();
}

function drawDog(ctx, thing) {
  ctx.save();
  ctx.translate(thing.x + thing.width / 2, thing.y + thing.height);
  const run = Math.sin((thing.runCycle || 0));
  ctx.fillStyle = PALETTE.dog;
  ctx.beginPath();
  ctx.ellipse(-6, -20, 34, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(26, -30, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(20, -40);
  ctx.lineTo(24, -52);
  ctx.lineTo(28, -40);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath();
  ctx.ellipse(36, -28, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.dog;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-28, -12);
  ctx.lineTo(-28 + run * 8, 0);
  ctx.moveTo(-10, -10);
  ctx.lineTo(-10 - run * 8, 0);
  ctx.moveTo(14, -10);
  ctx.lineTo(14 + run * 8, 0);
  ctx.moveTo(26, -12);
  ctx.lineTo(26 - run * 8, 0);
  ctx.stroke();
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-34, -18);
  ctx.lineTo(-44, -26 + run * 4);
  ctx.stroke();
  ctx.restore();
}

function drawHazard(ctx, thing, elapsed) {
  switch (thing.kind) {
    case KIND_KNIFE: {
      ctx.save();
      ctx.translate(thing.x + thing.width / 2, thing.y + thing.height / 2);
      ctx.rotate(thing.angle);
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.beginPath();
      ctx.moveTo(-thing.width / 2, -4);
      ctx.lineTo(thing.width / 2 - 12, -7);
      ctx.lineTo(thing.width / 2, 0);
      ctx.lineTo(thing.width / 2 - 12, 7);
      ctx.lineTo(-thing.width / 2, 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.knifeHandle;
      ctx.fillRect(-thing.width / 2 - 12, -5, 14, 10);
      ctx.restore();
      break;
    }
    case KIND_OVEN: {
      ctx.save();
      ctx.translate(thing.x, thing.y);
      ctx.fillStyle = '#2e2e34';
      roundRect(ctx, 0, 0, thing.width, thing.height, 8);
      ctx.fill();
      ctx.fillStyle = '#1a1a20';
      roundRect(ctx, 10, 16, thing.width - 20, 44, 6);
      ctx.fill();
      // The oven's window glows orange; it flashes before erupting.
      const warning = thing.phase === 2;
      ctx.fillStyle = warning && Math.floor(elapsed * 10) % 2 === 0 ? '#ff5a2a' : '#e8935a';
      roundRect(ctx, 16, 22, thing.width - 32, 32, 4);
      ctx.fill();
      ctx.fillStyle = '#c9ced6';
      ctx.fillRect(8, 70, thing.width - 16, 6);
      ctx.fillStyle = '#8a8f96';
      ctx.beginPath();
      ctx.arc(20, 92, 5, 0, Math.PI * 2);
      ctx.arc(thing.width - 20, 92, 5, 0, Math.PI * 2);
      ctx.fill();
      if (thing.phase === 1) {
        // Erupting flame column.
        const flick = Math.sin(elapsed * 40) * 8;
        for (let i = 0; i < 3; i += 1) {
          ctx.fillStyle = PALETTE.flame[i];
          ctx.beginPath();
          ctx.moveTo(14 + i * 6, 0);
          ctx.quadraticCurveTo(thing.width / 2 + flick * (i - 1), -HAZARDS.oven.flameHeight * (1 - i * 0.22), thing.width - 14 - i * 6, 0);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
      break;
    }
    case KIND_DOG:
      drawDog(ctx, thing);
      break;
    case KIND_BALE: {
      ctx.save();
      ctx.translate(thing.x + thing.width / 2, thing.y + thing.height / 2);
      ctx.rotate(thing.angle);
      ctx.fillStyle = '#c9a227';
      ctx.beginPath();
      ctx.arc(0, 0, thing.width / 2 - 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8a6a1a';
      ctx.lineWidth = 2;
      for (let r = 6; r < thing.width / 2; r += 7) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }
    case KIND_PITCHFORK: {
      ctx.save();
      ctx.translate(thing.x + thing.width / 2, thing.y + thing.height);
      ctx.rotate(thing.angle || 0);
      ctx.strokeStyle = '#8a6a3a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -thing.height + 14);
      ctx.stroke();
      ctx.strokeStyle = '#c9ced6';
      ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * 6, -thing.height + 14);
        ctx.lineTo(i * 7, -thing.height);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }
    case KIND_TRAP: {
      ctx.save();
      ctx.translate(thing.x + thing.width / 2, thing.y + thing.height);
      const snapped = thing.phase === 1;
      const triggered = thing.lunged && !snapped;
      if (triggered) ctx.translate(Math.sin(elapsed * 40) * 2, 0);
      ctx.fillStyle = '#5a5f66';
      ctx.beginPath();
      ctx.ellipse(0, -4, thing.width / 2, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c9ced6';
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (snapped) {
        ctx.moveTo(-thing.width / 2 + 4, -6);
        ctx.lineTo(0, -16);
        ctx.lineTo(thing.width / 2 - 4, -6);
      } else {
        ctx.moveTo(-thing.width / 2 + 4, -6);
        ctx.lineTo(-thing.width / 2 + 10, -14);
        ctx.moveTo(thing.width / 2 - 4, -6);
        ctx.lineTo(thing.width / 2 - 10, -14);
      }
      ctx.stroke();
      ctx.fillStyle = triggered ? '#ff5a2a' : '#e8a33c';
      ctx.beginPath();
      ctx.arc(0, -6, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }
    default:
      break;
  }
}

function drawPickup(ctx, thing, elapsed) {
  const bob = Math.sin(elapsed * 4 + thing.x * 0.01) * 4;
  ctx.save();
  ctx.translate(thing.x + thing.width / 2, thing.y + thing.height / 2 + bob);
  switch (thing.kind) {
    case KIND_CORN:
      drawCornIcon(ctx, 0, 0, 26, false);
      break;
    case KIND_GOLDEN_CORN:
      ctx.shadowColor = '#ffd94d';
      ctx.shadowBlur = 14;
      drawCornIcon(ctx, 0, 0, 32, true);
      break;
    case KIND_FEATHER:
      drawFeatherIcon(ctx, 0, 0, 26, '#e8e0d0');
      break;
    case KIND_HEART:
      drawHeart(ctx, 0, 0, 28, true);
      break;
    default:
      break;
  }
  ctx.restore();
}

function drawBackground(ctx, state) {
  const zone = ZONES[state.zone];
  const scrollPx = state.distance * PX_PER_M;
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
  sky.addColorStop(0, zone.sky[0]);
  sky.addColorStop(1, zone.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
  // Low autumn sun, kept clear of the HUD panels.
  ctx.fillStyle = 'rgba(255, 220, 140, 0.9)';
  ctx.beginPath();
  ctx.arc(830, 110, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 220, 140, 0.25)';
  ctx.beginPath();
  ctx.arc(830, 110, 70, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds (slow parallax).
  ctx.fillStyle = 'rgba(255, 243, 214, 0.5)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 - scrollPx * 0.12 + state.elapsed * 6) % 1500 + 1500) % 1500 - 110;
    const cy = 60 + i * 36;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 56, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 32, cy + 5, 40, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant hills.
  ctx.fillStyle = 'rgba(90, 60, 30, 0.35)';
  ctx.beginPath();
  ctx.moveTo(0, FIELD.groundY);
  for (let x = 0; x <= FIELD.width; x += 80) {
    ctx.lineTo(x, FIELD.groundY - 60 - Math.sin((x + scrollPx * 0.3) * 0.006) * 34);
  }
  ctx.lineTo(FIELD.width, FIELD.groundY);
  ctx.closePath();
  ctx.fill();
  // Zone silhouette: farmhouse / barn / kitchen roofline.
  ctx.fillStyle = 'rgba(50, 26, 14, 0.55)';
  const silOff = scrollPx * 0.5;
  if (state.zone === 0) {
    for (let i = 0; i < 3; i += 1) {
      const hx = ((i * 520 - silOff) % 1560 + 1560) % 1560 - 140;
      ctx.fillRect(hx, FIELD.groundY - 120, 150, 120);
      ctx.beginPath();
      ctx.moveTo(hx - 12, FIELD.groundY - 120);
      ctx.lineTo(hx + 75, FIELD.groundY - 168);
      ctx.lineTo(hx + 162, FIELD.groundY - 120);
      ctx.closePath();
      ctx.fill();
    }
  } else if (state.zone === 1) {
    for (let i = 0; i < 3; i += 1) {
      const hx = ((i * 560 - silOff) % 1680 + 1680) % 1680 - 160;
      ctx.fillStyle = 'rgba(90, 20, 16, 0.6)';
      ctx.fillRect(hx, FIELD.groundY - 140, 170, 140);
      ctx.beginPath();
      ctx.moveTo(hx - 10, FIELD.groundY - 140);
      ctx.quadraticCurveTo(hx + 85, FIELD.groundY - 210, hx + 180, FIELD.groundY - 140);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Kitchen: a big house with a smoking chimney and a window glow.
    for (let i = 0; i < 2; i += 1) {
      const hx = ((i * 700 - silOff) % 1400 + 1400) % 1400 - 200;
      ctx.fillStyle = 'rgba(40, 20, 24, 0.65)';
      ctx.fillRect(hx, FIELD.groundY - 170, 260, 170);
      ctx.fillRect(hx + 190, FIELD.groundY - 230, 34, 70);
      ctx.fillStyle = 'rgba(255, 200, 90, 0.85)';
      ctx.fillRect(hx + 40, FIELD.groundY - 130, 52, 62);
      ctx.fillRect(hx + 160, FIELD.groundY - 130, 52, 62);
      ctx.fillStyle = 'rgba(255, 243, 214, 0.5)';
      ctx.beginPath();
      ctx.arc(hx + 207, FIELD.groundY - 250, 12, 0, Math.PI * 2);
      ctx.arc(hx + 214, FIELD.groundY - 272, 16, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Fence posts (full parallax).
  ctx.fillStyle = 'rgba(70, 44, 20, 0.8)';
  const fenceOff = scrollPx % 90;
  for (let x = -fenceOff; x < FIELD.width; x += 90) {
    ctx.fillRect(x, FIELD.groundY - 46, 8, 46);
  }
  ctx.fillRect(0, FIELD.groundY - 40, FIELD.width, 5);
  // Ground.
  ctx.fillStyle = zone.ground;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = zone.grass;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
  // Ground texture: tufts and leaves scrolling by.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  const texOff = scrollPx % 70;
  for (let x = -texOff; x < FIELD.width; x += 70) {
    ctx.fillRect(x, FIELD.groundY + 26, 26, 4);
    ctx.fillRect(x + 34, FIELD.groundY + 58, 18, 4);
  }
  ctx.fillStyle = 'rgba(232, 163, 60, 0.5)';
  for (let x = -((scrollPx * 1.3) % 110); x < FIELD.width; x += 110) {
    ctx.beginPath();
    ctx.ellipse(x + 20, FIELD.groundY + 44, 7, 3, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFarmerWarning(ctx, state) {
  if (state.farmerGap > 8 || state.farmerGap <= 0) return;
  const blink = Math.floor(state.elapsed * 4) % 2 === 0;
  if (!blink) return;
  ctx.save();
  ctx.fillStyle = 'rgba(217, 79, 61, 0.9)';
  roundRect(ctx, FIELD.width / 2 - 190, 118, 380, 34, 8);
  ctx.fill();
  text(ctx, 'THE FARMER IS RIGHT BEHIND YOU — DASH!', FIELD.width / 2, 141, 17, '#fff3d6', 'center', true);
  ctx.restore();
}

function drawHUD(ctx, state, best) {
  const player = state.player;
  // --- Top bar ---
  panel(ctx, 8, 8, FIELD.width - 16, 56);
  // Score + best + combo.
  text(ctx, 'SCORE', 24, 30, 12, PALETTE.muted, 'left', true);
  text(ctx, String(state.score), 24, 54, 24, PALETTE.text, 'left', true);
  text(ctx, `BEST ${Math.max(best, state.score)}`, 150, 30, 12, PALETTE.muted, 'left', true);
  text(ctx, `COMBO x${state.multiplier}`, 150, 54, 20, state.multiplier > 1 ? PALETTE.gold : PALETTE.text, 'left', true);
  // Distance progress, centre.
  const progress = Math.min(1, state.distance / ESCAPE_DISTANCE);
  text(ctx, `DISTANCE ${Math.floor(state.distance)} m / ${ESCAPE_DISTANCE} m — ${ZONES[state.zone].name}`, FIELD.width / 2, 28, 15, PALETTE.text, 'center', true);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, FIELD.width / 2 - 220, 36, 440, 12, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  roundRect(ctx, FIELD.width / 2 - 220, 36, 440 * progress, 12, 6);
  ctx.fill();
  // Zone ticks on the progress bar.
  ctx.fillStyle = PALETTE.text;
  for (const mark of [500, 1000]) {
    const mx = FIELD.width / 2 - 220 + 440 * (mark / ESCAPE_DISTANCE);
    ctx.fillRect(mx - 1, 34, 2, 16);
  }
  // Hearts, corn, dash charges, right.
  for (let i = 0; i < state.maxLives; i += 1) {
    drawHeart(ctx, FIELD.width - 268 + i * 26, 40, 22, i < state.lives);
  }
  drawCornIcon(ctx, FIELD.width - 150, 40, 22, false);
  text(ctx, `x${state.corn}`, FIELD.width - 132, 47, 18, PALETTE.text, 'left', true);
  drawFeatherIcon(ctx, FIELD.width - 84, 40, 22, '#e8e0d0');
  text(ctx, `x${player.dashCharges}`, FIELD.width - 66, 47, 18, PALETTE.text, 'left', true);
  // WIN / LOSE line under the top bar.
  text(ctx, 'WIN: reach 1500 m  •  LOSE: the farmer catches you or you lose all hearts', FIELD.width / 2, 82, 13, PALETTE.muted, 'center', false);

  // --- Left panel: goals ---
  panel(ctx, 12, 92, 218, 148);
  text(ctx, 'TONIGHT\'S GOALS', 24, 114, 13, PALETTE.gold, 'left', true);
  GOALS.forEach((goal, i) => {
    const done = !!state.goalsDone[goal.id];
    const y = 138 + i * 20;
    ctx.fillStyle = done ? '#7ac74f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(30, y - 4, 7, 0, Math.PI * 2);
    ctx.fill();
    if (done) {
      ctx.strokeStyle = '#1a2a10';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(26, y - 4);
      ctx.lineTo(29, y - 1);
      ctx.lineTo(34, y - 8);
      ctx.stroke();
    }
    text(ctx, goal.text, 44, y, 12.5, done ? '#b8e39a' : PALETTE.text, 'left', false);
  });
  text(ctx, `${Object.keys(state.goalsDone).length}/5 done`, 24, 232, 12, PALETTE.muted, 'left', true);

  // --- Right panel: farmer + roster + upgrades ---
  panel(ctx, FIELD.width - 230, 92, 218, 268);
  let y = 114;
  text(ctx, `FARMER — PHASE ${state.farmerPhase}/3`, FIELD.width - 218, y, 13, state.farmerPhase >= 3 ? PALETTE.red : PALETTE.gold, 'left', true);
  y += 20;
  text(ctx, `Gap: ${state.farmerGap.toFixed(1)} m behind you`, FIELD.width - 218, y, 12, PALETTE.text, 'left', false);
  y += 14;
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, FIELD.width - 218, y, 194, 9, 4);
  ctx.fill();
  ctx.fillStyle = state.farmerGap < 8 ? PALETTE.red : '#7ac74f';
  roundRect(ctx, FIELD.width - 218, y, 194 * Math.min(1, state.farmerGap / 26), 9, 4);
  ctx.fill();
  y += 28;
  text(ctx, 'INCOMING TONIGHT', FIELD.width - 218, y, 13, PALETTE.gold, 'left', true);
  y += 18;
  for (const [kind, name] of HAZARD_NAMES) {
    const count = state.spawned ? (state.spawned[kind] || 0) : 0;
    text(ctx, name, FIELD.width - 218, y, 12, PALETTE.text, 'left', false);
    text(ctx, String(count), FIELD.width - 36, y, 12, PALETTE.muted, 'right', true);
    y += 17;
  }
  y += 6;
  text(ctx, `UPGRADES ${state.upgrades.length}/8`, FIELD.width - 218, y, 13, PALETTE.gold, 'left', true);
  y += 20;
  // Upgrade chips: two rows of four.
  UPGRADES.forEach((def, i) => {
    const owned = !!state.upgradeFlags[def.id];
    const cx = FIELD.width - 218 + (i % 4) * 50;
    const cy = y + Math.floor(i / 4) * 30;
    ctx.fillStyle = owned ? PALETTE.gold : 'rgba(255,255,255,0.12)';
    roundRect(ctx, cx, cy, 44, 24, 5);
    ctx.fill();
    text(ctx, def.icon, cx + 22, cy + 17, 12, owned ? '#3a2a10' : PALETTE.muted, 'center', true);
  });

  // --- Bottom bar: controls ---
  panel(ctx, 8, FIELD.height - 30, FIELD.width - 16, 22);
  text(ctx, 'SPACE / W jump (double jump with WING FLAP)  •  S / DOWN duck  •  SHIFT dash  •  P pause  •  R restart', FIELD.width / 2, FIELD.height - 14, 13, PALETTE.text, 'center', false);

  drawFarmerWarning(ctx, state);
}

function drawTitle(ctx, state, best) {
  drawBackground(ctx, state);
  // The turkey and the farmer pose on the title backdrop.
  drawTurkey(ctx, 180, FIELD.groundY - 120, 130, 110, state.elapsed * 6, false, false, false);
  drawFarmer(ctx, 1080, FIELD.groundY, 1, state.elapsed);
  ctx.fillStyle = 'rgba(30, 14, 6, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'TURKEY RUN', FIELD.width / 2, 150, 92, PALETTE.gold, 'center', true, FONT_DISPLAY);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(FIELD.width / 2 - 300, 172);
  ctx.lineTo(FIELD.width / 2 + 300, 172);
  ctx.stroke();
  text(ctx, 'ESCAPE THE THANKSGIVING TABLE', FIELD.width / 2, 208, 26, PALETTE.text, 'center', true);
  text(ctx, 'The farmer is coming for dinner — and you are dinner. Run 1500 m through the', FIELD.width / 2, 252, 17, PALETTE.muted, 'center', false);
  text(ctx, 'farmyard, the barn and the kitchen. Dodge the carving knives, the oven and the farm dog.', FIELD.width / 2, 276, 17, PALETTE.muted, 'center', false);
  const blink = Math.floor(state.elapsed * 2) % 2 === 0;
  if (blink) text(ctx, 'PRESS SPACE OR CLICK TO RUN', FIELD.width / 2, 340, 26, '#fff3d6', 'center', true);
  panel(ctx, FIELD.width / 2 - 260, 380, 520, 150);
  text(ctx, 'HOW TO ESCAPE', FIELD.width / 2, 408, 15, PALETTE.gold, 'center', true);
  text(ctx, 'SPACE / W — jump (twice with WING FLAP)      S — duck under high knives', FIELD.width / 2, 436, 15, PALETTE.text, 'center', false);
  text(ctx, 'SHIFT — feather dash (smashes hazards, +gap)      Corn feeds your score', FIELD.width / 2, 462, 15, PALETTE.text, 'center', false);
  text(ctx, 'Golden corn pushes the farmer back. 8 upgrades, 5 goals, 3 farmer phases.', FIELD.width / 2, 488, 15, PALETTE.text, 'center', false);
  text(ctx, `6 hazards: carving knife · oven · farm dog · hay bale · pitchfork · bear trap`, FIELD.width / 2, 514, 15, PALETTE.text, 'center', false);
  if (best > 0) text(ctx, `BEST SCORE ${best}`, FIELD.width / 2, 580, 18, PALETTE.gold, 'center', true);
  text(ctx, 'An original game — no borrowed characters, art or music.', FIELD.width / 2, 660, 13, PALETTE.muted, 'center', false);
}

function drawEndStats(ctx, state, y) {
  const rows = [
    ['SCORE', String(state.score)],
    ['DISTANCE', `${Math.floor(state.distance)} m / ${ESCAPE_DISTANCE} m`],
    ['CORN COLLECTED', `${state.corn}  (${state.goldenCorn} golden)`],
    ['KNIVES DODGED', String(state.knivesDodged)],
    ['HAZARDS DODGED', String(state.hazardsDodged)],
    ['UPGRADES', `${state.upgrades.length} / 8`],
    ['GOALS', `${Object.keys(state.goalsDone).length} / 5`],
    ['TIME', `${Math.floor(state.elapsed)} s`],
  ];
  rows.forEach(([label, value], i) => {
    const rowY = y + i * 26;
    text(ctx, label, FIELD.width / 2 - 180, rowY, 15, PALETTE.muted, 'left', true);
    text(ctx, value, FIELD.width / 2 + 180, rowY, 15, PALETTE.text, 'right', true);
  });
  return y + rows.length * 26;
}

function drawOver(ctx, state) {
  drawBackground(ctx, state);
  ctx.fillStyle = 'rgba(30, 8, 6, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const title = state.overReason === 'farmer' ? 'CAUGHT BY THE FARMER!' : 'TOO BATTERED TO RUN!';
  text(ctx, title, FIELD.width / 2, 130, 64, PALETTE.red, 'center', true, FONT_DISPLAY);
  text(ctx, state.overReason === 'farmer'
    ? 'The farmer grabbed you by the drumstick. Thanksgiving dinner is served…'
    : 'The knives, traps and oven wore you down. The farmer did not even have to run.',
  FIELD.width / 2, 172, 17, PALETTE.muted, 'center', false);
  panel(ctx, FIELD.width / 2 - 230, 200, 460, 260);
  const endY = drawEndStats(ctx, state, 232);
  void endY;
  const blink = Math.floor(state.elapsed * 2) % 2 === 0;
  if (blink) text(ctx, 'PRESS R OR CLICK TO RUN AGAIN', FIELD.width / 2, 520, 24, '#fff3d6', 'center', true);
  text(ctx, 'Tip: golden corn pushes the farmer back; dash straight through hazards.', FIELD.width / 2, 580, 14, PALETTE.muted, 'center', false);
}

function drawWin(ctx, state) {
  drawBackground(ctx, state);
  ctx.fillStyle = 'rgba(20, 30, 8, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'ESCAPED!', FIELD.width / 2, 130, 84, PALETTE.gold, 'center', true, FONT_DISPLAY);
  text(ctx, 'You outran the farmer, the dog, the knives and the oven —',
  FIELD.width / 2, 172, 17, PALETTE.text, 'center', false);
  text(ctx, 'and spent Thanksgiving free in the wild woods. Gobble gobble!',
  FIELD.width / 2, 196, 17, PALETTE.text, 'center', false);
  drawTurkey(ctx, FIELD.width / 2 - 390, FIELD.groundY - 150, 130, 110, state.elapsed * 6, false, false, false);
  panel(ctx, FIELD.width / 2 - 230, 220, 460, 260);
  const endY = drawEndStats(ctx, state, 252);
  void endY;
  const blink = Math.floor(state.elapsed * 2) % 2 === 0;
  if (blink) text(ctx, 'PRESS R OR CLICK TO RUN AGAIN', FIELD.width / 2, 530, 24, '#fff3d6', 'center', true);
  text(ctx, 'The farmer is still looking for you. Next time, try beating your score.', FIELD.width / 2, 590, 14, PALETTE.muted, 'center', false);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20, 12, 6, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'PAUSED', FIELD.width / 2, 330, 64, PALETTE.text, 'center', true, FONT_DISPLAY);
  text(ctx, 'Press P or Space to keep running', FIELD.width / 2, 380, 18, PALETTE.muted, 'center', false);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function draw(state, screen, best) {
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * 10 * state.shake, (Math.random() - 0.5) * 10 * state.shake);
    }
    if (screen === SCREEN_TITLE) {
      drawTitle(ctx, state, best);
    } else {
      drawBackground(ctx, state);
      // The farmer, visible when he is close behind.
      const farmerX = state.player.x - state.farmerGap * PX_PER_M;
      if (farmerX > -140) drawFarmer(ctx, farmerX, FIELD.groundY, state.farmerPhase, state.farmerAnim);
      for (const thing of state.things) {
        if (!thing.active) continue;
        if (thing.kind <= KIND_TRAP) drawHazard(ctx, thing, state.elapsed);
        else drawPickup(ctx, thing, state.elapsed);
      }
      // The turkey: blink while invulnerable after a hit.
      const blink = state.player.invulnerable > 0 && Math.floor(state.elapsed * 14) % 2 === 0;
      drawTurkey(
        ctx, state.player.x, state.player.y, state.player.width, state.player.height,
        state.player.runCycle, state.player.ducking, state.player.dashing, blink,
      );
      if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHUD(ctx, state, best);
      if (screen === SCREEN_OVER) drawOver(ctx, state);
      else if (screen === SCREEN_WIN) drawWin(ctx, state);
      else if (screen === SCREEN_PAUSED) drawPaused(ctx);
    }
    ctx.restore();
  }

  return { draw };
}
