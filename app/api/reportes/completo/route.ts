import { NextRequest, NextResponse } from "next/server";
import {
  validarRangoFechas,
  fechasDefectoMesActual,
  generarReporteCompleto,
  estadoAccesoAdminReporte,
} from "@/lib/reportes";

const MIME_XLSX =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export async function GET(request: NextRequest) {
  const estado = await estadoAccesoAdminReporte();
  if (estado !== null) {
    return NextResponse.json(
      { success: false, error: "No autorizado" },
      { status: estado }
    );
  }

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
    const buffer = await generarReporteCompleto(validacion.rango);

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": MIME_XLSX,
        "Content-Disposition": `attachment; filename="reporte-completo-${desdeStr}_${hastaStr}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Error al generar reporte completo:", error);
    return NextResponse.json(
      { success: false, error: "No fue posible generar el reporte." },
      { status: 500 }
    );
  }
}
