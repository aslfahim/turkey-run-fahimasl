// Harvest Moon Run — drawing only: the world's state and the current screen
// in, pixels out. The 1280x720 playfield is scaled to fit the window and
// centred. Everything is flat canvas shapes in a warm dusk palette: a violet
// sky, a harvest moon, corn rows, forest silhouettes, fireflies, a turkey with
// a fanned tail and a farmer whose lantern cone sweeps the ground behind it.
import {
  GROUND_Y,
  PALETTE,
  SCREEN_END,
  SCREEN_PLAY,
  SCREEN_TITLE,
  TURKEY,
  TURKEY_X,
  VIEW,
  ZONES,
} from './config.js';
import { KIND_CORN, KIND_FENCE, KIND_HAY, KIND_KNIFE, KIND_OVEN } from './world.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'harvest-moon-run.best';

function hashNoise(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / VIEW.width, height / VIEW.height);
    view.x = (width - VIEW.width * view.scale) / 2;
    view.y = (height - VIEW.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight) {
    const key = `${size}:${weight || 400}`;
    if (!fonts.has(key)) fonts.set(key, `${weight || 400} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function drawSky(state) {
    const zone = ZONES[state.zone];
    const gradient = context.createLinearGradient(0, 0, 0, GROUND_Y);
    gradient.addColorStop(0, zone.sky[0]);
    gradient.addColorStop(0.55, zone.sky[1]);
    gradient.addColorStop(1, zone.sky[2]);
    context.fillStyle = gradient;
    context.fillRect(0, 0, VIEW.width, GROUND_Y + 4);

    // Harvest moon, low and fat, with a soft halo.
    const moonX = 1060;
    const moonY = 118;
    const halo = context.createRadialGradient(moonX, moonY, 10, moonX, moonY, 120);
    halo.addColorStop(0, PALETTE.moonGlow);
    halo.addColorStop(1, 'rgba(255, 233, 176, 0)');
    context.fillStyle = halo;
    context.fillRect(moonX - 120, moonY - 120, 240, 240);
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(moonX, moonY, 46, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(214, 164, 90, 0.5)';
    context.beginPath();
    context.arc(moonX - 14, moonY - 8, 9, 0, Math.PI * 2);
    context.arc(moonX + 12, moonY + 14, 6, 0, Math.PI * 2);
    context.fill();

    // A few early stars up high, and two slow clouds catching the last light.
    context.fillStyle = 'rgba(255, 255, 255, 0.75)';
    for (let index = 0; index < 40; index += 1) {
      const x = hashNoise(index * 3 + 1) * VIEW.width;
      const y = hashNoise(index * 3 + 2) * 150;
      context.fillRect(x, y, 2, 2);
    }
    context.fillStyle = 'rgba(242, 166, 90, 0.35)';
    for (const cloud of [{ x: 200, y: 90 }, { x: 700, y: 60 }]) {
      const cx = ((cloud.x - state.scrollPx * 0.05) % 1400 + 1400) % 1400 - 60;
      context.beginPath();
      context.ellipse(cx, cloud.y, 90, 16, 0, 0, Math.PI * 2);
      context.ellipse(cx + 60, cloud.y + 8, 60, 12, 0, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawScenery(state) {
    // Distant hill line, then a zone-specific silhouette: fences and a barn in
    // the coop yard, corn rows in the field, pines at the forest edge.
    context.fillStyle = 'rgba(38, 20, 52, 0.85)';
    context.beginPath();
    context.moveTo(0, GROUND_Y);
    for (let x = 0; x <= VIEW.width; x += 80) {
      const hill = 470 + Math.sin((x + state.scrollPx * 0.12) * 0.004) * 26;
      context.lineTo(x, hill);
    }
    context.lineTo(VIEW.width, GROUND_Y);
    context.closePath();
    context.fill();

    if (state.zone === 0) {
      // The barn, far off, with one lit window.
      const barnX = 980 - (state.scrollPx * 0.25 % 1600);
      context.fillStyle = '#4a2418';
      context.fillRect(barnX, 470, 150, 130);
      context.beginPath();
      context.moveTo(barnX - 12, 472);
      context.lineTo(barnX + 75, 420);
      context.lineTo(barnX + 162, 472);
      context.closePath();
      context.fill();
      context.fillStyle = '#ffd27a';
      context.fillRect(barnX + 58, 520, 34, 34);
    } else if (state.zone === 1) {
      // Corn rows marching past, taller than the turkey.
      context.strokeStyle = PALETTE.cornStalk;
      context.lineWidth = 5;
      for (let index = 0; index < 14; index += 1) {
        const base = ((index * 97 - state.scrollPx * 0.45) % 1400 + 1400) % 1400 - 60;
        const height = 120 + hashNoise(index * 7) * 60;
        context.beginPath();
        context.moveTo(base, GROUND_Y);
        context.lineTo(base + 8, GROUND_Y - height);
        context.stroke();
        context.fillStyle = PALETTE.cornLeaf;
        context.beginPath();
        context.ellipse(base + 14, GROUND_Y - height * 0.6, 26, 8, -0.5, 0, Math.PI * 2);
        context.fill();
      }
    } else {
      // Pine silhouettes at the forest edge.
      context.fillStyle = 'rgba(16, 24, 20, 0.9)';
      for (let index = 0; index < 12; index += 1) {
        const base = ((index * 131 - state.scrollPx * 0.4) % 1450 + 1450) % 1450 - 80;
        const height = 150 + hashNoise(index * 11) * 90;
        context.beginPath();
        context.moveTo(base, GROUND_Y);
        context.lineTo(base + 34, GROUND_Y - height);
        context.lineTo(base + 68, GROUND_Y);
        context.closePath();
        context.fill();
      }
    }
  }

  function drawGround(state) {
    context.fillStyle = PALETTE.dirt;
    context.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
    context.fillStyle = PALETTE.dirtDark;
    context.fillRect(0, GROUND_Y, VIEW.width, 6);
    // Grass tufts and pebbles scrolling with the world.
    for (let index = 0; index < 46; index += 1) {
      const x = ((index * 173 - state.scrollPx) % 1400 + 1400) % 1400 - 60;
      const y = GROUND_Y + 18 + hashNoise(index * 5) * 84;
      context.strokeStyle = hashNoise(index) > 0.5 ? PALETTE.grass : PALETTE.grassTip;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x - 4, y - 10);
      context.moveTo(x + 4, y);
      context.lineTo(x + 8, y - 9);
      context.stroke();
    }
    // Fireflies, only once the forest is near: they drift and pulse.
    if (state.zone >= 1) {
      for (const fly of state.fireflies) {
        const glow = 0.35 + 0.4 * Math.abs(Math.sin(fly.phase));
        context.fillStyle = `rgba(255, 240, 140, ${glow.toFixed(2)})`;
        context.beginPath();
        context.arc(fly.x, fly.y + Math.sin(fly.phase * 2) * 8, 3, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  /** The turkey: a plump brown body, a fanned tail, a small head with a red
   * wattle, and legs that run in a blur when it dashes. */
  function drawTurkey(state) {
    const turkey = state.turkey;
    if (state.invulnerable > 0 && Math.floor(state.invulnerable * 10) % 2 === 0) return;
    const cx = TURKEY_X + TURKEY.width / 2;
    const feet = turkey.feetY;
    const lean = state.dashing ? 0.16 : 0.05;
    const legSwing = Math.sin(turkey.runPhase) * (turkey.grounded ? 10 : 4);
    context.save();
    context.translate(cx, feet);
    context.rotate(lean);

    // Tail fan: five feathers fanning up behind the body.
    for (let index = -2; index <= 2; index += 1) {
      context.fillStyle = index % 2 === 0 ? PALETTE.turkeyFeather : '#7a4a22';
      context.save();
      context.rotate(index * 0.32);
      context.beginPath();
      context.ellipse(-26, -46, 10, 30, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    // Legs.
    context.strokeStyle = '#e8a33c';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(-6, -14);
    context.lineTo(-6 + legSwing, 0);
    context.moveTo(8, -14);
    context.lineTo(8 - legSwing, 0);
    context.stroke();
    // Body.
    context.fillStyle = PALETTE.turkeyBody;
    context.beginPath();
    context.ellipse(0, -28, 34, 26, 0, 0, Math.PI * 2);
    context.fill();
    // Wing, darker, mid-body.
    context.fillStyle = PALETTE.turkeyWing;
    context.beginPath();
    context.ellipse(-2, -26, 20, 13, -0.3, 0, Math.PI * 2);
    context.fill();
    // Neck and head.
    context.fillStyle = PALETTE.turkeyHead;
    context.beginPath();
    context.ellipse(24, -52, 11, 15, 0.2, 0, Math.PI * 2);
    context.fill();
    // Beak and wattle.
    context.fillStyle = '#e8a33c';
    context.beginPath();
    context.moveTo(32, -56);
    context.lineTo(44, -52);
    context.lineTo(32, -48);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.turkeyWattle;
    context.beginPath();
    context.ellipse(28, -40, 4, 8, 0, 0, Math.PI * 2);
    context.fill();
    // A worried eye, looking back at the farmer.
    context.fillStyle = '#1d1d1d';
    context.beginPath();
    context.arc(20, -56, 3, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  /** The farmer: red shirt, blue overalls, straw hat, and a lantern whose warm
   * cone reaches toward the turkey — the closer he gets, the brighter it is. */
  function drawFarmer(state) {
    const farmerX = TURKEY_X - state.gap;
    if (farmerX < -160) return;
    const feet = GROUND_Y;
    const bob = Math.sin(state.time * 11) * 3;
    const closeness = Math.max(0, 1 - state.gap / 320);

    // Lantern cone first, under the farmer: warm light pooling toward the turkey.
    const cone = context.createLinearGradient(farmerX + 30, feet - 60, farmerX + 240, feet);
    cone.addColorStop(0, `rgba(255, 196, 90, ${0.10 + closeness * 0.22})`);
    cone.addColorStop(1, 'rgba(255, 196, 90, 0)');
    context.fillStyle = cone;
    context.beginPath();
    context.moveTo(farmerX + 30, feet - 62);
    context.lineTo(farmerX + 250, feet - 6);
    context.lineTo(farmerX + 250, feet + 2);
    context.lineTo(farmerX + 30, feet - 46);
    context.closePath();
    context.fill();

    context.save();
    context.translate(farmerX, feet + bob);
    // Legs and overalls.
    context.fillStyle = PALETTE.farmerOveralls;
    context.fillRect(-14, -52, 13, 52);
    context.fillRect(4, -52, 13, 52);
    context.fillRect(-16, -78, 36, 30);
    // Shirt and arms reaching forward.
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(-18, -104, 40, 30);
    context.fillRect(14, -100, 34, 10);
    // Head, hat and beard.
    context.fillStyle = PALETTE.farmerSkin;
    context.beginPath();
    context.arc(4, -118, 15, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#e8e0d0';
    context.beginPath();
    context.arc(4, -106, 12, 0, Math.PI);
    context.fill();
    context.fillStyle = PALETTE.farmerHat;
    context.fillRect(-14, -132, 38, 6);
    context.fillRect(-8, -146, 26, 16);
    // The lantern, swinging in his hand.
    const swing = Math.sin(state.time * 6) * 4;
    context.strokeStyle = '#3a2a1a';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(46, -96);
    context.lineTo(46 + swing, -78);
    context.stroke();
    const glow = context.createRadialGradient(46 + swing, -70, 2, 46 + swing, -70, 26);
    glow.addColorStop(0, 'rgba(255, 214, 120, 0.9)');
    glow.addColorStop(1, 'rgba(255, 214, 120, 0)');
    context.fillStyle = glow;
    context.fillRect(46 + swing - 26, -96, 52, 52);
    context.fillStyle = '#2e2a24';
    context.fillRect(40 + swing, -78, 12, 16);
    context.restore();
  }

  function drawObstacle(obstacle, time) {
    const top = GROUND_Y - obstacle.height;
    if (obstacle.kind === KIND_FENCE) {
      context.fillStyle = PALETTE.fence;
      context.fillRect(obstacle.x, top, obstacle.width, 8);
      context.fillRect(obstacle.x, top + 26, obstacle.width, 8);
      context.fillStyle = PALETTE.fenceDark;
      context.fillRect(obstacle.x + 4, top - 4, 8, obstacle.height + 4);
      context.fillRect(obstacle.x + obstacle.width - 12, top - 4, 8, obstacle.height + 4);
    } else if (obstacle.kind === KIND_HAY) {
      context.fillStyle = PALETTE.hay;
      context.beginPath();
      context.arc(obstacle.x + obstacle.width / 2, GROUND_Y - 8, obstacle.width / 2, Math.PI, 0);
      context.fill();
      context.strokeStyle = PALETTE.hayDark;
      context.lineWidth = 2;
      for (let index = -2; index <= 2; index += 1) {
        context.beginPath();
        context.moveTo(obstacle.x + obstacle.width / 2 + index * 12, GROUND_Y - 6);
        context.lineTo(obstacle.x + obstacle.width / 2 + index * 16, GROUND_Y - obstacle.height + 12);
        context.stroke();
      }
    } else if (obstacle.kind === KIND_OVEN) {
      // The farmhouse oven, door glowing, waiting for a turkey.
      context.fillStyle = PALETTE.oven;
      context.fillRect(obstacle.x, top, obstacle.width, obstacle.height);
      context.fillStyle = '#2b2b33';
      context.fillRect(obstacle.x + 6, top + 6, obstacle.width - 12, 18);
      const flicker = 0.7 + 0.3 * Math.sin(time * 11);
      context.fillStyle = `rgba(255, 122, 42, ${flicker.toFixed(2)})`;
      context.beginPath();
      context.arc(obstacle.x + obstacle.width / 2, top + 62, 20, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#1d1d22';
      context.beginPath();
      context.arc(obstacle.x + obstacle.width / 2, top + 62, 13, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.ovenGlow;
      context.font = 'bold 15px ' + FONT;
      context.textAlign = 'center';
      context.fillText('OVEN', obstacle.x + obstacle.width / 2, top + 96);
    }
  }

  function drawCorn(corn) {
    context.fillStyle = '#f2c94c';
    context.beginPath();
    context.ellipse(corn.x, corn.y, 11, 17, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#c9971f';
    context.lineWidth = 1.5;
    for (let index = -1; index <= 1; index += 1) {
      context.beginPath();
      context.moveTo(corn.x + index * 5, corn.y - 14);
      context.lineTo(corn.x + index * 5, corn.y + 14);
      context.stroke();
    }
    context.fillStyle = '#7d9b3a';
    context.beginPath();
    context.ellipse(corn.x - 8, corn.y + 12, 8, 4, 0.6, 0, Math.PI * 2);
    context.fill();
  }

  function drawKnife(knife) {
    context.save();
    context.translate(knife.x, knife.y);
    context.fillStyle = PALETTE.knifeHandle;
    context.fillRect(-5, 0, 10, 14);
    context.fillStyle = PALETTE.knifeBlade;
    context.beginPath();
    context.moveTo(-7, 14);
    context.lineTo(7, 14);
    context.lineTo(0, 58);
    context.closePath();
    context.fill();
    context.restore();
  }

  function drawParticles(state) {
    for (const particle of state.particles) {
      context.globalAlpha = Math.max(0, particle.life / 0.7);
      context.fillStyle = particle.color;
      context.fillRect(particle.x - 3, particle.y - 3, 6, 6);
    }
    context.globalAlpha = 1;
  }

  function drawHud(state) {
    // Top bar: score left, distance centre with a progress track, lives right.
    context.fillStyle = 'rgba(18, 12, 34, 0.55)';
    context.fillRect(0, 0, VIEW.width, 64);
    text(`SCORE ${state.score}`, 24, 42, 28, '#ffe9b0', 'left', 700);
    const distanceText = `${Math.min(1000, Math.floor(state.distance))} / 1000 m`;
    text(distanceText, VIEW.width / 2, 30, 24, '#ffffff', 'center', 700);
    context.fillStyle = 'rgba(255, 255, 255, 0.25)';
    context.fillRect(VIEW.width / 2 - 160, 40, 320, 8);
    context.fillStyle = '#f2a65a';
    context.fillRect(VIEW.width / 2 - 160, 40, 320 * Math.min(1, state.distance / 1000), 8);
    text(ZONES[state.zone].name, VIEW.width / 2, 62, 13, '#f2c94c', 'center', 700);
    // Lives as hearts.
    text('LIVES', VIEW.width - 190, 42, 20, '#ffffff', 'left', 700);
    for (let life = 0; life < 3; life += 1) {
      const x = VIEW.width - 120 + life * 36;
      const y = 32;
      context.fillStyle = life < state.lives ? '#e5534b' : 'rgba(255, 255, 255, 0.2)';
      context.beginPath();
      context.arc(x, y, 9, 0, Math.PI * 2);
      context.arc(x + 14, y, 9, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.moveTo(x - 7, y + 3);
      context.lineTo(x + 21, y + 3);
      context.lineTo(x + 7, y + 18);
      context.closePath();
      context.fill();
    }
    // Stamina bar, bottom left, labelled with its key.
    text('STAMINA  [SPACE = DASH]', 24, VIEW.height - 24, 16, '#ffe9b0', 'left', 700);
    context.fillStyle = 'rgba(255, 255, 255, 0.25)';
    context.fillRect(24, VIEW.height - 18, 220, 10);
    context.fillStyle = state.stamina > 25 ? '#7dd87d' : '#e5534b';
    context.fillRect(24, VIEW.height - 18, 220 * (state.stamina / 100), 10);
    // Farmer proximity: a warning strip when he is nearly on the turkey.
    if (state.gap < 120 && state.result === null) {
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 8);
      context.fillStyle = `rgba(229, 83, 75, ${0.25 + pulse * 0.3})`;
      context.fillRect(0, 64, VIEW.width, 30);
      text('THE FARMER IS RIGHT BEHIND YOU — DASH!', VIEW.width / 2, 86, 20, '#ffffff', 'center', 700);
    }
  }

  function drawPanel(title, lines, prompt, accent) {
    const width = 680;
    const height = 150 + lines.length * 34 + 70;
    const x = (VIEW.width - width) / 2;
    const y = (VIEW.height - height) / 2;
    context.fillStyle = 'rgba(16, 10, 30, 0.88)';
    context.fillRect(x, y, width, height);
    context.strokeStyle = accent;
    context.lineWidth = 3;
    context.strokeRect(x, y, width, height);
    text(title, VIEW.width / 2, y + 72, 52, accent, 'center', 800);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], VIEW.width / 2, y + 122 + index * 34, 22, '#f5ead6', 'center');
    }
    text(prompt, VIEW.width / 2, y + height - 30, 22, '#f2c94c', 'center', 700);
  }

  function drawTitle(state, best) {
    drawPanel(
      'HARVEST MOON RUN',
      [
        'Thanksgiving is tonight — and YOU are the main course.',
        'Run 1,000 m from the coop, through the cornfield, to the forest.',
        'Jump fences, hay bales and the oven. Dodge the carving knives.',
        'Grab corn to slow the farmer. Dash with SPACE when he closes in.',
        '↑ / W / CLICK to jump    •    SPACE to dash    •    P to pause',
        best > 0 ? `Best escape score: ${best}` : 'No escape yet — tonight is the night.',
      ],
      'Press ENTER or CLICK to run',
      '#f2a65a',
    );
  }

  function drawEnd(state, best) {
    const escaped = state.result === 'escaped';
    const lines = escaped
      ? [
          'You made it to the forest — the farmer goes home hungry.',
          `Distance: 1,000 m   •   Corn grabbed: ${state.cornCollected}`,
          `Final score: ${state.score}   •   Best: ${Math.max(best, state.score)}`,
          'The table is set, but the turkey is not on it.',
        ]
      : [
          'The farmer caught you at the farmhouse door.',
          `You ran ${Math.floor(state.distance)} m of 1,000 m   •   Corn grabbed: ${state.cornCollected}`,
          `Final score: ${state.score}   •   Best: ${Math.max(best, state.score)}`,
          'Thanksgiving dinner is served. Better luck next year.',
        ];
    drawPanel(
      escaped ? 'ESCAPED!' : 'CAUGHT!',
      lines,
      'Press R or CLICK to run again',
      escaped ? '#7dd87d' : '#e5534b',
    );
  }

  /** Paint one frame: sky, scenery, ground, farmer, turkey, items, HUD, panels. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#120e2a';
    context.fillRect(0, 0, canvas.width, canvas.height);
    const shakeX = state.shake > 0 ? (Math.sin(state.time * 90) * 6 * state.shake) : 0;
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y);
    drawSky(state);
    drawScenery(state);
    drawGround(state);
    drawFarmer(state);
    for (const obstacle of state.obstacles) drawObstacle(obstacle, state.time);
    for (const corn of state.corns) drawCorn(corn);
    for (const knife of state.knives) drawKnife(knife);
    drawTurkey(state);
    drawParticles(state);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    drawHud(state);
    if (screen === SCREEN_END) drawEnd(state, best);
    else if (screen === 'paused') {
      drawPanel('PAUSED', ['The knives will wait for you.'], 'Press P to keep running', '#f2c94c');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, BEST_KEY };
}
