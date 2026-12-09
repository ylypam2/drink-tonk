import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { obtenerAdminSoporte } from "@/lib/soporte";
import { ErrorAutorizacion } from "@/lib/autorizacion";

function neutralizarCelda(valor: string): string {
  return /^[=+\-@]/.test(valor) ? `'${valor}` : valor;
}

function escaparCsv(valor: string): string {
  const seguro = neutralizarCelda(valor);
  if (/[",\n\r]/.test(seguro)) {
    return `"${seguro.replace(/"/g, '""')}"`;
  }
  return seguro;
}

export async function GET() {
  try {
    const admin = await obtenerAdminSoporte();
    if (!admin) {
      return NextResponse.json({ success: false, error: "No autorizado" }, { status: 403 });
    }

    const mensajes = await prisma.mensajeSoporte.findMany({
      select: {
        createdAt: true,
        rolUsuario: true,
        mensaje: true,
        estado: true,
        usuario: { select: { nombre: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const encabezado = ["Fecha", "Usuario", "Email", "Rol", "Mensaje", "Estado"];
    const filas = mensajes.map((m) => [
      m.createdAt.toISOString(),
      m.usuario.nombre,
      m.usuario.email,
      m.rolUsuario,
      m.mensaje,
      m.estado,
    ]);

    const csv = [encabezado, ...filas]
      .map((fila) => fila.map((celda) => escaparCsv(String(celda))).join(","))
      .join("\r\n");

    return new NextResponse("﻿" + csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="mensajes_soporte.csv"',
      },
    });
  } catch (error) {
    if (error instanceof ErrorAutorizacion) {
      return NextResponse.json({ success: false, error: "No autorizado" }, { status: 401 });
    }
    console.error("Error al exportar mensajes de soporte:", error);
    return NextResponse.json({ success: false, error: "Error interno" }, { status: 500 });
  }
}
