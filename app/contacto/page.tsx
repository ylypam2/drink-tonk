import FormularioSoporte from "@/components/FormularioSoporte";

export const dynamic = "force-dynamic";

export default function ContactoPage() {
  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold mb-2 text-gray-800">Contacto y Pedidos</h1>
      <p className="text-gray-600 mb-6">
        ¿Tienes dudas o quieres realizar un pedido grande? Déjanos un mensaje.
      </p>
      <FormularioSoporte />
    </div>
  );
}
