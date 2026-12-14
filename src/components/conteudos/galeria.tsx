"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ehVideo, type MidiaVista } from "@/lib/midia";
import { cn } from "@/lib/utils";

// Mostra a arte inteira, sem cortar: é ela que o cliente está aprovando
export function Galeria({ midias, className }: { midias: MidiaVista[]; className?: string }) {
  const [atual, setAtual] = useState(0);
  const i = Math.min(atual, midias.length - 1);
  const m = midias[i];
  if (!m) return null;
  const varios = midias.length > 1;
  const ir = (passo: number) => setAtual((i + passo + midias.length) % midias.length);

  return (
    <div className={cn("relative flex min-h-56 items-center justify-center overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-950", className)}>
      {ehVideo(m.tipo) ? (
        <video key={m.id} src={m.url} controls playsInline preload="metadata" className="max-h-[70vh] w-full" aria-label={m.nome} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- endereço temporário e privado do R2, sem otimização do Next
        <img key={m.id} src={m.url} alt={m.nome} className="max-h-[70vh] w-full object-contain" />
      )}
      {varios && (
        <>
          <button type="button" onClick={() => ir(-1)} aria-label="Arquivo anterior" className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-1.5 text-white hover:bg-black/70">
            <ChevronLeft size={18} />
          </button>
          <button type="button" onClick={() => ir(1)} aria-label="Próximo arquivo" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-1.5 text-white hover:bg-black/70">
            <ChevronRight size={18} />
          </button>
          <span className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] tabular-nums text-white">
            {i + 1}/{midias.length}
          </span>
        </>
      )}
    </div>
  );
}
