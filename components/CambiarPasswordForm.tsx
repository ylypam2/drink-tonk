"use client";

import { useActionState } from "react";
import {
  cambiarMiPassword,
  type ResultadoAccion,
} from "@/app/actions/usuarioActions";

const estadoInicial: ResultadoAccion = { ok: false, mensaje: "" };

export default function CambiarPasswordForm() {
  const [estado, formAction, pendiente] = useActionState(
    cambiarMiPassword,
    estadoInicial
  );

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="passwordActual" className="mb-1 block text-sm font-medium text-gray-700">
          Contraseña actual
        </label>
        <input
          id="passwordActual"
          name="passwordActual"
          type="password"
          required
          autoComplete="current-password"
          className="w-full rounded-md border border-gray-300 px-3 py-2"
        />
      </div>

      <div>
        <label htmlFor="passwordNueva" className="mb-1 block text-sm font-medium text-gray-700">
          Nueva contraseña
        </label>
        <input
          id="passwordNueva"
          name="passwordNueva"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className="w-full rounded-md border border-gray-300 px-3 py-2"
          placeholder="Mínimo 8 caracteres"
        />
      </div>

      <div>
        <label htmlFor="passwordConfirmacion" className="mb-1 block text-sm font-medium text-gray-700">
          Confirmar nueva contraseña
        </label>
        <input
          id="passwordConfirmacion"
          name="passwordConfirmacion"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className="w-full rounded-md border border-gray-300 px-3 py-2"
        />
      </div>

      {estado.mensaje && (
        <p
          role="status"
          aria-live="polite"
          className={`rounded-md px-3 py-2 text-sm ${
            estado.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
          }`}
        >
          {estado.mensaje}
        </p>
      )}

      <button
        type="submit"
        disabled={pendiente}
        className="w-full rounded-md bg-blue-600 py-2 font-medium text-white transition hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60"
      >
        {pendiente ? "Guardando..." : "Cambiar contraseña"}
      </button>
    </form>
  );
}
