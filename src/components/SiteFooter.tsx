import Link from "next/link";
import type { SiteSettings } from "@/sanity/lib/types";
import { FrontDesk } from "./FrontDesk";
import { ArrowRight, Knot } from "./ui";

const COLUMNS = [
  {
    title: "Stay",
    links: [
      { href: "/rooms", label: "All rooms" },
      { href: "/rooms", label: "Request a booking" },
    ],
  },
  {
    title: "Eat",
    links: [
      { href: "/restaurant", label: "Restaurant menu" },
      { href: "/restaurant", label: "Room service" },
    ],
  },
  {
    title: "Drink",
    links: [
      { href: "/lounge", label: "Lounge menu" },
      { href: "/lounge", label: "Wines & spirits" },
    ],
  },
  {
    title: "Services",
    links: [
      { href: "/laundry", label: "Laundry prices" },
      { href: "/car-hire", label: "Car hire" },
      { href: "/car-hire#request", label: "Airport pickup" },
    ],
  },
];

/**
 * On phones this is the mark, the front desk's buttons and the legal line,
 * centred. The link columns and the tagline only appear from lg up.
 */
export function SiteFooter({ settings }: { settings: SiteSettings }) {
  return (
    <footer className="on-ink mt-28">
      <div className="mx-auto grid max-w-380 gap-14 px-5 py-14 lg:grid-cols-[1.8fr_1fr_1fr_1fr_1fr] lg:px-12 lg:py-20">
        <div className="text-center lg:text-left">
          <p className="display text-3xl text-ink">Bliss Urban</p>
          <p className="mt-2 inline-block border-t border-gold-bright/50 pt-2 text-[0.6875rem] font-semibold uppercase tracking-[0.32em] text-gold-bright">
            Hotels &amp; Suites
          </p>
          <p className="mt-8 hidden max-w-xs text-sm leading-[1.8] text-ink-2 lg:block">
            A business hotel in Barnawa with its own kitchen, its own lounge, and power that stays on.
          </p>
        </div>

        {COLUMNS.map((col) => (
          <div key={col.title} className="hidden lg:block">
            <h2 className="flex items-center gap-2 text-[0.6875rem] font-semibold uppercase tracking-[0.22em] text-gold-bright">
              <Knot />
              {col.title}
            </h2>
            <ul className="mt-6 space-y-3">
              {col.links.map((l, i) => (
                <li key={i}>
                  <Link href={l.href} className="text-sm text-ink-2 transition hover:text-ink">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-ink/12">
        <div className="mx-auto flex max-w-380 flex-col items-center gap-5 px-5 pb-8 pt-10 text-center text-xs text-ink-3 lg:px-12">
          <FrontDesk settings={settings} />
          <p>© {new Date().getFullYear()} Bliss Urban Hotels &amp; Suites Ltd, Barnawa, Kaduna.</p>
          <Link href="/privacy" className="px-3 py-1 underline underline-offset-2 hover:text-ink">
            Privacy
          </Link>
          <a
            href="https://hasbiyallahu.xyz"
            target="_blank"
            rel="noopener"
            className="dev press inline-flex items-center gap-3 rounded-full border border-gold-bright/30 py-2 pl-2.5 pr-5 text-ink-2 transition-colors hover:border-gold-bright/70 hover:text-ink"
          >
            {/* A coin with an H on one side and an arrow on the other. Its layers are its thickness. */}
            <span aria-hidden className="coin">
              <span className="coin-turn">
                {[-1, -0.5, 0, 0.5, 1].map((z) => (
                  <span key={z} className="coin-edge" style={{ transform: `translateZ(${z}px)` }} />
                ))}
                <span className="coin-face foil-fill display">H</span>
                <span className="coin-face coin-back foil-fill">
                  <ArrowRight />
                </span>
              </span>
            </span>
            Meet the developer
          </a>
        </div>
      </div>
    </footer>
  );
}
