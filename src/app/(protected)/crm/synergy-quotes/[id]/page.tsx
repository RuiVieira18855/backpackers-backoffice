import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ExternalLink, Mail, Phone } from "lucide-react";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { synergyQuotes } from "@/lib/db/schema";
import { requireSkill } from "@/lib/dal";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusChip } from "../status-chip";
import { formatRelativePt } from "../format";
import { UpdateForm } from "./update-form";
import { DeleteButton } from "./delete-button";

type Props = { params: Promise<{ id: string }> };

const OBJECTIVE_LABELS: Record<string, string> = {
  unite: "Unir equipa",
  communicate: "Comunicar",
  ideate: "Gerar ideias",
  understand: "Entenderem-se",
  impact: "Impacto",
  memorable: "Memorável",
  kickoff: "Kickoff trimestral",
  onboard: "Onboarding",
  reset: "Reset / wellbeing",
  celebrate: "Celebrar",
  custom: "À medida",
};

const DURATION_LABELS: Record<string, string> = {
  "half-day": "Meio-dia (3-4h)",
  "full-day": "Dia inteiro (6-8h)",
  "retreat-1day": "1 dia numa quinta",
  "retreat-24-48h": "24-48h com dormida",
  "retreat-multi": "3-5 dias (retreat longo)",
  unsure: "Ainda não sabe",
};

const WHEN_LABELS: Record<string, string> = {
  "under-2w": "Próximas 2 semanas",
  "under-1m": "Até 1 mês",
  "1-3m": "1-3 meses",
  "3-6m": "3-6 meses",
  flexible: "Flexível",
};

const PREFERENCE_LABELS: Record<string, string> = {
  outdoor: "Outdoor",
  indoor: "Indoor",
  mixed: "Híbrido",
  any: "Qualquer",
};

const BUDGET_LABELS: Record<string, string> = {
  "lt-30": "Até 30€/pax",
  "30-50": "30-50€/pax",
  "50-80": "50-80€/pax",
  "80-plus": "Mais de 80€/pax",
  "guide-me": "A orientar pelo Rui",
};

export default async function SynergyQuoteDetailPage({ params }: Props) {
  await requireSkill("crm");
  const { id } = await params;

  const quote = await db.query.synergyQuotes.findFirst({
    where: eq(synergyQuotes.id, id),
  });

  if (!quote) notFound();

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-10 md:px-10">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-3 mb-4">
          <Link href="/crm/synergy-quotes">
            <ChevronLeft className="mr-1 h-4 w-4" />
            Voltar à lista
          </Link>
        </Button>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusChip status={quote.status} />
              <span className="text-xs text-muted-foreground">
                Submetido {formatRelativePt(quote.createdAt)}
              </span>
            </div>
            <h1 className="mt-2 font-display text-4xl leading-none sm:text-5xl">
              {quote.name}
            </h1>
            {quote.company && (
              <p className="mt-1 text-xl text-muted-foreground">
                {quote.company}
              </p>
            )}
          </div>
          <DeleteButton id={quote.id} name={quote.name} />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Contacto</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <ContactRow
                icon={Mail}
                label="Email"
                value={quote.email}
                href={`mailto:${quote.email}`}
              />
              {quote.phone && (
                <ContactRow
                  icon={Phone}
                  label="Telefone"
                  value={quote.phone}
                  href={`tel:${quote.phone.replace(/\s/g, "")}`}
                />
              )}
              {quote.phone && (
                <ContactRow
                  icon={ExternalLink}
                  label="WhatsApp"
                  value="Abrir conversa"
                  href={`https://wa.me/${quote.phone.replace(/[^0-9]/g, "")}`}
                  external
                />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Respostas do wizard</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                <Field label="Objectivo">{OBJECTIVE_LABELS[quote.objective] ?? quote.objective}</Field>
                <Field label="Nº participantes">{quote.pax}</Field>
                <Field label="Duração">{DURATION_LABELS[quote.duration] ?? quote.duration}</Field>
                <Field label="Quando">{WHEN_LABELS[quote.whenWindow] ?? quote.whenWindow}</Field>
                <Field label="Preferência">{PREFERENCE_LABELS[quote.preference] ?? quote.preference}</Field>
                <Field label="Budget indicativo">{BUDGET_LABELS[quote.budget] ?? quote.budget}</Field>
                <Field label="Idioma">{quote.locale.toUpperCase()}</Field>
                {quote.estimatedTotalMin != null && quote.estimatedTotalMax != null && (
                  <Field label="Estimativa (matcher)">
                    €{quote.estimatedTotalMin.toLocaleString("pt-PT")}
                    {quote.estimatedTotalMin !== quote.estimatedTotalMax &&
                      ` - €${quote.estimatedTotalMax.toLocaleString("pt-PT")}`}{" "}
                    <span className="text-xs text-muted-foreground">(sem IVA)</span>
                  </Field>
                )}
              </dl>
              {quote.recommendedFormats.length > 0 && (
                <div className="mt-5">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Formatos sugeridos pelo matcher
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {quote.recommendedFormats.map((slug) => (
                      <span
                        key={slug}
                        className="inline-flex rounded-full bg-[color:var(--color-moss)]/15 px-3 py-1 text-xs font-medium text-[color:var(--color-moss)]"
                      >
                        {slug.replace(/-/g, " ")}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {quote.notes && (
                <div className="mt-5">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Notas do lead
                  </p>
                  <blockquote className="whitespace-pre-wrap border-l-2 border-[color:var(--color-cyan-2)] bg-muted/40 px-4 py-3 text-sm italic">
                    {quote.notes}
                  </blockquote>
                </div>
              )}
            </CardContent>
          </Card>

          {(quote.userAgent || quote.referer) && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-muted-foreground">
                  Debug
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-muted-foreground">
                {quote.referer && (
                  <p>
                    <strong>Referer:</strong>{" "}
                    <code className="break-all">{quote.referer}</code>
                  </p>
                )}
                {quote.userAgent && (
                  <p>
                    <strong>User-Agent:</strong>{" "}
                    <code className="break-all">{quote.userAgent}</code>
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Follow-up</CardTitle>
            </CardHeader>
            <CardContent>
              <UpdateForm
                id={quote.id}
                initialStatus={quote.status}
                initialNotes={quote.reviewerNotes ?? ""}
                reviewedAt={quote.reviewedAt}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm text-foreground">{children}</dd>
    </div>
  );
}

function ContactRow({
  icon: Icon,
  label,
  value,
  href,
  external = false,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  href: string;
  external?: boolean;
}) {
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className="flex items-center gap-3 rounded-md border border-border p-3 transition-colors hover:border-foreground/40 hover:bg-muted/40"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted">
        <Icon className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          {label}
        </p>
        <p className="truncate text-sm font-medium text-foreground">{value}</p>
      </div>
    </a>
  );
}
