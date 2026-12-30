import { calm } from "./motion";

/** Pixels a second. Slow enough to read a name as it passes. */
const SPEED = 38;
/** How long it waits after a guest has moved it, in milliseconds. */
const WAIT = 2600;
/** How many times round the row can be pushed by hand before it is put back in the middle. */
const ROUNDS = 40;

/**
 * Makes a row that scrolls sideways go round without end, and drift by itself. It stays a real scroller, so a finger,
 * a wheel or the Tab key still move it, and each item is there only once: the ones that have left on one side are
 * carried round to the other. It holds still while the mouse, a finger or the keyboard is on an item, while one
 * is marked data-open, and while a dialog is open. A row that is too short to fill the screen is left as it is.
 */
export function endless(row: HTMLElement, track: HTMLElement) {
  const items = [...track.children] as HTMLElement[];
  let round = 0; // the width of all items together
  let step = 0; // the width of one
  let at = 0;
  let speed = 0;
  let last = 0;
  let frame = 0;
  let heldUntil = 0;
  let seen = false;
  let touched = false;
  let paused = false;

  /** Carries every item to the round where it is on the screen. */
  const carry = () => {
    items.forEach((item, i) => {
      const turns = Math.ceil((at - step * 2 - i * step) / round);
      const x = `translateX(${turns * round}px)`;
      if (item.style.transform !== x) item.style.transform = x;
    });
  };
  const put = (x: number) => {
    at = x;
    const whole = Math.floor(at);
    row.scrollLeft = whole;
    // A browser scrolls by whole pixels, which would show as a stutter at this speed.
    track.style.transform = `translateX(${whole - at}px)`;
    carry();
  };
  const measure = () => {
    track.dataset.endless = "";
    step = items[0]?.offsetWidth ?? 0;
    const was = round ? (at % round) / round : 0;
    round = step * items.length;
    if (calm() || round < row.clientWidth + step * 3) {
      delete track.dataset.endless;
      track.style.width = track.style.transform = "";
      for (const item of items) item.style.transform = "";
      round = 0;
      return;
    }
    track.style.width = `${round * ROUNDS}px`;
    put((ROUNDS / 2 + was) * round);
  };

  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    const still =
      paused ||
      touched ||
      now < heldUntil ||
      row.querySelector("li:hover, [data-open]") ||
      row.querySelector(":focus-visible") ||
      document.querySelector("dialog[open]");
    // It gathers and loses speed gently.
    speed += ((still ? 0 : SPEED) - speed) * Math.min(1, dt * (still ? 7 : 2));
    if (round && speed > 0.3) put(at + speed * dt);
    frame = seen ? requestAnimationFrame(tick) : 0;
  };

  const scroll = () => {
    if (!round || Math.abs(row.scrollLeft - Math.floor(at)) < 2) return;
    // Someone else moved it.
    at = row.scrollLeft;
    heldUntil = performance.now() + WAIT;
    speed = 0;
    track.style.transform = "";
    carry();
  };
  const settle = () => {
    if (round && (at < round * 4 || at > round * (ROUNDS - 4))) put((ROUNDS / 2) * round + (at % round));
  };
  const down = (e: PointerEvent) => (touched = e.pointerType !== "mouse");
  const up = () => {
    if (touched) heldUntil = performance.now() + WAIT;
    touched = false;
  };

  const size = new ResizeObserver(measure);
  const near = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    last = 0;
    if (seen && !frame) frame = requestAnimationFrame(tick);
  });
  size.observe(row);
  near.observe(row);
  row.addEventListener("scroll", scroll, { passive: true });
  row.addEventListener("scrollend", settle);
  row.addEventListener("pointerdown", down);
  // A finger that starts to scroll is taken over by the browser, which cancels the pointer but not the touch.
  addEventListener("touchend", up);
  addEventListener("pointerup", up);

  return {
    pause: (now: boolean) => (paused = now),
    stop: () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      near.disconnect();
      row.removeEventListener("scroll", scroll);
      row.removeEventListener("scrollend", settle);
      row.removeEventListener("pointerdown", down);
      removeEventListener("touchend", up);
      removeEventListener("pointerup", up);
    },
  };
}
