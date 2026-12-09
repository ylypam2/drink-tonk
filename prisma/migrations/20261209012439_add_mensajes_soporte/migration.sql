-- CreateTable
CREATE TABLE "mensajes_soporte" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "rolUsuario" TEXT NOT NULL,
    "mensaje" TEXT NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'PENDIENTE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mensajes_soporte_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "mensajes_soporte_createdAt_idx" ON "mensajes_soporte"("createdAt");

-- CreateIndex
CREATE INDEX "mensajes_soporte_estado_idx" ON "mensajes_soporte"("estado");

-- AddForeignKey
ALTER TABLE "mensajes_soporte" ADD CONSTRAINT "mensajes_soporte_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
