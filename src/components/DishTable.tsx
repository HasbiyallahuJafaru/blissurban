"use client";

/* eslint-disable @next/next/no-img-element -- pre-sized files with their own srcSet */
import { useEffect, useRef, useState } from "react";
import type { Pictured } from "@/content/menu-photos";
import { naira } from "@/lib/format";
import { calm, spring, value, type Value } from "@/lib/motion";
import { AddToCart } from "./AddToCart";
import { ArrowRight, roundButton } from "./ui";

/** Ten places are laid round the table. A longer menu takes turns at them. */
const PLACES = 10;
/** Fewer dishes are spread evenly, so the table has no gap. */
const places = (n: number) => (n < 4 ? PLACES : Math.min(PLACES, n));
const TILT = 52;

/**
 * How the table is seen in the picture of it on the home page (scripts/serving-table.pipe): from 36 degrees above, at
 * 2.2 times its width. The dishes only stand on the wood while these match the camera there.
 */
const SERVED_TILT = 54;
const SERVED_EYE = 2.2;

/** How far dish `i` is from the front, going the short way round. */
function away(i: number, turn: number, n: number) {
  const d = i - turn;
  return n < 4 ? d : d - n * Math.round(d / n);
}

/**
 * A round table seen from a chair, with every dish on it. Drag or press the
 * arrows to turn it. The dish at the front tips up towards the guest.
 *
 * `served` stands the dishes, modelled in 3D, on the picture of a three-legged table instead, with the words on its left and the dish in
 * front on its right.
 */
