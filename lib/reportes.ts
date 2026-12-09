import ExcelJS from "exceljs";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  exigirAdministrador,
  ErrorAutorizacion,
  ErrorTipo,
} from "@/lib/autorizacion";

export const MAX_FILAS_HOJA = 50000;
export const MAX_DIAS_REPORTE = 366;

export const TIPOS_REPORTE = [
  "ventas",
  "detalle-ventas",
  "productos-mas-vendidos",
  "compras-insumos",
  "insumos-comprados",
  "movimientos-insumos",
  "inventario",
  "stock-bajo",
  "clientes",
] as const;

export type TipoReporte = (typeof TIPOS_REPORTE)[number];

export const NOMBRES_REPORTES: Record<TipoReporte, string> = {
  ventas: "Ventas",
  "detalle-ventas": "Detalle de ventas por producto",
  "productos-mas-vendidos": "Productos más vendidos",
  "compras-insumos": "Compras de insumos",
  "insumos-comprados": "Insumos comprados",
  "movimientos-insumos": "Movimientos de insumos",
  inventario: "Inventario actual",
  "stock-bajo": "Stock bajo",
  clientes: "Clientes",
};

const SIN_FILTRO_FECHAS = new Set<TipoReporte>(["inventario", "stock-bajo"]);

export function reporteSinFiltroFechas(tipo: TipoReporte): boolean {
  return SIN_FILTRO_FECHAS.has(tipo);
}

export type RangoFechas = {
  desde: Date;
  hasta: Date; // exclusivo
};

const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}$/;

// America/Bogota es UTC-5 fijo (sin horario de verano)
const OFFSET_BOGOTA = "-05:00";

export function validarRangoFechas(
  desdeStr: string,
  hastaStr: string
): { ok: true; rango: RangoFechas } | { ok: false; error: string } {
  if (!FORMATO_FECHA.test(desdeStr) || !FORMATO_FECHA.test(hastaStr)) {
    return { ok: false, error: "Las fechas deben tener formato AAAA-MM-DD." };
  }

  const desde = new Date(`${desdeStr}T00:00:00${OFFSET_BOGOTA}`);
  const hasta = new Date(`${hastaStr}T00:00:00${OFFSET_BOGOTA}`);

  if (Number.isNaN(desde.getTime()) || Number.isNaN(hasta.getTime())) {
    return { ok: false, error: "Las fechas no son válidas." };
  }

  // Rechaza fechas imposibles como 2026-02-31 (Date las normaliza)
  if (
    desde.toISOString().slice(0, 10) !== desdeStr &&
    new Date(`${desdeStr}T12:00:00${OFFSET_BOGOTA}`).toISOString().slice(0, 10) !== desdeStr
  ) {
    return { ok: false, error: "La fecha 'desde' no es válida." };
  }
  if (
    hasta.toISOString().slice(0, 10) !== hastaStr &&
    new Date(`${hastaStr}T12:00:00${OFFSET_BOGOTA}`).toISOString().slice(0, 10) !== hastaStr
  ) {
    return { ok: false, error: "La fecha 'hasta' no es válida." };
  }

  if (desde.getTime() >= hasta.getTime()) {
    return { ok: false, error: "La fecha 'hasta' debe ser igual o posterior a 'desde'." };
  }

  const dias = (hasta.getTime() - desde.getTime()) / (1000 * 60 * 60 * 24);
  if (dias > MAX_DIAS_REPORTE) {
    return {
      ok: false,
      error: `El rango máximo por reporte es de ${MAX_DIAS_REPORTE} días.`,
    };
  }

  // 'hasta' es inclusivo: el límite exclusivo es el día siguiente 00:00 Bogotá
  const hastaExclusivo = new Date(hasta.getTime() + 24 * 60 * 60 * 1000);

  return { ok: true, rango: { desde, hasta: hastaExclusivo } };
}

export function fechasDefectoMesActual(): { desde: string; hasta: string } {
  const hoyBogota = new Date().toLocaleDateString("en-CA", {
    timeZone: "America/Bogota",
  }); // YYYY-MM-DD
  const anio = hoyBogota.slice(0, 4);
  const mes = hoyBogota.slice(5, 7);
  const ultimoDia = new Date(Date.UTC(Number(anio), Number(mes), 0)).getUTCDate();
  return {
    desde: `${anio}-${mes}-01`,
    hasta: `${anio}-${mes}-${String(ultimoDia).padStart(2, "0")}`,
  };
}

// ---------- Utilidades de celdas ----------

function neutralizarTexto(valor: string): string {
  return /^[=+\-@]/.test(valor) ? `'${valor}` : valor;
}

