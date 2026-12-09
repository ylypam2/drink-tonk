import { redirect } from "next/navigation";
import { obtenerUsuarioSesion, ErrorTipo, ErrorAutorizacion } from "@/lib/autorizacion";
import { normalizarRol } from "@/lib/roles";

export async function verificarAdministradorParaPagina() {
  let usuario;
  try {
    usuario = await obtenerUsuarioSesion();
  } catch (error) {
    if (error instanceof ErrorAutorizacion) {
      if (error.tipo === ErrorTipo.SESION_INVALIDA || error.tipo === ErrorTipo.USUARIO_INACTIVO) {
        redirect("/login");
      }
      if (error.tipo === ErrorTipo.ROL_INVALIDO) {
        redirect("/login");
      }
    }
    throw error;
  }

  const rol = normalizarRol(usuario.rol);
  if (!rol.valido || rol.rol !== "ADMIN") {
    redirect("/");
  }

  return usuario;
}

export async function verificarEmpleadoOAdminParaPagina() {
  let usuario;
  try {
    usuario = await obtenerUsuarioSesion();
  } catch (error) {
    if (error instanceof ErrorAutorizacion) {
      if (error.tipo === ErrorTipo.SESION_INVALIDA || error.tipo === ErrorTipo.USUARIO_INACTIVO) {
        redirect("/login");
      }
      if (error.tipo === ErrorTipo.ROL_INVALIDO) {
        redirect("/login");
      }
    }
    throw error;
  }

  const rol = normalizarRol(usuario.rol);
  if (!rol.valido || (rol.rol !== "ADMIN" && rol.rol !== "EMPLEADO")) {
    redirect("/");
  }

  return usuario;
}
