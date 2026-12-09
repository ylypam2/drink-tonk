import Link from "next/link";

type VentaHistorial = {
  id: string;
  fechaVenta: Date;
  metodoPago: string;
  subtotal: unknown;
  iva: unknown;
  total: unknown;
  usuario: { nombre: string };
  cliente: { nombre: string; identificacion: string } | null;
  factura: { numeroFactura: string } | null;
  detallesVenta: {
    id: string;
    cantidad: number;
    precioUnitario: unknown;
    subtotal: unknown;
    producto: { nombre: string; unidadMedida: string };
  }[];
};

type Props = {
  ventas: VentaHistorial[];
  pagina: number;
  totalPaginas: number;
  total: number;
  q: string;
  desde: string;
  hasta: string;
};

function moneda(valor: unknown) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 2,
  }).format(Number(valor));
}

function enlacePagina(pagina: number, params: { q: string; desde: string; hasta: string }) {
  const query = new URLSearchParams();
  query.set("vista", "historial");
  if (params.q) query.set("q", params.q);
  if (params.desde) query.set("desde", params.desde);
  if (params.hasta) query.set("hasta", params.hasta);
  query.set("pagina", String(pagina));
  return `/ventas?${query.toString()}`;
}

export default function HistorialVentas({
  ventas,
  pagina,
  totalPaginas,
  total,
  q,
  desde,
  hasta,
}: Props) {
  return (
    <section className="space-y-4">
      <form
        method="get"
        action="/ventas"
        className="flex flex-wrap items-end gap-3 rounded-xl border bg-white p-4 shadow-sm"
      >
        <input type="hidden" name="vista" value="historial" />

        <div className="flex-1 min-w-48">
          <label className="mb-1 block text-xs font-medium text-slate-600">
            Buscar por cliente
          </label>
          <input
            type="text"
            name="q"
            defaultValue={q}
            placeholder="Nombre o identificación"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            Desde
          </label>
          <input
            type="date"
            name="desde"
            defaultValue={desde}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            Hasta
          </label>
          <input
            type="date"
            name="hasta"
            defaultValue={hasta}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Filtrar
        </button>
      </form>

      <div className="rounded-xl border bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-700">
            Historial de ventas
          </h2>
          <p className="text-sm text-gray-500">
            {total} {total === 1 ? "venta" : "ventas"}
          </p>
        </div>

        {ventas.length === 0 ? (
          <p className="text-gray-500">No hay ventas que coincidan con los filtros.</p>
        ) : (
          <div className="space-y-4">
            {ventas.map((venta) => (
              <details
                key={venta.id}
                className="rounded-lg border border-slate-200 p-4"
              >
                <summary className="flex cursor-pointer flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-800">
                      {venta.factura?.numeroFactura ?? `Venta ${venta.id.slice(-6)}`}
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      {new Date(venta.fechaVenta).toLocaleString("es-CO")}
                    </p>
                    <p className="text-sm text-slate-600">
                      Cliente:{" "}
                      {venta.cliente
                        ? `${venta.cliente.nombre} — ${venta.cliente.identificacion}`
                        : "No registrado"}
                    </p>
                    <p className="text-sm text-slate-600">
                      Pago: {venta.metodoPago} · Registró: {venta.usuario.nombre}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs text-slate-500">Total</p>
                    <p className="text-lg font-bold text-emerald-700">
                      {moneda(venta.total)}
                    </p>
                  </div>
                </summary>

                <div className="mt-4 space-y-3 border-t border-slate-200 pt-4 text-sm">
                  <div className="grid gap-2 sm:grid-cols-3">
                    <p className="text-slate-600">
                      Subtotal: <span className="font-medium">{moneda(venta.subtotal)}</span>
                    </p>
                    <p className="text-slate-600">
                      IVA: <span className="font-medium">{moneda(venta.iva)}</span>
                    </p>
                    <p className="text-slate-600">
                      Factura:{" "}
                      <span className="font-medium">
                        {venta.factura?.numeroFactura ?? "Sin factura"}
                      </span>
                    </p>
                  </div>

                  <ul className="space-y-1 border-l-2 border-slate-200 pl-3">
                    {venta.detallesVenta.map((detalle) => (
                      <li
                        key={detalle.id}
                        className="flex justify-between gap-4 text-slate-600"
                      >
                        <span>
                          {detalle.producto.nombre} × {detalle.cantidad}{" "}
                          {detalle.producto.unidadMedida}
                        </span>
                        <span>
                          {moneda(detalle.subtotal)} (
                          {moneda(detalle.precioUnitario)} c/u)
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </details>
            ))}
          </div>
        )}

        {totalPaginas > 1 && (
          <div className="mt-6 flex items-center justify-center gap-2">
            {pagina > 1 && (
              <Link
                href={enlacePagina(pagina - 1, { q, desde, hasta })}
                className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50"
              >
                ← Anterior
              </Link>
            )}

            <span className="text-sm text-slate-600">
              Página {pagina} de {totalPaginas}
            </span>

            {pagina < totalPaginas && (
              <Link
                href={enlacePagina(pagina + 1, { q, desde, hasta })}
                className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50"
              >
                Siguiente →
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
