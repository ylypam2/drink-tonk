"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { obtenerUsuarioSesion } from "@/lib/autorizacion";
import { obtenerAdminSoporte } from "@/lib/soporte";
import { normalizarRol } from "@/lib/roles";

const LONGITUD_MINIMA = 10;
const LONGITUD_MAXIMA = 1000;
const MAX_ENVIOS = 3;
const VENTANA_MS = 10 * 60 * 1000;

const enviosPorUsuario = new Map<string, number[]>();

function limpiarEnviosAntiguos(timestamps: number[], ahora: number) {
  return timestamps.filter((t) => ahora - t < VENTANA_MS);
}

export async function crearMensajeSoporte(mensaje: string) {
  try {
    const usuario = await obtenerUsuarioSesion();

    const rol = normalizarRol(usuario.rol);
    if (!rol.valido || (rol.rol !== "ADMIN" && rol.rol !== "EMPLEADO")) {
      return { ok: false, mensaje: "No tienes permisos para enviar mensajes de soporte." };
    }

    const texto = typeof mensaje === "string" ? mensaje.trim() : "";
    if (texto.length < LONGITUD_MINIMA || texto.length > LONGITUD_MAXIMA) {
      return {
        ok: false,
        mensaje: `El mensaje debe tener entre ${LONGITUD_MINIMA} y ${LONGITUD_MAXIMA} caracteres.`,
      };
    }

    const ahora = Date.now();
    const recientes = limpiarEnviosAntiguos(enviosPorUsuario.get(usuario.id) ?? [], ahora);

    if (recientes.length >= MAX_ENVIOS) {
      return {
        ok: false,
        mensaje: "Has alcanzado el límite de mensajes. Intenta de nuevo en unos minutos.",
      };
    }

    await prisma.mensajeSoporte.create({
      data: {
        usuarioId: usuario.id,
        rolUsuario: rol.rol,
        mensaje: texto,
        estado: "PENDIENTE",
      },
    });

    recientes.push(ahora);
    enviosPorUsuario.set(usuario.id, recientes);

    return { ok: true, mensaje: "Mensaje enviado correctamente." };
  } catch (error) {
    console.error("Error al crear mensaje de soporte:", error);
    return { ok: false, mensaje: "No fue posible enviar el mensaje. Intenta de nuevo." };
  }
}

export async function marcarMensajeResuelto(id: string) {
  try {
    if (!(await obtenerAdminSoporte())) {
      return { ok: false, mensaje: "No tienes permisos para esta acción." };
    }

    if (typeof id !== "string" || id.trim() === "") {
      return { ok: false, mensaje: "Identificador de mensaje no válido." };
    }

    const actualizado = await prisma.mensajeSoporte.updateMany({
      where: { id: id.trim(), estado: { not: "RESUELTO" } },
      data: { estado: "RESUELTO" },
    });

    if (actualizado.count === 0) {
      return { ok: false, mensaje: "El mensaje no existe o ya está resuelto." };
    }

    revalidatePath("/admin/soporte");
    return { ok: true, mensaje: "Mensaje marcado como resuelto." };
  } catch (error) {
    console.error("Error al marcar mensaje de soporte:", error);
    return { ok: false, mensaje: "No fue posible actualizar el mensaje." };
  }
}
