import { telHref } from "@/lib/format";
import type { Metadata } from "next";
import Link from "next/link";
import { DishTable } from "@/components/DishTable";
import { FeaturedRoom } from "@/components/FeaturedRoom";
import { HeroVideo } from "@/components/HeroVideo";
import { HotelDrawing } from "@/components/HotelDrawing";
import { JsonLd } from "@/components/JsonLd";
import { Plate } from "@/components/Plate";
import { CAR_LOCAL, LAUNDRY_LOCAL, RICE_LOCAL } from "@/content/stand-ins";
import { ArrowRight, Eyebrow, Eyelet, Icon, PillLink, SectionHead } from "@/components/ui";
import { onTable } from "@/content/menu-photos";
import { getMenu, getRooms, getSettings } from "@/sanity/lib/fetch";
import { imageUrl } from "@/sanity/lib/image";
import { hotelSchema, MAP } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

/**
 * Everything the hotel sells, struck as one set of foil medallions.
 * `image` names the Sanity field with the hotel's own photograph, which wins.
 * `local` stands in until there is one. The restaurant has no
 * `image`: the photograph in the Studio was taken off this page on request.
 */
const SECTIONS = [
  {
    href: "/rooms",
    label: "Rooms & Suites",
    note: "Six categories, from the Standard to the Classic Presidential.",
    offset: "lg:mt-0",
    image: "heroImage",
  },
  {
    href: "/restaurant",
    label: "Restaurant",
    note: "Pepper soups and rice, sent up to your room.",
    offset: "lg:mt-14",
    image: undefined,
    local: RICE_LOCAL,
  },
  {
    href: "/lounge",
    label: "Lounge",
    note: "Somewhere to sit when the meetings are done.",
    offset: "lg:mt-5",
    image: "loungeImage",
  },
  {
    href: "/laundry",
    label: "Laundry",
    note: "Washing, ironing and starching, priced by the piece.",
    offset: "lg:mt-16",
    image: "laundryImage",
    local: LAUNDRY_LOCAL,
  },
  {
    href: "/car-hire",
    label: "Car Hire",
    note: "Fixed fares to the airport, Zaria, Kano and Abuja.",
    offset: "lg:mt-7",
    image: "transportImage",
    local: CAR_LOCAL,
  },
] as const;

/* Stand-ins until the hotel supplies its own photography. The hero is
   deliberately not the featured room, or the two sections show the same bed.
   Bliss Luxury became the featured room with the tariff sheet, so this moved
   off the id that room now carries. */
/**
 * The hotel's own photograph, at four widths so a phone does not pull the
 * desktop render. Generated from the camera original, which arrives from an
 * iPhone as HEIC and cannot be displayed by Chrome, Firefox or Edge.
 */
const HERO_LOCAL = {
  src: "/hero-2400.jpg",
  srcSet: [640, 1024, 1600, 2400].map((w) => `/hero-${w}.jpg ${w}w`).join(", "),
  width: 2400,
  height: 1800,
};

/** A Studio title as it reads inside a sentence: "24-Hour Power" becomes "24-hour power". Wi-Fi keeps its capitals. */
const inSentence = (title: string) => title.toLowerCase().replace(/\bwi-?fi\b/g, "Wi-Fi");