export function DishTable({ dishes, children, served = false }: { dishes: Pictured[]; children?: React.ReactNode; served?: boolean }) {
  const n = dishes.length;
  const [{ turn, pull }] = useState(() => {
    const turn = value(0);
    return { turn, pull: spring(turn, { stiffness: 90, damping: 19 }) };
  });
  useEffect(() => pull.stop, [pull]);
  const [front, setFront] = useState(0);
  const dragged = useRef(false);
  /** The finger or pointer that holds the table: where it started, where it was last, and its speed in pixels a second. */
  const hold = useRef<{ id: number; from: number; x: number; at: number; speed: number } | null>(null);
  const dish = dishes[front];
  const table = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!table.current) return;
    const watch = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "600px 0px" });
    watch.observe(table.current);
    return () => watch.disconnect();
  }, []);

  // The table turns a little, once, as it comes into sight, to show that it does.
  useEffect(() => {
    if (!served || !table.current || n < 4) return;
    const watch = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        watch.disconnect();
        if (calm() || turn.get() !== 0) return;
        setFront(2);
        pull.to(2);
      },
      { threshold: 0.55 },
    );
    watch.observe(table.current);
    return () => watch.disconnect();
  }, [served, n, pull, turn]);

  const settle = (to: number, velocity = 0) => {
    const goal = n < 4 ? Math.min(n - 1, Math.max(0, Math.round(to))) : Math.round(to);
    setFront(((goal % n) + n) % n);
    if (calm()) pull.jump(goal);
    else pull.to(goal, velocity);
  };
  const step = (by: number) => settle(Math.round(turn.get()) + by);

  const release = (e: React.PointerEvent, thrown: boolean) => {
    const h = hold.current;
    if (h?.id !== e.pointerId) return;
    hold.current = null;
    if (!dragged.current) return;
    // Held still before letting go, it is not thrown.
    const v = thrown && e.timeStamp - h.at < 80 ? -h.speed / 190 : 0;
    settle(turn.get() + v * 0.22, v);
    // The click that ends a drag must not also pick a dish.
    setTimeout(() => (dragged.current = false), 0);
  };

  // A menu without pictures yet still needs its heading.
  if (!dish) return <>{children}</>;

  return (
    <div
      className={`grid items-center ${
        served ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.75fr)_minmax(0,0.85fr)] lg:gap-x-6" : "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
      }`}
    >
      <div className={served ? "contents" : "contents lg:block"}>
        <div className="clearing max-lg:order-1">{children}</div>

        <div className={`clearing z-10 max-lg:order-3 ${served ? "lg:order-3" : "lg:mt-12"}`} role="group" aria-label="The dish in front of you">
          <div key={dish.item._id} aria-live="polite" className="min-h-26 max-lg:text-center lg:min-h-40">
            <h3 className={`swap display text-2xl leading-tight text-ink ${served ? "xl:text-[2.1rem]" : "lg:text-[2.1rem]"}`}>
              {/* A long name may break after a slash. */}
              {dish.item.name.replaceAll("/", "/\u200b")}
            </h3>
            <p className="swap mx-auto mt-1 max-w-sm leading-snug text-ink-2 lg:mx-0 lg:mt-2 lg:leading-relaxed" style={{ "--i": 1 } as React.CSSProperties}>
              {dish.item.description ?? dish.item.category}
            </p>
            <p className="swap tabular display mt-1.5 text-xl text-gold-deep lg:mt-3 lg:text-2xl" style={{ "--i": 2 } as React.CSSProperties}>
              {dish.item.onRequest ? <span className="text-ink-2">Price on request</span> : naira(dish.item.price)}
            </p>
          </div>
          <div className="mt-3 flex items-center gap-2 lg:mt-4 max-lg:justify-center">
            <button className={roundButton} aria-label="Previous dish" onClick={() => step(-1)}>
              <ArrowRight className="rotate-180" />
            </button>
            <button className={roundButton} aria-label="Next dish" onClick={() => step(1)}>
              <ArrowRight />
            </button>
            {dish.item.onRequest ? null : (
              <span className="ml-2">
                <AddToCart key={dish.item._id} item={dish.item} />
              </span>
            )}
          </div>
        </div>
      </div>

      <div
        ref={table}
        role="group"
        aria-label="Dishes on the table"
        /* Not quite opaque, so it is drawn as a layer of its own. Otherwise Chrome cuts the far plates off,
           as if the sticky header covered them. */
        className={`@container relative opacity-[0.999] cursor-grab touch-pan-y select-none active:cursor-grabbing max-lg:-mx-5 ${served ? "order-2" : "overflow-x-clip max-lg:order-2 lg:-mr-12"}`}
        onPointerDown={(e) => {
          if (e.button === 0 && e.isPrimary) hold.current = { id: e.pointerId, from: e.clientX, x: e.clientX, at: e.timeStamp, speed: 0 };
        }}
        onPointerMove={(e) => {
          const h = hold.current;
          if (!h || h.id !== e.pointerId) return;
          if (!dragged.current) {
            if (Math.abs(e.clientX - h.from) < 4) return;
            dragged.current = true;
            h.x = e.clientX;
            pull.stop();
            e.currentTarget.setPointerCapture(e.pointerId);
          }
          const moved = e.clientX - h.x;
          const time = Math.max(1, e.timeStamp - h.at);
          h.speed += ((moved / time) * 1000 - h.speed) * Math.min(1, time / 40);
          h.x = e.clientX;
          h.at = e.timeStamp;
          turn.set(turn.get() - moved / 190);
        }}
        onPointerUp={(e) => release(e, true)}
        onPointerCancel={(e) => release(e, false)}
      >
        {/* --table is the width of the table top. Everything else follows from it. On a phone it is sized by the
            height of the screen too, so the whole table, the dish and its buttons are on one screen. */}
        <div
          className={
            served
              ? "served relative mx-auto w-full"
              : "relative mx-auto h-[calc(var(--table)*0.8)] w-full [--table:min(92cqw,max(15rem,125svh-31.25rem),38rem)] lg:h-[calc(var(--table)*0.86)] lg:[--table:min(88cqw,56rem)]"
          }
          style={
            served
              ? { perspective: `calc(var(--table) * ${SERVED_EYE})`, perspectiveOrigin: "50% var(--middle)" }
              : { perspective: "1500px", perspectiveOrigin: "50% 20%" }
          }
        >
          {served ? (
            <picture>
              <source media="(max-width: 40rem)" srcSet="/table/table-small.webp" />
              <img src="/table/table.webp" width={1256} height={1350} alt="" loading="lazy" decoding="async" draggable={false} className="served-table" />
            </picture>
          ) : null}
          <div
            className="absolute left-1/2 size-[var(--table)]"
            style={{
              top: served ? "var(--middle)" : "46%",
              transform: `translate(-50%, -50%) rotateX(${served ? SERVED_TILT : TILT}deg)`,
              transformStyle: "preserve-3d",
            }}
          >
            {served ? null : (
              <>
                <div
                  className="absolute -inset-[7%] bg-[radial-gradient(closest-side,rgb(0_0_0/0.85)_80%,rgb(0_0_0/0.3)_92%,transparent)]"
                  style={{ transform: "translate3d(0, 5%, -50px)" }}
                />
                <div className="absolute inset-0 rounded-full bg-[linear-gradient(90deg,#6d5317,#e0c76a_30%,#8a6a1e_60%,#c9a227)]" style={{ transform: "translateZ(-14px)" }} />
                <div className="absolute inset-0 table-top rounded-full" />
                <Runner turn={turn} step={360 / places(n)} />
              </>
            )}
            {dishes.map((d, i) => (
              <Place
                key={d.item._id}
                dish={d}
                i={i}
                n={n}
                turn={turn}
                near={near}
                served={served}
                isFront={i === front}
                isNear={Math.abs(away(i, front, n)) <= 1}
                onPick={() => {
                  if (!dragged.current) settle(turn.get() + away(i, turn.get(), n));
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** The raised ring in the middle, marked so that turning is visible. */
function Runner({ turn, step }: { turn: Value; step: number }) {
  const ring = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      turn.follow((t) => {
        if (ring.current) ring.current.style.transform = `translateZ(1px) rotate(${t * step}deg)`;
      }),
    [turn, step],
  );
  return (
    <div
      ref={ring}
      aria-hidden
      style={{ transform: "translateZ(1px)" }}
      className="absolute inset-[31%] rounded-full bg-[conic-gradient(#8a6a1e,#e0c76a,#a8842c,#f0e0b0,#8a6a1e,#c9a227,#8a6a1e)] shadow-[0_0_0_1px_#5d4612,0_0_0_6px_#1a110b,0_0_0_7px_#a8842c]"
    />
  );
}

type PlaceProps = {
  dish: Pictured;
  i: number;
  n: number;
  turn: Value;
  /** The table is on screen or close to it. */
  near: boolean;
  served: boolean;
  isFront: boolean;
  /** At the front or beside it, where the plate is large enough to need the big file. */
  isNear: boolean;
  onPick: () => void;
};

/**
 * The same on the three-legged table. A dish there is a picture that faces the guest, taken as if from the middle of the
 * table. At the front we look into it a little more, and at the back a little less.
 */
function standServed(i: number, t: number, n: number) {
  const d = away(i, t, n);
  const angle = (d / places(n)) * 2 * Math.PI;
  const near = Math.max(0, 1 - Math.abs(d));
  const lift = near * near * (3 - 2 * near);
  const x = Math.sin(angle) * 0.36;
  const y = Math.cos(angle) * 0.36 - lift * 0.025;
  const up = ((90 - SERVED_TILT) * Math.PI) / 180;
  const seen = Math.sin(Math.atan2(SERVED_EYE * Math.sin(up), SERVED_EYE * Math.cos(up) - y)) / Math.sin(up);
  const size = 1 + lift * 0.3;
  return {
    transform: `translate(-50%, -50%) translate3d(calc(var(--table) * ${x.toFixed(4)}), calc(var(--table) * ${y.toFixed(4)}), 0) rotateX(${-SERVED_TILT}deg) scale(${size.toFixed(3)}, ${(size * seen).toFixed(3)})`,
    opacity: n <= PLACES ? "1" : Math.min(1, Math.max(0, (PLACES / 2 - Math.abs(d)) / 0.4)).toFixed(3),
  };
}

/** Where dish `i` stands on the table, and how clearly it shows, when the table is turned to `t`. */
function stand(i: number, t: number, n: number, served: boolean) {
  if (served) return standServed(i, t, n);
  const d = away(i, t, n);
  const angle = (d / places(n)) * 2 * Math.PI;
  // 1 at the front of the table, 0 by the next place round.
  const near = Math.max(0, 1 - Math.abs(d));
  const lift = near * near * (3 - 2 * near);
  const x = Math.sin(angle) * 36;
  const y = Math.cos(angle) * 36;
  return {
    transform: `translate(-50%, -50%) translate3d(calc(var(--table) * ${(x / 100).toFixed(4)}), calc(var(--table) * ${(y / 100).toFixed(4)}), calc(4px + min(90px, var(--table) * 0.17) * ${lift.toFixed(3)})) rotateX(${(-lift * (TILT - 8)).toFixed(2)}deg) scale(${(1 + lift * 0.42).toFixed(3)})`,
    // With more dishes than places, the ones at the back wait their turn out of sight.
    opacity: n <= PLACES ? "1" : Math.min(1, Math.max(0, (PLACES / 2 - Math.abs(d)) / 0.4)).toFixed(3),
  };
}

function Place({ dish, i, n, turn, near, served, isFront, isNear, onPick }: PlaceProps) {
  const plate = useRef<HTMLButtonElement>(null);
  useEffect(
    () =>
      turn.follow((t) => {
        if (plate.current) Object.assign(plate.current.style, stand(i, t, n, served));
      }),
    [turn, i, n, served],
  );

  return (
    <button
      ref={plate}
      /* Where it stands at first. From then on it is moved directly. */
      style={stand(i, 0, n, served)}
      onClick={onPick}
      tabIndex={-1}
      aria-label={`Bring ${dish.item.name} to the front`}
      aria-current={isFront || undefined}
      className={`absolute left-1/2 top-1/2 aspect-square rounded-full ${served ? "w-[29%]" : "w-[21%]"}`}
    >
      {served && dish.photo.shot ? (
        <>
          <span aria-hidden className="absolute inset-x-[7%] bottom-[20%] top-[30%] bg-[radial-gradient(closest-side,rgb(0_0_0/0.75)_55%,transparent)]" />
          <img
            loading="lazy"
            src={dish.photo.shot.small}
            srcSet={`${dish.photo.shot.small} 280w, ${dish.photo.shot.large} 560w`}
            sizes={isNear ? "(min-width: 64rem) 16rem, 8rem" : "(min-width: 64rem) 12rem, 7rem"}
            alt=""
            draggable={false}
            decoding="async"
            className="relative size-full"
          />
        </>
      ) : (
        <>
      <span
        aria-hidden
        className="absolute -inset-[4%] translate-y-[6%] bg-[radial-gradient(closest-side,rgb(0_0_0/0.8)_84%,transparent)]"
      />
      <img
        loading="lazy"
        src={dish.photo.small ?? dish.photo.src}
        srcSet={dish.photo.srcSet}
        sizes={isNear ? "(min-width: 64rem) 17rem, 7rem" : "(min-width: 64rem) 10rem, 4rem"}
        alt=""
        draggable={false}
        /* The light file shows until the large one has arrived. */
        style={{ backgroundImage: near && dish.photo.small ? `url("${dish.photo.small}")` : undefined }}
        decoding="async"
        className="relative size-full rounded-full bg-cover object-cover shadow-[0_0_0_2px_#c9a227]"
      />
        </>
      )}
    </button>
  );
}
