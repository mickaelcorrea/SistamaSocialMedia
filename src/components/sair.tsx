"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function Sair() {
  const router = useRouter();
  async function sair() {
    await authClient.signOut();
    router.replace("/login");
    router.refresh();
  }
  return <button onClick={sair} className="inline-flex items-center gap-1 rounded-lg p-2 text-sm text-zinc-500"><LogOut size={14} /> Sair</button>;
}
