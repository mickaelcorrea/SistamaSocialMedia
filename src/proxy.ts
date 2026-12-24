import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

// Checagem rápida: sem cookie de sessão, nem chega a renderizar a área logada.
// A validação de verdade (sessão no banco, organização e papel) acontece no servidor.
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    const url = new URL("/login", request.url);
    url.searchParams.set("voltar", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*", "/clientes/:path*", "/calendario/:path*", "/conteudos/:path*",
    "/aprovacoes/:path*", "/ia/:path*", "/relatorios/:path*", "/tarefas/:path*",
    "/biblioteca/:path*", "/financeiro/:path*", "/propostas/:path*", "/contratos/:path*",
    "/configuracoes/:path*", "/equipe/:path*", "/criar-organizacao", "/admin/:path*",
  ],
};
