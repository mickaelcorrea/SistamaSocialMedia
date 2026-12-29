import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  // server-only barra o import no navegador; nos testes (Node) é só um módulo vazio
  resolve: { alias: { "@": path.resolve(__dirname, "src"), "server-only": path.resolve(__dirname, "tests/server-only-vazio.ts") } },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    setupFiles: ["tests/setup.ts"],
    fileParallelism: false,
    testTimeout: 20000,
  },
});
