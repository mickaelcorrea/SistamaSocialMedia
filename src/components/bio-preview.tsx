import { Fragment } from "react";
import { Link2 } from "lucide-react";
import { linkCurto, type BioVista } from "@/lib/bio";
import { cn } from "@/lib/utils";

const iniciais = (nome: string) =>
  nome.split(/\s+/).filter((p) => p.length > 2).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || nome.slice(0, 1).toUpperCase();

// @menções e #hashtags ficam azuis, como no Instagram
function Texto({ t }: { t: string }) {
  return t.split(/([@#][\p{L}\p{N}._]+)/u).map((parte, i) =>
    /^[@#]/.test(parte) ? <span key={i} className="text-[#00376b]">{parte}</span> : <Fragment key={i}>{parte}</Fragment>,
  );
}

/** Como o topo do perfil vai ficar no Instagram. Sempre claro, como o app. */
export function BioPreview({ bio, usuario, empresa, cor, className }: { bio: BioVista; usuario: string; empresa: string; cor: string; className?: string }) {
  const arroba = usuario.replace(/^@/, "").trim() || empresa.toLowerCase().replace(/[^a-z0-9._]/g, "") || "perfil";
  return (
    <div className={cn("mx-auto w-full max-w-sm self-start overflow-hidden rounded-[28px] border-[6px] border-zinc-900 bg-white text-[13px] leading-snug text-zinc-900 shadow-lg", className)} aria-label="Prévia do perfil no Instagram">
      <div className="flex items-center justify-center border-b border-zinc-100 px-4 py-2.5 text-sm font-semibold">{arroba}</div>
      <div className="px-4 pb-4 pt-3">
        <div className="flex items-center gap-4">
          <span className="rounded-full bg-gradient-to-tr from-amber-400 via-rose-500 to-fuchsia-600 p-[2.5px]">
            <span className={cn("grid size-[72px] place-items-center rounded-full border-[3px] border-white text-lg font-bold text-white", cor)}>{iniciais(empresa)}</span>
          </span>
          <div className="grid min-w-0 flex-1 grid-cols-3 gap-1 text-center">
            {["posts", "seguidores", "seguindo"].map((r) => (
              <div key={r} className="min-w-0">
                <p className="text-base font-semibold text-zinc-300">–</p>
                <p className="truncate text-[11px] text-zinc-600">{r}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-3 space-y-0.5">
          {bio.nome && <p className="font-semibold">{bio.nome}</p>}
          {bio.categoria && <p className="text-zinc-500">{bio.categoria}</p>}
          {bio.texto ? (
            <p className="whitespace-pre-line break-words"><Texto t={bio.texto} /></p>
          ) : (
            <p className="italic text-zinc-400">A bio aparece aqui.</p>
          )}
          {bio.link && (
            <p className="flex items-center gap-1 font-semibold text-[#00376b]">
              <Link2 size={14} className="-rotate-45" /> <span className="truncate">{linkCurto(bio.link)}</span>
            </p>
          )}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-1.5 text-center text-sm font-semibold">
          <span className="rounded-lg bg-[#0095f6] py-1.5 text-white">Seguir</span>
          <span className="rounded-lg bg-zinc-100 py-1.5">Mensagem</span>
        </div>
      </div>
    </div>
  );
}
