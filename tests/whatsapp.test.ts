import { describe, expect, it } from "vitest";
import { enderecoWhats, mensagemDeAprovacao, numeroWhats } from "@/lib/whatsapp";

describe("WhatsApp", () => {
  it("entende os jeitos comuns de escrever o número", () => {
    for (const n of ["(48) 99999-9999", "48 99999 9999", "048999999999", "+55 48 99999-9999", "5548999999999"])
      expect(numeroWhats(n)).toBe("5548999999999");
    expect(numeroWhats("(48) 3333-4444")).toBe("554833334444");
    expect(numeroWhats("+351 912 345 678")).toBe("351912345678");
    for (const n of ["", "99999-9999", "@perfil"]) expect(numeroWhats(n)).toBe("");
  });

  it("monta a mensagem e o endereço", () => {
    const base = { responsavel: "Renata Lima", agencia: "Studio", titulo: "Café & cia", total: 1 };
    const m = mensagemDeAprovacao(base, "https://x.test/aprovar/abc");
    expect(m).toContain("Olá, Renata!");
    expect(m).toContain("“Café & cia”");
    expect(new URL(enderecoWhats("48999999999", m)).searchParams.get("text")).toBe(m);
    expect(mensagemDeAprovacao({ ...base, responsavel: "", total: 3 }, "l")).toMatch(/^Olá! .*3 conteúdos/);
  });
});