function texto(valor: string | null | undefined): string {
  if (valor === null || valor === undefined) return "";
  return neutralizarTexto(String(valor));
}

function numero(valor: Prisma.Decimal | number | null | undefined): number {
  if (valor === null || valor === undefined) return 0;
  return Number(valor);
}

function fecha(valor: Date | null | undefined): Date | null {
  return valor ?? null;
}

type Columna = {
  header: string;
  width: number;
  formato?: string;
};

type Hoja = {
  nombre: string;
  columnas: Columna[];
  filas: (string | number | Date | null)[][];
  truncada?: boolean;
};

async function consultar<T>(
  promesa: Promise<T[]>,
  mapear: (fila: T, indice: number) => (string | number | Date | null)[]
): Promise<{ filas: (string | number | Date | null)[][]; truncada: boolean }> {
  const resultados = await promesa;
  const truncada = resultados.length > MAX_FILAS_HOJA;
  const filas = resultados
    .slice(0, MAX_FILAS_HOJA)
    .map((fila, i) => mapear(fila, i));
  return { filas, truncada };
}

// ---------- Consultas por reporte ----------

async function hojaVentas(rango: RangoFechas): Promise<Hoja> {
  const donde = { fechaVenta: { gte: rango.desde, lt: rango.hasta } };
  const { filas, truncada } = await consultar(
    prisma.venta.findMany({
      where: donde,
      select: {
        id: true,
        fechaVenta: true,
        subtotal: true,
        iva: true,
        total: true,
        metodoPago: true,
        estado: true,
        usuario: { select: { nombre: true } },
        cliente: { select: { nombre: true } },
        factura: { select: { numeroFactura: true } },
      },
      orderBy: { fechaVenta: "desc" },
      take: MAX_FILAS_HOJA + 1,
    }),
    (v) => [
      fecha(v.fechaVenta),
      texto(v.factura?.numeroFactura ?? v.id),
      texto(v.cliente?.nombre ?? "No registrado"),
      texto(v.usuario.nombre),
      texto(v.metodoPago),
      numero(v.subtotal),
      numero(v.iva),
      numero(v.total),
      texto(v.estado),
    ]
  );

  return {
    nombre: "Ventas",
    columnas: [
      { header: "Fecha", width: 18, formato: "dd/mm/yyyy hh:mm" },
      { header: "Factura", width: 24 },
      { header: "Cliente", width: 28 },
      { header: "Vendedor", width: 24 },
      { header: "Método de pago", width: 16 },
      { header: "Subtotal", width: 14, formato: "#,##0.00" },
      { header: "IVA", width: 12, formato: "#,##0.00" },
      { header: "Total", width: 14, formato: "#,##0.00" },
      { header: "Estado", width: 14 },
    ],
    filas,
    truncada,
  };
}

async function hojaDetalleVentas(rango: RangoFechas): Promise<Hoja> {
  const { filas, truncada } = await consultar(
    prisma.detalleVenta.findMany({
      where: { venta: { fechaVenta: { gte: rango.desde, lt: rango.hasta } } },
      select: {
        cantidad: true,
        precioUnitario: true,
        subtotal: true,
        venta: {
          select: {
            id: true,
            fechaVenta: true,
            factura: { select: { numeroFactura: true } },
          },
        },
        producto: { select: { nombre: true } },
      },
      orderBy: { venta: { fechaVenta: "desc" } },
      take: MAX_FILAS_HOJA + 1,
    }),
    (d) => [
      fecha(d.venta.fechaVenta),
      texto(d.venta.factura?.numeroFactura ?? d.venta.id),
      texto(d.producto.nombre),
      d.cantidad,
      numero(d.precioUnitario),
      numero(d.subtotal),
    ]
  );

  return {
    nombre: "Detalle ventas",
    columnas: [
      { header: "Fecha", width: 18, formato: "dd/mm/yyyy hh:mm" },
      { header: "Venta", width: 24 },
      { header: "Producto", width: 30 },
      { header: "Cantidad", width: 12 },
      { header: "Precio unitario", width: 16, formato: "#,##0.00" },
      { header: "Subtotal", width: 14, formato: "#,##0.00" },
    ],
    filas,
    truncada,
  };
}

