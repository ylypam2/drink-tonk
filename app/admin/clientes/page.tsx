import { prisma } from "@/lib/prisma";
import ClientesAdmin from "@/components/ClientesAdmin";

export const dynamic = "force-dynamic";

export default async function ClientesAdminPage() {
  const clientes = await prisma.cliente.findMany({
    select: {
      id: true,
      nombre: true,
      identificacion: true,
      telefono: true,
      email: true,
      direccion: true,
      tipoCliente: true,
      estado: true,
      createdAt: true,
    },
    orderBy: { nombre: "asc" },
  });

  return <ClientesAdmin clientes={clientes} />;
}
