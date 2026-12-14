/** Envia direto ao armazenamento, avisando o andamento */
export function enviarArquivo(url: string, arquivo: File, tipo: string, aoAndar: (bytes: number) => void) {
  return new Promise<void>((ok, falha) => {
    const x = new XMLHttpRequest();
    x.open("PUT", url);
    x.setRequestHeader("Content-Type", tipo);
    x.upload.onprogress = (e) => aoAndar(e.loaded);
    x.onload = () => (x.status >= 200 && x.status < 300 ? ok() : falha(new Error(String(x.status))));
    x.onerror = () => falha(new Error("rede"));
    x.send(arquivo);
  });
}
