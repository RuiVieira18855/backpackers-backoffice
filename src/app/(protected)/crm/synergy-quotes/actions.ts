"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { synergyQuotes, synergyQuoteStatusEnum } from "@/lib/db/schema";
import { requireSkill } from "@/lib/dal";
import { logAudit } from "@/lib/audit";

const STATUSES = synergyQuoteStatusEnum.enumValues;

const updateSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(STATUSES),
  reviewerNotes: z.string().max(4000).optional().nullable(),
});

export type UpdateState = { error?: string; ok?: boolean };

export async function updateSynergyQuote(
  _prev: UpdateState,
  formData: FormData,
): Promise<UpdateState> {
  const profile = await requireSkill("crm");

  const parsed = updateSchema.safeParse({
    id: formData.get("id"),
    status: formData.get("status"),
    reviewerNotes: formData.get("reviewerNotes") || null,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const { id, status, reviewerNotes } = parsed.data;

  const before = await db.query.synergyQuotes.findFirst({
    where: eq(synergyQuotes.id, id),
  });
  if (!before) return { error: "Pedido não encontrado." };

  const now = new Date();
  const movingAway = before.status === "new" && status !== "new";

  await db
    .update(synergyQuotes)
    .set({
      status,
      reviewerNotes: reviewerNotes?.trim() || null,
      // First time someone touches it we mark reviewedAt; keep original stamp otherwise.
      reviewedAt: before.reviewedAt ?? (movingAway ? now : null),
    })
    .where(eq(synergyQuotes.id, id));

  await logAudit({
    userId: profile.id,
    entityType: "synergy_quote",
    entityId: id,
    action: "update",
    diff: {
      before: { status: before.status, reviewerNotes: before.reviewerNotes },
      after: { status, reviewerNotes },
    },
  });

  revalidatePath("/crm/synergy-quotes");
  revalidatePath(`/crm/synergy-quotes/${id}`);
  return { ok: true };
}

export async function deleteSynergyQuote(id: string) {
  const profile = await requireSkill("crm");

  const before = await db.query.synergyQuotes.findFirst({
    where: eq(synergyQuotes.id, id),
  });
  if (!before) return { error: "Pedido não encontrado." };

  await db.delete(synergyQuotes).where(eq(synergyQuotes.id, id));

  await logAudit({
    userId: profile.id,
    entityType: "synergy_quote",
    entityId: id,
    action: "delete",
    diff: {
      email: before.email,
      name: before.name,
      status: before.status,
    },
  });

  revalidatePath("/crm/synergy-quotes");
  return { ok: true as const };
}
