import { Suspense } from "react";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { invitation, organization } from "@/db/schema";
import { auth } from "@/lib/auth";
import { PAPEL_LABEL, type Papel } from "@/lib/permissions";
import { AuthLayout, Alerta } from "@/components/auth/layout";
import { AceitarConvite } from "@/components/auth/aceitar-convite";

export default function ConvitePage({ params }: PageProps<"/convite/[id]">) {
  return (
    <Suspense fallback={<AuthLayout titulo="Carregando convite…"><span /></AuthLayout>}>
      <Convite params={params} />
    </Suspense>
  );
}

async function Convite({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [conv] = z.uuid().safeParse(id).success
    ? await db
        .select({
          id: invitation.id,
          email: invitation.email,
          papel: invitation.role,
          status: invitation.status,
          expira: invitation.expiresAt,
          org: organization.name,
        })
        .from(invitation)
        .innerJoin(organization, eq(organization.id, invitation.organizationId))
        .where(eq(invitation.id, id))
        .limit(1)
    : [];

  if (!conv || conv.status !== "pending" || conv.expira < new Date()) {
    return (
      <AuthLayout titulo="Convite indisponível">
        <Alerta>Este convite não existe, expirou ou já foi usado. Peça um novo para quem convidou você.</Alerta>
      </AuthLayout>
    );
  }

  const sessao = await auth.api.getSession({ headers: await headers() });
  const papel = PAPEL_LABEL[conv.papel as Papel] ?? conv.papel ?? "membro";

  return (
    <AuthLayout titulo={`Entrar na equipe ${conv.org}`} sub={<>Você foi convidado como <strong>{papel}</strong>.</>}>
      <AceitarConvite conviteId={conv.id} email={conv.email} logadoComo={sessao?.user.email ?? null} />
    </AuthLayout>
  );
}
