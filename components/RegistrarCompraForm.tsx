"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { registrarCompra, crearInsumo } from "@/app/actions/compraActions";

type ProveedorDTO = {
  id: string;
  nombre: string;
  identificacion: string;
};

type InsumoDTO = {
  id: string;
  nombre: string;
  unidadMedida: string;
  costoUnitario: number;
  stock: number;
  stockMinimo: number;
};

type LineaForm = {
  insumoId: string;
  cantidad: string;
  costoUnitario: string;
};

const LINEA_VACIA: LineaForm = { insumoId: "", cantidad: "", costoUnitario: "" };
const IVA = 0.19;

export default function RegistrarCompraForm({
  proveedores,
  insumos,
}: {
  proveedores: ProveedorDTO[];
  insumos: InsumoDTO[];
}) {
  const router = useRouter();
  const [proveedorId, setProveedorId] = useState("");
  const [proveedorOtroNombre, setProveedorOtroNombre] = useState("");
  const [proveedorOtroMotivo, setProveedorOtroMotivo] = useState("");
  const [fechaCompra, setFechaCompra] = useState("");
  const [observaciones, setObservaciones] = useState("");
  const [aplicarIva, setAplicarIva] = useState(false);
  const [lineas, setLineas] = useState<LineaForm[]>([{ ...LINEA_VACIA }]);
  const [busquedaInsumo, setBusquedaInsumo] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const [mostrarNuevoInsumo, setMostrarNuevoInsumo] = useState(false);
  const [nuevoInsumo, setNuevoInsumo] = useState({
    nombre: "",
    descripcion: "",
    unidadMedida: "unidad",
    costoUnitario: "",
    stock: "0",
    stockMinimo: "5",
  });
  const [guardandoInsumo, setGuardandoInsumo] = useState(false);

  const esOtroProveedor = proveedorId === "__otro__";

  const insumosAgregados = useMemo(
    () => new Set(lineas.map((l) => l.insumoId).filter(Boolean)),
    [lineas]
  );

  const estimado = useMemo(() => {
    const subtotal = lineas.reduce((acc, linea) => {
      const cantidad = Number(linea.cantidad);
      const costo = Number(linea.costoUnitario);
      if (!linea.insumoId || !Number.isFinite(cantidad) || !Number.isFinite(costo)) return acc;
      return acc + cantidad * costo;
    }, 0);
    const iva = aplicarIva ? subtotal * IVA : 0;
    return { subtotal, iva, total: subtotal + iva };
  }, [lineas, aplicarIva]);

  const actualizarLinea = (index: number, campo: keyof LineaForm, valor: string) => {
    setLineas((prev) => prev.map((l, i) => (i === index ? { ...l, [campo]: valor } : l)));
  };

  const agregarLinea = () => setLineas((prev) => [...prev, { ...LINEA_VACIA }]);

  const quitarLinea = (index: number) => {
    setLineas((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  };

  const insumosDisponiblesPara = (index: number) => {
    const termino = (busquedaInsumo[index] ?? "").toLowerCase();
    return insumos.filter(
      (insumo) =>
        !insumosAgregados.has(insumo.id) || lineas[index]?.insumoId === insumo.id
    ).filter((insumo) => insumo.nombre.toLowerCase().includes(termino));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setExito(null);
    setEnviando(true);

    try {
      const items = lineas
        .filter((l) => l.insumoId)
        .map((l) => ({
          insumoId: l.insumoId,
          cantidad: Number(l.cantidad),
          costoUnitario: Number(l.costoUnitario),
        }));

      const resultado = await registrarCompra({
        proveedorId: esOtroProveedor ? "" : proveedorId,
        proveedorOtro: esOtroProveedor ? proveedorOtroNombre : undefined,
        motivoOtro: esOtroProveedor ? proveedorOtroMotivo : undefined,
        fechaCompra: fechaCompra || undefined,
        observaciones: esOtroProveedor ? undefined : observaciones || undefined,
        aplicarIva,
        items,
      });

      if (!resultado.ok) {
        setError(resultado.mensaje);
        return;
      }

      setExito(`Compra registrada. Factura: ${resultado.numeroFactura}`);
      setProveedorId("");
      setProveedorOtroNombre("");
      setProveedorOtroMotivo("");
      setFechaCompra("");
      setObservaciones("");
      setAplicarIva(false);
      setLineas([{ ...LINEA_VACIA }]);
      setBusquedaInsumo({});
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al registrar la compra.");
    } finally {
      setEnviando(false);
    }
  };

  const handleCrearInsumo = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setGuardandoInsumo(true);

    try {
      const fd = new FormData();
      Object.entries(nuevoInsumo).forEach(([k, v]) => fd.append(k, v));
      await crearInsumo(fd);
      setNuevoInsumo({
        nombre: "",
        descripcion: "",
        unidadMedida: "unidad",
        costoUnitario: "",
        stock: "0",
        stockMinimo: "5",
      });
      setMostrarNuevoInsumo(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear el insumo.");
    } finally {
      setGuardandoInsumo(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
      <h2 className="text-xl font-bold mb-4 text-gray-700">Registrar compra</h2>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">
          {error}
        </div>
      )}
      {exito && (
        <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-md text-sm">
          {exito}
        </div>
      )}

      <div className="mb-4">
        <button
          type="button"
          onClick={() => setMostrarNuevoInsumo((v) => !v)}
          className="text-sm text-blue-600 hover:text-blue-800 font-medium"
        >
          {mostrarNuevoInsumo ? "Cancelar nuevo insumo" : "+ Agregar insumo"}
        </button>

          {mostrarNuevoInsumo && (
            <form
              onSubmit={handleCrearInsumo}
              className="mt-3 grid grid-cols-2 md:grid-cols-3 gap-3 rounded-lg border border-gray-200 p-4 bg-gray-50"
            >
              <input
                required
                placeholder="Nombre del insumo"
                value={nuevoInsumo.nombre}
                onChange={(e) => setNuevoInsumo({ ...nuevoInsumo, nombre: e.target.value })}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
              <select
                value={nuevoInsumo.unidadMedida}
                onChange={(e) => setNuevoInsumo({ ...nuevoInsumo, unidadMedida: e.target.value })}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm"
              >
                <option value="unidad">Unidad</option>
                <option value="kg">Kilogramo</option>
                <option value="litro">Litro</option>
                <option value="caja">Caja</option>
              </select>
              <input
                required
                type="number"
                step="0.01"
                min="0"
                placeholder="Costo unitario"
                value={nuevoInsumo.costoUnitario}
                onChange={(e) => setNuevoInsumo({ ...nuevoInsumo, costoUnitario: e.target.value })}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="Stock inicial"
                value={nuevoInsumo.stock}
                onChange={(e) => setNuevoInsumo({ ...nuevoInsumo, stock: e.target.value })}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
              <input
                type="number"
                min="0"
                placeholder="Stock mínimo"
                value={nuevoInsumo.stockMinimo}
                onChange={(e) => setNuevoInsumo({ ...nuevoInsumo, stockMinimo: e.target.value })}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
              <input
                placeholder="Descripción (opcional)"
                value={nuevoInsumo.descripcion}
                onChange={(e) => setNuevoInsumo({ ...nuevoInsumo, descripcion: e.target.value })}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm col-span-2 md:col-span-2"
              />
              <button
                type="submit"
                disabled={guardandoInsumo}
                className="px-4 py-2 bg-green-600 text-white text-sm rounded-md hover:bg-green-700 disabled:bg-green-400"
              >
                {guardandoInsumo ? "Guardando..." : "Crear insumo"}
              </button>
            </form>
          )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Proveedor</label>
            <select
              required
              value={proveedorId}
              onChange={(e) => setProveedorId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            >
              <option value="">Selecciona un proveedor</option>
              {proveedores.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre} ({p.identificacion})
                </option>
              ))}
              <option value="__otro__">Otro (no registrado)</option>
            </select>
            {proveedores.length === 0 && !esOtroProveedor && (
              <p className="mt-1 text-xs text-amber-600">
                No hay proveedores activos. Puedes registrar la compra como "Otro".
              </p>
            )}
          </div>
          {esOtroProveedor && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nombre del proveedor
                </label>
                <input
                  required
                  type="text"
                  minLength={3}
                  maxLength={100}
                  value={proveedorOtroNombre}
                  onChange={(e) => setProveedorOtroNombre(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  placeholder="Nombre del proveedor"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  ¿Por qué no está registrado?
                </label>
                <input
                  required
                  type="text"
                  minLength={10}
                  maxLength={500}
                  value={proveedorOtroMotivo}
                  onChange={(e) => setProveedorOtroMotivo(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  placeholder="Explica el motivo (10 a 500 caracteres)"
                />
              </div>
            </>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Fecha de compra</label>
            <input
              type="date"
              value={fechaCompra}
              onChange={(e) => setFechaCompra(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          {!esOtroProveedor && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Observaciones</label>
              <input
                type="text"
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                placeholder="Opcional"
              />
            </div>
          )}
        </div>

        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={aplicarIva}
            onChange={(e) => setAplicarIva(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300"
          />
          Aplicar IVA (19%)
        </label>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-700">Insumos</h3>
            <button
              type="button"
              onClick={agregarLinea}
              className="text-sm text-blue-600 hover:text-blue-800 font-medium"
            >
              + Agregar insumo
            </button>
          </div>

          {lineas.map((linea, index) => {
            const disponibles = insumosDisponiblesPara(index);
            const insumoSeleccionado = insumos.find((i) => i.id === linea.insumoId);
            return (
              <div key={index} className="grid grid-cols-12 gap-2 items-end">
                <div className="col-span-5">
                  <label className="block text-xs font-medium text-gray-500 mb-1">Insumo</label>
                  <input
                    type="text"
                    placeholder="Buscar insumo..."
                    value={busquedaInsumo[index] ?? ""}
                    onChange={(e) =>
                      setBusquedaInsumo((prev) => ({ ...prev, [index]: e.target.value }))
                    }
                    className="w-full px-2 py-2 border border-gray-300 rounded-md text-sm mb-1"
                  />
                  <select
                    required
                    value={linea.insumoId}
                    onChange={(e) => actualizarLinea(index, "insumoId", e.target.value)}
                    className="w-full px-2 py-2 border border-gray-300 rounded-md text-sm"
                  >
                    <option value="">Selecciona...</option>
                    {disponibles.map((insumo) => (
                      <option key={insumo.id} value={insumo.id}>
                        {insumo.nombre} — stock {insumo.stock} {insumo.unidadMedida}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-500 mb-1">Cantidad</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={linea.cantidad}
                    onChange={(e) => actualizarLinea(index, "cantidad", e.target.value)}
                    className="w-full px-2 py-2 border border-gray-300 rounded-md text-sm"
                    placeholder="0"
                  />
                </div>
                <div className="col-span-3">
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    Costo unitario
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={linea.costoUnitario}
                    onChange={(e) => actualizarLinea(index, "costoUnitario", e.target.value)}
                    className="w-full px-2 py-2 border border-gray-300 rounded-md text-sm"
                    placeholder={insumoSeleccionado ? String(insumoSeleccionado.costoUnitario) : "0.00"}
                  />
                </div>
                <div className="col-span-2 flex gap-1">
                  <button
                    type="button"
                    onClick={() => quitarLinea(index)}
                    disabled={lineas.length === 1}
                    className="px-2 py-2 text-red-600 hover:text-red-800 text-sm disabled:opacity-30"
                    title="Quitar línea"
                  >
                    ✕
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="border-t pt-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="text-sm text-gray-600">
            <p>Subtotal estimado: <strong>${estimado.subtotal.toFixed(2)}</strong></p>
            <p>IVA estimado (19%): <strong>${estimado.iva.toFixed(2)}</strong></p>
            <p className="text-base">Total estimado: <strong>${estimado.total.toFixed(2)}</strong></p>
            <p className="text-xs text-gray-400 mt-1">El servidor recalcula los valores al registrar.</p>
          </div>
          <button
            type="submit"
            disabled={enviando || !proveedorId || lineas.every((l) => !l.insumoId)}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium rounded-md transition-colors"
          >
            {enviando ? "Registrando..." : "Registrar compra"}
          </button>
        </div>
      </form>
    </div>
  );
}
