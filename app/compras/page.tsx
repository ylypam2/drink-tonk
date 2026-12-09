import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { verificarEmpleadoOAdminParaPagina } from "@/lib/autorizacionPaginas";
import RegistrarCompraForm from "@/components/RegistrarCompraForm";

export const dynamic = "force-dynamic";

const POR_PAGINA = 10;

type SearchParams = Promise<{ page?: string; q?: string }>;

export default async function ComprasPage({ searchParams }: { searchParams: SearchParams }) {
  await verificarEmpleadoOAdminParaPagina();

  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page ?? "1", 10) || 1);
  const q = (params.q ?? "").trim();

  const where = q
    ? {
        OR: [
          { numeroFactura: { contains: q, mode: "insensitive" as const } },
          { proveedor: { nombre: { contains: q, mode: "insensitive" as const } } },
          { proveedorOtro: { contains: q, mode: "insensitive" as const } },
          { observaciones: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : {};

  const [total, compras, proveedores, insumos] = await Promise.all([
    prisma.compraInsumo.count({ where }),
    prisma.compraInsumo.findMany({
      where,
      include: {
        usuario: { select: { nombre: true } },
        proveedor: { select: { nombre: true } },
        detalles: {
          select: {
            id: true,
            cantidad: true,
            costoUnitario: true,
            subtotal: true,
            insumo: { select: { nombre: true, unidadMedida: true } },
          },
        },
      },
      orderBy: { fechaCompra: "desc" },
      skip: (page - 1) * POR_PAGINA,
      take: POR_PAGINA,
    }),
    prisma.proveedor.findMany({
      where: { estado: true },
      select: { id: true, nombre: true, identificacion: true },
      orderBy: { nombre: "asc" },
    }),
    prisma.insumo.findMany({
      where: { estado: true },
      select: {
        id: true,
        nombre: true,
        unidadMedida: true,
        costoUnitario: true,
        stock: true,
        stockMinimo: true,
      },
      orderBy: { nombre: "asc" },
    }),
  ]);

  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  const insumosDTO = insumos.map((insumo) => ({
    id: insumo.id,
    nombre: insumo.nombre,
    unidadMedida: insumo.unidadMedida,
    costoUnitario: Number(insumo.costoUnitario),
    stock: Number(insumo.stock),
    stockMinimo: insumo.stockMinimo,
  }));

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Gestión de Compras de Insumos</h1>
          <p className="text-gray-600">Registra compras de insumos a proveedores.</p>
        </div>
        <Link
          href="/"
          className="bg-gray-800 text-white px-4 py-2 rounded-md hover:bg-gray-900"
        >
          Volver al inicio
        </Link>
      </div>

      <RegistrarCompraForm proveedores={proveedores} insumos={insumosDTO} />

      <div className="mt-8 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-700">Historial de Compras</h2>
          <form method="GET" className="flex gap-2">
            <input
              type="text"
              name="q"
              defaultValue={q}
              placeholder="Buscar por factura, proveedor..."
              className="px-3 py-2 border border-gray-300 rounded-md text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-gray-800 text-white text-sm rounded-md hover:bg-gray-900"
            >
              Buscar
            </button>
            {q && (
              <Link
                href="/compras"
                className="px-4 py-2 bg-gray-200 text-gray-700 text-sm rounded-md hover:bg-gray-300"
              >
                Limpiar
              </Link>
            )}
          </form>
        </div>

        {compras.length === 0 ? (
          <p className="text-gray-500">
            {q ? "No se encontraron compras." : "No hay compras registradas."}
          </p>
        ) : (
          <>
            <div className="space-y-4">
              {compras.map((compra) => (
                <div key={compra.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <p className="font-bold text-gray-800">Factura: {compra.numeroFactura}</p>
                      <p className="text-sm text-gray-600">
                        Proveedor:{" "}
                        {compra.proveedor?.nombre ??
                          (compra.proveedorOtro
                            ? `${compra.proveedorOtro} (no registrado)`
                            : "—")}
                      </p>
                      <p className="text-sm text-gray-600">Registró: {compra.usuario?.nombre}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(compra.fechaCompra).toLocaleString()}
                        {compra.estado !== "recibida" ? ` · Estado: ${compra.estado}` : ""}
                      </p>
                      {compra.observaciones && (
                        <p className="text-xs text-gray-500 mt-1">Obs: {compra.observaciones}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-blue-600">
                        ${Number(compra.total).toFixed(2)}
                      </p>
                      <p className="text-xs text-gray-500">
                        Subtotal ${Number(compra.subtotal).toFixed(2)} · IVA $
                        {Number(compra.iva).toFixed(2)}
                      </p>
                    </div>
                  </div>
                  <div className="border-t pt-3">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-gray-500">
                          <th className="py-1">Insumo</th>
                          <th className="py-1">Cantidad</th>
                          <th className="py-1">Costo unit.</th>
                          <th className="py-1">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {compra.detalles.map((detalle) => (
                          <tr key={detalle.id} className="border-t border-gray-100">
                            <td className="py-1">
                              {detalle.insumo.nombre} ({detalle.insumo.unidadMedida})
                            </td>
                            <td className="py-1">{Number(detalle.cantidad)}</td>
                            <td className="py-1">${Number(detalle.costoUnitario).toFixed(2)}</td>
                            <td className="py-1">${Number(detalle.subtotal).toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between mt-6">
              <p className="text-sm text-gray-500">
                Página {page} de {totalPaginas} · {total} compras
              </p>
              <div className="flex gap-2">
                {page > 1 && (
                  <Link
                    href={`/compras?page=${page - 1}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                    className="px-4 py-2 bg-gray-200 text-gray-700 text-sm rounded-md hover:bg-gray-300"
                  >
                    Anterior
                  </Link>
                )}
                {page < totalPaginas && (
                  <Link
                    href={`/compras?page=${page + 1}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                    className="px-4 py-2 bg-gray-200 text-gray-700 text-sm rounded-md hover:bg-gray-300"
                  >
                    Siguiente
                  </Link>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
