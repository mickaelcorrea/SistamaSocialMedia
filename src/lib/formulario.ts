import { startTransition, useSyncExternalStore, type FormEvent } from "react";

/**
 * Envia o formulário sem apagar o que foi digitado.
 * Com <form action>, o React limpa os campos depois de toda resposta, inclusive de erro.
 */
export function enviarSemLimpar(acao: (dados: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    // O botão clicado também leva um valor (ex.: "aprovado")
    const botao = (e.nativeEvent as SubmitEvent).submitter;
    if (botao instanceof HTMLButtonElement && botao.name) dados.set(botao.name, botao.value);
    startTransition(() => acao(dados));
  };
}

const semAssinatura = () => () => {};

/**
 * Falso até a página terminar de carregar no navegador. Enquanto isso o botão de enviar fica
 * desativado: um envio antes da hora recarregava a página e ela travava no esqueleto.
 */
export function usePronto() {
  return useSyncExternalStore(semAssinatura, () => true, () => false);
}
