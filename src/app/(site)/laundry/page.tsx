import type { Metadata } from "next";
import { MenuSection } from "@/components/MenuSection";
import { LAUNDRY_LOCAL } from "@/content/stand-ins";
import { getMenu, getSettings } from "@/sanity/lib/fetch";
import { imageUrl } from "@/sanity/lib/image";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Laundry",
  alternates: { canonical: "/laundry" },
  description:
    "Washing, ironing and starching at Bliss Urban Hotels & Suites, Narayi High Cost, Barnawa, Kaduna. Priced by the piece, collected from your room.",
};

export default async function LaundryPage() {
  const [items, settings] = await Promise.all([getMenu("laundry"), getSettings()]);

  return (
    <MenuSection
      section="laundry"
      items={items}
      heroSrc={imageUrl(settings.laundryImage, 2000) ?? LAUNDRY_LOCAL}
      heroBeside={settings.laundryImage ? undefined : "object-[88%_72%]"}
      doodles="laundry"
      eyebrow="Left by 09:00, back the same day"
      title="Someone else can"
      italic="press the shirts."
      body="Washing, ironing and starching, priced by the piece so you know the bill before you hand anything over. Tick what is in the bag, give your room number, and the desk sends someone up for it."
    />
  );
}
