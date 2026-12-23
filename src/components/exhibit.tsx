/* Reference and product photos live on many hosts and are shown as found, so next/image is not used here. */
/* eslint-disable @next/next/no-img-element */
import type { Evidence } from "@/generated/prisma/browser";
import { z } from "zod";
import { findSupport } from "@/modules/creative/domain/claims";
import { RIGHTS_LABEL } from "@/modules/creative/domain/rights";

export type EvidenceView = Pick<Evidence, "ref" | "kind" | "title" | "detail" | "url" | "imageUrl" | "data">;

const KIND_LABEL: Record<string, string> = {
  account: "Ad account (simulated)", performance: "Ad results (simulated)", event: "Account note (simulated)", ad_image: "Ad (made for this demo)",
  product: "Store page", web: "Web page", reference: "Photograph", decision: "Team decision",
};

const webData = z.object({ isVerified: z.boolean() });
const photoData = z.object({ rights: z.enum(["free_to_use", "credit_required", "share_alike", "reference_only"]) });

/** The evidence text with whatever the claim repeats from it marked, so a reader can check it at a glance. */
export function Marked({ text, claim }: { text: string; claim: string }) {
  const parts: React.ReactNode[] = [];
  let at = 0;
  for (const { start, end } of findSupport(claim, text)) {
    parts.push(text.slice(at, start), <mark key={start} className="rounded-sm bg-mark-yellow px-0.5 font-semibold text-ink">{text.slice(start, end)}</mark>);
    at = end;
  }
  return <>{parts}{text.slice(at)}</>;
}

/** A piece of evidence that is not in play: enough to recognise it. */
export function ExhibitStub({ evidence }: { evidence: EvidenceView }) {
  return (
    <p className="flex items-center gap-3">
      {evidence.imageUrl && <img src={evidence.imageUrl} alt="" loading="lazy" className="size-9 shrink-0 bg-white object-cover object-bottom" />}
      <span className="min-w-0 truncate font-semibold">{evidence.title}</span>
      <span className="ml-auto shrink-0 text-sm text-ink-soft">{KIND_LABEL[evidence.kind] ?? evidence.kind}</span>
    </p>
  );
}

/** One thing the strategist read or saw. With a claim, it is shown in full and marked where the claim draws on it. */
export function Exhibit({ evidence, compact = false, claim = null }: { evidence: EvidenceView; compact?: boolean; claim?: string | null }) {
  const web = evidence.kind === "web" ? webData.safeParse(evidence.data).data : undefined;
  const photo = evidence.kind === "reference" ? photoData.safeParse(evidence.data).data : undefined;
  return (
    <article className="flex gap-4">
      {evidence.imageUrl && <img src={evidence.imageUrl} alt="" loading="lazy" className={`size-16 shrink-0 bg-white object-cover ${evidence.kind === "ad_image" ? "object-bottom" : ""}`} />}
      <div className="min-w-0">
        <p className="text-sm text-ink-soft">{KIND_LABEL[evidence.kind] ?? evidence.kind}</p>
        <h4 className="font-semibold break-words">
          {evidence.url ? <a className="link" href={evidence.url} target="_blank" rel="noreferrer">{evidence.title}</a> : evidence.title}
        </h4>
        <p className={`mt-1 text-sm whitespace-pre-line break-words ${compact ? "line-clamp-4" : ""}`}>{claim === null ? evidence.detail : <Marked text={evidence.detail} claim={claim} />}</p>
        {web && (
          <p className={`mt-1.5 text-sm font-semibold ${web.isVerified ? "text-mark-green" : "text-mark-red"}`}>
            {web.isVerified ? "Quote found on the page" : "Could not open the page to confirm this quote"}
          </p>
        )}
        {photo && <p className="mt-1.5 text-sm font-semibold">{RIGHTS_LABEL[photo.rights].label}</p>}
      </div>
    </article>
  );
}
