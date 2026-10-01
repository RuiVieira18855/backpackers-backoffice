import Link from "next/link";
import { ChevronLeft, Inbox, Mail, Phone, Users } from "lucide-react";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { synergyQuotes, synergyQuoteStatusEnum } from "@/lib/db/schema";
import { requireSkill } from "@/lib/dal";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatRelativePt } from "./format";
import { StatusChip } from "./status-chip";

type Status = (typeof synergyQuoteStatusEnum.enumValues)[number];

type SearchParams = Promise<{ status?: string }>;

const DEFAULT_STATUSES: Status[] = ["new", "reviewing"];

const STATUS_LABELS: Record<Status, string> = {
  new: "Novos",
  reviewing: "Em revisão",
  proposed: "Propostas enviadas",
  won: "Ganhos",
  lost: "Perdidos",
  spam: "Spam",
};

const OBJECTIVE_LABELS: Record<string, string> = {
  unite: "Unir equipa",
  communicate: "Comunicar",
  ideate: "Ideias",
  understand: "Entender-se",
  impact: "Impacto",
  memorable: "Memorável",
  kickoff: "Kickoff",
  onboard: "Onboarding",
  reset: "Reset",
  celebrate: "Celebrar",
  custom: "À medida",
};

const DURATION_LABELS: Record<string, string> = {
  "half-day": "Meio-dia",
  "full-day": "Dia inteiro",
  "retreat-1day": "1 dia quinta",
  "retreat-24-48h": "24-48h",
  "retreat-multi": "3-5 dias",
  unsure: "Sem decisão",
};

const WHEN_LABELS: Record<string, string> = {
  "under-2w": "Próx. 2 semanas",
  "under-1m": "Até 1 mês",
  "1-3m": "1-3 meses",
  "3-6m": "3-6 meses",
  flexible: "Flexível",
};

const BUDGET_LABELS: Record<string, string> = {
  "lt-30": "< 30€/pax",
  "30-50": "30-50€/pax",
  "50-80": "50-80€/pax",
  "80-plus": "> 80€/pax",
  "guide-me": "A orientar",
};

const PREFERENCE_LABELS: Record<string, string> = {
  outdoor: "Outdoor",
  indoor: "Indoor",
  mixed: "Híbrido",
  any: "Qualquer",
};

