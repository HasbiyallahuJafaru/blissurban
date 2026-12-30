"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { menuPhoto, type MenuPhoto } from "@/content/menu-photos";
import { cartCount, cartTotal, useCart } from "@/lib/cart";
import { naira } from "@/lib/format";
import type { MenuItem } from "@/sanity/lib/types";
import { AddToCart } from "./AddToCart";
import { MenuThumb } from "./MenuThumb";
import { Sheet } from "./Sheet";
import { ArrowRight, PillButton, PillLink, Tag } from "./ui";

export type MenuGroup = { category: string; items: MenuItem[] };

/** "dish" -> "dishes", "drink" -> "drinks". Enough for the nouns we use. */
const count = (noun: string, n: number) =>
  `${n} ${n === 1 ? noun : /(s|x|ch|sh)$/.test(noun) ? `${noun}es` : `${noun}s`}`;

function summary(noun: string, items: MenuItem[]) {
  const priced = items.filter((i) => !i.onRequest).map((i) => i.price);
  const from = items.length > 1 ? "from " : "";
  return count(noun, items.length) + (priced.length ? `, ${from}${naira(Math.min(...priced))}` : "");
}

/**
 * A long menu shown as its categories, opened one at a time. A single dialog is
 * reused, so only the open category is ever in the DOM.
 */
