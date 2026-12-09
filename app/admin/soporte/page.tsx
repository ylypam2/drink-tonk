import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { obtenerAdminSoporte } from "@/lib/soporte";
import { ErrorAutorizacion } from "@/lib/autorizacion";
import BotonResolverMensaje from "@/components/BotonResolverMensaje";

export const dynamic = "force-dynamic";

const POR_PAGINA = 15;

type SearchParams = Promise<{ page?: string; estado?: string }>;

export default async function SoporteAdminPage({ searchParams }: { searchParams: SearchParams }) {
  let admin;
  try {
    admin = await obtenerAdminSoporte();
  } catch (error) {
    if (error instanceof ErrorAutorizacion) {
      redirect("/login");
    }
    throw error;
  }

  if (!admin) {
    redirect("/");
  }

  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page ?? "1", 10) || 1);
  const filtroEstado = params.estado === "RESUELTO" || params.estado === "PENDIENTE" ? params.estado : "";

  const where = filtroEstado ? { estado: filtroEstado } : {};

  const [total, mensajes] = await Promise.all([
    prisma.mensajeSoporte.count({ where }),
    prisma.mensajeSoporte.findMany({
      where,
      select: {
        id: true,
        rolUsuario: true,
        mensaje: true,
        estado: true,
        createdAt: true,
        usuario: { select: { nombre: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * POR_PAGINA,
      take: POR_PAGINA,
    }),
  ]);

  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Mensajes de soporte</h1>
          <p className="text-gray-600">{total} mensaje{total === 1 ? "" : "s"}</p>
        </div>
        <div className="flex gap-2">
          <a
            href="/api/soporte/mensajes"
            className="px-4 py-2 bg-gray-800 text-white text-sm rounded-md hover:bg-gray-900"
          >
            Descargar CSV
          </a>
          <Link href="/" className="px-4 py-2 bg-gray-200 text-gray-700 text-sm rounded-md hover:bg-gray-300">
            Volver al inicio
          </Link>
        </div>
      </div>

      <div className="flex gap-2 mb-4">
        <Link
          href="/admin/soporte"
          className={`px-3 py-1.5 text-sm rounded-md ${!filtroEstado ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-700 hover:bg-gray-300"}`}
        >
          Todos
        </Link>
        <Link
          href="/admin/soporte?estado=PENDIENTE"
          className={`px-3 py-1.5 text-sm rounded-md ${filtroEstado === "PENDIENTE" ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-700 hover:bg-gray-300"}`}
        >
          Pendientes
        </Link>
        <Link
          href="/admin/soporte?estado=RESUELTO"
          className={`px-3 py-1.5 text-sm rounded-md ${filtroEstado === "RESUELTO" ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-700 hover:bg-gray-300"}`}
        >
          Resueltos
        </Link>
      </div>

      {mensajes.length === 0 ? (
        <p className="text-gray-500 bg-white p-6 rounded-xl border border-gray-100">
          No hay mensajes{filtroEstado ? ` ${filtroEstado === "PENDIENTE" ? "pendientes" : "resueltos"}` : ""}.
        </p>
      ) : (
        <>
          <div className="space-y-4">
            {mensajes.map((m) => (
              <div key={m.id} className="bg-white p-4 rounded-xl border border-gray-100">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="text-sm">
                    <span className="font-semibold text-gray-800">{m.usuario.nombre}</span>
                    <span className="text-gray-500"> ({m.usuario.email}) · {m.rolUsuario}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-gray-400">
                      {new Date(m.createdAt).toLocaleString()}
                    </span>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        m.estado === "RESUELTO"
                          ? "bg-green-100 text-green-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {m.estado}
                    </span>
                    {m.estado !== "RESUELTO" && <BotonResolverMensaje id={m.id} />}
                  </div>
                </div>
                <p className="text-sm text-gray-700 whitespace-pre-wrap">{m.mensaje}</p>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between mt-6">
            <p className="text-sm text-gray-500">
              Página {page} de {totalPaginas} · {total} mensajes
            </p>
            <div className="flex gap-2">
              {page > 1 && (
                <Link
                  href={`/admin/soporte?page=${page - 1}${filtroEstado ? `&estado=${filtroEstado}` : ""}`}
                  className="px-4 py-2 bg-gray-200 text-gray-700 text-sm rounded-md hover:bg-gray-300"
                >
                  Anterior
                </Link>
              )}
              {page < totalPaginas && (
                <Link
                  href={`/admin/soporte?page=${page + 1}${filtroEstado ? `&estado=${filtroEstado}` : ""}`}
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
  );
}
