import type { ReactNode } from "react";
import { CartBar } from "./CartBar";
import { MenuRow } from "./MenuRow";
import { Doodles, type DoodleSet } from "./Doodles";
import { Plate } from "./Plate";
import { Eyebrow } from "./ui";
import { step } from "@/lib/format";
import { unsplash, type Source } from "@/sanity/lib/image";
import { categoryOrder } from "@/sanity/lib/categories";
import type { MenuItem, Section } from "@/sanity/lib/types";

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export function groupItems(items: MenuItem[], section: Section) {
  const preferred = categoryOrder[section] ?? [];
  const seen = new Set(preferred);
  const rest = [...new Set(items.map((i) => i.category))].filter((c) => !seen.has(c));

  return [...preferred, ...rest]
    .map((category) => ({ category, items: items.filter((i) => i.category === category) }))
    .filter((g) => g.items.length > 0);
}

/** The laundry and car hire pages. The restaurant and lounge have layouts of their own. */
export function MenuSection({
  section,
  items,
  eyebrow,
  title,
  italic,
  body,
  heroPhoto,
  heroSrc,
  heroBeside,
  doodles,
  orderable = true,
  children,
}: {
  section: Section;
  items: MenuItem[];
  eyebrow: string;
  title: string;
  italic: string;
  body: string;
  /** Unsplash id, used only until a real photograph exists. */
  heroPhoto?: string;
  /** The hotel's own photograph, from Sanity. Wins over heroPhoto. */
  heroSrc?: Source | null;
  /**
   * For a picture whose subject stands on the right: the words go to its left, and under it on phones and tablets.
   * The value is the class that keeps the subject in the frame.
   */
  heroBeside?: string;
  /** The line drawings behind the list. */
  doodles: DoodleSet;
  /**
   * False turns the list into a published price table with no Add buttons and
   * no cart bar. Car hire uses it: a ride is booked through the form below,
   * because it needs a date and a time a cart line cannot carry.
   */
  orderable?: boolean;
  /** Rendered under the last category. The car hire booking form lives here. */
  children?: ReactNode;
}) {
  const groups = groupItems(items, section);

  return (
    <>
      {/* masthead: the photograph is the ground, full bleed, with the type laid
          over it, the same way the home page opens. */}
      <section className="relative flex min-h-[min(62svh,34rem)] flex-col justify-center overflow-hidden">
        {heroSrc || heroPhoto ? (
          <>
            <div
              className={`absolute inset-0 ${heroBeside ? "max-lg:bottom-auto max-lg:h-88 md:max-lg:h-120" : ""}`}
            >
              <Plate
                src={heroSrc ?? (heroPhoto ? unsplash(heroPhoto, 2000) : null)}
                alt={heroBeside ? "" : `The ${section} at Bliss Urban`}
                seed={`${section}-hero`}
                sizes="100vw"
                priority
                className={heroBeside}
              />
              {heroBeside ? (
                <div
                  aria-hidden
                  className="absolute inset-0 bg-linear-to-t from-paper to-transparent to-45% lg:to-25%"
                />
              ) : null}
            </div>
            {/* Two scrims: one up the page so the photograph dissolves into the
                black the rest of the site is built on, and a flat tint so the
                headline keeps its contrast wherever the photograph is bright. */}
            {heroBeside ? null : (
              <>
                <div
                  aria-hidden
                  className="absolute inset-0 bg-linear-to-t from-paper via-paper/85 to-paper/30"
                />
                <div aria-hidden className="absolute inset-0 bg-paper/30" />
              </>
            )}
          </>
        ) : null}
        {/* heroBeside is only set while a stand-in picture is showing. */}
        {heroBeside ? <p className="absolute bottom-2 right-4 z-10 text-xs text-ink-2">Picture for illustration</p> : null}

        <div
          className={`relative mx-auto w-full max-w-380 px-5 pb-14 lg:px-12 lg:pb-16 lg:pt-40 ${heroBeside ? "pt-84 md:max-lg:pt-116" : "pt-32"}`}
        >
          <div className={heroBeside ? "" : "text-center"}>
            <Eyebrow className={heroBeside ? "text-gold-deep" : "justify-center text-gold-deep"}>
              {eyebrow}
            </Eyebrow>
            <h1 className="display mt-7 text-[clamp(2.4rem,4.4vw,3.85rem)] leading-none text-ink">
              {title}
              <em className="block text-balance pb-1 font-normal italic leading-[1.1] text-gold-deep">{italic}</em>
            </h1>
          </div>
          <p
            className={`mt-8 text-[0.98rem] leading-[1.8] text-ink-2 ${heroBeside ? "max-w-md" : "max-w-lg"}`}
          >
            {body}
          </p>
        </div>
      </section>

      <div className="relative isolate pb-24">
        <Doodles set={doodles} />
        <section className="mx-auto max-w-380 px-5 lg:px-12">
          <nav aria-label="Menu categories" className="foil-t flex flex-wrap gap-x-8 gap-y-3 pt-7">
            {groups.map((g, i) => (
              <a
                key={g.category}
                href={`#${slug(g.category)}`}
                className="clearing group flex items-baseline gap-2.5 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-ink-2 transition hover:text-ink"
              >
                <span className="tabular text-[0.6rem] text-gold">{step(i)}</span>
                {g.category}
              </a>
            ))}
          </nav>
        </section>

        <div className="mx-auto max-w-380 px-5 lg:px-12">
          {groups.map((g, gi) => (
            <section key={g.category} id={slug(g.category)} className="scroll-mt-28 pt-20">
              {/* category label hangs in the left margin on wide screens */}
              <div className="grid gap-8 lg:grid-cols-12">
                <div className="lg:col-span-3">
                  <div className="clearing w-fit lg:sticky lg:top-28">
                    <span className="tabular text-[0.6875rem] font-semibold text-gold">
                      {step(gi)}
                    </span>
                    <h2 className="display mt-2 text-[clamp(1.6rem,2.8vw,2.2rem)] leading-tight text-ink">
                      {g.category}
                    </h2>
                  </div>
                </div>

                <ul className="lg:col-span-9">
                  {g.items.map((item) => (
                    <MenuRow key={item._id} item={item} orderable={orderable} />
                  ))}
                </ul>
              </div>
            </section>
          ))}

          {children}
        </div>
      </div>

      {orderable ? <CartBar /> : null}
    </>
  );
}
