/*
  Warnings:

  - You are about to alter the column `stock` on the `insumos` table. The data in that column could be lost. The data in that column will be cast from `Integer` to `Decimal(10,2)`.

*/
-- AlterTable
ALTER TABLE "insumos" ALTER COLUMN "stock" SET DEFAULT 0,
ALTER COLUMN "stock" SET DATA TYPE DECIMAL(10,2);

-- CreateTable
CREATE TABLE "detalles_compra_insumo" (
    "id" TEXT NOT NULL,
    "compraInsumoId" TEXT NOT NULL,
    "insumoId" TEXT NOT NULL,
    "cantidad" DECIMAL(10,2) NOT NULL,
    "costoUnitario" DECIMAL(10,2) NOT NULL,
    "subtotal" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "detalles_compra_insumo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "movimientos_insumo" (
    "id" TEXT NOT NULL,
    "insumoId" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "compraInsumoId" TEXT,
    "tipoMovimiento" TEXT NOT NULL,
    "cantidad" DECIMAL(10,2) NOT NULL,
    "stockAnterior" DECIMAL(10,2) NOT NULL,
    "stockNuevo" DECIMAL(10,2) NOT NULL,
    "motivo" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "movimientos_insumo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "detalles_compra_insumo_insumoId_idx" ON "detalles_compra_insumo"("insumoId");

-- CreateIndex
CREATE INDEX "detalles_compra_insumo_compraInsumoId_idx" ON "detalles_compra_insumo"("compraInsumoId");

-- CreateIndex
CREATE INDEX "movimientos_insumo_insumoId_idx" ON "movimientos_insumo"("insumoId");

-- CreateIndex
CREATE INDEX "movimientos_insumo_compraInsumoId_idx" ON "movimientos_insumo"("compraInsumoId");

-- AddForeignKey
ALTER TABLE "detalles_compra_insumo" ADD CONSTRAINT "detalles_compra_insumo_compraInsumoId_fkey" FOREIGN KEY ("compraInsumoId") REFERENCES "compras_insumo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "detalles_compra_insumo" ADD CONSTRAINT "detalles_compra_insumo_insumoId_fkey" FOREIGN KEY ("insumoId") REFERENCES "insumos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimientos_insumo" ADD CONSTRAINT "movimientos_insumo_insumoId_fkey" FOREIGN KEY ("insumoId") REFERENCES "insumos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimientos_insumo" ADD CONSTRAINT "movimientos_insumo_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimientos_insumo" ADD CONSTRAINT "movimientos_insumo_compraInsumoId_fkey" FOREIGN KEY ("compraInsumoId") REFERENCES "compras_insumo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
