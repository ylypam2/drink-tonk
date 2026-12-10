import Link from "next/link";
import { verificarEmpleadoOAdminParaPagina } from "@/lib/autorizacionPaginas";
import CambiarPasswordForm from "@/components/CambiarPasswordForm";

export const dynamic = "force-dynamic";

export default async function CuentaPage() {
  const usuario = await verificarEmpleadoOAdminParaPagina();

  return (
    <div className="max-w-md mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Mi cuenta</h1>
        <p className="text-sm text-gray-600">
          {usuario.nombre} · {usuario.email}
        </p>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h2 className="text-xl font-bold mb-4 text-gray-700">Cambiar contraseña</h2>
        <CambiarPasswordForm />
      </div>

      <div className="mt-4">
        <Link href="/" className="text-sm text-blue-600 hover:text-blue-800">
          Volver al inicio
        </Link>
      </div>
    </div>
  );
}
