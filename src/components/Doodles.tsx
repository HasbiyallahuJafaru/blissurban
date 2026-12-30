"use client";

import { useEffect, useRef } from "react";
import bar from "@/content/doodles-bar.json";
import stay from "@/content/doodles-stay.json";
import laundry from "@/content/doodles-laundry.json";
import road from "@/content/doodles-road.json";
import food from "@/content/doodles.json";

/** The colour of the drawings at rest: gold leaf on black. */
const REST = "#c9a227";
const RED = "#e0674f";
const GREEN = "#9bbf6a";
const GOLD = "#f0c85a";
const BROWN = "#c98d5c";
const PLUM = "#c98aa8";
const BLUE = "#8fb3cc";

/** Each set of drawings: its file, its places, and the colour each drawing turns, in the order they lie in the file. */
// prettier-ignore
const FOOD_COLOURS = [
  RED, GOLD, RED, RED, GOLD, BROWN, PLUM, PLUM, PLUM, PLUM, GREEN, GREEN, GREEN, BROWN, BROWN, BROWN,
  RED, RED, RED, GOLD, GREEN, GREEN, GREEN, GREEN, GOLD, GREEN, GREEN, BROWN, GREEN, GREEN, BROWN, GREEN,
];
// prettier-ignore
const BAR_COLOURS = [
  RED, GREEN, GOLD, BROWN, RED, GREEN, BLUE, BROWN, PLUM, GREEN, GOLD, RED, GREEN, GOLD, BLUE, BROWN,
];
// prettier-ignore
const STAY_COLOURS = [
  GOLD, GOLD, BLUE, BLUE, PLUM, GOLD, BROWN, BROWN, RED, RED, GREEN, GREEN, BLUE, BLUE, PLUM, GOLD,
];
// prettier-ignore
const LAUNDRY_COLOURS = [
  BLUE, GOLD, BROWN, BROWN, GOLD, PLUM, GREEN, RED, PLUM, BLUE, RED, BROWN, BLUE, GREEN, GOLD, RED,
];
// prettier-ignore
const ROAD_COLOURS = [
  BROWN, GOLD, RED, BLUE, PLUM, BLUE, RED, GREEN, BROWN, GREEN, GOLD, PLUM, BLUE, RED, GOLD, BROWN,
];
const SETS = {
  food: { src: "/menu/doodles.webp", pattern: food, colours: FOOD_COLOURS },
  bar: { src: "/menu/doodles-bar.webp", pattern: bar, colours: BAR_COLOURS },
  stay: { src: "/menu/doodles-stay.webp", pattern: stay, colours: STAY_COLOURS },
  laundry: { src: "/menu/doodles-laundry.webp", pattern: laundry, colours: LAUNDRY_COLOURS },
  road: { src: "/menu/doodles-road.webp", pattern: road, colours: ROAD_COLOURS },
};
export type DoodleSet = keyof typeof SETS;

/** Height of one canvas. The layer is cut into bands, so only what is on screen takes memory. */
const BAND = 640;
/** How far round the pointer the drawings feel it, and how far they move, in pixels. */
const REACH = 190;
const PUSH = 34;
/** A click sends a ring this far, at this many pixels a second. */
const RING = 620;
const RING_SPEED = 900;

type Doodle = {
  art: number;
  x: number;
  y: number;
  size: number;
  turn: number;
  /** Where it has been pushed to, and how fast it is going. */
  dx: number;
  dy: number;
  dr: number;
  vx: number;
  vy: number;
  vr: number;
  /** 0 is gold, 1 is full colour. */
  colour: number;
};
type Band = { canvas: HTMLCanvasElement; top: number; doodles: Doodle[]; shown: boolean };

/**
 * Gold line drawings on the ground: herbs and spices behind the food, glasses and
 * bottles behind the drinks, what a room holds behind the rooms, washing behind the
 * laundry and the road behind the car hire. They lean out of the pointer's way and take on their own colour near it, and a click or a tap sends
 * a ripple through them. Put it first in a `relative` parent; words that lie on
 * it get the class `clearing`.
 */
