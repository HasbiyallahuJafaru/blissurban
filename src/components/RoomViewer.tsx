"use client";

import dynamic from "next/dynamic";
import { useImperativeHandle, useRef, useState, type Ref } from "react";
import { flushSync } from "react-dom";
import { picture, unsplash } from "@/sanity/lib/image";
import { CHARGES_NOTE, type Room } from "@/sanity/lib/types";
import { Gallery, type GalleryHandle, type Shot } from "./Gallery";
import { Sheet } from "./Sheet";
import { ArrowRight, PillButton, Rate, unitFor } from "./ui";

/** Loaded on first use, so the page does not ship a form per room. */
const ReservationForm = dynamic(() => import("./forms/ReservationForm").then((m) => m.ReservationForm), {
  loading: () => <div aria-label="Loading the form" role="status" className="h-[36rem]" />,
});

type View = "room" | "form";
export type ViewerHandle = {
  /** Fetch the first large photo early, when a guest points at the card. */
  prime: () => void;
  /** `card` is the photo that was pressed, `at` its place among the room's photos. It grows into the viewer. */
  open: (card: HTMLElement | null, view?: View, at?: number) => void;
};

/**
 * Runs `update` as a view transition in which the photo `from` becomes the
 * photo `to`. Browsers without the API, and guests who prefer less motion,
 * get the sheet's own way of opening and closing.
 */
function morph(
  sheet: HTMLDialogElement | null,
  from: HTMLElement | null,
  to: () => HTMLElement | null | undefined,
  update: () => void,
) {
  if (!sheet || !from || !document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    update();
    return;
  }
  let target: HTMLElement | null | undefined;
  from.style.viewTransitionName = "room-photo";
  // The photo already moves, so the sheet must not slide as well.
  sheet.dataset.morph = "";
  const transition = document.startViewTransition(() => {
    from.style.viewTransitionName = "";
    flushSync(update);
    target = to();
    if (target) target.style.viewTransitionName = "room-photo";
  });
  transition.ready.catch(() => {}); // Skipped by the browser. The update still ran.
  transition.finished.finally(() => {
    if (target) target.style.viewTransitionName = "";
    delete sheet.dataset.morph;
  });
}

