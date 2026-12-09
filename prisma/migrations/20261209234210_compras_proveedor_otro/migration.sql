-- AlterTable
ALTER TABLE "compras_insumo" ADD COLUMN     "proveedorOtro" TEXT,
ALTER COLUMN "proveedorId" DROP NOT NULL;
