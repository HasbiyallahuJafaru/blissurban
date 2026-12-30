"use client";

import { useImperativeHandle, useRef, useState, type Ref } from "react";
import { calm } from "@/lib/motion";
import type { Source } from "@/sanity/lib/image";
import { Plate } from "./Plate";
import { ArrowRight, roundButton } from "./ui";

export type Shot = { full: Source; thumb: Source | null };
export type GalleryHandle = {
  /** To the photo the guest pressed, or the first, at once. */
  reset: (at?: number) => void;
  /** The frame of the photo in view. */
  photo: () => HTMLElement | null;
};

/** One large photo with the other views of the same room laid out under it. Swipe it, or press a view. */
export function Gallery({
  name,
  shots,
  primed,
  placeholder,
  ref,
}: {
  name: string;
  shots: Shot[];
  /** Nothing is fetched before this. */
  primed: boolean;
  /** Stands in for the photo it opens at until that has loaded. */
  placeholder: string;
  ref: Ref<GalleryHandle>;
}) {
  const strip = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const [first, setFirst] = useState(0);
  const many = shots.length > 1;

  useImperativeHandle(ref, () => ({
    reset(at = 0) {
      setFirst(at);
      setActive(at);
      strip.current?.scrollTo({ left: at * strip.current.clientWidth, behavior: "instant" });
    },
    photo: () => (strip.current?.children[active] as HTMLElement | undefined) ?? null,
  }));

  const show = (i: number) => {
    const el = strip.current;
    el?.scrollTo({ left: i * el.clientWidth, behavior: calm() ? "instant" : "smooth" });
  };

  return (
    <div className="flex h-full flex-col gap-2 p-2 lg:gap-3 lg:p-3">
      <div className="relative h-[40svh] phone-tall:h-[min(32svh,100svh-26rem)] overflow-clip rounded-[1.1rem] lg:h-auto lg:min-h-0 lg:flex-1">
        <ul
          ref={strip}
          tabIndex={many ? 0 : undefined}
          aria-label={`Photos of ${name}`}
          onScroll={(e) => setActive(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          className="flex h-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] -outline-offset-4"
        >
          {(shots.length ? shots : [null]).map((shot, i) => (
            <li
              key={shot?.full.src ?? "empty"}
              className="h-full w-full shrink-0 snap-start overflow-hidden rounded-[1.1rem] bg-paper-2 bg-cover bg-center"
              style={i === first && placeholder ? { backgroundImage: `url("${placeholder}")` } : undefined}
            >
              {primed ? (
                <Plate
                  src={shot?.full ?? null}
                  seed={`${name}-${i}`}
                  alt={many ? `${name}, photo ${i + 1}` : name}
                  sizes="(min-width: 1024px) 45rem, 100vw"
                  priority={i === first}
                  className={i === first && placeholder ? "bg-transparent!" : ""}
                />
              ) : null}
            </li>
          ))}
        </ul>
        {many ? (
          <div className="absolute bottom-3 right-3 flex gap-2 max-lg:hidden">
            <button className={`${roundButton} disabled:pointer-events-none disabled:opacity-40`} aria-label="Previous photo" disabled={active === 0} onClick={() => show(active - 1)}>
              <ArrowRight className="rotate-180" />
            </button>
            <button
              className={`${roundButton} disabled:pointer-events-none disabled:opacity-40`}
              aria-label="Next photo"
              disabled={active === shots.length - 1}
              onClick={() => show(active + 1)}
            >
              <ArrowRight />
            </button>
          </div>
        ) : null}
      </div>

      {many ? (
        // Up to four share the width. More than that are swiped.
        <div className="no-bar flex shrink-0 gap-2 overflow-x-auto lg:gap-3">
          {shots.map((shot, i) => (
            <button
              key={shot.full.src}
              aria-pressed={i === active}
              aria-label={`Show photo ${i + 1}`}
              onClick={() => show(i)}
              className="view h-18 phone-tall:h-14 min-w-[23%] flex-1 overflow-hidden rounded-[0.8rem] -outline-offset-4 lg:h-32"
            >
              {primed ? <Plate src={shot.thumb ?? shot.full} alt="" seed={`${name}-view-${i}`} sizes="(min-width: 1024px) 15rem, 33vw" /> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
