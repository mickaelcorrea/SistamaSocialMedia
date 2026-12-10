"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Search } from "lucide-react";
import { Input, Select } from "@/components/ui";

// Filtros ficam na URL (?busca=&status=), então dá para compartilhar e voltar
export function FiltrosClientes({ busca, status }: { busca: string; status: string }) {
  const router = useRouter();
  const path = usePathname();
  const [texto, setTexto] = useState(busca);
  const [carregando, iniciar] = useTransition();

  function aplicar(novoTexto: string, novoStatus: string) {
    const q = new URLSearchParams();
    if (novoTexto.trim()) q.set("busca", novoTexto.trim());
    if (novoStatus) q.set("status", novoStatus);
    iniciar(() => router.replace(q.size ? `${path}?${q}` : path));
  }

  // Espera a pessoa parar de digitar antes de buscar
  useEffect(() => {
    if (texto === busca) return;
    const t = setTimeout(() => aplicar(texto, status), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texto]);

  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <div className="relative w-full max-w-xs">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
        <Input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Buscar por nome ou segmento"
          aria-label="Buscar clientes"
          className="pl-9"
        />
      </div>
      <Select value={status} onChange={(e) => aplicar(texto, e.target.value)} aria-label="Filtrar por status">
        <option value="">Todos os status</option>
        <option value="ativo">Ativos</option>
        <option value="pausado">Pausados</option>
        <option value="inativo">Inativos</option>
      </Select>
      {carregando && <span className="text-xs text-zinc-500">Buscando…</span>}
    </div>
  );
}
