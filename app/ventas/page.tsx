import Link from "next/link";
import { prisma } from "@/lib/prisma";
import RegistrarVentaForm from "@/components/RegistrarVentaForm";
import AccesoVentaRequerido from "@/components/AccesoVentaRequerido";
import HistorialVentas from "@/components/HistorialVentas";
import { requireEmpleadoOAdmin } from "@/lib/auth";
import { Prisma } from "@prisma/client";

const POR_PAGINA = 10;

type SearchParams = Promise<{
  vista?: string;
  q?: string;
  desde?: string;
  hasta?: string;
  pagina?: string;
}>;

function enlaceHistorial(params: Record<string, string | undefined>) {
  const query = new URLSearchParams();
  query.set("vista", "historial");
  for (const [clave, valor] of Object.entries(params)) {
    if (valor) query.set(clave, valor);
  }
  return `/ventas?${query.toString()}`;
}

export default async function VentasPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sesion = await requireEmpleadoOAdmin();

  if (!sesion) {
    return <AccesoVentaRequerido />;
  }

  const params = await searchParams;
  const vistaHistorial = params.vista === "historial";

  const q = typeof params.q === "string" ? params.q.trim() : "";
  const desde = typeof params.desde === "string" ? params.desde : "";
  const hasta = typeof params.hasta === "string" ? params.hasta : "";
  const pagina = Math.max(
    1,
    Number.parseInt(typeof params.pagina === "string" ? params.pagina : "1", 10) || 1
  );

  let historial: Awaited<ReturnType<typeof cargarHistorial>> | null = null;
  let productos: Awaited<ReturnType<typeof cargarProductos>> = [];
  let clientes: Awaited<ReturnType<typeof cargarClientes>> = [];

  if (vistaHistorial) {
    historial = await cargarHistorial(q, desde, hasta, pagina);
  } else {
    [productos, clientes] = await Promise.all([
      cargarProductos(),
      cargarClientes(),
    ]);
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">
            Gestión de Ventas
          </h1>
          <p className="text-gray-600">
            Registra ventas a clientes y consulta el historial.
          </p>
        </div>

        <a
          href={sesion.rol === "ADMIN" ? "/admin" : "/"}
          className="bg-gray-800 text-white px-4 py-2 rounded-md hover:bg-gray-900"
        >
          Volver al inicio
        </a>
      </div>

      <nav className="mb-6 flex gap-2 border-b border-gray-200">
        <Link
          href="/ventas"
          className={`px-4 py-2 text-sm font-medium ${
            vistaHistorial
              ? "text-gray-600 hover:text-gray-900"
              : "border-b-2 border-blue-600 text-blue-700"
          }`}
        >
          Registrar venta
        </Link>
        <Link
          href={enlaceHistorial({ q, desde, hasta })}
          className={`px-4 py-2 text-sm font-medium ${
            vistaHistorial
              ? "border-b-2 border-blue-600 text-blue-700"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          Historial de ventas
        </Link>
      </nav>

      {vistaHistorial && historial ? (
        <HistorialVentas
          ventas={historial.ventas}
          pagina={pagina}
          totalPaginas={Math.max(1, Math.ceil(historial.total / POR_PAGINA))}
          total={historial.total}
          q={q}
          desde={desde}
          hasta={hasta}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
          <section className="rounded-xl border bg-white p-6 text-sm text-gray-600 shadow-sm">
            <h2 className="text-xl font-bold text-gray-700 mb-2">
              Ventas recientes
            </h2>
            <p>
              El historial completo con búsqueda y paginación está en la
              pestaña <strong>Historial de ventas</strong>.
            </p>
          </section>

          <RegistrarVentaForm
            productos={productos.map((producto) => ({
              ...producto,
              precioVenta: producto.precioVenta.toString(),
            }))}
            clientes={clientes}
          />
        </div>
      )}
    </div>
  );
}

async function cargarProductos() {
  return prisma.producto.findMany({
    where: { estado: true, stock: { gt: 0 } },
    select: {
      id: true,
      nombre: true,
      precioVenta: true,
      stock: true,
      unidadMedida: true,
      imagenUrl: true,
    },
    orderBy: { nombre: "asc" },
  });
}

async function cargarClientes() {
  return prisma.cliente.findMany({
    where: { estado: true },
    select: { id: true, nombre: true, identificacion: true },
    orderBy: { nombre: "asc" },
  });
}

async function cargarHistorial(
  q: string,
  desde: string,
  hasta: string,
  pagina: number
) {
  const where: Prisma.VentaWhereInput = {};

  if (q) {
    where.OR = [
      { cliente: { nombre: { contains: q, mode: "insensitive" } } },
      { cliente: { identificacion: { contains: q, mode: "insensitive" } } },
    ];
  }

  if (desde || hasta) {
    where.fechaVenta = {
      ...(desde ? { gte: new Date(`${desde}T00:00:00`) } : {}),
      ...(hasta ? { lte: new Date(`${hasta}T23:59:59.999`) } : {}),
    };
  }

  const [ventas, total] = await Promise.all([
    prisma.venta.findMany({
      where,
      include: {
        usuario: { select: { nombre: true } },
        cliente: { select: { nombre: true, identificacion: true } },
        factura: { select: { numeroFactura: true } },
        detallesVenta: {
          include: {
            producto: {
              select: { nombre: true, unidadMedida: true },
            },
          },
        },
      },
      orderBy: { fechaVenta: "desc" },
      skip: (pagina - 1) * POR_PAGINA,
      take: POR_PAGINA,
    }),
    prisma.venta.count({ where }),
  ]);

  return { ventas, total };
}
