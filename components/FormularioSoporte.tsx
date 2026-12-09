"use client";

import { useState } from "react";
import { crearMensajeSoporte } from "@/app/actions/soporteActions";

const LONGITUD_MINIMA = 10;
const LONGITUD_MAXIMA = 1000;

export default function FormularioSoporte({ nombreUsuario }: { nombreUsuario: string }) {
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const longitud = mensaje.trim().length;
  const valido = longitud >= LONGITUD_MINIMA && longitud <= LONGITUD_MAXIMA;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setExito(false);
    setEnviando(true);

    try {
      const resultado = await crearMensajeSoporte(mensaje);
      if (!resultado.ok) {
        setError(resultado.mensaje);
        return;
      }
      setMensaje("");
      setExito(true);
    } catch {
      setError("No fue posible enviar el mensaje. Intenta de nuevo.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-4">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">
          {error}
        </div>
      )}
      {exito && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-md text-sm">
          Mensaje enviado al soporte.
        </div>
      )}

      <div>
        <label htmlFor="nombre-soporte" className="block text-sm font-medium text-gray-700 mb-1">
          Nombre
        </label>
        <input
          id="nombre-soporte"
          type="text"
          value={nombreUsuario}
          readOnly
          disabled
          className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-gray-600"
        />
      </div>

      <div>
        <label htmlFor="mensaje-soporte" className="block text-sm font-medium text-gray-700 mb-1">
          Describe el problema
        </label>
        <textarea
          id="mensaje-soporte"
          rows={6}
          maxLength={LONGITUD_MAXIMA}
          value={mensaje}
          onChange={(e) => setMensaje(e.target.value)}
          placeholder="¿Qué estabas haciendo, en qué pantalla y qué error aparece?"
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <p className={`mt-1 text-xs ${valido || longitud === 0 ? "text-gray-400" : "text-amber-600"}`}>
          {longitud}/{LONGITUD_MAXIMA} caracteres
          {longitud > 0 && longitud < LONGITUD_MINIMA && ` (mínimo ${LONGITUD_MINIMA})`}
        </p>
      </div>

      <button
        type="submit"
        disabled={enviando || !valido}
        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium py-2 px-4 rounded-md transition-colors shadow-sm"
      >
        {enviando ? "Enviando..." : "Enviar"}
      </button>
    </form>
  );
}
