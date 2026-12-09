import { verificarEmpleadoOAdminParaPagina } from "@/lib/autorizacionPaginas";

export const dynamic = "force-dynamic";

export default async function ClientesAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await verificarEmpleadoOAdminParaPagina();
  return children;
}
