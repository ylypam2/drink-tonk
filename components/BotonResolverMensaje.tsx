"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { marcarMensajeResuelto } from "@/app/actions/soporteActions";

export default function BotonResolverMensaje({ id }: { id: string }) {
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);

  const handleClick = async () => {
    setEnviando(true);
    try {
      await marcarMensajeResuelto(id);
      router.refresh();
    } finally {
      setEnviando(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={enviando}
      className="text-sm text-green-700 hover:text-green-900 font-medium disabled:opacity-50"
    >
      {enviando ? "..." : "Marcar como resuelto"}
    </button>
  );
}
