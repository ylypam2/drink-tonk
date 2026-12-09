import Link from "next/link";
import { redirect } from "next/navigation";
import { verificarAdministradorParaPagina } from "@/lib/autorizacionPaginas";
import {
  TIPOS_REPORTE,
  NOMBRES_REPORTES,
  validarRangoFechas,
  fechasDefectoMesActual,
  reporteSinFiltroFechas,
} from "@/lib/reportes";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ desde?: string; hasta?: string; error?: string }>;

export default async function ReportesPage({ searchParams }: { searchParams: SearchParams }) {
  await verificarAdministradorParaPagina();

  const params = await searchParams;
  const porDefecto = fechasDefectoMesActual();
  const desde = params.desde && /^\d{4}-\d{2}-\d{2}$/.test(params.desde) ? params.desde : porDefecto.desde;
  const hasta = params.hasta && /^\d{4}-\d{2}-\d{2}$/.test(params.hasta) ? params.hasta : porDefecto.hasta;

  const validacion = validarRangoFechas(desde, hasta);
  const rangoValido = validacion.ok;
  const errorRango = !rangoValido ? validacion.error : null;

  const query = rangoValido ? `desde=${desde}&hasta=${hasta}` : "";

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Reportes</h1>
          <p className="text-gray-600">
            Descarga reportes en Excel. Los cortes de día usan la zona horaria
            America/Bogota.
          </p>
        </div>
        <Link
          href="/"
          className="bg-gray-800 text-white px-4 py-2 rounded-md hover:bg-gray-900 text-sm"
        >
          Volver al inicio
        </Link>
      </div>

      <form method="GET" className="bg-white p-4 rounded-xl border border-gray-100 mb-6 flex flex-wrap items-end gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Desde</label>
          <input
            type="date"
            name="desde"
            defaultValue={desde}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Hasta</label>
          <input
            type="date"
            name="hasta"
            defaultValue={hasta}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700"
        >
          Aplicar filtro
        </button>
        {errorRango && (
          <p className="text-sm text-red-600 w-full">{errorRango}</p>
        )}
      </form>

      {rangoValido && (
        <div className="mb-6">
          <a
            href={`/api/reportes/completo?${query}`}
            className="inline-block px-6 py-3 bg-green-600 text-white font-semibold rounded-md hover:bg-green-700"
          >
            Descargar reporte completo (.xlsx)
          </a>
          <p className="text-xs text-gray-500 mt-2">
            Un solo archivo con una hoja por reporte.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {TIPOS_REPORTE.map((tipo) => (
          <div
            key={tipo}
            className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col"
          >
            <h2 className="font-bold text-gray-800 mb-1">{NOMBRES_REPORTES[tipo]}</h2>
            <p className="text-xs text-gray-500 mb-4 flex-1">
              {reporteSinFiltroFechas(tipo)
                ? "Sin filtro de fechas (estado actual)"
                : "Con el rango de fechas seleccionado"}
            </p>
            {rangoValido ? (
              <a
                href={`/api/reportes/${tipo}?${query}`}
                className="inline-block text-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700"
              >
                Descargar Excel
              </a>
            ) : (
              <span className="inline-block text-center px-4 py-2 bg-gray-200 text-gray-400 text-sm font-medium rounded-md cursor-not-allowed">
                Descargar Excel
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
