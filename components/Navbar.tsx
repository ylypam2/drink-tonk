"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type UsuarioSesion = {
  id: string;
  nombre: string;
  email: string;
  rol: string;
  esAdminSoporte?: boolean;
};

const enlacesOperativos = [
  { href: "/", texto: "Inicio" },
  { href: "/productos", texto: "Productos" },
  { href: "/compras", texto: "Registrar compra" },
  { href: "/ventas", texto: "Registrar venta" },
  { href: "/admin/productos", texto: "Gestionar productos" },
  { href: "/admin/clientes", texto: "Clientes" },
  { href: "/contacto", texto: "Soporte" },
  { href: "/cuenta", texto: "Mi cuenta" },
];

const enlacesAdministrador = [
  ...enlacesOperativos,
  { href: "/admin", texto: "Panel de administrador" },
  { href: "/admin/reportes", texto: "Reportes" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    async function fetchUsuario() {
      try {
        const respuesta = await fetch("/api/auth/me");
        if (respuesta.ok) {
          const resultado = await respuesta.json();
          if (resultado.success && resultado.usuario) {
            setUsuario(resultado.usuario);
          } else {
            setUsuario(null);
          }
        } else {
          setUsuario(null);
        }
      } catch (error) {
        console.error("Error al obtener usuario:", error);
        setUsuario(null);
      } finally {
        setCargando(false);
      }
    }

    fetchUsuario();
  }, [pathname]);

  async function cerrarSesion() {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
      });
    } catch (error) {
      console.error("No fue posible cerrar la sesión:", error);
    }

    setUsuario(null);
    router.replace("/login");
  }

  const enlaces =
    usuario?.rol === "ADMIN"
      ? enlacesAdministrador
      : enlacesOperativos;

  const enlacesFinales = usuario?.esAdminSoporte
    ? [...enlaces, { href: "/admin/soporte", texto: "Bandeja de soporte" }]
    : enlaces;

  if (pathname === "/login") {
    return null;
  }

  if (cargando) {
    return (
      <header className="bg-[#2563eb] text-white shadow-md">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link
            href="/"
            className="flex items-center gap-3 text-xl font-bold tracking-wide transition hover:text-blue-100"
          >
            <img
              src="/logo-drink-tonk.jpeg"
              alt="Logo Drink Tonk"
              className="h-9 w-9 rounded-full bg-white object-contain p-1"
            />
            <span>Drink Tonk</span>
          </Link>
        </nav>
      </header>
    );
  }

  return (
    <header className="bg-[#2563eb] text-white shadow-md">
      <nav className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/"
          className="flex items-center gap-3 text-xl font-bold tracking-wide transition hover:text-blue-100"
        >
          <img
            src="/logo-drink-tonk.jpeg"
            alt="Logo Drink Tonk"
            className="h-9 w-9 rounded-full bg-white object-contain p-1"
          />

          <span>Drink Tonk</span>
        </Link>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm font-medium">
          {enlacesFinales.map((enlace) => {
            const estaActivo = pathname === enlace.href;

            return (
              <Link
                key={enlace.href}
                href={enlace.href}
                className={
                  estaActivo
                    ? "font-bold text-white underline underline-offset-4"
                    : "text-blue-100 transition hover:text-white hover:underline"
                }
              >
                {enlace.texto}
              </Link>
            );
          })}

          {usuario ? (
            <>
              <span className="hidden border-l border-blue-400 pl-4 text-xs text-blue-100 lg:inline">
                {usuario.nombre}
              </span>

              <button
                type="button"
                onClick={cerrarSesion}
                className="rounded-md border border-blue-200 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-white hover:text-blue-700"
              >
                Salir
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="rounded-md border border-blue-200 px-3 py-1.5 font-semibold text-white transition hover:bg-white hover:text-blue-700"
            >
              Iniciar sesión
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
