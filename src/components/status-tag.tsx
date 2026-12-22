import type { DossierStatus } from "@/generated/prisma/enums";

const STATUS: Record<DossierStatus, { label: string; style: string }> = {
  awaiting_review: { label: "Needs your decision", style: "bg-mark-yellow text-ink" },
  changes_requested: { label: "Sent back", style: "bg-pencil-soft text-pencil" },
  approved: { label: "Approved", style: "bg-mark-green text-white" },
  rejected: { label: "Turned down", style: "bg-film-soft text-on-film" },
};

export const StatusTag = ({ status }: { status: DossierStatus }) => (
  <span className={`inline-block rounded px-2.5 py-0.5 text-sm font-semibold ${STATUS[status].style}`}>{STATUS[status].label}</span>
);
