import Link from "next/link";
import { redirect } from "next/navigation";
import { obtenerSesion } from "@/lib/auth";

type Acceso = {
  href: string;
  titulo: string;
  descripcion: string;
};

const accesosAdmin: Acceso[] = [
  { href: "/productos", titulo: "Catálogo", descripcion: "Catálogo público de productos" },
  { href: "/admin/productos", titulo: "Gestionar productos", descripcion: "Crear y editar productos e imágenes" },
  { href: "/admin/clientes", titulo: "Clientes", descripcion: "Administrar clientes" },
  { href: "/admin/proveedores", titulo: "Proveedores", descripcion: "Administrar proveedores" },
  { href: "/admin/usuarios", titulo: "Usuarios", descripcion: "Administrar usuarios del sistema" },
  { href: "/compras", titulo: "Compras", descripcion: "Registrar compras de insumos" },
  { href: "/ventas", titulo: "Ventas", descripcion: "Registrar ventas a clientes" },
];

const accesosEmpleado: Acceso[] = [
  { href: "/productos", titulo: "Catálogo", descripcion: "Catálogo público de productos" },
  { href: "/admin/productos", titulo: "Gestionar productos", descripcion: "Crear y editar productos e imágenes" },
  { href: "/admin/clientes", titulo: "Clientes", descripcion: "Administrar clientes" },
  { href: "/compras", titulo: "Compras", descripcion: "Registrar compras de insumos" },
  { href: "/ventas", titulo: "Ventas", descripcion: "Registrar ventas a clientes" },
];

export default async function Home() {
  const sesion = await obtenerSesion();

  if (!sesion) {
    redirect("/login");
  }

  const esAdmin = sesion.rol === "ADMIN";
  const accesos = esAdmin ? accesosAdmin : accesosEmpleado;

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">
          Bienvenido, {sesion.nombre}
        </h1>
        <p className="text-gray-600">
          {esAdmin
            ? "Panel principal — administrador."
            : "Panel principal — empleado."}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {accesos.map((acceso) => (
          <Link
            key={acceso.href}
            href={acceso.href}
            className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
          >
            <h3 className="font-bold text-lg text-gray-800 mb-1">
              {acceso.titulo}
            </h3>
            <p className="text-sm text-gray-600">{acceso.descripcion}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
