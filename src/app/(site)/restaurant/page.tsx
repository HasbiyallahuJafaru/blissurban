import type { Metadata } from "next";
import { CartBar } from "@/components/CartBar";
import { DishTable } from "@/components/DishTable";
import { Doodles } from "@/components/Doodles";
import { JsonLd } from "@/components/JsonLd";
import { MenuGroups } from "@/components/MenuGroups";
import { groupItems } from "@/components/MenuSection";
import { Eyebrow } from "@/components/ui";
import { withPhotos } from "@/content/menu-photos";
import { getMenu } from "@/sanity/lib/fetch";
import { SITE, breadcrumbSchema, menuSchema } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Restaurant",
  alternates: { canonical: "/restaurant" },
  description:
    "Pepper soup, rice and spaghetti at Bliss Urban Hotels & Suites, Narayi High Cost, Barnawa, Kaduna. Order to your room, to a table, or to take away.",
};

export default async function RestaurantPage() {
  const items = await getMenu("restaurant");

  return (
    <>
      <div className="relative isolate">
        <Doodles />
        <section className="mx-auto max-w-380 px-5 pb-12 pt-6 lg:px-12 lg:pb-0 lg:pt-6">
          <DishTable dishes={withPhotos(items)}>
            <Eyebrow className="rise text-gold-deep max-lg:hidden">Ground floor, from 07:00</Eyebrow>
            <h1 className="display rise text-[min(2.4rem,9vw,6.2svh)] leading-none text-ink lg:mt-6 lg:text-[clamp(2.2rem,3.55vw,3.5rem)]">
              Pepper soup, the way
              <em className="block font-normal italic text-gold-deep">it should taste.</em>
            </h1>
            <p className="rise mt-3 max-w-sm text-[0.92rem] leading-normal text-ink-2 lg:mt-5 lg:text-[0.98rem] lg:leading-[1.75] [@media(max-width:63.99rem)_and_(max-height:620px)]:hidden">
              Everything is cooked to order. Turn the table, add what you like, and tell us where to bring it.
            </p>
          </DishTable>
        </section>

        <section className="mx-auto max-w-380 px-5 pb-10 pt-8 lg:px-12 lg:pt-20">
          <MenuGroups groups={groupItems(items, "restaurant")} noun="dish" />
        </section>
      </div>

      <CartBar />
      <JsonLd data={menuSchema("Restaurant menu", items, `${SITE}/restaurant`)} />
      <JsonLd data={breadcrumbSchema("Restaurant menu", "/restaurant")} />
    </>
  );
}
