import { MAP } from "@/lib/seo";
import type { SiteSettings } from "@/sanity/lib/types";

/* From Phosphor Icons, light weight (MIT, phosphoricons.com). */
const PATHS = {
  map: "M128,66a38,38,0,1,0,38,38A38,38,0,0,0,128,66Zm0,64a26,26,0,1,1,26-26A26,26,0,0,1,128,130Zm0-112a86.1,86.1,0,0,0-86,86c0,30.91,14.34,63.74,41.47,94.94a252.32,252.32,0,0,0,41.09,38,6,6,0,0,0,6.88,0,252.32,252.32,0,0,0,41.09-38c27.13-31.2,41.47-64,41.47-94.94A86.1,86.1,0,0,0,128,18Zm0,206.51C113,212.93,54,163.62,54,104a74,74,0,0,1,148,0C202,163.62,143,212.93,128,224.51Z",
  call: "M221.59,160.3l-47.24-21.17a14,14,0,0,0-13.28,1.22,4.81,4.81,0,0,0-.56.42l-24.69,21a1.88,1.88,0,0,1-1.68.06c-15.87-7.66-32.31-24-40-39.65a1.91,1.91,0,0,1,0-1.68l21.07-25a6.13,6.13,0,0,0,.42-.58,14,14,0,0,0,1.12-13.27L95.73,34.49a14,14,0,0,0-14.56-8.38A54.24,54.24,0,0,0,34,80c0,78.3,63.7,142,142,142a54.25,54.25,0,0,0,53.89-47.17A14,14,0,0,0,221.59,160.3ZM176,210C104.32,210,46,151.68,46,80A42.23,42.23,0,0,1,82.67,38h.23a2,2,0,0,1,1.84,1.31l21.1,47.11a2,2,0,0,1,0,1.67L84.73,113.15a4.73,4.73,0,0,0-.43.57,14,14,0,0,0-.91,13.73c8.87,18.16,27.17,36.32,45.53,45.19a14,14,0,0,0,13.77-1c.19-.13.38-.27.56-.42l24.68-21a1.92,1.92,0,0,1,1.6-.1l47.25,21.17a2,2,0,0,1,1.21,2A42.24,42.24,0,0,1,176,210Z",
  second: "M213.59,168.3l-47.24-21.17a14,14,0,0,0-13.28,1.22,4.81,4.81,0,0,0-.56.42l-24.69,21a1.88,1.88,0,0,1-1.68.06c-15.87-7.66-32.31-24-40-39.65a1.89,1.89,0,0,1,0-1.67l21.07-25.06a6.13,6.13,0,0,0,.42-.58,14,14,0,0,0,1.12-13.27L87.73,42.49a14,14,0,0,0-14.56-8.38A54.25,54.25,0,0,0,26,88c0,78.3,63.7,142,142,142a54.25,54.25,0,0,0,53.89-47.17A14,14,0,0,0,213.59,168.3ZM168,218C96.32,218,38,159.68,38,88A42.23,42.23,0,0,1,74.67,46h.23a2,2,0,0,1,1.84,1.31l21.1,47.11a2,2,0,0,1,0,1.67L76.73,121.15a4.73,4.73,0,0,0-.43.57,14,14,0,0,0-.91,13.73c8.87,18.16,27.17,36.32,45.53,45.19a14,14,0,0,0,13.77-1c.19-.13.38-.27.56-.42l24.68-21a1.92,1.92,0,0,1,1.6-.1l47.25,21.17a2,2,0,0,1,1.21,2A42.24,42.24,0,0,1,168,218ZM138,80a6,6,0,0,1,6-6h26V48a6,6,0,0,1,12,0V74h26a6,6,0,0,1,0,12H182v26a6,6,0,0,1-12,0V86H144A6,6,0,0,1,138,80Z",
  email: "M224,50H32a6,6,0,0,0-6,6V192a14,14,0,0,0,14,14H216a14,14,0,0,0,14-14V56A6,6,0,0,0,224,50ZM208.58,62,128,135.86,47.42,62ZM216,194H40a2,2,0,0,1-2-2V69.64l86,78.78a6,6,0,0,0,8.1,0L218,69.64V192A2,2,0,0,1,216,194Z",
  whatsapp: "M186.68,146.63l-32-16a6,6,0,0,0-6,.38L133,141.46A42.49,42.49,0,0,1,114.54,123L125,107.33a6,6,0,0,0,.38-6l-16-32A6,6,0,0,0,104,66a38,38,0,0,0-38,38,86.1,86.1,0,0,0,86,86,38,38,0,0,0,38-38A6,6,0,0,0,186.68,146.63ZM152,178a74.09,74.09,0,0,1-74-74,26,26,0,0,1,22.42-25.75l12.66,25.32-10.39,15.58a6,6,0,0,0-.54,5.63,54.43,54.43,0,0,0,29.07,29.07,6,6,0,0,0,5.63-.54l15.58-10.39,25.32,12.66A26,26,0,0,1,152,178ZM128,26A102,102,0,0,0,38.35,176.69L26.73,211.56a14,14,0,0,0,17.71,17.71l34.87-11.62A102,102,0,1,0,128,26Zm0,192a90,90,0,0,1-45.06-12.08,6.09,6.09,0,0,0-3-.81,6.2,6.2,0,0,0-1.9.31L40.65,217.88a2,2,0,0,1-2.53-2.53L50.58,178a6,6,0,0,0-.5-4.91A90,90,0,1,1,128,218Z",
};

/** Every way to reach the front desk, as one row of named buttons in the footer. */
export function FrontDesk({ settings }: { settings: SiteSettings }) {
  const tel = (n: string) => `tel:${n.replace(/\s/g, "")}`;
  const ways: { name: string; icon: keyof typeof PATHS; href: string; about: string }[] = [
    { name: "Directions", icon: "map", href: MAP, about: settings.address },
    { name: "Call", icon: "call", href: tel(settings.phone), about: settings.phone },
    ...(settings.phoneAlt ? [{ name: "Line two", icon: "second" as const, href: tel(settings.phoneAlt), about: settings.phoneAlt }] : []),
    { name: "WhatsApp", icon: "whatsapp", href: `https://wa.me/${settings.whatsapp}`, about: "Message the front desk" },
    { name: "Email", icon: "email", href: `mailto:${settings.email}`, about: settings.email },
  ];

  return (
    <nav aria-label="Reach the front desk" className="mb-6 w-full max-w-md">
      <ul className="flex justify-between">
        {ways.map(({ name, icon, href, about }) => {
          const away = href.startsWith("http");
          return (
            <li key={name} className="flex-1">
              <a
                href={href}
                title={about}
                aria-label={`${name}: ${about}`}
                {...(away ? { target: "_blank", rel: "noopener" } : null)}
                className="press group flex flex-col items-center gap-2 rounded-lg py-2 text-[0.52rem] text-ink-2 hover:text-ink sm:text-[0.57rem]"
              >
                <span className="grid size-8.5 place-items-center rounded-full border border-gold/50 text-gold-bright transition-colors duration-200 group-hover:border-gold-bright group-hover:bg-gold-bright group-hover:text-on-gold sm:size-10.5">
                  <svg viewBox="0 0 256 256" aria-hidden fill="currentColor" className="size-4 sm:size-4.5">
                    <path d={PATHS[icon]} />
                  </svg>
                </span>
                {name}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
