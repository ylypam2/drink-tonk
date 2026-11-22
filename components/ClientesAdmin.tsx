"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  crearCliente,
  actualizarCliente,
  cambiarEstadoCliente,
  eliminarCliente,
} from "@/app/actions/clienteActions";

type Cliente = {
  id: string;
  nombre: string;
  identificacion: string;
  telefono: string | null;
  email: string | null;
  direccion: string | null;
  tipoCliente: string;
  estado: boolean;
  createdAt: string | Date;
};

type Props = {
  clientes: Cliente[];
};

const FORM_VACIO = {
  nombre: "",
  identificacion: "",
  telefono: "",
  email: "",
  direccion: "",
};

export default function ClientesAdmin({ clientes }: Props) {
  const router = useRouter();
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editando, setEditando] = useState<Cliente | null>(null);
  const [form, setForm] = useState(FORM_VACIO);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [busqueda, setBusqueda] = useState("");

  const clientesFiltrados = clientes.filter((cliente) => {
    const termino = busqueda.trim().toLowerCase();
    if (!termino) return true;
    return (
      cliente.nombre.toLowerCase().includes(termino) ||
      cliente.identificacion.toLowerCase().includes(termino)
    );
  });

  function abrirCrear() {
    setEditando(null);
    setForm(FORM_VACIO);
    setError("");
    setModalAbierto(true);
  }

  function abrirEditar(cliente: Cliente) {
    setEditando(cliente);
    setForm({
      nombre: cliente.nombre,
      identificacion: cliente.identificacion,
      telefono: cliente.telefono ?? "",
      email: cliente.email ?? "",
      direccion: cliente.direccion ?? "",
    });
    setError("");
    setModalAbierto(true);
  }

  async function handleGuardar(evento: React.FormEvent) {
    evento.preventDefault();
    if (guardando) return;

    setGuardando(true);
    setError("");

    try {
      const datos = new FormData();
      datos.append("nombre", form.nombre);
      datos.append("identificacion", form.identificacion);
      datos.append("telefono", form.telefono);
      datos.append("email", form.email);
      datos.append("direccion", form.direccion);

      if (editando) {
        datos.append("id", editando.id);
        await actualizarCliente(datos);
      } else {
        await crearCliente(datos);
      }

      setModalAbierto(false);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No fue posible guardar el cliente."
      );
    } finally {
      setGuardando(false);
    }
  }

  async function handleCambiarEstado(cliente: Cliente) {
    const datos = new FormData();
    datos.append("id", cliente.id);

    try {
      await cambiarEstadoCliente(datos);
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "No fue posible cambiar el estado.");
    }
  }

  async function handleEliminar(cliente: Cliente) {
    if (
      !confirm(
        `¿Eliminar al cliente "${cliente.nombre}"? Esta acción no se puede deshacer.`
      )
    ) {
      return;
    }

    const datos = new FormData();
    datos.append("id", cliente.id);

    try {
      await eliminarCliente(datos);
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "No fue posible eliminar el cliente.");
    }
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Clientes</h1>
          <p className="text-gray-600">Administra los clientes del sistema.</p>
        </div>

        <div className="flex gap-3">
          <input
            type="text"
            placeholder="Buscar por nombre o identificación..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm"
          />
          <button
            onClick={abrirCrear}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 text-sm font-medium"
          >
            Nuevo cliente
          </button>
          <a
            href="/admin"
            className="bg-gray-800 text-white px-4 py-2 rounded-md hover:bg-gray-900 text-sm"
          >
            Volver al panel
          </a>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        {clientesFiltrados.length === 0 ? (
          <p className="text-gray-500">
            {busqueda ? "No se encontraron clientes." : "No hay clientes registrados."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-100 text-left">
                  <th className="p-3">Nombre</th>
                  <th className="p-3">Identificación</th>
                  <th className="p-3">Contacto</th>
                  <th className="p-3">Estado</th>
                  <th className="p-3">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {clientesFiltrados.map((cliente) => (
                  <tr key={cliente.id} className="border-t">
                    <td className="p-3 font-medium">{cliente.nombre}</td>
                    <td className="p-3">{cliente.identificacion}</td>
                    <td className="p-3 text-sm text-gray-600">
                      {cliente.telefono ?? "—"}
                      {cliente.email ? ` · ${cliente.email}` : ""}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          cliente.estado
                            ? "bg-green-100 text-green-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {cliente.estado ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="flex gap-3">
                        <button
                          onClick={() => abrirEditar(cliente)}
                          className="text-blue-600 hover:text-blue-800 text-sm"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => handleCambiarEstado(cliente)}
                          className="text-yellow-600 hover:text-yellow-800 text-sm"
                        >
                          {cliente.estado ? "Desactivar" : "Activar"}
                        </button>
                        <button
                          onClick={() => handleEliminar(cliente)}
                          className="text-red-600 hover:text-red-800 text-sm"
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-800">
                {editando ? "Editar cliente" : "Nuevo cliente"}
              </h3>
              <button
                type="button"
                onClick={() => setModalAbierto(false)}
                className="text-slate-500 hover:text-slate-700"
                aria-label="Cerrar"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleGuardar} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Nombre *
                </label>
                <input
                  type="text"
                  required
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Identificación *
                </label>
                <input
                  type="text"
                  required
                  value={form.identificacion}
                  onChange={(e) =>
                    setForm({ ...form, identificacion: e.target.value })
                  }
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Teléfono
                  </label>
                  <input
                    type="text"
                    value={form.telefono}
                    onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Email
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Dirección
                </label>
                <input
                  type="text"
                  value={form.direccion}
                  onChange={(e) =>
                    setForm({ ...form, direccion: e.target.value })
                  }
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              {error && (
                <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </p>
              )}

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={guardando}
                  className="flex-1 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:bg-slate-400"
                >
                  {guardando ? "Guardando..." : "Guardar cliente"}
                </button>
                <button
                  type="button"
                  onClick={() => setModalAbierto(false)}
                  disabled={guardando}
                  className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
