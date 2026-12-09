import { redirect } from "next/navigation";
import { obtenerSesion } from "@/lib/auth";
import FormularioSoporte from "@/components/FormularioSoporte";

export const dynamic = "force-dynamic";

export default async function ContactoPage() {
  const sesion = await obtenerSesion();

  if (!sesion) {
    redirect("/login");
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold mb-2 text-gray-800">Soporte</h1>
      <p className="text-gray-600 mb-6">
        ¿Tienes una falla o necesitas ayuda con el sistema? Describe el
        problema y se enviará al soporte.
      </p>
      <FormularioSoporte nombreUsuario={sesion.nombre} />
    </div>
  );
}
