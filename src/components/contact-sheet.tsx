import Image from "next/image";
import Link from "next/link";
import { percent } from "@/modules/creative/domain/format";
import type { DiagnosisContent } from "@/modules/creative/domain/diagnosis";
import { type AdDayMetrics, summarise } from "@/modules/creative/domain/performance";
import { Pulse } from "./pulse";
import { PencilMark, VerdictLabel } from "./verdict";

interface Frame {
  code: string;
  headline: string;
  channel: string;
  imagePath: string;
  days: AdDayMetrics[];
  diagnosis: { content: DiagnosisContent } | null;
}

/** Frames share one height and keep their true shape, so a Story stays tall and nothing is cropped off. */
export const FRAME = "w-[calc(21rem*var(--ratio))] shrink-0 lg:w-auto lg:shrink lg:grow-[var(--ratio)] lg:basis-0";
const ratioOf = (channel: string) => (channel === "meta_story" ? 9 / 16 : 4 / 5);
export const frameShape = (channel: string) => ({ "--ratio": ratioOf(channel) }) as React.CSSProperties;

/** Every running ad as a strip of film. The strip scrolls sideways when it does not fit. */
export function ContactSheet({ slug, ads }: { slug: string; ads: Frame[] }) {
  return (
    <ul className="flex snap-x scroll-px-5 gap-3 overflow-x-auto bg-film px-5 py-6 sm:scroll-px-8 sm:px-8 lg:px-12" aria-label="Running ads">
      {ads.map((ad) => {
        const latest = summarise(ad.days.slice(-7) as [AdDayMetrics]);
        const verdict = ad.diagnosis?.content.verdict;
        return (
          <li key={ad.code} style={frameShape(ad.channel)} className={`${FRAME} snap-start`}>
            <Link href={`/w/${slug}/ads/${ad.code}`} className="group block text-on-film">
              <span className="edge flex justify-between text-lg text-on-film-soft">
                <span className="font-bold text-on-film">{ad.code}</span>
                {ad.channel === "meta_story" ? "Story" : "Feed"}
              </span>
              <span className="relative mt-1 block aspect-[var(--ratio)] overflow-hidden">
                <Image src={ad.imagePath} alt={`Ad reading “${ad.headline}”`} fill sizes="(min-width: 1024px) 17vw, 224px" className="object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
                {verdict && <PencilMark verdict={verdict} className="absolute inset-[14%] size-[72%] drop-shadow-[0_1px_2px_rgb(0_0_0/0.35)]" weight={5} />}
              </span>
              <span className="mt-3 block"><Pulse ratio={ratioOf(ad.channel)} values={ad.days.map((day) => (day.impressions === 0 ? 0 : day.clicks / day.impressions))} /></span>
              <span className="mt-1 block text-sm text-on-film-soft">{percent(latest.ctr, 2)} click-through</span>
              <span className="mt-1 block group-hover:underline">{verdict ? <VerdictLabel verdict={verdict} /> : <span className="text-on-film-soft">Not reviewed yet</span>}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
