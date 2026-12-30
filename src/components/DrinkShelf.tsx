"use client";

/* eslint-disable @next/next/no-img-element -- pre-sized files */
import { useEffect, useRef, useState } from "react";
import type { MenuPhoto, Pictured } from "@/content/menu-photos";
import { endless } from "@/lib/endless";
import { naira } from "@/lib/format";
import { AddToCart } from "./AddToCart";
import { ArrowRight, roundButton } from "./ui";

/** The tall bottles are spread evenly among the cans, so the row never goes flat. */
function spread(drinks: Pictured[]) {
  const tall = (d: Pictured) => (d.photo.tall ?? 1) > 0.6;
  return [drinks.filter(tall), drinks.filter((d) => !tall(d))]
    .flatMap((group) => group.map((d, i) => ({ d, at: (i + 0.5) / group.length })))
    .sort((a, b) => a.at - b.at)
    .map(({ d }) => d);
}

/**
 * The drinks that have a picture, passing along the counter without end.
 * A drink shows its price and its button when it is pointed at, tapped or reached with the keyboard.
 */
export function DrinkShelf({ drinks }: { drinks: Pictured[] }) {
  const shelf = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const glide = useRef<ReturnType<typeof endless>>(undefined);
  const [paused, setPaused] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    if (!shelf.current || !track.current) return;
    glide.current = endless(shelf.current, track.current);
    return () => glide.current?.stop();
  }, [drinks.length]);

  // A tap anywhere else puts the price away.
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!(e.target as Element).closest?.("[data-open]")) setOpen(null);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  if (!drinks.length) return null;
  const move = (by: number) => shelf.current?.scrollBy({ left: by * shelf.current.clientWidth * 0.6, behavior: "smooth" });

  return (
    <div className="shelf">
      <div
        ref={shelf}
        role="region"
        aria-label="Drinks on the bar"
        tabIndex={0}
        className="relative overflow-x-auto overflow-y-clip overscroll-x-contain -outline-offset-4 [scrollbar-width:none]"
      >
        <ul
          ref={track}
          className="flex w-max px-5 data-endless:px-0 pt-(--above) lg:px-[max(3rem,calc((100vw-95rem)/2+3rem))] lg:data-endless:px-0"
        >
          {spread(drinks).map(({ item, photo }, i) => (
            <li
              key={item._id}
              data-open={open === item._id ? "" : undefined}
              onClick={(e) => (e.nativeEvent as PointerEvent).pointerType !== "mouse" && setOpen(item._id)}
              className="group w-44 shrink-0 lg:w-60"
              style={{ "--i": i } as React.CSSProperties}
            >
              <div className="flex h-(--drink) items-end justify-center">
                <Drink photo={photo} height={photo.tall ?? 1} />
              </div>
              <div className="px-3 pb-5 pt-[calc(var(--foot)+1.25rem)] text-center">
                <h3 className="display text-lg leading-snug text-ink">{item.name}</h3>
                {/* Out of sight it cannot be pressed, so the first tap shows the price and never adds a drink. */}
                <div className="drink-price">
                  <p className="tabular display mt-1 text-xl text-gold-deep">{item.onRequest ? "On request" : naira(item.price)}</p>
                  {item.onRequest ? null : (
                    <div className="mt-4">
                      <AddToCart item={item} />
                    </div>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="mx-auto flex max-w-380 px-5 lg:px-12 items-center justify-end gap-2">
        <p className="mr-auto text-[0.85rem] text-ink-2">
          <span className="pointer-coarse:hidden">Point at a drink for its price.</span>
          <span className="pointer-fine:hidden">Tap a drink for its price.</span>
        </p>
        <button
          className={`${roundButton} motion-reduce:hidden`}
          aria-label={paused ? "Let the drinks move" : "Stop the drinks moving"}
          onClick={() => {
            glide.current?.pause(!paused);
            setPaused(!paused);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5" className="size-5">
            <path d={paused ? "M8 5.5v13l10-6.5-10-6.5Z" : "M9 6v12M15 6v12"} />
          </svg>
        </button>
        {/* A finger swipes the counter. A mouse needs these. */}
        <button className={`${roundButton} max-lg:hidden`} aria-label="Earlier drinks" onClick={() => move(-1)}>
          <ArrowRight className="rotate-180" />
        </button>
        <button className={`${roundButton} max-lg:hidden`} aria-label="More drinks" onClick={() => move(1)}>
          <ArrowRight />
        </button>
      </div>
    </div>
  );
}

function Drink({ photo, height }: { photo: MenuPhoto; height: number }) {
  // The hotel's own photograph is a rectangle, so it leans on the bar as a small print.
  if (photo.kind !== "drink") {
    return (
      <img
        src={photo.src}
        srcSet={photo.srcSet}
        sizes="9rem"
        alt=""
        loading="lazy"
        decoding="async"
        className="aspect-3/4 w-36 border border-gold/40 object-cover shadow-xl"
      />
    );
  }
  return (
    <span className="relative block max-w-[82%]" style={{ height: `${height * 100}%` }}>
      <span className="drink-shadow" />
      <span className="drink-mirror">
        <img src={photo.src} alt="" loading="lazy" decoding="async" />
      </span>
      <span className="block h-full origin-bottom transition-transform duration-500 ease-settle group-hover:scale-[1.04]">
        <img src={photo.src} alt="" loading="lazy" decoding="async" className="h-full w-auto max-w-none" />
        <span className="drink-glint" style={{ "--shape": `url("${photo.src}")` } as React.CSSProperties} />
      </span>
    </span>
  );
}
