"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Select } from "@/components/ui";

export function FiltroCliente({ clientes, valor, param = "cliente" }: { clientes: { id: string; nome: string }[]; valor: string; param?: string }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  return (
    <Select
      aria-label="Filtrar por cliente"
      value={valor}
      onChange={(e) => {
        const q = new URLSearchParams(sp.toString());
        if (e.target.value) q.set(param, e.target.value);
        else q.delete(param);
        router.replace(q.size ? `${path}?${q}` : path);
      }}
    >
      <option value="">Todos os clientes</option>
      {clientes.map((c) => (
        <option key={c.id} value={c.id}>{c.nome}</option>
      ))}
    </Select>
  );
}
