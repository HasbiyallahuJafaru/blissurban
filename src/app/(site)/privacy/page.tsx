import type { Metadata } from "next";
import { getSettings } from "@/sanity/lib/fetch";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Privacy",
  alternates: { canonical: "/privacy" },
  description: "What Bliss Urban Hotels & Suites does with the details you send us, and how to have them removed.",
};

const H = "display mt-10 text-xl text-ink";
const P = "mt-3 text-[0.95rem] leading-[1.8] text-ink-2";

export default async function PrivacyPage() {
  const { address, phone, email } = await getSettings();

  return (
    <article className="mx-auto max-w-2xl px-5 pb-10 pt-32">
      <h1 className="display text-4xl text-ink">Privacy</h1>
      <p className={P}>Last updated 2 January 2027.</p>

      <h2 className={H}>Who we are</h2>
      <p className={P}>
        Bliss Urban Hotels &amp; Suites Ltd, {address}. Phone {phone}, email {email}. We decide how the
        details you send through this website are used.
      </p>

      <h2 className={H}>What we collect</h2>
      <p className={P}>
        When you send a room, hall, food, drink, laundry or car request we receive your name, phone number,
        what you asked for, your dates and times, your room or table number or pickup place, and anything
        you type in the note. Please do not type health details; tell the front desk by phone.
      </p>
      <p className={P}>
        We use your internet address for a minute or so to stop the forms being flooded. Your order cart is
        kept on your own device. We do not use advertising or visitor tracking.
      </p>

      <h2 className={H}>Why we use it</h2>
      <p className={P}>
        Only to answer your request and provide what you asked for, and to keep the forms working. You give
        us these details so we can take the steps you asked for before and during your stay.
      </p>

      <h2 className={H}>Who receives it</h2>
      <p className={P}>
        Your request goes to our staff as a Telegram message. The website is hosted by Vercel, and its
        content and pictures come from Sanity. These companies may process data outside Nigeria. We do not
        sell your details.
      </p>

      <h2 className={H}>How long we keep it</h2>
      <p className={P}>
        Request messages stay with our staff until we delete them. Ask us and we will delete yours, unless
        the law requires us to keep a record.
      </p>

      <h2 className={H}>Your rights</h2>
      <p className={P}>
        Under the Nigeria Data Protection Act 2023 you may ask for a copy of your details, have them
        corrected or deleted, or object to how we use them. Contact us using the details above. You may also
        complain to the Nigeria Data Protection Commission.
      </p>
    </article>
  );
}
