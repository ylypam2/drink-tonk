"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import {
  exigirAdministrador,
  exigirEmpleadoOAdmin,
} from "@/lib/autorizacion";
import { normalizarRol } from "@/lib/roles";
import { validarUrlImagen } from "@/lib/imagen";

async function obtenerRolSesion() {
  const usuario = await exigirEmpleadoOAdmin();
  const rol = normalizarRol(usuario.rol);
  if (!rol.valido) {
    throw new Error("Rol de usuario no reconocido.");
  }
  return { usuario, esAdmin: rol.rol === "ADMIN" };
}

export async function crearProducto(formData: FormData) {
  const { usuario, esAdmin } = await obtenerRolSesion();

  const nombre = formData.get("nombre")?.toString().trim() || "";
  const precioVenta = formData.get("precioVenta");
  const costoProduccion = formData.get("costoProduccion");
  const stock = formData.get("stock");
  const stockMinimo = formData.get("stockMinimo");
  const unidadMedida = formData.get("unidadMedida")?.toString() || "unidad";
  const descripcion = formData.get("descripcion")?.toString().trim() || "";
  const imagenUrl = validarUrlImagen(
    formData.get("imagenUrl")?.toString()
  );

  if (!nombre || nombre === "") throw new Error("El nombre es obligatorio y no puede estar vacío");

  const precioVentaNum = precioVenta ? Number(precioVenta) : NaN;
  if (isNaN(precioVentaNum) || precioVentaNum < 0) throw new Error("El precio de venta debe ser un número válido y no negativo");

  const costoProduccionNum = costoProduccion ? Number(costoProduccion) : 0;
  if (isNaN(costoProduccionNum) || costoProduccionNum < 0) throw new Error("El costo de producción debe ser un número válido y no negativo");

  let stockNum = 0;
  let stockMinimoNum = 10;

  if (esAdmin) {
    stockNum = stock !== null && stock !== undefined && stock !== "" ? Number(stock) : 0;
    if (isNaN(stockNum) || stockNum < 0 || !Number.isInteger(stockNum)) throw new Error("El stock debe ser un entero no negativo");

    stockMinimoNum = stockMinimo !== null && stockMinimo !== undefined && stockMinimo !== "" ? Number(stockMinimo) : 10;
    if (isNaN(stockMinimoNum) || stockMinimoNum < 0 || !Number.isInteger(stockMinimoNum)) throw new Error("El stock mínimo debe ser un entero no negativo");
  } else {
    const stockEnviado = stock !== null && stock !== undefined && stock !== "";
    if (stockEnviado && Number(stock) !== 0) {
      throw new Error(
        "Los empleados no pueden establecer stock inicial. Las existencias las registra un administrador."
      );
    }
  }

  const producto = await prisma.$transaction(async (tx) => {
    const creado = await tx.producto.create({
      data: {
        nombre,
        descripcion,
        precioVenta: precioVentaNum,
        costoProduccion: costoProduccionNum,
        stock: stockNum,
        stockMinimo: stockMinimoNum,
        unidadMedida,
        imagenUrl,
        estado: true,
      },
    });

    if (stockNum > 0) {
      await tx.movimientoInventario.create({
        data: {
          productoId: creado.id,
          usuarioId: usuario.id,
          tipoMovimiento: "ENTRADA_INICIAL",
          cantidad: stockNum,
          stockAnterior: 0,
          stockNuevo: stockNum,
          motivo: "Stock inicial al crear el producto",
        },
      });
    }

    return creado;
  });

  revalidatePath("/admin");
  revalidatePath("/admin/productos");
  revalidatePath("/productos");
  revalidatePath("/ventas");
  return producto;
}

export async function actualizarProducto(formData: FormData) {
  const { esAdmin } = await obtenerRolSesion();

  const id = formData.get("id")?.toString();
  const nombre = formData.get("nombre")?.toString().trim() || "";
  const precioVenta = formData.get("precioVenta");
  const costoProduccion = formData.get("costoProduccion");
  const stockMinimo = formData.get("stockMinimo");
  const unidadMedida = formData.get("unidadMedida")?.toString() || "unidad";
  const descripcion = formData.get("descripcion")?.toString().trim() || "";
  const imagenUrl = validarUrlImagen(
    formData.get("imagenUrl")?.toString()
  );

  if (!id) throw new Error("ID no válido");
  if (!nombre || nombre === "") throw new Error("El nombre es obligatorio y no puede estar vacío");

  const precioVentaNum = precioVenta ? Number(precioVenta) : NaN;
  if (isNaN(precioVentaNum) || precioVentaNum < 0) throw new Error("El precio de venta debe ser un número válido y no negativo");

  const costoProduccionNum = costoProduccion ? Number(costoProduccion) : 0;
  if (isNaN(costoProduccionNum) || costoProduccionNum < 0) throw new Error("El costo de producción debe ser un número válido y no negativo");

  const productoExistente = await prisma.producto.findUnique({
    where: { id },
  });

  if (!productoExistente) {
    throw new Error("Producto no encontrado");
  }

  const data: {
    nombre: string;
    descripcion: string;
    precioVenta: number;
    costoProduccion: number;
    unidadMedida: string;
    imagenUrl: string | null;
    stockMinimo?: number;
  } = {
    nombre,
    descripcion,
    precioVenta: precioVentaNum,
    costoProduccion: costoProduccionNum,
    unidadMedida,
    imagenUrl,
  };

  if (esAdmin && stockMinimo !== null && stockMinimo !== undefined && stockMinimo !== "") {
    const stockMinimoNum = Number(stockMinimo);
    if (isNaN(stockMinimoNum) || stockMinimoNum < 0 || !Number.isInteger(stockMinimoNum)) {
      throw new Error("El stock mínimo debe ser un entero no negativo");
    }
    data.stockMinimo = stockMinimoNum;
  }

  await prisma.producto.update({
    where: { id },
    data,
  });

  revalidatePath("/admin");
  revalidatePath("/admin/productos");
  revalidatePath("/productos");
  revalidatePath("/ventas");
}

export async function eliminarProducto(formData: FormData) {
  await exigirAdministrador();

  const id = formData.get("id")?.toString();

  if (!id) {
    throw new Error("ID no válido");
  }

  const productoExistente = await prisma.producto.findUnique({
    where: { id },
  });

  if (!productoExistente) {
    throw new Error("Producto no encontrado");
  }

  await prisma.producto.delete({
    where: { id }
  });

  revalidatePath("/admin");
  revalidatePath("/productos");
}

export async function toggleEstadoProducto(formData: FormData) {
  await exigirAdministrador();

  const id = formData.get("id")?.toString();

  if (!id) {
    throw new Error("ID no válido");
  }

  const productoExistente = await prisma.producto.findUnique({
    where: { id },
  });

  if (!productoExistente) {
    throw new Error("Producto no encontrado");
  }

  await prisma.producto.update({
    where: { id },
    data: {
      estado: !productoExistente.estado,
    },
  });

  revalidatePath("/admin");
  revalidatePath("/productos");
}
