// Lowers the sharpness of the plants when a device cannot keep up, so that they keep moving smoothly

const LEVELS = [1, 0.75, 0.6];
const WINDOW = 2; // Seconds
const SLOW = 50; // Frames per second

// Returns a function that takes the seconds since the last frame and gives the share of full sharpness
export function makePace() {
  let level = 0;
  let frames = 0;
  let seconds = 0;
  return (passed) => {
    // A long gap means that the page was hidden, not that it is slow
    if (passed > 1) frames = seconds = 0;
    else {
      frames++;
      seconds += passed;
    }
    if (seconds >= WINDOW) {
      const rate = frames / seconds;
      // Phones that save power show exactly 30 frames; fewer pixels would not change that
      const capped = rate > 29 && rate < 31;
      if (rate < SLOW && !capped && level < LEVELS.length - 1) level++;
      frames = seconds = 0;
    }
    return LEVELS[level];
  };
}
