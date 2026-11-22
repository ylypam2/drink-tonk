"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { obtenerUsuarioSesion, exigirEmpleadoOAdmin } from "@/lib/autorizacion";
import { normalizarRol } from "@/lib/roles";

export type ClienteCreado = {
  id: string;
  nombre: string;
  identificacion: string;
};

export async function crearCliente(
  formData: FormData
): Promise<ClienteCreado> {
  const usuario = await obtenerUsuarioSesion();

  const rol = normalizarRol(usuario.rol);
  if (!rol.valido || (rol.rol !== "ADMIN" && rol.rol !== "EMPLEADO")) {
    throw new Error("No tienes permisos para crear clientes.");
  }

  const nombre = formData.get("nombre")?.toString().trim() ?? "";
  const identificacion =
    formData.get("identificacion")?.toString().trim() ?? "";
  const telefono = formData.get("telefono")?.toString().trim() || null;
  const email = formData.get("email")?.toString().trim() || null;
  const direccion = formData.get("direccion")?.toString().trim() || null;

  if (!nombre) {
    throw new Error("El nombre es obligatorio.");
  }

  if (!identificacion) {
    throw new Error("La identificación es obligatoria.");
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("El correo electrónico no tiene un formato válido.");
  }

  try {
    const cliente = await prisma.cliente.create({
      data: {
        nombre,
        identificacion,
        telefono,
        email,
        direccion,
      },
      select: {
        id: true,
        nombre: true,
        identificacion: true,
      },
    });

    revalidatePath("/ventas");
    revalidatePath("/admin/clientes");
    return cliente;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new Error(
        "Ya existe un cliente con esa identificación. Verifica los datos e inténtalo de nuevo."
      );
    }

    throw error;
  }
}

function leerDatosCliente(formData: FormData) {
  const nombre = formData.get("nombre")?.toString().trim() ?? "";
  const identificacion =
    formData.get("identificacion")?.toString().trim() ?? "";
  const telefono = formData.get("telefono")?.toString().trim() || null;
  const email = formData.get("email")?.toString().trim() || null;
  const direccion = formData.get("direccion")?.toString().trim() || null;

  if (!nombre) {
    throw new Error("El nombre es obligatorio.");
  }

  if (!identificacion) {
    throw new Error("La identificación es obligatoria.");
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("El correo electrónico no tiene un formato válido.");
  }

  return { nombre, identificacion, telefono, email, direccion };
}

export async function actualizarCliente(
  formData: FormData
): Promise<ClienteCreado> {
  await exigirEmpleadoOAdmin();

  const id = formData.get("id")?.toString();
  if (!id) {
    throw new Error("ID no válido");
  }

  const datos = leerDatosCliente(formData);

  const existente = await prisma.cliente.findUnique({ where: { id } });
  if (!existente) {
    throw new Error("Cliente no encontrado.");
  }

  try {
    const cliente = await prisma.cliente.update({
      where: { id },
      data: datos,
      select: {
        id: true,
        nombre: true,
        identificacion: true,
      },
    });

    revalidatePath("/ventas");
    revalidatePath("/admin/clientes");
    return cliente;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new Error(
        "Ya existe un cliente con esa identificación. Verifica los datos e inténtalo de nuevo."
      );
    }

    throw error;
  }
}

export async function cambiarEstadoCliente(
  formData: FormData
): Promise<void> {
  await exigirEmpleadoOAdmin();

  const id = formData.get("id")?.toString();
  if (!id) {
    throw new Error("ID no válido");
  }

  const cliente = await prisma.cliente.findUnique({ where: { id } });
  if (!cliente) {
    throw new Error("Cliente no encontrado.");
  }

  await prisma.cliente.update({
    where: { id },
    data: { estado: !cliente.estado },
  });

  revalidatePath("/ventas");
  revalidatePath("/admin/clientes");
}

export async function eliminarCliente(formData: FormData): Promise<void> {
  await exigirEmpleadoOAdmin();

  const id = formData.get("id")?.toString();
  if (!id) {
    throw new Error("ID no válido");
  }

  const cliente = await prisma.cliente.findUnique({
    where: { id },
    include: {
      _count: {
        select: { ventas: true, historialCambiosCliente: true },
      },
    },
  });

  if (!cliente) {
    throw new Error("Cliente no encontrado.");
  }

  if (cliente._count.ventas > 0 || cliente._count.historialCambiosCliente > 0) {
    throw new Error(
      "No se puede eliminar: el cliente tiene ventas o historial registrado. Desactívalo para conservar el historial."
    );
  }

  await prisma.cliente.delete({ where: { id } });

  revalidatePath("/ventas");
  revalidatePath("/admin/clientes");
}