async function hojaProductosMasVendidos(rango: RangoFechas): Promise<Hoja> {
  const agrupado = await prisma.detalleVenta.groupBy({
    by: ["productoId"],
    where: { venta: { fechaVenta: { gte: rango.desde, lt: rango.hasta } } },
    _sum: { cantidad: true, subtotal: true },
    orderBy: { _sum: { cantidad: "desc" } },
    take: MAX_FILAS_HOJA,
  });

  const ids = agrupado.map((g) => g.productoId);
  const productos = await prisma.producto.findMany({
    where: { id: { in: ids } },
    select: { id: true, nombre: true },
  });
  const nombres = new Map(productos.map((p) => [p.id, p.nombre]));

  return {
    nombre: "Más vendidos",
    columnas: [
      { header: "Producto", width: 35 },
      { header: "Unidades vendidas", width: 18 },
      { header: "Ingresos", width: 18, formato: "#,##0.00" },
    ],
    filas: agrupado.map((g) => [
      texto(nombres.get(g.productoId) ?? g.productoId),
      g._sum.cantidad ?? 0,
      numero(g._sum.subtotal),
    ]),
  };
}

async function hojaComprasInsumos(rango: RangoFechas): Promise<Hoja> {
  const { filas, truncada } = await consultar(
    prisma.compraInsumo.findMany({
      where: { fechaCompra: { gte: rango.desde, lt: rango.hasta } },
      select: {
        id: true,
        fechaCompra: true,
        numeroFactura: true,
        proveedorOtro: true,
        observaciones: true,
        subtotal: true,
        iva: true,
        total: true,
        usuario: { select: { nombre: true } },
        proveedor: { select: { nombre: true } },
      },
      orderBy: { fechaCompra: "desc" },
      take: MAX_FILAS_HOJA + 1,
    }),
    (c) => [
      fecha(c.fechaCompra),
      texto(c.numeroFactura),
      texto(
        c.proveedor?.nombre ??
          (c.proveedorOtro ? `${c.proveedorOtro} (no registrado)` : "—")
      ),
      texto(c.observaciones),
      numero(c.subtotal),
      numero(c.iva),
      numero(c.total),
      texto(c.usuario.nombre),
    ]
  );

  return {
    nombre: "Compras insumos",
    columnas: [
      { header: "Fecha", width: 18, formato: "dd/mm/yyyy hh:mm" },
      { header: "Factura", width: 24 },
      { header: "Proveedor", width: 30 },
      { header: "Observación", width: 35 },
      { header: "Subtotal", width: 14, formato: "#,##0.00" },
      { header: "IVA", width: 12, formato: "#,##0.00" },
      { header: "Total", width: 14, formato: "#,##0.00" },
      { header: "Usuario", width: 22 },
    ],
    filas,
    truncada,
  };
}

async function hojaInsumosComprados(rango: RangoFechas): Promise<Hoja> {
  const agrupado = await prisma.detalleCompraInsumo.groupBy({
    by: ["insumoId"],
    where: {
      compraInsumo: { fechaCompra: { gte: rango.desde, lt: rango.hasta } },
    },
    _sum: { cantidad: true, subtotal: true },
    orderBy: { _sum: { subtotal: "desc" } },
    take: MAX_FILAS_HOJA,
  });

  const ids = agrupado.map((g) => g.insumoId);
  const insumos = await prisma.insumo.findMany({
    where: { id: { in: ids } },
    select: { id: true, nombre: true },
  });
  const nombres = new Map(insumos.map((i) => [i.id, i.nombre]));

  return {
    nombre: "Insumos comprados",
    columnas: [
      { header: "Insumo", width: 35 },
      { header: "Cantidad total", width: 18, formato: "#,##0.00" },
      { header: "Costo promedio", width: 18, formato: "#,##0.00" },
      { header: "Total gastado", width: 18, formato: "#,##0.00" },
    ],
    filas: agrupado.map((g) => {
      const cantidad = numero(g._sum.cantidad);
      const total = numero(g._sum.subtotal);
      const promedio = cantidad > 0 ? total / cantidad : 0;
      return [
        texto(nombres.get(g.insumoId) ?? g.insumoId),
        cantidad,
        promedio,
        total,
      ];
    }),
  };
}

