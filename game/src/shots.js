// Harvest Moon Run — the staged scenes behind ?scene=title|play|play2|end.
// Each one plays the real rules forward from a fresh world, steered by a
// simple autopilot (jump the fence that is about to arrive, dash when the
// farmer closes in, hop for a high corn arc), so the frame is what a real run
// looks like and the same seed always gives the same frame.
import { GROUND_Y, STEP, TURKEY_X } from './config.js';
import { EVENT_OVER } from './config.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './config.js';

const TITLE_SECONDS = 5;
const PLAY_TARGET_METRES = 420;
const PLAY2_TARGET_METRES = 780;
const END_LIMIT_SECONDS = 300;

/**
 * The autopilot's jump call: the nearest ground obstacle close enough that
 * the turkey must already be leaving the ground, or a falling knife about to
 * land on the turkey's head, or a high corn arc worth hopping for.
 */
export function autopilotInput(state) {
  const turkey = state.turkey;
  const input = { jumpPressed: false, dashHeld: false };
  const speed = state.speed;
  const front = TURKEY_X + 66;

  let nearest = null;
  for (const obstacle of state.obstacles) {
    if (obstacle.x + obstacle.width < front) continue;
    if (nearest === null || obstacle.x < nearest.x) nearest = obstacle;
  }
  // Jump timing: leave the ground late enough that the obstacle has passed
  // under the turkey before it comes back down. The safe gap shrinks with
  // the obstacle's width: a wide oven needs a later jump than a thin fence.
  // (Airtime ~0.83 s; the turkey is above an obstacle's top for ~0.55 s of it.)
  if (nearest !== null && turkey.grounded) {
    const gapPx = nearest.x - front;
    const mustJumpBy = state.speed * 0.62 - 58 - nearest.width;
    if (gapPx <= mustJumpBy && gapPx > -8) {
      input.jumpPressed = true;
    }
  }
  // Never hop for corn or dodge a knife while a fence is about to arrive:
  // the jump it needs comes first.
  const obstacleNear = nearest !== null && nearest.x - front < 500;
  if (!input.jumpPressed && turkey.grounded && !obstacleNear) {
    for (const knife of state.knives) {
      if (knife.stuck > 0) continue;
      const above = knife.x > TURKEY_X - 10 && knife.x < TURKEY_X + 76;
      if (above && knife.y > GROUND_Y - 320 && knife.y < GROUND_Y - 60) {
        input.jumpPressed = true;
        break;
      }
    }
  }
  if (!input.jumpPressed && turkey.grounded && !obstacleNear) {
    for (const corn of state.corns) {
      if (corn.y < GROUND_Y - 100 && corn.x > front && corn.x - front < 130) {
        input.jumpPressed = true;
        break;
      }
    }
  }
  // Dash whenever the farmer is breathing down the turkey's neck and there is
  // stamina to spend; never dash into a jump.
  if (state.gap < 150 && state.stamina > 25 && turkey.grounded && !input.jumpPressed) {
    input.dashHeld = true;
  }
  return input;
}

/** Run the autopilot forward until `stop` says so, or the run ends. */
export function runAutopilot(world, stop) {
  let steps = 0;
  for (;;) {
    const events = world.step(STEP, autopilotInput(world.state), false);
    steps += 1;
    if (events & EVENT_OVER) return { over: true, steps };
    if (stop(world.state)) return { over: false, steps };
    if (steps > END_LIMIT_SECONDS / STEP) return { over: false, steps };
  }
}

/**
 * Set `world` to the named scene (title, play, play2 or end; any other name
 * is title) and return the screen to draw over it and the best score to show.
 */
export function stageScene(name, world) {
  world.reset();
  if (name === 'play') {
    runAutopilot(world, (state) => state.distance >= PLAY_TARGET_METRES);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'play2') {
    runAutopilot(world, (state) => state.distance >= PLAY2_TARGET_METRES);
    // The forest shot shows the chase at its tensest: the farmer close behind.
    world.state.gap = 92;
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    runAutopilot(world, () => false);
    return { screen: SCREEN_END, best: world.state.score };
  }
  for (let index = 0; index < TITLE_SECONDS / STEP; index += 1) {
    world.step(STEP, { jumpPressed: false, dashHeld: false }, true);
  }
  // The title shot frames the chase: the farmer close enough to see, lantern lit.
  world.state.gap = 210;
  return { screen: SCREEN_TITLE, best: 0 };
}