export default async function HomePage() {
  const [settings, rooms, dishes] = await Promise.all([getSettings(), getRooms(), getMenu("restaurant")]);

  const [street, ...area] = settings.address.split(",").map((part) => part.trim());
  const bedrooms = rooms.filter((r) => r.kind !== "hall");
  const featured = bedrooms.find((r) => r.featured) ?? bedrooms[1] ?? bedrooms[0];

  /** "Front desk 24 hours · Kitchen 07:00 to 00:00" as pairs, for the card with the address. */
  const hours = settings.hours.split("·").map((part) => {
    const [, term, text] = /^(\D+?)\s+(\d.*)$/.exec(part.trim()) ?? [null, "Open", part.trim()];
    return { term, text };
  });
  const promises = settings.amenities.slice(0, 4);

  return (
    <>
      {/* ═══════════════════════════════════════════════════════ hero
          The photograph is the ground, full bleed, with the type laid over
          its foot. Two scrims do the work: one up the page so the image
          dissolves into the black the rest of the site is built on, one
          across from the left so the headline always has darkness under it
          whatever the photograph happens to be doing. */}
      <section className="relative flex min-h-[min(88svh,48rem)] flex-col justify-center overflow-hidden">
        <div className="absolute inset-0">
          <HeroVideo
            poster={imageUrl(settings.heroImage, 2000) ?? HERO_LOCAL}
            alt="Inside Bliss Urban Hotels & Suites, Barnawa"
          />
        </div>
        {/* Two scrims, both symmetric now the type is centred: one up the page
            so the photograph dissolves into the black the rest of the site is
            built on, and a flat tint so the headline keeps its contrast
            wherever the photograph happens to be bright. */}
        <div aria-hidden className="absolute inset-0 bg-linear-to-t from-paper via-paper/85 to-paper/30" />
        <div aria-hidden className="absolute inset-0 bg-paper/30" />

        {/* top padding runs heavier than the bottom so the type sits optically
            centred in what you can see, not behind the sticky header */}
        <div className="relative mx-auto w-full max-w-380 px-5 pb-24 pt-36 text-center lg:px-12 lg:pb-32 lg:pt-44">
          <div className="mx-auto max-w-4xl">
            <h1 className="display text-[clamp(3rem,7vw,5.5rem)] leading-[0.95] text-ink">
              {settings.heroHeadline}
              <em className="block font-normal italic text-gold-bright">
                {settings.heroHeadlineItalic}
              </em>
            </h1>
          </div>
          <div className="mt-9 flex flex-wrap justify-center gap-3 sm:hidden">
            <PillLink href="/rooms">Reserve a room</PillLink>
            <a
              href={telHref(settings.phone)}
              className="press inline-flex items-center rounded-full border border-ink/40 px-6 py-3 text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-ink"
            >
              Call the desk
            </a>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════ the story
          One paragraph, centred, directly under the photograph. Hard-coded
          the way the other section copy is; move it into siteSettings if the
          hotel wants to edit it themselves. */}
      <section className="mx-auto max-w-380 px-5 pt-24 text-center lg:px-12 lg:pt-32">
        <div className="mx-auto max-w-3xl">
          <Eyebrow className="justify-center text-gold-deep">Why we built it</Eyebrow>

          <h2 className="display mt-7 text-[clamp(1.9rem,3.8vw,2.9rem)] leading-[1.08] text-ink">
            Your home away
            <em className="block font-normal italic text-gold-deep">from home.</em>
          </h2>

          <p className="mt-8 text-[1rem] leading-[1.85] text-ink-2">
            Come at the end of a long week, or on the way back from a trip that took more out of you
            than it gave. Sometimes the best place to hide is inside the town rather than hours away
            from it, close enough that everything is still there the moment you want it again. Rest the
            way you have been meaning to, and wake up ready and strong for the day ahead.
          </p>
        </div>
      </section>

      {/* ═════════════════════════════════════════════ in one sentence
          Built from the first four amenities in the Studio. Their details
          come further down, in the drawing. */}
      <section className="mx-auto max-w-380 px-5 pt-20 lg:px-12 lg:pt-28">
        <p className="lights display mx-auto max-w-5xl text-balance text-center text-[clamp(1.9rem,4.2vw,3.4rem)] leading-[1.3] text-ink">
          {promises.map((a, i) => (
            <span key={a.title}>
              {/* The icon must not be left behind at the end of a line. */}
              <span className="whitespace-nowrap">
                <Icon name={a.icon} className="mr-[0.22em] inline-block size-[0.72em]! align-[-0.04em] text-gold" />
                {inSentence(a.title).split(" ")[0]}
              </span>
              {inSentence(a.title).replace(/^\S+/, "")}
              {i < promises.length - 1 ? ", " : "."}
            </span>
          ))}
        </p>
      </section>

      {/* ═══════════════════════════════════════════ five sections
          Medallions are staggered vertically rather than set in a row. */}
      <section className="mx-auto max-w-380 px-5 py-24 lg:px-12 lg:py-32">
        <div className="grid gap-14 lg:grid-cols-12 lg:gap-10">
          <SectionHead
            eyebrow="Five reasons to come"
            title="Sleep here, eat here,"
            italic="stay a while."
            body="The rooms are upstairs, the kitchen is on the ground floor, and the lounge runs late. The laundry and the drivers work to the same front desk. You can use any one of them without booking the others."
            className="lg:col-span-3 lg:pt-8"
          />

          <div className="grid grid-cols-2 gap-x-5 gap-y-12 sm:grid-cols-3 lg:col-span-9 lg:grid-cols-5 lg:gap-x-5">
            {SECTIONS.map((s) => (
              <Link key={s.href} href={s.href} className={`group ${s.offset}`}>
                {/* struck as a foil medallion: gold ring, then a hairline gap */}
                <div className="mx-auto aspect-square w-full max-w-72 overflow-hidden rounded-full border border-gold/40 p-1.5 transition duration-300 group-hover:border-gold/80">
                  <div className="size-full overflow-hidden rounded-full">
                    <Plate
                      src={(s.image && imageUrl(settings[s.image], 700)) || ("local" in s ? s.local : null)}
                      alt={s.label}
                      seed={s.label}
                      className={"local" in s && s.image && !settings[s.image] ? "object-right" : ""}
                      sizes="(min-width: 1024px) 18rem, (min-width: 640px) 30vw, 45vw"
                    />
                  </div>
                </div>

                <div className="mt-6 text-center">
                  <p className="display text-lg text-ink lg:text-xl">{s.label}</p>
                  <p className="mx-auto mt-2 max-w-56 text-[0.8rem] leading-[1.65] text-ink-2">{s.note}</p>
                  {s.href !== "/restaurant" && "local" in s && !(s.image && settings[s.image]) ? (
                    <p className="mt-1 text-xs text-ink-3">Picture for illustration</p>
                  ) : null}
                  <Eyelet className="mx-auto mt-4" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════ the most booked room */}
      {featured ? (
        <section className="mx-auto max-w-380 px-5 lg:px-12">
          <FeaturedRoom room={featured} whatsapp={settings.whatsapp} />
        </section>
      ) : null}

      {/* ══════════════════════════════════════════════ the kitchen
          The dishes from the restaurant page, laid on a three-legged table. */}
      <section id="kitchen" className="on-ink mt-24 scroll-mt-20 overflow-x-clip lg:mt-32">
        <div className="mx-auto max-w-380 px-5 py-16 lg:px-12 lg:py-14">
          <DishTable served dishes={onTable(dishes)}>
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.24em] text-gold-bright">
              {settings.promoEyebrow}
            </p>
            <h2 className="display mt-5 text-[clamp(2.2rem,3.3vw,3.2rem)] leading-[1.04] text-ink">
              {settings.promoHeading}
            </h2>
            <p className="mt-5 max-w-md text-[0.98rem] leading-[1.75] text-ink-2 lg:mt-6">{settings.promoBody}</p>
            <PillLink href={settings.promoCtaHref} variant="onInk" className="mt-7 lg:mt-9">
              {settings.promoCtaLabel}
              <ArrowRight />
            </PillLink>
          </DishTable>
        </div>
      </section>

      {/* ══════════════════════════════════════════ what you get */}
      <section className="mx-auto max-w-380 px-5 pt-24 lg:px-12 lg:pt-32">
        <h2 className="display mb-10 text-[clamp(2.1rem,4.6vw,3.4rem)] leading-[1.1] text-ink lg:mb-4">
          The things people <em className="font-normal italic text-gold-deep">actually ask about.</em>
        </h2>
        <HotelDrawing amenities={settings.amenities} />
      </section>

      {/* ═══════════════════════════════════════════════ the address
          Set like the hotel's own card: one plate, one thing to press. */}
      <section id="address" className="mx-auto max-w-380 scroll-mt-20 px-5 pt-28 lg:px-12 lg:pt-36">
        <div className="plate relative mx-auto max-w-5xl px-6 pb-12 pt-16 text-center sm:px-12 lg:pb-14 lg:pt-24">
          <div aria-hidden className="pointer-events-none absolute inset-2.5 rounded-[0.15rem] border border-gold/25" />

          <h2 className="display text-balance text-[clamp(2.1rem,4.4vw,3.5rem)] leading-[1.1] text-ink">{street}</h2>
          <p className="mt-4 text-lg leading-relaxed text-ink-2">{area.join(", ")}</p>
          <PillLink href={MAP} target="_blank" rel="noopener" variant="onInk" className="mt-10">
            Find us on Google Maps
          </PillLink>

          <dl className="mx-auto mt-14 grid max-w-3xl gap-y-7 border-t border-gold/25 pt-9 sm:grid-cols-3 lg:mt-20">
            <div>
              <dt className="text-[0.85rem] text-ink-3">Telephone</dt>
              <dd className="tabular display mt-1.5 text-xl text-ink">
                <a href={telHref(settings.phone)} className="py-2 hover:text-gold-bright">
                  {settings.phone}
                </a>
              </dd>
            </div>
            {hours.map(({ term, text }) => (
              <div key={term}>
                <dt className="text-[0.85rem] text-ink-3">{term}</dt>
                <dd className="tabular display mt-1.5 text-xl text-ink">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <JsonLd data={hotelSchema(settings, rooms)} />
    </>
  );
}
