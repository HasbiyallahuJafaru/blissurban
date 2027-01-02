"use client";

import { useRef } from "react";
import { picture } from "@/sanity/lib/image";
import type { Room } from "@/sanity/lib/types";
import { Plate } from "./Plate";
import { RoomViewer, type ViewerHandle } from "./RoomViewer";
import { ArrowRight, Eyebrow, PillButton, Rate, unitFor } from "./ui";

/**
 * The hall is on the same tariff sheet as the rooms but is nothing like one:
 * hired by the day, seated rather than slept in, and priced an order of
 * magnitude higher. It gets a band of its own under the room grid instead of a
 * card in it, where "Sleeps 2 · King" would be nonsense.
 */
export function HallCard({ hall, whatsapp }: { hall: Room; whatsapp: string }) {
  const viewer = useRef<ViewerHandle>(null);
  const photo = useRef<HTMLDivElement>(null);
  const art = picture(hall.image, hall.photo, 1000);

  return (
    <>
      <div className="plate-sunk grid items-center gap-10 p-9 lg:grid-cols-12 lg:gap-14 lg:p-14">
        {/* Shown once the hall has a real photograph; a drawn placeholder looks unfinished. */}
        {art ? (
          <div ref={photo} className="aspect-16/10 overflow-hidden rounded-sm border border-ink/12 lg:col-span-5 lg:aspect-4/3">
            <Plate src={art} alt={hall.name} seed="bliss-hall" sizes="(min-width: 1024px) 42vw, 100vw" />
          </div>
        ) : null}

        <div className={art ? "lg:col-span-7" : "lg:col-span-12"}>
          <Eyebrow className="text-gold-deep">Events</Eyebrow>
          <h2 className="display mt-6 text-[clamp(1.9rem,3.8vw,2.8rem)] leading-[1.05] text-ink">
            {hall.name},
            <em className="block font-normal italic text-gold-deep">by the day.</em>
          </h2>

          <p className="mt-6 max-w-md text-[0.95rem] leading-[1.8] text-ink-2">{hall.description}</p>

          <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2.5">
            {hall.amenities.map((a) => (
              <li key={a} className="flex items-center gap-2.5 text-xs text-ink-2">
                <span className="size-1 shrink-0 rotate-45 bg-gold" />
                {a}
              </li>
            ))}
          </ul>

          <div className="foil-t mt-9 flex flex-wrap items-end justify-between gap-6 pt-7">
            <Rate room={hall} className="text-[2.2rem] text-ink" unit={unitFor(hall)} />
            <PillButton
              onPointerEnter={() => viewer.current?.prime()}
              onClick={() => viewer.current?.open(photo.current, "form")}
            >
              Ask about the hall
              <ArrowRight />
            </PillButton>
          </div>

          <p className="mt-5 text-xs leading-relaxed text-ink-3">
            Seating depends on how you want the room laid out. Ask the desk and they will talk it
            through before you commit to a date.
          </p>
        </div>
      </div>

      <RoomViewer ref={viewer} room={hall} whatsapp={whatsapp} />
    </>
  );
}
