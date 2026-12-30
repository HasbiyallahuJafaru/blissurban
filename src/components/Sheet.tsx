"use client";

import type { ReactNode, Ref } from "react";
import { Doodles, type DoodleSet } from "./Doodles";
import { CloseButton } from "./ui";

/**
 * A native <dialog> that rises over the page and leaves the page in sight
 * around it: a picture on one side, what to do about it on the other. On a
 * phone it comes up from the bottom edge, with the picture on top.
 *
 * The parent opens it with showModal(). Escape, the button and a press beside
 * the sheet all close it. The content stays mounted, so it does not vanish
 * while the sheet goes down.
 */
export function Sheet({
  ref,
  label,
  picture,
  doodles,
  children,
  footer,
  wide = false,
  still = true,
  onClose,
}: {
  ref: Ref<HTMLDialogElement>;
  label: string;
  picture: ReactNode;
  /** The drawings on its ground. */
  doodles?: DoodleSet;
  children: ReactNode;
  /** Stays in sight under the scrolling part. */
  footer?: ReactNode;
  /** More room for the picture. */
  wide?: boolean;
  /** On a phone the picture stays in sight and only the part under it scrolls. On a very low screen both do. */
  still?: boolean;
  onClose: () => void;
}) {
  return (
    <dialog
      ref={ref}
      aria-label={label}
      className="sheet"
      /* The content covers the whole dialog, so only a press on the backdrop has the dialog itself as target. */
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
    >
      <div
        className={`relative isolate flex h-full flex-col lg:grid lg:grid-rows-[minmax(0,1fr)_auto] ${
          wide ? "lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]" : "lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]"
        }`}
      >
        {doodles ? <Doodles set={doodles} fade={false} /> : null}
        <div className="absolute right-4 top-4 z-10 rounded-full bg-paper/70 lg:right-6 lg:top-6">
          <CloseButton onClick={onClose} />
        </div>
        {/* Phones scroll the picture away with the rest, unless it is still. From lg it stands beside it. */}
        <div
          className={`min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-pb-32 lg:contents ${
            still ? "phone-tall:flex phone-tall:flex-col phone-tall:overflow-hidden" : ""
          }`}
        >
          <div className="relative shrink-0 overflow-clip lg:row-span-2">{picture}</div>
          {/* From lg it starts below the close button and fades out there, so nothing scrolls under the button. */}
          <div
            className={`px-5 pt-5 lg:mt-20 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:scroll-pb-32 lg:px-10 lg:mask-[linear-gradient(transparent,#000_1.25rem)] ${
              still
                ? "phone-tall:min-h-0 phone-tall:flex-1 phone-tall:overflow-y-auto phone-tall:overscroll-contain phone-tall:pt-2 phone-tall:mask-[linear-gradient(transparent,#000_0.75rem)]"
                : ""
            }`}
          >
            {children}
          </div>
        </div>
        {footer}
      </div>
    </dialog>
  );
}
