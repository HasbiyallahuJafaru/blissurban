"use client";

import { useId, useState, type ReactNode } from "react";

type Amenity = { icon: string; title: string; body: string };

/** The parts of the drawing, by the icon each amenity carries in the Studio. */
const PARTS: Record<string, ReactNode> = {
  // Power: every bedroom window.
  power: [160, 220, 280].flatMap((y, row) =>
    [368, 416, 464, 512, 560].map((x, col) => (
      <g key={`${x}-${y}`} style={{ "--i": (row * 7 + col * 4) % 11 } as React.CSSProperties}>
        <rect className="fill" x={x} y={y} width="32" height="40" />
        <path d={`M${x + 16} ${y}v40M${x - 4} ${y + 45}h40`} />
      </g>
    )),
  ),
  // Parking: the gate, its two lamps, and a car inside.
  gate: (
    <>
      <path d="M60 430v-74h14v74M190 430v-74h14v74M74 378q58-28 116 0M74 416h116" />
      <path d="M88 372v58M102 367v63M117 364v66M147 364v66M162 367v63M176 372v58M132 363v67" />
      <circle className="fill" cx="67" cy="347" r="7" />
      <circle className="fill" cx="197" cy="347" r="7" />
      <g className="car">
        <path
          className="fill"
          d="M216 419q0-10 10-12l14-3q12-15 28-15h18q14 0 24 15l12 3q8 2 8 12v4h-9a10 10 0 0 0-20 0h-43a10 10 0 0 0-20 0z"
        />
        <path d="M246 404q10-11 22-11h8v11zM282 393h4q10 1 17 11h-21z" />
        <circle cx="248" cy="423" r="7" />
        <circle cx="311" cy="423" r="7" />
      </g>
    </>
  ),
  // Wi-Fi: the mast on the roof.
  signal: (
    <>
      <path d="M560 98V62M550 98l10-22 10 22" />
      <circle className="fill" cx="560" cy="57" r="4" />
      <path className="wave" style={{ "--i": 0 } as React.CSSProperties} d="M549 46a15 15 0 0 1 22 0" />
      <path className="wave" style={{ "--i": 1 } as React.CSSProperties} d="M540 37a27.5 27.5 0 0 1 40 0" />
      <path className="wave" style={{ "--i": 2 } as React.CSSProperties} d="M531 28a40 40 0 0 1 58 0" />
    </>
  ),
  // The kitchen: a pot in the window, and the moon.
  pot: (
    <>
      <rect className="fill" x="524" y="362" width="80" height="50" />
      <path d="M546 391h36v11a5 5 0 0 1-5 5h-26a5 5 0 0 1-5-5zM541 391h46" />
      <path className="steam" d="M556 385q-4-5 0-9t0-9M564 385q-4-5 0-9t0-9M572 385q-4-5 0-9t0-9" />
      <path className="fill" d="M806 74a30 30 0 1 0 30 42a26 26 0 0 1-30-42z" />
    </>
  ),
  // Airport pickup: a plane, and the way from it to the hotel's car.
  key: (
    <>
      <g className="plane">
        <path
          className="fill"
          transform="translate(150 96) rotate(112) scale(2.7) translate(-11.5 -12)"
          d="M21 16v-2l-8-5V3.500a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.500V19l-2 1.500V22l3.5-1 3.5 1v-1.500L13 19v-5.500z"
        />
      </g>
      <path className="route" pathLength="1" d="M192 116C262 146 279 230 279 372" />
    </>
  ),
  // Laundry: a shirt, a towel and trousers on the line.
  broom: (
    <>
      <path d="M720 430V334M900 430V334M720 340q90 16 180 0" />
      <g className="cloth" style={{ "--i": 0 } as React.CSSProperties}>
        <path className="fill" d="M736 346l8-4q8 6 16 0l8 4 10 14-8 5-5-6v34h-26v-34l-5 6-8-5z" />
      </g>
      <g className="cloth" style={{ "--i": 1 } as React.CSSProperties}>
        <path className="fill" d="M796 347h30v44h-30z" />
        <path d="M796 380h30" />
      </g>
      <g className="cloth" style={{ "--i": 2 } as React.CSSProperties}>
        <path className="fill" d="M855 345h22l4 52h-11l-4-34-4 34h-11z" />
      </g>
    </>
  ),
};

/** Where a pointer finds each part: the drawing's lines alone are too thin to hit. */
const REACH: Record<string, [x: number, y: number, width: number, height: number]> = {
  power: [345, 150, 270, 190],
  gate: [40, 325, 292, 110],
  signal: [515, 0, 90, 98],
  pot: [515, 345, 105, 85],
  key: [90, 40, 220, 270],
  broom: [700, 320, 220, 115],
};

/** The hotel in one line drawing. Each amenity is a part of it, and pointing at either lights both. */
export function HotelDrawing({ amenities }: { amenities: Amenity[] }) {
  const [at, setAt] = useState(0);
  const id = useId();
  const lit = amenities[at]?.icon;

  return (
    <div>
      {/* The names below do the same for keyboards and screen readers. */}
      <svg viewBox="0 0 960 440" aria-hidden className="hotel -mx-5 block w-[calc(100%+2.5rem)] sm:mx-auto sm:w-full sm:max-w-5xl">
        <g className="shell">
          <path d="M10 430h940M340 430V110h280v320M330 98h300v12H330zM340 345h280" />
          <path d="M456 430v-60h48v60M480 370v60M440 370h80l-7-13h-66z" />
          <path d="M356 362h80v50h-80zM383 362v50M409 362v50" />
          <text x="480" y="140" textAnchor="middle" className="display">
            Bliss Urban
          </text>
        </g>
        {Object.entries(PARTS).map(([name, part]) => (
          <g key={name} className="part" data-lit={name === lit || undefined}>
            {part}
          </g>
        ))}
        {amenities.map((a, i) => {
          const box = REACH[a.icon];
          if (!box) return null;
          const [x, y, width, height] = box;
          return (
            <rect
              key={a.title}
              {...{ x, y, width, height }}
              fill="transparent"
              className="cursor-pointer"
              onPointerEnter={() => setAt(i)}
              onClick={() => setAt(i)}
            />
          );
        })}
      </svg>

      <div className="mt-8 grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:mt-10 lg:grid-cols-6">
        {amenities.map((a, i) => (
          <button
            key={a.title}
            aria-pressed={i === at}
            aria-describedby={`${id}-${i}`}
            onPointerEnter={(e) => e.pointerType === "mouse" && setAt(i)}
            onFocus={() => setAt(i)}
            onClick={() => setAt(i)}
            className="display min-h-12 py-2 text-left text-lg leading-tight text-ink-3 transition-colors duration-300 hover:text-ink aria-pressed:text-gold-bright"
          >
            {a.title}
          </button>
        ))}
      </div>

      {/* The answers share one row, so the page does not move between them. On a wide screen each lies under its name. */}
      <div className="mt-4 grid gap-x-6 lg:mt-2 lg:grid-cols-6">
        {amenities.map((a, i) => (
          <p
            key={a.title}
            id={`${id}-${i}`}
            style={{ "--column": i + 1 } as React.CSSProperties}
            className={`col-start-1 row-start-1 max-w-xl text-lg leading-relaxed text-ink-2 transition duration-300 lg:col-start-(--column) lg:text-[0.95rem] ${
              i === at ? "" : "invisible opacity-0"
            }`}
          >
            {a.body}
          </p>
        ))}
      </div>
    </div>
  );
}
