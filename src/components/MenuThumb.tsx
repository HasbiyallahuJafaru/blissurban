/* eslint-disable @next/next/no-img-element -- pre-sized files with their own srcSet */
import type { MenuPhoto } from "@/content/menu-photos";

const FIT = {
  plate: "rounded-full object-cover shadow-[0_0_0_1px_#a8842c,0_10px_18px_-4px_rgb(0_0_0/0.8)]",
  drink: "object-contain",
  photo: "rounded-full object-cover shadow-[0_0_0_1px_#a8842c]",
};

/** A small picture beside an item. Its name is already in the text, so no alt. */
export function MenuThumb({ photo, className = "", sizes = "7rem" }: { photo: MenuPhoto; className?: string; sizes?: string }) {
  return (
    <img
      src={photo.small ?? photo.src}
      srcSet={photo.srcSet}
      sizes={sizes}
      alt=""
      loading="lazy"
      decoding="async"
      className={`${FIT[photo.kind]} ${className}`}
    />
  );
}
