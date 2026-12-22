/* Reference and product photos live on many hosts and are shown as found, so next/image is not used here. */
/* eslint-disable @next/next/no-img-element */
import type { Evidence } from "@/generated/prisma/browser";
import { z } from "zod";
import { RIGHTS_LABEL } from "@/modules/creative/domain/rights";

export type EvidenceView = Pick<Evidence, "ref" | "kind" | "title" | "detail" | "url" | "imageUrl" | "data">;

const KIND_LABEL: Record<string, string> = {
  account: "Ad account (simulated)", performance: "Ad results (simulated)", event: "Account note (simulated)", ad_image: "Ad (made for this demo)",
  product: "Store page", web: "Web page", reference: "Photograph", decision: "Team decision",
};

const webData = z.object({ isVerified: z.boolean() });
const photoData = z.object({ rights: z.enum(["free_to_use", "credit_required", "share_alike", "reference_only"]) });

/** One thing the strategist read or saw. */
export function Exhibit({ evidence, compact = false }: { evidence: EvidenceView; compact?: boolean }) {
  const web = evidence.kind === "web" ? webData.safeParse(evidence.data).data : undefined;
  const photo = evidence.kind === "reference" ? photoData.safeParse(evidence.data).data : undefined;
  return (
    <article className="flex gap-4">
      {evidence.imageUrl && <img src={evidence.imageUrl} alt="" loading="lazy" className="size-16 shrink-0 bg-white object-cover" />}
      <div className="min-w-0">
        <p className="text-sm text-ink-soft">{KIND_LABEL[evidence.kind] ?? evidence.kind}</p>
        <h4 className="font-semibold break-words">
          {evidence.url ? <a className="link" href={evidence.url} target="_blank" rel="noreferrer">{evidence.title}</a> : evidence.title}
        </h4>
        <p className={`mt-1 text-sm whitespace-pre-line break-words ${compact ? "line-clamp-4" : ""}`}>{evidence.detail}</p>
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
