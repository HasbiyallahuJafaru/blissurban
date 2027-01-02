"use client";

import { useEffect, useRef } from "react";
import { picture } from "@/sanity/lib/image";
import type { Room } from "@/sanity/lib/types";
import { Plate } from "./Plate";
import { RoomViewer, type ViewerHandle } from "./RoomViewer";
import { ArrowRight, Rate, unitFor } from "./ui";

/** A room as a foil medallion. Its photo grows into the viewer, which holds the other photos, the details and the request form. */
export function RoomCard({ room, whatsapp, priority }: { room: Room; whatsapp: string; priority: boolean }) {
  const viewer = useRef<ViewerHandle>(null);
  const photo = useRef<HTMLSpanElement>(null);
  const cover = picture(room.image, room.photo, 900);
  const anchor = `room-${room._id}`;
  const open = () => {
    history.replaceState(null, "", `#${anchor}`);
    viewer.current?.open(photo.current);
  };
  // A shared link opens straight on its room.
  useEffect(() => {
    if (location.hash === `#${anchor}`) viewer.current?.open(null);
  }, [anchor]);

  return (
    <>
      <article
        className="group text-center"
        onPointerEnter={() => viewer.current?.prime()}
        onFocus={() => viewer.current?.prime()}
      >
        <button
          onClick={open}
          aria-label={`View ${room.name}`}
          className="press mx-auto block aspect-square w-full max-w-72 overflow-hidden rounded-full border border-gold/40 p-1.5 transition duration-300 group-hover:border-gold/80"
        >
          <span ref={photo} className="block size-full overflow-hidden rounded-full">
            <Plate
              src={cover}
              alt={room.name}
              seed={room.name}
              sizes="(min-width: 1024px) 18rem, 60vw"
              priority={priority}
            />
          </span>
        </button>

        <div className="clearing mx-auto mt-7 w-fit">
          <h2 className="display text-2xl text-ink">{room.name}</h2>
          <p className="mt-2 text-[0.7rem] uppercase tracking-[0.16em] text-ink-3">
            Sleeps {room.capacity}
            {room.bed ? ` · ${room.bed}` : ""}
            {room.size ? ` · ${room.size}` : ""}
          </p>
          <div className="mt-4">
            <Rate room={room} className="text-3xl text-gold-deep" unit={unitFor(room)} />
          </div>

          <button
            onClick={open}
            className="press mt-6 inline-flex items-center gap-2 rounded-full border border-ink/25 px-6 py-3 text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-ink hover:border-ink/60 hover:bg-paper-2"
          >
            View room
            <ArrowRight />
          </button>
        </div>
      </article>
      <RoomViewer ref={viewer} room={room} whatsapp={whatsapp} />
    </>
  );
}
