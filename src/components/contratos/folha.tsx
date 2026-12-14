// A folha do contrato: igual na tela da agência, na página do cliente e no PDF.
// Sempre clara, mesmo no tema escuro, porque é o que vai ser impresso.
const quando = (iso: string) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "long", timeStyle: "short" }).format(new Date(iso));

export function FolhaContrato({ agencia, empresa, titulo, texto, aceite }: {
  agencia: string; empresa: string; titulo: string; texto: string;
  aceite: { nome: string; documento?: string; quando: string } | null;
}) {
  return (
    <article className="rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-800 shadow-sm sm:p-10 print:rounded-none print:border-0 print:p-0 print:shadow-none">
      <header className="border-b-2 border-vinho pb-5">
        <p className="text-sm font-semibold text-vinho">{agencia}</p>
        <h1 className="mt-3 break-words text-2xl font-semibold tracking-tight text-zinc-900">{titulo}</h1>
        <p className="mt-2 text-sm text-zinc-600">Contrato com <strong>{empresa}</strong></p>
      </header>
      <div className="mt-6 whitespace-pre-line break-words text-sm leading-relaxed">{texto}</div>
      {aceite && (
        <footer className="mt-8 rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900 print:break-inside-avoid">
          {aceite.nome
            ? <><strong>Aceite registrado por link</strong><br />{aceite.nome}{aceite.documento && `, documento ${aceite.documento}`}, em {quando(aceite.quando)} (horário de Brasília).</>
            : <><strong>Assinado fora do sistema</strong><br />Registrado pela agência em {quando(aceite.quando)}.</>}
        </footer>
      )}
    </article>
  );
}
