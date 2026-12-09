import Image from "next/image";
import { redirect } from "next/navigation";
import { obtenerSesion } from "@/lib/auth";

export default async function Home() {
  const sesion = await obtenerSesion();

  if (!sesion) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:gap-10 sm:text-left">
        <Image
          src="/logo-drink-tonk.jpeg"
          alt="Logo de Drink Tonk"
          width={120}
          height={120}
          className="h-24 w-24 rounded-full bg-white object-contain p-1 shadow-sm sm:h-28 sm:w-28"
          priority
        />
        <h1 className="text-3xl font-bold text-gray-800 sm:text-4xl">
          Bienvenido al sistema de minimarket
        </h1>
      </div>
    </div>
  );
}
