import { NextRequest, NextResponse } from "next/server";
import {
  TIPOS_REPORTE,
  NOMBRES_REPORTES,
  validarRangoFechas,
  fechasDefectoMesActual,
  generarReporteUnico,
  estadoAccesoAdminReporte,
  type TipoReporte,
} from "@/lib/reportes";

const MIME_XLSX =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ tipo: string }> }
) {
  const estado = await estadoAccesoAdminReporte();
  if (estado !== null) {
    return NextResponse.json(
      { success: false, error: "No autorizado" },
      { status: estado }
    );
  }

  const { tipo } = await params;

  if (!TIPOS_REPORTE.includes(tipo as TipoReporte)) {
    return NextResponse.json(
      { success: false, error: "Tipo de reporte no válido." },
      { status: 400 }
    );
  }

  const tipoValido = tipo as TipoReporte;
  const { searchParams } = new URL(request.url);
  const porDefecto = fechasDefectoMesActual();
  const desdeStr = searchParams.get("desde") ?? porDefecto.desde;
  const hastaStr = searchParams.get("hasta") ?? porDefecto.hasta;

  const validacion = validarRangoFechas(desdeStr, hastaStr);
  if (!validacion.ok) {
    return NextResponse.json(
      { success: false, error: validacion.error },
      { status: 400 }
    );
  }

  try {
    const buffer = await generarReporteUnico(tipoValido, validacion.rango);
    const nombre = NOMBRES_REPORTES[tipoValido]
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": MIME_XLSX,
        "Content-Disposition": `attachment; filename="reporte-${nombre}-${desdeStr}_${hastaStr}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Error al generar reporte:", error);
    return NextResponse.json(
      { success: false, error: "No fue posible generar el reporte." },
      { status: 500 }
    );
  }
}
