import type { Metadata } from "next";
import { CartBar } from "@/components/CartBar";
import { Doodles } from "@/components/Doodles";
import { DrinkShelf } from "@/components/DrinkShelf";
import { JsonLd } from "@/components/JsonLd";
import { MenuGroups } from "@/components/MenuGroups";
import { groupItems } from "@/components/MenuSection";
import { Eyebrow } from "@/components/ui";
import { withPhotos } from "@/content/menu-photos";
import { getMenu } from "@/sanity/lib/fetch";
import { SITE, breadcrumbSchema, menuSchema } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Lounge",
  alternates: { canonical: "/lounge" },
  description:
    "Beer, wine, spirits and soft drinks at Bliss Urban Hotels & Suites, Barnawa, Kaduna. Order to a table downstairs or up to your room.",
};

export default async function LoungePage() {
  const items = await getMenu("lounge");

  return (
    <>
      {/* The glass stands on the right, and on a phone above the words. */}
      <section className="night relative isolate flex min-h-[min(100svh-4.8rem,54rem)] flex-col justify-end overflow-hidden lg:justify-center">
        <picture>
          <source media="(max-width: 47.99rem)" srcSet="/lounge/night-tall.webp" width={900} height={1350} />
          <img
            src="/lounge/night.webp"
            srcSet="/lounge/night-1200.webp 1200w, /lounge/night.webp 2000w"
            sizes="max(100vw, 90rem)"
            width={2000}
            height={1125}
            alt=""
            fetchPriority="high"
            className="absolute inset-0 -z-10 size-full object-cover object-[72%_50%] max-md:h-[64svh] max-md:object-[50%_75%]"
          />
        </picture>
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-linear-to-t from-paper from-22% via-paper/60 via-38% to-transparent to-52% md:bg-linear-to-r md:from-paper/85 md:from-0% md:via-paper/50 md:via-40% md:to-60%"
        />
        <div className="mx-auto w-full max-w-380 px-5 pb-6 lg:px-12 lg:pb-16">
          <Eyebrow className="rise text-gold-bright">Open until late</Eyebrow>
          <h1 className="display rise mt-5 pb-1 text-[clamp(2.2rem,5.4vw,4.75rem)] leading-[1.06] text-ink">
            Somewhere to sit
            <em className="block font-normal italic text-gold-bright">when the day is done.</em>
          </h1>
          <p className="rise mt-5 max-w-sm text-[0.98rem] leading-[1.75] text-ink">
            Cold beer, good bottles, or something soft if you are driving. Served at your table or up in your room. Alcohol only to guests 18 and over.
          </p>
        </div>
      </section>

      <DrinkShelf drinks={withPhotos(items)} />

      <div className="relative isolate">
        <Doodles set="bar" />
        <section className="mx-auto max-w-380 px-5 pb-10 pt-20 lg:px-12 lg:pt-28">
          <h2 className="clearing display mb-10 w-fit text-balance text-[clamp(2rem,4vw,3.1rem)] leading-none text-ink lg:mb-14">
            The whole bar, <em className="font-normal italic text-gold-deep">shelf by shelf</em>
          </h2>
          <MenuGroups groups={groupItems(items, "lounge")} noun="drink" />
        </section>
      </div>

      <CartBar />
      <JsonLd data={menuSchema("Lounge list", items, `${SITE}/lounge`)} />
      <JsonLd data={breadcrumbSchema("Lounge list", "/lounge")} />
    </>
  );
}
