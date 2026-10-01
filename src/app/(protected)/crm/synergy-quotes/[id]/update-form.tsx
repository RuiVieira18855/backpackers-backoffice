"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { updateSynergyQuote, type UpdateState } from "../actions";
import type { SynergyQuoteStatus } from "@/lib/db/schema";

const initial: UpdateState = {};

const STATUS_OPTIONS: { value: SynergyQuoteStatus; label: string; hint?: string }[] = [
  { value: "new", label: "Novo", hint: "Ainda não lhe toquei" },
  { value: "reviewing", label: "Em revisão", hint: "A desenhar a proposta" },
  { value: "proposed", label: "Proposta enviada", hint: "Ao fecho / em diálogo" },
  { value: "won", label: "Ganho", hint: "Contrato fechado" },
  { value: "lost", label: "Perdido", hint: "Declinou ou não respondeu" },
  { value: "spam", label: "Spam", hint: "Bot ou junk" },
];

export function UpdateForm({
  id,
  initialStatus,
  initialNotes,
  reviewedAt,
}: {
  id: string;
  initialStatus: SynergyQuoteStatus;
  initialNotes: string;
  reviewedAt: Date | null;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(updateSynergyQuote, initial);
  const [status, setStatus] = useState<SynergyQuoteStatus>(initialStatus);
  const [notes, setNotes] = useState(initialNotes);
  const [savedFlash, setSavedFlash] = useState(false);

  useEffect(() => {
    if (state?.ok) {
      setSavedFlash(true);
      const t = window.setTimeout(() => {
        setSavedFlash(false);
        router.refresh();
      }, 1200);
      return () => window.clearTimeout(t);
    }
    return;
  }, [state, router]);

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="id" value={id} />

      <div>
        <Label className="mb-2 block">Estado</Label>
        <input type="hidden" name="status" value={status} />
        <div className="space-y-2">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setStatus(opt.value)}
              aria-pressed={status === opt.value}
              className={`flex w-full items-start gap-2 rounded-md border p-2.5 text-left text-sm transition-colors ${
                status === opt.value
                  ? "border-foreground bg-foreground/5"
                  : "border-border bg-background hover:border-foreground/40"
              }`}
            >
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{opt.label}</p>
                {opt.hint && (
                  <p className="text-xs text-muted-foreground">{opt.hint}</p>
                )}
              </div>
              {status === opt.value && (
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-foreground" />
              )}
            </button>
          ))}
        </div>
      </div>

      <div>
        <Label htmlFor="reviewerNotes" className="mb-2 block">
          Notas internas
        </Label>
        <textarea
          id="reviewerNotes"
          name="reviewerNotes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={5}
          placeholder="Decisões, próximo passo, data combinada..."
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:border-foreground focus:outline-none"
        />
      </div>

      {reviewedAt && (
        <p className="text-xs text-muted-foreground">
          Primeira revisão: {reviewedAt.toLocaleString("pt-PT")}
        </p>
      )}

      {state?.error && (
        <p className="rounded-md border border-destructive/40 bg-destructive/10 p-2 text-sm text-destructive">
          {state.error}
        </p>
      )}

      <Button type="submit" disabled={pending} className="w-full">
        {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {savedFlash ? "Guardado" : "Guardar"}
      </Button>
    </form>
  );
}