export function MenuGroups({ groups, noun }: { groups: MenuGroup[]; noun: "dish" | "drink" }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState<MenuGroup | null>(null);

  /** The pictures on the stage, newest last. The ones before it stay underneath until it has faded in. */
  const [shown, setShown] = useState<Shown[]>([]);
  /** The item last pointed at, which its picture may still be loading for. */
  const wanted = useRef<string>(undefined);
  const turn = useRef(0);

  const open = (g: MenuGroup) => {
    // The content is rendered before the dialog shows.
    flushSync(() => {
      const first = g.items.find((i) => menuPhoto(i));
      wanted.current = first?._id;
      setActive(g);
      setShown(first ? [{ item: first, key: ++turn.current }] : []);
    });
    dialog.current?.showModal();
  };
  const show = async (item: MenuItem) => {
    const photo = menuPhoto(item);
    if (!photo || wanted.current === item._id) return;
    wanted.current = item._id;
    await ready(photo);
    if (wanted.current === item._id) setShown((s) => [...s.slice(-4), { item, key: ++turn.current }]);
  };
  const close = () => dialog.current?.close();
  // Drinks already stand on the shelf above, so their categories are a short index.
  const compact = noun === "drink";

  return (
    <>
      <ul className={compact ? "grid gap-x-20 gap-y-8 lg:grid-cols-2 lg:gap-y-12" : "grid gap-x-24 gap-y-16 md:grid-cols-2 lg:gap-y-20"}>
        {groups.map((g) => (
          <li key={g.category} className={compact ? "reveal" : "reveal md:even:mt-28 md:odd:not-first:-mt-28"}>
            <button
              onClick={() => open(g)}
              className={`group w-full text-left ${compact ? "foil-b flex min-h-28 lg:min-h-36 flex-row-reverse items-end justify-between gap-6 transition-colors hover:border-gold-bright" : "block"}`}
            >
              <Pictures items={g.items} compact={compact} />
              <span className={`clearing block w-fit lg:max-w-md ${compact ? "pb-5" : "mt-7"}`}>
                <span className={`display block leading-[1.08] text-ink transition-colors group-hover:text-gold-bright ${compact ? "text-2xl lg:text-3xl" : "text-3xl lg:text-[2.6rem]"}`}>
                  {g.category}
                  <ArrowRight className="ml-3 inline text-gold-deep transition-transform duration-300 group-hover:translate-x-1 lg:size-6" />
                </span>
                <span className={`tabular block text-ink-2 ${compact ? "mt-1.5 text-[0.9rem]" : "mt-3"}`}>{summary(noun, g.items)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <Sheet
        ref={dialog}
        onClose={close}
        label={active?.category ?? "Menu category"}
        doodles={noun === "drink" ? "bar" : "food"}
        picture={active ? <Stage key={active.category} title={active.category} note={summary(noun, active.items)} bar={compact} shown={shown} /> : null}
        footer={<DialogTotal onDone={close} />}
      >
        {active ? (
          <ul key={active.category} className="pb-5">
            {active.items.map((item, i) => (
              <Row key={item._id} item={item} index={i} onShow={() => show(item)} />
            ))}
          </ul>
        ) : null}
      </Sheet>
    </>
  );
}

type Shown = { item: MenuItem; key: number };

const STAGE_SIZES = "(min-width: 64rem) 28rem, 15rem";

/** Waits for the large file, but only briefly: after that the small one, which the row has loaded, stands in for it. */
function ready(photo: MenuPhoto) {
  const load = (src: string, srcSet?: string) => {
    const img = new Image();
    if (srcSet) [img.sizes, img.srcset] = [STAGE_SIZES, srcSet];
    img.src = src;
    return img.decode().catch(() => {});
  };
  const patience = new Promise<void>((done) => setTimeout(done, 300));
  return Promise.race([load(photo.large ?? photo.src, photo.srcSet), Promise.all([patience, photo.small && load(photo.small)])]);
}

/** The category's name, and under it the item last pointed at, whole and large on a dark cloth, or on the bar. A shelf with no pictures shows the bar itself. */
function Stage({ title, note, bar, shown }: { title: string; note: string; bar: boolean; shown: Shown[] }) {
  const now = shown.at(-1);
  const { kind, credits } = (now && menuPhoto(now.item)) ?? {};
  /** The newest picture that can be seen. The ones before it may go. */
  const [seen, setSeen] = useState(0);
  return (
    <div className={`stage flex flex-col p-5 pt-6 lg:h-full lg:p-12 lg:pt-11 ${bar ? "stage-bar" : ""} ${kind ? "" : "stage-empty"}`}>
      {/* One size of heading, and room for two lines of it, so every dish gets the same space and comes out the same size. */}
      <div className="max-lg:mr-16 lg:min-h-28">
        <div className="clearing w-fit">
          <h2 className="display text-[1.75rem] leading-[1.1] text-ink lg:text-4xl lg:leading-[1.1]">{title}</h2>
          <p className="tabular mt-2 text-ink-2">{note}</p>
        </div>
      </div>
      {credits ? (
        <p className="mt-1 text-xs text-ink-2 lg:hidden">
          <Credits credits={credits} />
        </p>
      ) : null}
      {kind ? (
        // The plate stays where it is. Only the food on it changes.
        <div className={`seat-ground seat-ground-${kind} relative mt-3 h-[clamp(8rem,26dvh,16rem)] lg:mt-5 lg:h-auto lg:min-h-0 lg:flex-1`}>
          {shown.map((s) => {
            const photo = menuPhoto(s.item);
            return photo ? <StagePicture key={s.key} photo={photo} leaving={s.key < seen} onSeen={() => setSeen((k) => Math.max(k, s.key))} /> : null;
          })}
          {credits ? (
            <p className="absolute inset-x-0 bottom-0 z-1 text-center text-xs text-ink-2 max-lg:hidden">
              <Credits credits={credits} />
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Credits({ credits }: { credits: NonNullable<MenuPhoto["credits"]> }) {
  const link = "underline underline-offset-2 hover:text-ink";
  const { licence } = credits[0];
  return (
    <>
      Food photo:{" "}
      {credits.map((c, i) => (
        <span key={c.page}>
          {i ? " and " : ""}
          <a href={c.page} target="_blank" rel="noreferrer" className={link}>
            {c.by}
          </a>
        </span>
      ))}
      , edited,{" "}
      <a href={`https://creativecommons.org/licenses/${licence.toLowerCase()}/4.0/`} target="_blank" rel="noreferrer" className={link}>
        CC {licence} 4.0
      </a>
    </>
  );
}

/* eslint-disable @next/next/no-img-element -- pre-sized files with their own srcSet */
function StagePicture({ photo, leaving, onSeen }: { photo: MenuPhoto; leaving: boolean; onSeen: () => void }) {
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    // A busy phone may start the animation late, and until then there is nothing to see.
    let on = true;
    Promise.all(img.current!.getAnimations().map((a) => a.ready)).then(
      () => on && onSeen(),
      () => {},
    );
    return () => {
      on = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when it is set down
  }, []);
  const picture = (
    <img
      ref={img}
      src={photo.large ?? photo.src}
      srcSet={photo.srcSet}
      sizes={photo.srcSet && STAGE_SIZES}
      alt=""
      /* The row's thumbnail is loaded already and stands in until the large file arrives. */
      style={photo.small ? { backgroundImage: `url("${photo.small}")` } : undefined}
    />
  );
  return (
    <span className={`seat seat-${photo.kind}`} data-leaving={leaving || undefined}>
      {photo.kind === "drink" ? (
        <span className="seat-foot">
          <span className="drink-shadow" />
          <span className="drink-mirror">
            <img src={photo.small} alt="" />
          </span>
          {picture}
        </span>
      ) : (
        picture
      )}
    </span>
  );
}
/* eslint-enable @next/next/no-img-element */

function Row({ item, index, onShow }: { item: MenuItem; index: number; onShow: () => void }) {
  const photo = menuPhoto(item);
  return (
    // Pointing, tapping or tabbing to the row only changes the picture, so it needs no button of its own.
    // A finger that only drags the list changes nothing.
    <li
      onPointerEnter={(e) => e.pointerType === "mouse" && onShow()}
      onClick={onShow}
      onFocus={onShow}
      className="sheet-row rule-ink first:border-t-0 flex items-center gap-4 py-4 lg:gap-6 lg:py-5"
      style={{ "--i": Math.min(index, 7) } as React.CSSProperties}
    >
      {photo ? (
        <MenuThumb photo={photo} sizes="5rem" className="size-18 shrink-0 lg:size-20" />
      ) : null}
      {/* On a phone the button sits beside the price, so the name has the whole width. */}
      <div className="min-w-0 flex-1 sm:grid sm:grid-cols-[1fr_auto] sm:items-center sm:gap-x-6">
        <div className="clearing w-fit min-w-0 wrap-anywhere">
          <h3 className="display text-[1.15rem] leading-snug text-ink lg:text-xl">{item.name}</h3>
          {item.tags?.length ? (
            <p className="mt-1 flex flex-wrap gap-2">
              {item.tags.map((t) => (
                <Tag key={t}>{t}</Tag>
              ))}
            </p>
          ) : null}
          {item.description ? <p className="mt-0.5 text-[0.85rem] leading-snug text-ink-2">{item.description}</p> : null}
        </div>
        <div className="flex items-center justify-between gap-4 max-sm:mt-2 sm:contents">
          <p className="clearing tabular display w-fit text-lg leading-tight text-gold-deep sm:col-start-1 sm:mt-1.5">
            {item.onRequest ? <span className="text-ink-2">Price on request</span> : naira(item.price)}
          </p>
          {!item.onRequest ? (
            <div className="clearing sm:col-start-2 sm:row-span-2 sm:row-start-1">
              <AddToCart item={item} />
            </div>
          ) : null}
        </div>
      </div>
    </li>
  );
}

/** Up to three pictures from the category, set down side by side. */
function Pictures({ items, compact }: { items: MenuItem[]; compact: boolean }) {
  const photos = items.flatMap((i) => menuPhoto(i) ?? []).slice(0, 3);
  // The empty span keeps the name on the left.
  if (!photos.length) return compact ? <span /> : null;
  return (
    <span aria-hidden className={`flex items-end ${compact ? "h-28 shrink-0 lg:h-36" : "h-56 lg:h-80"}`}>
      {photos.map((p, i) =>
        p.kind === "drink" ? (
          <MenuThumb
            key={p.src}
            photo={p}
            sizes="14rem"
            className="ml-3 h-full w-auto origin-bottom transition-transform duration-500 ease-settle group-hover:scale-[1.06] lg:ml-5"
          />
        ) : (
          <MenuThumb
            key={p.src}
            photo={p}
            sizes={["(min-width: 48rem) 20rem, 50vw", "(min-width: 48rem) 13rem, 33vw", "(min-width: 48rem) 10rem, 24vw"][i]}
            className={`relative aspect-square shrink-0 transition-transform duration-700 ease-settle group-hover:rotate-6 ${
              ["z-2 w-[56%] max-w-80", "z-1 -ml-[9%] w-[36%] max-w-52", "-ml-[6%] w-[26%] max-w-40"][i]
            }`}
          />
        ),
      )}
    </span>
  );
}

/** The cart bar is behind the dialog, so the running total is repeated here. */
function DialogTotal({ onDone }: { onDone: () => void }) {
  const lines = useCart();
  const n = cartCount(lines);

  return (
    <footer className="flex min-h-22 shrink-0 items-center justify-between gap-4 border-t border-gold/30 bg-paper px-5 py-3 lg:col-start-2 lg:min-h-28 lg:px-10">
      <p aria-live="polite" className="clearing tabular">
        <span className="display block text-2xl leading-none text-gold-deep">{naira(cartTotal(lines))}</span>
        <span className="mt-1.5 block text-[0.8rem] text-ink-2">{n ? `${count("item", n)} in your order` : "Nothing added yet"}</span>
      </p>
      {n ? <PillLink href="/cart">Review order</PillLink> : <PillButton onClick={onDone}>Done</PillButton>}
    </footer>
  );
}
