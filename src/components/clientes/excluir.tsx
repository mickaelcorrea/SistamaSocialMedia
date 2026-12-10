"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui";
import { removerCliente } from "@/app/(app)/clientes/actions";

export function ExcluirCliente({ id, nome }: { id: string; nome: string }) {
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  if (!confirmando)
    return (
      <Button variant="ghost" onClick={() => setConfirmando(true)}>
        <Trash2 size={16} /> Excluir
      </Button>
    );

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
      <span>{erro ?? `Excluir ${nome} e tudo ligado a ele? Não dá para desfazer.`}</span>
      <Button
        variant="danger"
        size="sm"
        disabled={pendente}
        onClick={() =>
          iniciar(async () => {
            const r = await removerCliente(id);
            if (r?.erro) setErro(r.erro);
          })
        }
      >
        {pendente ? "Excluindo…" : "Sim, excluir"}
      </Button>
      <Button variant="ghost" size="sm" onClick={() => setConfirmando(false)}>
        Cancelar
      </Button>
    </div>
  );
}
