import { PortalAprovacao } from "@/components/portal-aprovacao";

// Portal com login do cliente final (demo: logado como Café Aurora)
export default function PortalPage() {
  return <PortalAprovacao modo="login" clienteId="c1" conteudoIds={["p1", "p2", "p11"]} />;
}