/** A room in a sheet: its photographs on one side, and on the other its details, which give way to the request form. */
export function RoomViewer({ room, whatsapp, ref }: { room: Room; whatsapp: string; ref: Ref<ViewerHandle> }) {
  const sheet = useRef<HTMLDialogElement>(null);
  const gallery = useRef<GalleryHandle>(null);
  const card = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [primed, setPrimed] = useState(false);
  const [placeholder, setPlaceholder] = useState("");
  const [view, setView] = useState<View>("room");
  /** Once opened the form stays, so a half-filled one is still there after a look back at the room. */
  const [asked, setAsked] = useState(false);

  useImperativeHandle(ref, () => ({
    prime: () => setPrimed(true),
    open(from, first = "room", at = 0) {
      card.current = from;
      morph(sheet.current, from, () => gallery.current?.photo(), () => {
        setPrimed(true);
        setView(first);
        if (first === "form") setAsked(true);
        setPlaceholder(from?.querySelector("img")?.currentSrc ?? "");
        sheet.current?.showModal();
        gallery.current?.reset(at);
      });
    },
  }));

  const close = () => morph(sheet.current, gallery.current?.photo() ?? null, () => card.current, () => sheet.current?.close());

  const turnTo = (next: View) => {
    flushSync(() => {
      setView(next);
      if (next === "form") setAsked(true);
    });
    // The button that was pressed is gone, so the focus goes to what replaced it.
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start" });
  };

  // Hotel photos win; the stand-ins are only for the preview. Views have their
  // own source so the row under the photo does not download full-size files.
  const extra = room.images?.length
    ? room.images.map((img) => ({ full: picture(img, undefined, 1400), thumb: picture(img, undefined, 320) }))
    : (room.gallery ?? []).map((id) => ({ full: unsplash(id, 1400), thumb: unsplash(id, 320) }));
  const shots = [
    { full: picture(room.image, room.photo, 1400), thumb: picture(room.image, room.photo, 320) },
    ...extra,
  ].filter((s): s is Shot => Boolean(s.full));

  const facts = [
    { term: "Sleeps", text: String(room.capacity) },
    { term: "Bed", text: room.bed },
    { term: "Size", text: room.size },
  ].filter((f) => f.text);
  const hall = room.kind === "hall";
  const title = view === "room" ? room.name : hall ? "Ask about the hall" : `Request the ${room.name} room`;

  return (
    <Sheet
      ref={sheet}
      label={title}
      wide
      /* The form scrolls whole: beside a photo that stays, the keyboard would leave it no room. */
      still={view === "room"}
      onClose={() => {
        history.replaceState(null, "", location.pathname);
        close();
      }}
      picture={<Gallery ref={gallery} name={room.name} shots={shots} primed={primed} placeholder={placeholder} />}
      footer={
        view === "room" ? (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-2 gap-y-3 px-5 py-4 max-sm:[&_button]:px-5 lg:col-start-2 lg:px-10 lg:py-8">
            <span>
              <Rate room={room} className="text-2xl lg:text-3xl" unit={unitFor(room)} />
            </span>
            <PillButton className="max-sm:flex-1" onClick={() => turnTo("form")}>
              Request this room
            </PillButton>
          </div>
        ) : null
      }
    >
      <div key={view} className={`swap flex flex-col max-lg:pt-3 ${view === "room" ? "phone-tall:h-full phone-tall:pt-1" : ""}`}>
        {view === "form" && !hall ? (
          <button
            onClick={() => turnTo("room")}
            className="press mb-6 inline-flex items-center gap-2 self-start rounded-full border border-gold/50 py-2.5 pl-4 pr-5 text-[0.95rem] text-ink hover:border-ink"
          >
            <ArrowRight className="rotate-180" />
            Back to the room
          </button>
        ) : null}
        <div className="w-fit">
          <h3 ref={heading} tabIndex={-1} className="display scroll-mt-28 text-4xl leading-[1.05] outline-none lg:scroll-mt-24 lg:text-5xl">
            {title}
          </h3>
          {view === "form" ? (
            <div className="mb-8 mt-4">
              <Rate room={room} className="text-2xl" unit={unitFor(room)} />
            </div>
          ) : null}
        </div>

        {view === "room" ? (
          // On a phone the name stays under the photo, and this scrolls.
          <div className="phone-tall:-mx-5 phone-tall:mt-2 phone-tall:min-h-0 phone-tall:flex-1 phone-tall:overflow-y-auto phone-tall:overscroll-contain phone-tall:px-5 phone-tall:mask-[linear-gradient(transparent,#000_0.75rem,#000_calc(100%-1.25rem),transparent)]">
            <div className="w-fit pb-8">
              <p className="mt-5 max-w-md text-lg leading-relaxed text-ink-2 phone-tall:mt-3">{room.description}</p>
              <dl className="mt-9 flex flex-wrap gap-x-9 gap-y-5 phone-tall:mt-6">
                {facts.map(({ term, text }) => (
                  <div key={term}>
                    <dt className="text-[0.85rem] text-ink-3">{term}</dt>
                    <dd className="display mt-1 text-xl text-ink">{text}</dd>
                  </div>
                ))}
              </dl>
              {hall ? null : <p className="mt-7 max-w-md text-sm text-ink-3">{CHARGES_NOTE}</p>}
              {room.amenities.length ? (
                <p className="mt-7 max-w-md leading-relaxed text-ink-2">
                  <span className="text-ink">In this room: </span>
                  {room.amenities.map((a, i) => (i && !/^[A-Z]/.test(a.slice(1)) ? a.charAt(0).toLowerCase() + a.slice(1) : a)).join(", ")}.
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
      {asked ? (
        <div hidden={view !== "form"}>
          <ReservationForm rooms={[room]} whatsapp={whatsapp} />
        </div>
      ) : null}
    </Sheet>
  );
}
