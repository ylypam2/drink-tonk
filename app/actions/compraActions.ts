"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { exigirEmpleadoOAdmin } from "@/lib/autorizacion";
import { normalizarRol } from "@/lib/roles";

const PORCENTAJE_IVA = new Prisma.Decimal("0.19");

export type LineaCompra = {
  insumoId: string;
  cantidad: number;
  costoUnitario: number;
};

export type DatosCompra = {
  proveedorId: string;
  proveedorOtro?: string;
  motivoOtro?: string;
  fechaCompra?: string;
  observaciones?: string;
  aplicarIva?: boolean;
  items: LineaCompra[];
};

export type ResultadoCompra = {
  ok: boolean;
  mensaje: string;
  compraId?: string;
  numeroFactura?: string;
};

export async function registrarCompra(datos: DatosCompra): Promise<ResultadoCompra> {
  try {
    const usuarioActual = await exigirEmpleadoOAdmin();

    const rol = normalizarRol(usuarioActual.rol);
    if (!rol.valido || (rol.rol !== "ADMIN" && rol.rol !== "EMPLEADO")) {
      return { ok: false, mensaje: "Solo un empleado o administrador puede registrar compras." };
    }

    const proveedorId = typeof datos?.proveedorId === "string" ? datos.proveedorId.trim() : "";
    const proveedorOtro = typeof datos?.proveedorOtro === "string" ? datos.proveedorOtro.trim() : "";
    const motivoOtro = typeof datos?.motivoOtro === "string" ? datos.motivoOtro.trim() : "";

    if (proveedorId && (proveedorOtro || motivoOtro)) {
      return { ok: false, mensaje: "No puedes indicar un proveedor registrado y uno no registrado a la vez." };
    }

    let observacionesFinal = datos.observaciones?.trim() || null;

    if (proveedorId) {
      const proveedor = await prisma.proveedor.findFirst({
        where: { id: proveedorId, estado: true },
        select: { id: true },
      });
      if (!proveedor) {
        return { ok: false, mensaje: "El proveedor seleccionado no existe o está inactivo." };
      }
    } else {
      if (proveedorOtro.length < 3 || proveedorOtro.length > 100) {
        return { ok: false, mensaje: "El nombre del proveedor no registrado debe tener entre 3 y 100 caracteres." };
      }
      if (motivoOtro.length < 10 || motivoOtro.length > 500) {
        return { ok: false, mensaje: "Debes explicar por qué el proveedor no está registrado (10 a 500 caracteres)." };
      }
      const observacionesAdicionales = datos.observaciones?.trim();
      observacionesFinal = observacionesAdicionales
        ? `${motivoOtro} | ${observacionesAdicionales}`
        : motivoOtro;
    }

    let fechaCompra: Date | undefined;
    if (datos.fechaCompra && datos.fechaCompra.trim() !== "") {
      const fecha = new Date(datos.fechaCompra);
      if (Number.isNaN(fecha.getTime())) {
        return { ok: false, mensaje: "La fecha de compra no es válida." };
      }
      fechaCompra = fecha;
    }

    if (datos.aplicarIva !== undefined && typeof datos.aplicarIva !== "boolean") {
      return { ok: false, mensaje: "La opción de IVA no es válida." };
    }
    const aplicarIva = datos.aplicarIva === true;

    if (!Array.isArray(datos.items) || datos.items.length === 0) {
      return { ok: false, mensaje: "Debes agregar al menos un insumo a la compra." };
    }

    const insumosAgrupados = new Map<string, { cantidad: Prisma.Decimal; costoUnitario: Prisma.Decimal }>();

    for (const item of datos.items) {
      const cantidad = Number(item?.cantidad);
      const costoUnitario = Number(item?.costoUnitario);
      const insumoId = typeof item?.insumoId === "string" ? item.insumoId : "";

      if (!insumoId || !Number.isFinite(cantidad) || cantidad <= 0) {
        return { ok: false, mensaje: "Cada insumo debe tener una cantidad mayor a cero." };
      }
      if (!Number.isFinite(costoUnitario) || costoUnitario <= 0) {
        return { ok: false, mensaje: "El costo unitario debe ser mayor a cero." };
      }

      const existente = insumosAgrupados.get(insumoId);
      if (existente) {
        existente.cantidad = existente.cantidad.add(cantidad);
        if (!existente.costoUnitario.equals(costoUnitario)) {
          return { ok: false, mensaje: "Un mismo insumo no puede tener costos unitarios distintos en la misma compra." };
        }
      } else {
        insumosAgrupados.set(insumoId, {
          cantidad: new Prisma.Decimal(cantidad),
          costoUnitario: new Prisma.Decimal(costoUnitario),
        });
      }
    }

    const itemsNormalizados = Array.from(insumosAgrupados, ([insumoId, valores]) => ({
      insumoId,
      cantidad: valores.cantidad,
      costoUnitario: valores.costoUnitario,
    }));

    const idsInsumos = itemsNormalizados.map((item) => item.insumoId);

    const resultado = await prisma.$transaction(
      async (tx) => {
        const insumos = await tx.insumo.findMany({
          where: { id: { in: idsInsumos }, estado: true },
          select: { id: true, nombre: true, stock: true },
        });

        if (insumos.length !== idsInsumos.length) {
          throw new Error("Uno o varios insumos no existen o están inactivos.");
        }

        const insumosPorId = new Map(insumos.map((insumo) => [insumo.id, insumo]));

        let subtotal = new Prisma.Decimal(0);
        const detalles = itemsNormalizados.map((item) => {
          const insumo = insumosPorId.get(item.insumoId);
          if (!insumo) {
            throw new Error("Insumo no encontrado.");
          }

          const subtotalDetalle = item.cantidad
            .mul(item.costoUnitario)
            .toDecimalPlaces(2);
          subtotal = subtotal.add(subtotalDetalle);

          return {
            insumoId: insumo.id,
            cantidad: item.cantidad,
            costoUnitario: item.costoUnitario,
            subtotal: subtotalDetalle,
            stockAnterior: insumo.stock,
            stockNuevo: insumo.stock.add(item.cantidad),
          };
        });

        subtotal = subtotal.toDecimalPlaces(2);
        const iva = aplicarIva
          ? subtotal.mul(PORCENTAJE_IVA).toDecimalPlaces(2)
          : new Prisma.Decimal(0);
        const total = subtotal.add(iva).toDecimalPlaces(2);

        const compra = await tx.compraInsumo.create({
          data: {
            proveedorId: proveedorId || null,
            proveedorOtro: proveedorId ? null : proveedorOtro,
            usuarioId: usuarioActual.id,
            ...(fechaCompra ? { fechaCompra } : {}),
            numeroFactura: "PENDIENTE",
            subtotal,
            iva,
            total,
            estado: "recibida",
            observaciones: observacionesFinal,
            detalles: {
              create: detalles.map((detalle) => ({
                insumoId: detalle.insumoId,
                cantidad: detalle.cantidad,
                costoUnitario: detalle.costoUnitario,
                subtotal: detalle.subtotal,
              })),
            },
          },
        });

        const numeroFactura = `CMP-${Date.now()}-${compra.id.slice(-6).toUpperCase()}`;
        await tx.compraInsumo.update({
          where: { id: compra.id },
          data: { numeroFactura },
        });

        for (const detalle of detalles) {
          const actualizacion = await tx.insumo.updateMany({
            where: { id: detalle.insumoId, estado: true },
            data: { stock: { increment: detalle.cantidad } },
          });

          if (actualizacion.count !== 1) {
            throw new Error("El insumo dejó de estar disponible durante el registro de la compra.");
          }

          await tx.movimientoInsumo.create({
            data: {
              insumoId: detalle.insumoId,
              usuarioId: usuarioActual.id,
              compraInsumoId: compra.id,
              tipoMovimiento: "ENTRADA_COMPRA",
              cantidad: detalle.cantidad,
              stockAnterior: detalle.stockAnterior,
              stockNuevo: detalle.stockNuevo,
              motivo: `Compra ${numeroFactura}`,
            },
          });
        }

        return { compra, numeroFactura };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );

    revalidatePath("/compras");

    return {
      ok: true,
      mensaje: "Compra registrada correctamente.",
      compraId: resultado.compra.id,
      numeroFactura: resultado.numeroFactura,
    };
  } catch (error) {
    console.error("Error al registrar compra:", error);

    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
      return {
        ok: false,
        mensaje: "Otra operación modificó los insumos al mismo tiempo. Actualiza la página y vuelve a intentarlo.",
      };
    }

    return {
      ok: false,
      mensaje: error instanceof Error ? error.message : "No fue posible registrar la compra.",
    };
  }
}

