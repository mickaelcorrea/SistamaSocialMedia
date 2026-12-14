import type { ReactNode } from "react";
import { notFound } from "next/navigation";

// O painel do superadmin ainda é só demonstração: não aparece no sistema publicado
export default function AdminLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV === "production") notFound();
  return children;
}