async function hojaMovimientosInsumos(rango: RangoFechas): Promise<Hoja> {
  const { filas, truncada } = await consultar(
    prisma.movimientoInsumo.findMany({
      where: { createdAt: { gte: rango.desde, lt: rango.hasta } },
      select: {
        createdAt: true,
        tipoMovimiento: true,
        cantidad: true,
        stockAnterior: true,
        stockNuevo: true,
        motivo: true,
        insumo: { select: { nombre: true } },
        usuario: { select: { nombre: true } },
      },
      orderBy: { createdAt: "desc" },
      take: MAX_FILAS_HOJA + 1,
    }),
    (m) => [
      fecha(m.createdAt),
      texto(m.insumo.nombre),
      texto(m.tipoMovimiento),
      numero(m.cantidad),
      numero(m.stockAnterior),
      numero(m.stockNuevo),
      texto(m.usuario.nombre),
      texto(m.motivo),
    ]
  );

  return {
    nombre: "Movimientos insumos",
    columnas: [
      { header: "Fecha", width: 18, formato: "dd/mm/yyyy hh:mm" },
      { header: "Insumo", width: 30 },
      { header: "Tipo", width: 18 },
      { header: "Cantidad", width: 12, formato: "#,##0.00" },
      { header: "Stock anterior", width: 16, formato: "#,##0.00" },
      { header: "Stock nuevo", width: 14, formato: "#,##0.00" },
      { header: "Usuario", width: 22 },
      { header: "Motivo", width: 30 },
    ],
    filas,
    truncada,
  };
}

async function hojaInventario(): Promise<Hoja> {
  const [productos, insumos] = await Promise.all([
    prisma.producto.findMany({
      select: {
        nombre: true,
        unidadMedida: true,
        stock: true,
        stockMinimo: true,
        estado: true,
      },
      orderBy: { nombre: "asc" },
      take: MAX_FILAS_HOJA,
    }),
    prisma.insumo.findMany({
      select: {
        nombre: true,
        unidadMedida: true,
        stock: true,
        stockMinimo: true,
        estado: true,
      },
      orderBy: { nombre: "asc" },
      take: MAX_FILAS_HOJA,
    }),
  ]);

  const filas: (string | number | Date | null)[][] = [
    ...productos.map((p) => [
      "Producto",
      texto(p.nombre),
      texto(p.unidadMedida),
      p.stock,
      p.stockMinimo,
      p.estado ? "Activo" : "Inactivo",
    ]),
    ...insumos.map((i) => [
      "Insumo",
      texto(i.nombre),
      texto(i.unidadMedida),
      numero(i.stock),
      i.stockMinimo,
      i.estado ? "Activo" : "Inactivo",
    ]),
  ];

  return {
    nombre: "Inventario",
    columnas: [
      { header: "Tipo", width: 12 },
      { header: "Nombre", width: 35 },
      { header: "Unidad", width: 12 },
      { header: "Stock", width: 12, formato: "#,##0.00" },
      { header: "Stock mínimo", width: 14 },
      { header: "Estado", width: 12 },
    ],
    filas,
  };
}

async function hojaStockBajo(): Promise<Hoja> {
  // stockMinimo es Int y stock puede ser Decimal; se filtra en memoria
  const [todosProductos, todosInsumos] = await Promise.all([
    prisma.producto.findMany({
      select: {
        nombre: true,
        unidadMedida: true,
        stock: true,
        stockMinimo: true,
        estado: true,
      },
      orderBy: { stock: "asc" },
      take: MAX_FILAS_HOJA,
    }),
    prisma.insumo.findMany({
      select: {
        nombre: true,
        unidadMedida: true,
        stock: true,
        stockMinimo: true,
        estado: true,
      },
      orderBy: { stock: "asc" },
      take: MAX_FILAS_HOJA,
    }),
  ]);

  const productos = todosProductos.filter((p) => p.stock <= p.stockMinimo);
  const insumos = todosInsumos.filter((i) => Number(i.stock) <= i.stockMinimo);

  const filas: (string | number | Date | null)[][] = [
    ...productos.map((p) => [
      "Producto",
      texto(p.nombre),
      texto(p.unidadMedida),
      p.stock,
      p.stockMinimo,
      p.estado ? "Activo" : "Inactivo",
    ]),
    ...insumos.map((i) => [
      "Insumo",
      texto(i.nombre),
      texto(i.unidadMedida),
      numero(i.stock),
      i.stockMinimo,
      i.estado ? "Activo" : "Inactivo",
    ]),
  ];

  return {
    nombre: "Stock bajo",
    columnas: [
      { header: "Tipo", width: 12 },
      { header: "Nombre", width: 35 },
      { header: "Unidad", width: 12 },
      { header: "Stock", width: 12, formato: "#,##0.00" },
      { header: "Stock mínimo", width: 14 },
      { header: "Estado", width: 12 },
    ],
    filas,
  };
}

