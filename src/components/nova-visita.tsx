"use client";

import { Fragment, useLayoutEffect, useState, type ReactNode } from "react";

/**
 * Zera o que está dentro quando a pessoa sai da tela.
 * O Next guarda as últimas telas com tudo o que foi digitado. Nos formulários isso fazia o
 * "novo" abrir preenchido com o cadastro anterior, e o botão de salvar já usado.
 */
export function NovaVisita({ children }: { children: ReactNode }) {
  const [visita, setVisita] = useState(0);
  useLayoutEffect(() => () => setVisita((v) => v + 1), []);
  return <Fragment key={visita}>{children}</Fragment>;
}
