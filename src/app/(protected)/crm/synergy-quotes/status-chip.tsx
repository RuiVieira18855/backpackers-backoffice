import type { SynergyQuoteStatus } from "@/lib/db/schema";

const STATUS_STYLES: Record<SynergyQuoteStatus, string> = {
  new: "bg-blue-100 text-blue-800",
  reviewing: "bg-amber-100 text-amber-800",
  proposed: "bg-purple-100 text-purple-800",
  won: "bg-emerald-100 text-emerald-800",
  lost: "bg-slate-100 text-slate-600",
  spam: "bg-red-100 text-red-800",
};

const STATUS_LABELS: Record<SynergyQuoteStatus, string> = {
  new: "Novo",
  reviewing: "Em revisão",
  proposed: "Proposta enviada",
  won: "Ganho",
  lost: "Perdido",
  spam: "Spam",
};

export function StatusChip({ status }: { status: SynergyQuoteStatus }) {
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest ${STATUS_STYLES[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
