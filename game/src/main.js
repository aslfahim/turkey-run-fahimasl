// Harvest Moon Run — boot and the one loop: input is read every frame, the
// world advances in fixed 1/60 s steps (several in a slow frame, none in a
// fast one), and the renderer paints what is there. The game moves between
// four screens: title, play, paused and end.
//
// ?seed=N fixes the run's randomness. ?scene=title|play|play2|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
// ?selftest=win|lose|keys runs an automated check in the page and writes its
// result into #testout and document.title, so headless Chrome can read it.
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE, STEP } from './config.js';
import { createWorld, EVENT_CORN, EVENT_HIT, EVENT_OVER } from './world.js';
import { createInput } from './input.js';
import { createRenderer, BEST_KEY as RENDER_BEST_KEY } from './render.js';
import { createAudio } from './audio.js';
import { autopilotInput, runAutopilot, stageScene } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const scene = params.get('scene');
const selftest = params.get('selftest');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(RENDER_BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(RENDER_BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runScene(name) {
  const staged = stageScene(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, staged.screen, staged.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

/** Automated checks, run in the page so they exercise the real input path. */
function runSelftest(kind) {
  const out = document.createElement('div');
  out.id = 'testout';
  document.body.appendChild(out);
  let result;
  if (kind === 'win' || kind === 'lose') {
    const testWorld = createWorld(7);
    if (kind === 'win') {
      const run = runAutopilot(testWorld, () => false);
      result = {
        kind,
        result: testWorld.state.result,
        distance: Math.floor(testWorld.state.distance),
        score: testWorld.state.score,
        lives: testWorld.state.lives,
        corn: testWorld.state.cornCollected,
        steps: run.steps,
      };
    } else {
      let steps = 0;
      let events = 0;
      for (;;) {
        events = testWorld.step(STEP, { jumpPressed: false, dashHeld: false }, false);
        steps += 1;
        if (events & EVENT_OVER || steps > 300 / STEP) break;
      }
      result = {
        kind,
        result: testWorld.state.result,
        distance: Math.floor(testWorld.state.distance),
        score: testWorld.state.score,
        lives: testWorld.state.lives,
        steps,
      };
    }
  } else if (kind === 'keys') {
    // Real DOM events through the real input listeners: a keydown, a click,
    // and a held Space, each checked against the flags the loop reads.
    const input = createInput(canvas);
    const checks = {};
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowUp' }));
    checks.arrowUpSetsJump = input.jumpPressed === true;
    checks.arrowUpHoldsJump = input.jumpHeld === true;
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowUp' }));
    checks.arrowUpReleasesHold = input.jumpHeld === false;
    canvas.dispatchEvent(new MouseEvent('mousedown', { clientX: 640, clientY: 360, bubbles: true }));
    checks.clickSetsJump = input.jumpPressed === true;
    canvas.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
    checks.spaceHoldsDash = input.dashHeld === true;
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }));
    checks.spaceReleasesDash = input.dashHeld === false;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter' }));
    checks.enterSetsStart = input.startPressed === true;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR' }));
    checks.rSetsRestart = input.restartPressed === true;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM' }));
    checks.mSetsMute = input.mutePressed === true;
    result = { kind, ...checks, pass: Object.values(checks).every(Boolean) };
  } else {
    result = { kind, error: 'unknown selftest' };
  }
  out.textContent = JSON.stringify(result);
  document.title = `SELFTEST ${JSON.stringify(result)}`;
  console.log(`SELFTEST ${JSON.stringify(result)}`);
  window.__selftestDone = true;
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen
  // changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Three lives. Run 1,000 metres.');
  }

  function endGame() {
    screen = SCREEN_END;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    if (world.state.result === 'escaped') audio.escaped();
    else audio.caught();
    announce(world.state.result === 'escaped'
      ? `Escaped! Score ${world.state.score}. Best ${best}.`
      : `Caught. Score ${world.state.score}. Best ${best}.`);
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { jumpPressed: false, dashHeld: false }, true);
      return;
    }
    if (input.jumpPressed) audio.jump();
    const events = world.step(STEP, input, false);
    if (events & EVENT_CORN) audio.corn();
    if (events & EVENT_HIT) {
      audio.hit();
      audio.gobble();
      announce(world.state.lives === 1 ? 'Hit. One life left.' : `Hit. ${world.state.lives} lives left.`);
    }
    if (events & EVENT_OVER) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (input.startPressed && screen === SCREEN_TITLE) startGame();
    else if (input.restartPressed && screen === SCREEN_END) startGame();
    else if (input.jumpPressed && screen === SCREEN_TITLE) startGame();
    else if (input.jumpPressed && screen === SCREEN_END) startGame();
    else if (input.pausePressed && screen === SCREEN_PLAY) {
      screen = 'paused';
      announce('Paused.');
    } else if ((input.pausePressed || input.startPressed) && screen === 'paused') {
      screen = SCREEN_PLAY;
      announce('Playing.');
    } else if (input.mutePressed) {
      audio.toggleMute();
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
    input.consumeEdges();
  }

  // Leaving the tab pauses a running game rather than letting knives fall unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = 'paused';
      announce('Paused.');
    }
  });

  announce('Harvest Moon Run. Press Enter or click to run.');
  requestAnimationFrame(frame);
}

if (selftest) runSelftest(selftest);
else if (scene) runScene(scene);
else runGame();
