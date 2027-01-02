import { SiteHeader } from "@/components/SiteHeader";
import { PillLink } from "@/components/ui";
import { telHref } from "@/lib/format";
import { getSettings } from "@/sanity/lib/fetch";

export default async function NotFound() {
  const { phone } = await getSettings();
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-xl px-5 py-28 text-center">
        <h1 className="display text-4xl text-ink">That page is not here.</h1>
        <p className="mt-4 text-ink-2">The address may be old or mistyped.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <PillLink href="/">Go to the home page</PillLink>
          <PillLink href="/rooms">See the rooms</PillLink>
        </div>
        <p className="mt-8 text-ink-2">
          Or call the front desk on{" "}
          <a href={telHref(phone)} className="text-gold-deep underline">
            {phone}
          </a>
          .
        </p>
      </main>
    </>
  );
}
