import { cn } from "@/lib/utils";

// Gráficos simples em CSS/SVG, sem biblioteca, suficientes para o protótipo

export function BarChart({
  dados,
  formato = (v: number) => String(v),
  destaqueUltimo = true,
}: {
  dados: { label: string; valor: number }[];
  formato?: (v: number) => string;
  destaqueUltimo?: boolean;
}) {
  const max = Math.max(...dados.map((d) => d.valor));
  return (
    <div className="flex h-48 items-end gap-3">
      {dados.map((d, i) => {
        const ultimo = destaqueUltimo && i === dados.length - 1;
        return (
          <div key={d.label} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
            <span
              className={cn(
                "text-[11px] tabular-nums text-zinc-500 transition",
                ultimo ? "font-semibold text-zinc-800 dark:text-zinc-100" : "opacity-0 group-hover:opacity-100",
              )}
            >
              {formato(d.valor)}
            </span>
            <div
              className={cn(
                "w-full max-w-12 rounded-t-md transition",
                ultimo ? "bg-brand-500" : "bg-brand-200 group-hover:bg-brand-300 dark:bg-brand-900 dark:group-hover:bg-brand-800",
              )}
              style={{ height: `${(d.valor / max) * 75}%` }}
            />
            <span className="text-xs text-zinc-500">{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export function LineChart({ valores, labels }: { valores: number[]; labels: string[] }) {
  const w = 600;
  const h = 160;
  const min = Math.min(...valores) * 0.97;
  const max = Math.max(...valores) * 1.01;
  const pts = valores.map((v, i) => [(i / (valores.length - 1)) * w, h - ((v - min) / (max - min)) * h] as const);
  const linha = pts.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ");
  const area = `${linha} L${w},${h} L0,${h} Z`;
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-40 w-full overflow-visible" preserveAspectRatio="none">
        <defs>
          <linearGradient id="g-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--color-brand-500)" stopOpacity="0.25" />
            <stop offset="100%" stopColor="var(--color-brand-500)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#g-area)" />
        <path d={linha} fill="none" stroke="var(--color-brand-500)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="mt-2 flex justify-between text-xs text-zinc-500">
        {labels.map((l) => (
          <span key={l}>{l}</span>
        ))}
      </div>
    </div>
  );
}

export function Donut({ partes }: { partes: { label: string; valor: number; cor: string }[] }) {
  const total = partes.reduce((s, p) => s + p.valor, 0);
  const pcts = partes.map((p) => (p.valor / total) * 100);
  const offsets = pcts.map((_, i) => pcts.slice(0, i).reduce((s, v) => s + v, 0));
  const r = 15.9155;
  return (
    <div className="flex items-center gap-6">
      <svg viewBox="0 0 36 36" className="h-32 w-32 shrink-0 -rotate-90">
        <circle cx="18" cy="18" r={r} fill="none" strokeWidth="4" className="stroke-zinc-100 dark:stroke-zinc-800" />
        {partes.map((p, i) => (
          <circle
            key={p.label}
            cx="18"
            cy="18"
            r={r}
            fill="none"
            stroke={p.cor}
            strokeWidth="4"
            strokeDasharray={`${pcts[i]} ${100 - pcts[i]}`}
            strokeDashoffset={-offsets[i]}
          />
        ))}
      </svg>
      <ul className="space-y-1.5 text-sm">
        {partes.map((p) => (
          <li key={p.label} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.cor }} />
            <span className="text-zinc-600 dark:text-zinc-400">{p.label}</span>
            <span className="ml-auto pl-4 tabular-nums font-medium">{Math.round((p.valor / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
