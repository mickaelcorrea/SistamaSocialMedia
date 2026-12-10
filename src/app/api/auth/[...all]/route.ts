import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

// Todas as rotas de login, cadastro, sessão, organizações e convites: /api/auth/*
export const { GET, POST } = toNextJsHandler(auth);