export async function crearInsumo(formData: FormData) {
  const usuarioActual = await exigirEmpleadoOAdmin();

  const nombre = String(formData.get("nombre") ?? "").trim();
  const descripcion = String(formData.get("descripcion") ?? "").trim();
  const unidadMedida = String(formData.get("unidadMedida") ?? "unidad").trim() || "unidad";
  const costoUnitario = Number(formData.get("costoUnitario"));
  const stock = Number(formData.get("stock") ?? 0);
  const stockMinimo = Number(formData.get("stockMinimo") ?? 5);

  if (!nombre) {
    throw new Error("El nombre del insumo es requerido.");
  }
  if (!Number.isFinite(costoUnitario) || costoUnitario < 0) {
    throw new Error("El costo unitario debe ser un número mayor o igual a cero.");
  }
  if (!Number.isFinite(stock) || stock < 0) {
    throw new Error("El stock inicial debe ser un número mayor o igual a cero.");
  }
  if (!Number.isInteger(stockMinimo) || stockMinimo < 0) {
    throw new Error("El stock mínimo debe ser un entero mayor o igual a cero.");
  }

  await prisma.$transaction(async (tx) => {
    const insumo = await tx.insumo.create({
      data: {
        nombre,
        descripcion: descripcion || null,
        unidadMedida,
        costoUnitario: new Prisma.Decimal(costoUnitario),
        stock: new Prisma.Decimal(stock),
        stockMinimo,
        estado: true,
      },
    });

    if (stock > 0) {
      await tx.movimientoInsumo.create({
        data: {
          insumoId: insumo.id,
          usuarioId: usuarioActual.id,
          tipoMovimiento: "ENTRADA_INICIAL",
          cantidad: new Prisma.Decimal(stock),
          stockAnterior: new Prisma.Decimal(0),
          stockNuevo: new Prisma.Decimal(stock),
          motivo: "Stock inicial del insumo",
        },
      });
    }
  });

  revalidatePath("/compras");
}
