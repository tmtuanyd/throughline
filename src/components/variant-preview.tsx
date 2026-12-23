/* eslint-disable @next/next/no-img-element */
import { CHANNEL_LABEL, type Variant } from "@/modules/creative/domain/dossier";

interface PreviewProps {
  brand: string;
  host: string;
  /** A reference photograph standing in for the shoot, so layout and copy can be judged together. */
  standIn: string | null;
}

/** The tall feed post stands on the left, with the wide layouts stacked beside it. */
const SPAN: Record<Variant["channel"], string> = { meta_feed: "lg:row-span-2", meta_story: "lg:col-span-2", google_search: "lg:col-span-2" };

export function VariantPreview({ variant, ...props }: PreviewProps & { variant: Variant }) {
  return (
    <section aria-label={CHANNEL_LABEL[variant.channel]} className={`min-w-0 ${SPAN[variant.channel]}`}>
      <h3 className="mb-4 text-xl font-bold">{CHANNEL_LABEL[variant.channel]}</h3>
      <Body variant={variant} {...props} />
    </section>
  );
}

function Body({ variant, brand, host, standIn }: PreviewProps & { variant: Variant }) {
  switch (variant.channel) {
    case "meta_feed":
      return (
        <div>
          <div className="overflow-hidden rounded-lg bg-white">
            <p className="flex items-center gap-3 p-3">
              <span className="grid size-10 place-items-center rounded-full bg-film font-bold text-on-film" aria-hidden>{brand[0]}</span>
              <span className="leading-tight"><span className="block font-semibold">{brand}</span><span className="text-sm text-ink-soft">Sponsored</span></span>
            </p>
            <p className="px-3 pb-3">{variant.primaryText}</p>
            <div className="relative aspect-[4/5] bg-film-soft">
              {standIn && <img src={standIn} alt="" className="absolute inset-0 size-full object-cover" />}
              <p className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 to-transparent p-5 pt-20 display text-4xl text-white">{variant.imageText}</p>
            </div>
            <p className="flex items-center justify-between gap-3 bg-sheet p-3"><span className="min-w-0"><span className="block truncate text-sm text-ink-soft">{host}</span><span className="font-semibold">{variant.headline}</span></span><span className="shrink-0 rounded bg-rule px-3 py-1.5 text-sm font-semibold">Shop now</span></p>
          </div>
          <p className="mt-4"><strong>To shoot.</strong> {variant.visual}</p>
        </div>
      );
    case "meta_story":
      return (
        <ol className="flex gap-2 overflow-x-auto bg-film p-3">
          {variant.frames.map((frame, index) => (
            <li key={index} className="flex aspect-[9/16] w-48 shrink-0 lg:w-auto lg:min-w-44 lg:max-w-56 lg:flex-1 flex-col justify-between bg-film-soft p-4 text-on-film">
              <p className="display text-2xl">{frame.text}</p>
              <p className="text-sm text-on-film-soft"><span className="text-on-film">{frame.seconds} s.</span> {frame.visual}</p>
            </li>
          ))}
        </ol>
      );
    case "google_search":
      return (
        <div>
          <div className="rounded-lg bg-white p-5">
            <p className="text-sm"><strong>Sponsored</strong> <span className="block text-ink-soft">{host}</span></p>
            <p className="mt-1 text-xl text-pencil">{variant.headlines.slice(0, 3).join(" | ")}</p>
            <p className="mt-1">{variant.descriptions.slice(0, 2).join(" ")}</p>
          </div>
          <details className="mt-4">
            <summary className="cursor-pointer font-semibold">All {variant.headlines.length} headlines and {variant.descriptions.length} descriptions</summary>
            <ul className="mt-3 divide-y divide-rule">
              {variant.headlines.map((text) => <li key={text} className="flex justify-between gap-4 py-1.5">{text}<span className="text-sm text-ink-soft">{text.length}/30</span></li>)}
              {variant.descriptions.map((text) => <li key={text} className="flex justify-between gap-4 py-1.5">{text}<span className="text-sm text-ink-soft">{text.length}/90</span></li>)}
            </ul>
          </details>
        </div>
      );
    default:
      return variant satisfies never;
  }
}
