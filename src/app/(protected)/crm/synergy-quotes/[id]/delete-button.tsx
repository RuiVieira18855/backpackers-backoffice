"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { deleteSynergyQuote } from "../actions";

export function DeleteButton({ id, name }: { id: string; name: string }) {
  const confirm = useConfirm();
  const toast = useToast();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const handle = async () => {
    const ok = await confirm({
      title: `Apagar pedido de ${name}?`,
      description:
        "Esta acção é definitiva. Prefere marcar como Spam ou Perdido antes de apagar.",
      confirmLabel: "Apagar",
      cancelLabel: "Cancelar",
      destructive: true,
    });
    if (!ok) return;
    startTransition(async () => {
      const res = await deleteSynergyQuote(id);
      if (res && "error" in res && res.error) {
        toast.info(res.error);
        return;
      }
      toast.info(`Pedido de ${name} apagado.`);
      router.push("/crm/synergy-quotes");
    });
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={handle}
      className="text-destructive hover:text-destructive"
    >
      <Trash2 className="mr-2 h-3.5 w-3.5" />
      {pending ? "A apagar..." : "Apagar"}
    </Button>
  );
}