export default async function SynergyQuotesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await requireSkill("crm");

  const { status } = await searchParams;
  const activeFilter: Status[] = (() => {
    if (!status || status === "pending") return DEFAULT_STATUSES;
    if (status === "all") return [...synergyQuoteStatusEnum.enumValues];
    const parts = status.split(",").filter((s): s is Status =>
      (synergyQuoteStatusEnum.enumValues as readonly string[]).includes(s),
    );
    return parts.length ? parts : DEFAULT_STATUSES;
  })();

  const rows = await db
    .select()
    .from(synergyQuotes)
    .where(inArray(synergyQuotes.status, activeFilter))
    .orderBy(desc(synergyQuotes.createdAt));

  // Totals per status, so the filter chips can show counts.
  const totalsRaw = await db
    .select({
      status: synergyQuotes.status,
      count: sql<number>`count(*)::int`,
    })
    .from(synergyQuotes)
    .groupBy(synergyQuotes.status);
  const totals = Object.fromEntries(
    totalsRaw.map((r) => [r.status, Number(r.count)]),
  ) as Partial<Record<Status, number>>;

  const totalAll = Object.values(totals).reduce<number>((a, b) => a + (b ?? 0), 0);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-10 md:px-10">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-3 mb-4">
          <Link href="/crm">
            <ChevronLeft className="mr-1 h-4 w-4" />
            Voltar ao CRM
          </Link>
        </Button>
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[color:var(--color-moss)]/15 text-[color:var(--color-moss)]">
              <Inbox className="h-5 w-5" />
            </div>
            <h1 className="font-display text-4xl leading-none sm:text-6xl">
              Pedidos de orçamento
            </h1>
          </div>
          <p className="text-base text-muted-foreground">
            Leads submetidos no quote wizard em <code>/synergy/quote</code>. Marca o estado à medida que avanças.
          </p>
        </div>
      </div>

      {/* Filter chips */}
      <div className="-mb-2 flex flex-wrap gap-2 text-sm">
        {([...synergyQuoteStatusEnum.enumValues, "all"] as const).map((key) => {
          const label =
            key === "all" ? "Todos" : STATUS_LABELS[key as Status];
          const count =
            key === "all"
              ? totalAll
              : totals[key as Status] ?? 0;
          const href =
            key === "all" ? "?status=all" : `?status=${key}`;
          const isActive =
            key === "all"
              ? activeFilter.length === synergyQuoteStatusEnum.enumValues.length
              : activeFilter.length === 1 && activeFilter[0] === key;
          return (
            <Link
              key={key}
              href={href}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 transition-colors ${
                isActive
                  ? "border-[color:var(--color-navy)] bg-[color:var(--color-navy)] text-[color:var(--color-cyan)]"
                  : "border-border bg-background text-muted-foreground hover:border-foreground/40 hover:text-foreground"
              }`}
            >
              <span>{label}</span>
              {count > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    isActive ? "bg-[color:var(--color-cyan)]/20" : "bg-muted"
                  }`}
                >
                  {count}
                </span>
              )}
            </Link>
          );
        })}
      </div>

      {/* Default filter note */}
      {!status && (
        <p className="text-xs text-muted-foreground">
          A mostrar <strong>Novos + Em revisão</strong> por omissão. Clica em qualquer chip acima para filtrar diferente.
        </p>
      )}

      {/* Row list */}
      {rows.length === 0 ? (
        <EmptyState
          title="Sem pedidos neste filtro"
          description="Novos pedidos aparecem aqui assim que alguém submete o wizard em /synergy/quote."
        />
      ) : (
        <ul className="space-y-3">
          {rows.map((q) => (
            <li key={q.id}>
              <Card className="transition-shadow hover:shadow-md">
                <CardContent className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusChip status={q.status} />
                        <span className="text-xs text-muted-foreground">
                          {formatRelativePt(q.createdAt)}
                        </span>
                        {q.locale !== "pt" && (
                          <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                            {q.locale}
                          </span>
                        )}
                      </div>
                      <h2 className="mt-2 font-display text-xl leading-tight">
                        {q.name}
                        {q.company && (
                          <span className="text-muted-foreground"> · {q.company}</span>
                        )}
                      </h2>
                      <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground">
                        <a
                          href={`mailto:${q.email}`}
                          className="inline-flex items-center gap-1 hover:text-foreground"
                        >
                          <Mail className="h-3 w-3" />
                          {q.email}
                        </a>
                        {q.phone && (
                          <a
                            href={`tel:${q.phone}`}
                            className="inline-flex items-center gap-1 hover:text-foreground"
                          >
                            <Phone className="h-3 w-3" />
                            {q.phone}
                          </a>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {q.pax} pessoas
                        </span>
                      </div>
                    </div>
                    <div className="text-right text-sm">
                      {q.estimatedTotalMin != null && q.estimatedTotalMax != null ? (
                        <>
                          <p className="text-xs text-muted-foreground">Estimativa</p>
                          <p className="font-display text-xl text-foreground">
                            €{q.estimatedTotalMin.toLocaleString("pt-PT")}
                            {q.estimatedTotalMin !== q.estimatedTotalMax &&
                              ` - €${q.estimatedTotalMax.toLocaleString("pt-PT")}`}
                          </p>
                        </>
                      ) : (
                        <span className="text-xs italic text-muted-foreground">
                          Bespoke
                        </span>
                      )}
                      <Button asChild size="sm" className="mt-2">
                        <Link href={`/crm/synergy-quotes/${q.id}`}>
                          Abrir
                        </Link>
                      </Button>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <Fact label="Objectivo" value={OBJECTIVE_LABELS[q.objective] ?? q.objective} />
                    <Fact label="Duração" value={DURATION_LABELS[q.duration] ?? q.duration} />
                    <Fact label="Quando" value={WHEN_LABELS[q.whenWindow] ?? q.whenWindow} />
                    <Fact label="Preferência" value={PREFERENCE_LABELS[q.preference] ?? q.preference} />
                    <Fact label="Budget" value={BUDGET_LABELS[q.budget] ?? q.budget} />
                  </div>

                  {q.recommendedFormats.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {q.recommendedFormats.map((slug) => (
                        <span
                          key={slug}
                          className="inline-flex rounded-full bg-[color:var(--color-moss)]/10 px-2 py-0.5 text-[10px] font-medium text-[color:var(--color-moss)]"
                        >
                          {slug.replace(/-/g, " ")}
                        </span>
                      ))}
                    </div>
                  )}

                  {q.notes && (
                    <blockquote className="mt-3 border-l-2 border-[color:var(--color-cyan-2)] bg-muted/40 px-3 py-2 text-xs italic text-foreground/80">
                      {q.notes}
                    </blockquote>
                  )}
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <span>
      <strong className="text-foreground/80">{label}:</strong> {value}
    </span>
  );
}