async function hojaClientes(rango: RangoFechas): Promise<Hoja> {
  const agrupado = await prisma.venta.groupBy({
    by: ["clienteId"],
    where: {
      fechaVenta: { gte: rango.desde, lt: rango.hasta },
      clienteId: { not: null },
    },
    _count: { _all: true },
    _sum: { total: true },
    orderBy: { _sum: { total: "desc" } },
    take: MAX_FILAS_HOJA,
  });

  const ids = agrupado
    .map((g) => g.clienteId)
    .filter((id): id is string => id !== null);
  const clientes = await prisma.cliente.findMany({
    where: { id: { in: ids } },
    select: { id: true, nombre: true, identificacion: true },
  });
  const porId = new Map(clientes.map((c) => [c.id, c]));

  return {
    nombre: "Clientes",
    columnas: [
      { header: "Cliente", width: 35 },
      { header: "Identificación", width: 20 },
      { header: "Compras", width: 12 },
      { header: "Total comprado", width: 18, formato: "#,##0.00" },
    ],
    filas: agrupado.map((g) => {
      const cliente = g.clienteId ? porId.get(g.clienteId) : undefined;
      return [
        texto(cliente?.nombre ?? g.clienteId ?? "—"),
        texto(cliente?.identificacion ?? ""),
        g._count._all,
        numero(g._sum.total),
      ];
    }),
  };
}

export async function obtenerHojasReporte(
  tipo: TipoReporte,
  rango: RangoFechas
): Promise<Hoja[]> {
  switch (tipo) {
    case "ventas":
      return [await hojaVentas(rango)];
    case "detalle-ventas":
      return [await hojaDetalleVentas(rango)];
    case "productos-mas-vendidos":
      return [await hojaProductosMasVendidos(rango)];
    case "compras-insumos":
      return [await hojaComprasInsumos(rango)];
    case "insumos-comprados":
      return [await hojaInsumosComprados(rango)];
    case "movimientos-insumos":
      return [await hojaMovimientosInsumos(rango)];
    case "inventario":
      return [await hojaInventario()];
    case "stock-bajo":
      return [await hojaStockBajo()];
    case "clientes":
      return [await hojaClientes(rango)];
  }
}

// ---------- Generación del libro ----------

function agregarHojaAWorkbook(
  wb: ExcelJS.Workbook,
  hoja: Hoja,
  nombreHoja: string
): void {
  const ws = wb.addWorksheet(nombreHoja.slice(0, 31));

  ws.columns = hoja.columnas.map((col) => ({
    header: col.header,
    key: col.header,
    width: col.width,
  }));

  const encabezado = ws.getRow(1);
  encabezado.font = { bold: true };
  encabezado.commit?.();

  hoja.filas.forEach((fila) => {
    const filaWs = ws.addRow(fila);
    filaWs.commit?.();
  });

  hoja.columnas.forEach((col, i) => {
    if (col.formato) {
      ws.getColumn(i + 1).numFmt = col.formato;
    }
  });

  if (hoja.truncada) {
    const filaNota = ws.addRow([
      `Nota: la hoja se truncó en ${MAX_FILAS_HOJA} filas. Filtra un rango más corto para ver el resto.`,
    ]);
    filaNota.font = { italic: true, color: { argb: "FFB45309" } };
  }

  ws.views = [{ state: "frozen", ySplit: 1 }];
  ws.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: hoja.columnas.length },
  };
}

export async function generarWorkbook(
  hojas: Hoja[]
): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Drink Tonk";

  for (const hoja of hojas) {
    agregarHojaAWorkbook(wb, hoja, hoja.nombre);
  }

  const buffer = await wb.xlsx.writeBuffer();
  return Buffer.from(buffer as ArrayBuffer);
}

export async function generarReporteUnico(
  tipo: TipoReporte,
  rango: RangoFechas
): Promise<Buffer> {
  const hojas = await obtenerHojasReporte(tipo, rango);
  return generarWorkbook(hojas);
}

export async function generarReporteCompleto(
  rango: RangoFechas
): Promise<Buffer> {
  const hojas: Hoja[] = [];
  for (const tipo of TIPOS_REPORTE) {
    hojas.push(...(await obtenerHojasReporte(tipo, rango)));
  }
  return generarWorkbook(hojas);
}

/**
 * Devuelve null si el usuario es ADMIN válido; si no, el código HTTP
 * de error correspondiente (401 sin sesión / usuario inactivo, 403
 * rol insuficiente, 500 error interno).
 */
export async function estadoAccesoAdminReporte(): Promise<number | null> {
  try {
    await exigirAdministrador();
    return null;
  } catch (error) {
    if (error instanceof ErrorAutorizacion) {
      if (
        error.tipo === ErrorTipo.SESION_INVALIDA ||
        error.tipo === ErrorTipo.USUARIO_INACTIVO ||
        error.tipo === ErrorTipo.ROL_INVALIDO
      ) {
        return 401;
      }
      if (error.tipo === ErrorTipo.PERMISO_DENEGADO) {
        return 403;
      }
    }
    return 500;
  }
}
