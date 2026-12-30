/**
 * The little the site needs from an animation library: a value that can be followed, a spring, and how far a guest
 * has scrolled through something. Values never pass through React, which would draw the page again on every frame.
 */

export type Value = {
  get: () => number;
  set: (to: number) => void;
  /** Calls back on every change. Returns the way to stop. */
  follow: (tell: (now: number) => void) => () => void;
};

export function value(now: number): Value {
  const followers = new Set<(now: number) => void>();
  return {
    get: () => now,
    set: (to) => {
      if (to === now) return;
      now = to;
      for (const tell of followers) tell(now);
    },
    follow: (tell) => {
      followers.add(tell);
      return () => followers.delete(tell);
    },
  };
}

export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Where `x` lies between the stops `from`, read off the matching stops `to`. It holds still beyond the ends. */
export function between(x: number, from: number[], to: number[]) {
  if (x <= from[0]) return to[0];
  for (let i = 1; i < from.length; i++) {
    if (x <= from[i]) return to[i - 1] + ((to[i] - to[i - 1]) * (x - from[i - 1])) / (from[i] - from[i - 1]);
  }
  return to[to.length - 1];
}

/** Pulls a value towards a goal, which may move meanwhile. It rests, and costs nothing, once it is there. */
export function spring(on: Value, { stiffness, damping, rest = 0.0005 }: { stiffness: number; damping: number; rest?: number }) {
  let goal = on.get();
  let speed = 0;
  let frame = 0;
  let last = 0;

  const step = (now: number) => {
    // After a pause the spring carries on from where it was, instead of leaping.
    let left = Math.min(0.064, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    let x = on.get();
    // Short steps keep a stiff spring steady when frames are slow.
    while (left > 0) {
      const dt = Math.min(left, 1 / 240);
      speed += ((goal - x) * stiffness - speed * damping) * dt;
      x += speed * dt;
      left -= dt;
    }
    const there = Math.abs(goal - x) < rest && Math.abs(speed) < rest * 10;
    if (there) speed = 0;
    frame = there ? 0 : requestAnimationFrame(step);
    on.set(there ? goal : x);
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    speed = 0;
  };

  return {
    stop,
    to: (where: number, velocity?: number) => {
      goal = where;
      if (velocity !== undefined) speed = velocity;
      if (frame) return;
      last = 0;
      frame = requestAnimationFrame(step);
    },
    jump: (where: number) => {
      stop();
      goal = where;
      on.set(where);
    },
  };
}

/** The sticky header, which hides the top of the screen. */
const HEADER = 72;

/**
 * Reports how far the page has scrolled through `el`: 0 when its top reaches the header, 1 when its end reaches the
 * foot of the screen. At most once a frame, and only while it is near the screen.
 */
export function scrolled(el: HTMLElement, tell: (progress: number) => void) {
  let frame = 0;
  const read = () => {
    frame = 0;
    const { top, height } = el.getBoundingClientRect();
    const run = height - innerHeight + HEADER;
    tell(run > 0 ? Math.min(1, Math.max(0, (HEADER - top) / run)) : 0);
  };
  const ask = () => {
    if (!frame) frame = requestAnimationFrame(read);
  };
  // Its size changes with the screen, so this covers a turned phone too.
  const size = new ResizeObserver(ask);
  const near = new IntersectionObserver(([entry]) => {
    // Read once more on the way out, so a fast scroll past still reaches the end.
    ask();
    if (entry.isIntersecting) addEventListener("scroll", ask, { passive: true });
    else removeEventListener("scroll", ask);
  });
  read();
  size.observe(el);
  near.observe(el);
  return () => {
    cancelAnimationFrame(frame);
    size.disconnect();
    near.disconnect();
    removeEventListener("scroll", ask);
  };
}