export function Doodles({ set = "food", fade = true }: { set?: DoodleSet; fade?: boolean }) {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = layer.current;
    if (!el) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sheet = new Image();
    let tinted: HTMLCanvasElement | null = null;
    let resting: HTMLCanvasElement | null = null;
    let bands: Band[] = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;
    let gone = false;
    let pointer: { x: number; y: number } | null = null;
    let rings: { x: number; y: number; r: number }[] = [];
    const { src, pattern, colours } = SETS[set];
    const { cell } = pattern;
    /** The sheet these lie in, if any. While a sheet is open, only its own drawings move. */
    const dialog = el.closest("dialog");
    /** How dark they are at rest: fainter in a sheet, where there is more to read. */
    const ink = dialog ? 0.12 : 0.24;

    const watch = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const band = bands.find((b) => b.canvas === e.target);
          if (!band) continue;
          band.shown = e.isIntersecting;
          if (band.shown) draw(band);
          // An empty canvas gives its memory back.
          else band.canvas.width = band.canvas.height = 0;
        }
      },
      { rootMargin: "400px 0px" },
    );

    function build() {
      const box = el!.getBoundingClientRect();
      if (!tinted || !box.width || (box.width === width && box.height === height)) return;
      width = box.width;
      height = box.height;
      watch.disconnect();
      const scale = width < 1024 ? 0.72 : 1;
      const w = pattern.width * scale;
      const h = pattern.height * scale;
      const left = (width - w) / 2 - Math.ceil((width - w) / 2 / w) * w;
      bands = Array.from({ length: Math.ceil(height / BAND) }, (_, i) => {
        const canvas = document.createElement("canvas");
        const tall = Math.min(BAND, height - i * BAND);
        canvas.style.cssText = `position:absolute;left:0;top:${i * BAND}px;width:100%;height:${tall}px`;
        return { canvas, top: i * BAND, doodles: [], shown: false };
      });
      for (let ty = -h; ty < height + h; ty += h) {
        for (let tx = left - w; tx < width + w; tx += w) {
          for (const [art, px, py, size, turn] of pattern.places) {
            const d = { art, x: tx + px * scale, y: ty + py * scale, size: size * scale, turn, dx: 0, dy: 0, dr: 0, vx: 0, vy: 0, vr: 0, colour: 0 };
            const room = d.size / 2 + PUSH * 2;
            if (d.x < -room || d.x > width + room) continue;
            // One that lies across a join is drawn by both bands.
            for (const b of bands) if (d.y > b.top - room && d.y < b.top + BAND + room) b.doodles.push(d);
          }
        }
      }
      el!.replaceChildren(...bands.map((b) => b.canvas));
      for (const b of bands) watch.observe(b.canvas);
    }

    function draw({ canvas, top, doodles }: Band) {
      const dpr = Math.min(devicePixelRatio, 2);
      const w = Math.round(width * dpr);
      const h = Math.round(Math.min(BAND, height - top) * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const c = canvas.getContext("2d");
      if (!c || !tinted || !resting) return;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, w, h);
      c.imageSmoothingQuality = "high";
      for (const d of doodles) {
        const size = d.size * (1 + d.colour * 0.14) * dpr;
        const a = d.turn + d.dr;
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        c.setTransform(cos, sin, -sin, cos, (d.x + d.dx) * dpr, (d.y + d.dy - top) * dpr);
        const sx = (d.art % 8) * cell;
        const sy = Math.floor(d.art / 8) * cell;
        if (d.colour < 0.99) {
          c.globalAlpha = ink * (1 - d.colour);
          c.drawImage(resting, sx, sy, cell, cell, -size / 2, -size / 2, size, size);
        }
        if (d.colour > 0.01) {
          c.globalAlpha = d.colour;
          c.drawImage(tinted, sx, sy, cell, cell, -size / 2, -size / 2, size, size);
        }
      }
    }

    // Runs only while something is still moving or changing colour.
    function tick(now: number) {
      frame = 0;
      const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000));
      last = now;
      const box = el!.getBoundingClientRect();
      const px = pointer ? pointer.x - box.left : -1e4;
      const py = pointer ? pointer.y - box.top : -1e4;
      const before = rings.map((r) => r.r);
      for (const r of rings) r.r += RING_SPEED * dt;
      const done = new Map<Doodle, boolean>();
      let busy = rings.length > 0;

      for (const band of bands) {
        if (!band.shown) continue;
        let dirty = false;
        for (const d of band.doodles) {
          let moving = done.get(d);
          if (moving === undefined) {
            const ax = d.x - px;
            const ay = d.y - py;
            const away = Math.hypot(ax, ay) || 1;
            const near = Math.max(0, 1 - away / REACH);
            const pull = near * near * (3 - 2 * near);
            rings.forEach((r, i) => {
              const rx = d.x - r.x;
              const ry = d.y - r.y;
              const far = Math.hypot(rx, ry) || 1;
              if (far <= before[i] || far > r.r || far > RING) return;
              const hit = 1 - far / RING;
              d.vx += (rx / far) * hit * 460;
              d.vy += (ry / far) * hit * 460;
              d.vr += (rx > 0 ? 1 : -1) * hit * 9;
              d.colour = Math.max(d.colour, Math.min(1, hit * 1.5));
            });
            // A spring back to where it was drawn, or to just out of the pointer's way.
            d.vx += (((ax / away) * pull * PUSH - d.dx) * 130 - d.vx * 13) * dt;
            d.vy += (((ay / away) * pull * PUSH - d.dy) * 130 - d.vy * 13) * dt;
            d.vr += (((ax / away) * pull * 0.45 - d.dr) * 110 - d.vr * 11) * dt;
            d.dx += d.vx * dt;
            d.dy += d.vy * dt;
            d.dr += d.vr * dt;
            // Colour comes quickly and leaves slowly, so the pointer trails it.
            const was = d.colour;
            const glow = Math.min(1, pull * 2.2);
            d.colour += (glow - was) * (1 - Math.exp(-dt * (glow > was ? 14 : 1.8)));
            if (pull === 0 && d.colour < 0.004) d.colour = 0;
            moving =
              Math.abs(d.vx) + Math.abs(d.vy) + Math.abs(d.vr) * 20 > 0.6 ||
              Math.abs(d.colour - was) > 0.0004 ||
              (was !== 0 && d.colour === 0);
            done.set(d, moving);
          }
          dirty ||= moving;
        }
        if (dirty) draw(band);
        busy ||= dirty;
      }
      rings = rings.filter((r) => r.r < RING);
      if (busy) wake();
    }
    function wake() {
      if (frame || gone) return;
      if (performance.now() - last > 100) last = performance.now() - 16;
      frame = requestAnimationFrame(tick);
    }

    const inView = () => bands.some((b) => b.shown) && (dialog ? dialog.open : !document.querySelector("dialog[open]"));
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch" || !inView()) return;
      pointer = { x: e.clientX, y: e.clientY };
      wake();
    };
    const press = (e: MouseEvent) => {
      if (!inView() || (e.target as Element).closest("a, button, input, select, textarea, label")) return;
      const box = el.getBoundingClientRect();
      rings.push({ x: e.clientX - box.left, y: e.clientY - box.top, r: 0 });
      wake();
    };
    const leave = () => {
      pointer = null;
      wake();
    };

    const size = new ResizeObserver(build);
    const load = () => {
    if (gone) return;
    sheet.src = src;
    sheet.decode().then(
      () => {
        if (gone) return;
        tinted = tint(sheet, cell, colours);
        resting = tint(sheet, cell, colours.map(() => REST));
        build();
        size.observe(el);
        if (calm) return;
        addEventListener("pointermove", move, { passive: true });
        addEventListener("click", press, { passive: true });
        document.documentElement.addEventListener("pointerleave", leave);
      },
      () => {}, // Without the drawings the page is simply plain.
    );
    };
    // The sheet is fetched as the guest nears the drawings.
    const approach = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        approach.disconnect();
        load();
      },
      { rootMargin: "600px 0px" },
    );
    approach.observe(el);

    return () => {
      gone = true;
      approach.disconnect();
      cancelAnimationFrame(frame);
      watch.disconnect();
      size.disconnect();
      removeEventListener("pointermove", move);
      removeEventListener("click", press);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, [set]);

  return (
    <div aria-hidden className="doodles pointer-events-none absolute inset-0 -z-10 overflow-clip">
      <div ref={layer} className="absolute inset-0" />
      {fade ? (
        <>
          <div className="absolute inset-x-0 top-0 h-40 bg-linear-to-b from-paper" />
          <div className="absolute inset-x-0 bottom-0 h-20 bg-linear-to-t from-paper" />
        </>
      ) : null}
    </div>
  );
}

/** The same drawings, each in its own colour. */
function tint(sheet: HTMLImageElement, cell: number, colours: string[]) {
  const canvas = document.createElement("canvas");
  canvas.width = sheet.naturalWidth;
  canvas.height = sheet.naturalHeight;
  const c = canvas.getContext("2d")!;
  c.drawImage(sheet, 0, 0);
  c.globalCompositeOperation = "source-in";
  // One pass for each colour would clear the rest, so each cell is clipped.
  colours.forEach((colour, i) => {
    c.save();
    c.beginPath();
    c.rect((i % 8) * cell, Math.floor(i / 8) * cell, cell, cell);
    c.clip();
    c.fillStyle = colour;
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.restore();
  });
  return canvas;
}
