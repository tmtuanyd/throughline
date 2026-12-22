/** What a team may do with an image it did not make. */
export type UsageRights = "free_to_use" | "credit_required" | "share_alike" | "reference_only";

/** Unknown licences fall through to reference_only: absence of a licence is not permission. */
export function usageRights(licence: string): UsageRights {
  const name = licence.toLowerCase();
  if (/\b(nc|nd)\b/.test(name)) return "reference_only";
  if (/^cc0|public domain|^pdm/.test(name)) return "free_to_use";
  if (/^cc[ -]by[ -]sa\b/.test(name)) return "share_alike";
  if (/^cc[ -]by\b/.test(name)) return "credit_required";
  return "reference_only";
}

export const RIGHTS_LABEL: Record<UsageRights, { label: string; meaning: string }> = {
  free_to_use: { label: "Free to use", meaning: "Can appear in the ad without credit." },
  credit_required: { label: "Credit required", meaning: "Can appear in the ad if the creator is credited." },
  share_alike: { label: "Share-alike", meaning: "Using it means releasing the ad under the same licence. Treat as a reference." },
  reference_only: { label: "Reference only", meaning: "Not cleared. Use it to brief a shoot, never in the ad." },
};
