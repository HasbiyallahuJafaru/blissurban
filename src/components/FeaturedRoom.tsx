"use client";

import { useRef } from "react";
import { picture } from "@/sanity/lib/image";
import type { Room } from "@/sanity/lib/types";
import { Plate } from "./Plate";
import { RoomViewer, type ViewerHandle } from "./RoomViewer";
import { ArrowRight, PillButton, Rate, unitFor } from "./ui";

/** The most booked room: its name, a small photograph, and the price. The photograph opens the room's viewer. */
export function FeaturedRoom({ room, whatsapp }: { room: Room; whatsapp: string }) {
  const viewer = useRef<ViewerHandle>(null);
  const photo = useRef<HTMLSpanElement>(null);
  const open = () => viewer.current?.open(photo.current);
  const prime = () => viewer.current?.prime();

  return (
    <>
      <div
        onPointerEnter={prime}
        onFocus={prime}
        className="grid gap-x-12 gap-y-9 sm:grid-cols-2 lg:grid-cols-[1fr_25rem_1fr] xl:gap-x-20"
      >
        <div className="sm:col-span-2 lg:col-span-1">
          <h2 className="display text-[clamp(2.8rem,5.4vw,5rem)] leading-none text-ink lg:max-w-min">{room.name}</h2>
          <p className="mt-5 text-lg leading-relaxed text-ink-2 lg:max-w-56">The room most people come back to.</p>
        </div>

        <button onClick={open} aria-label={`View ${room.name}`} className="group block w-full overflow-hidden rounded-sm">
          {/* The room's coloured ceiling lights shout on a black page, so the photo is toned down. */}
          <span ref={photo} className="block aspect-square overflow-hidden">
            <Plate
              src={picture(room.image, room.photo, 900)}
              alt={room.name}
              seed={`${room.name}-feature`}
              /* Drawn wider than its frame, and set low to leave most of the ceiling out. */
              sizes="(min-width: 1024px) 38rem, (min-width: 640px) 75vw, 150vw"
              className="origin-[45%_100%] scale-[1.12] object-[45%_50%] saturate-[0.6] transition duration-700 ease-out group-hover:scale-[1.15] group-hover:saturate-[0.85]"
            />
          </span>
        </button>

        <div className="self-end">
          <p className="max-w-sm leading-[1.75] text-ink-2">{room.description}</p>
          <div className="mt-8">
            <Rate room={room} className="text-[2.2rem] text-ink" unit={unitFor(room)} />
          </div>
          <PillButton onClick={open} className="mt-8">
            View room
            <ArrowRight />
          </PillButton>
        </div>
      </div>
      <RoomViewer ref={viewer} room={room} whatsapp={whatsapp} />
    </>
  );
}
