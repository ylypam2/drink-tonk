import { obtenerUsuarioSesion } from "@/lib/autorizacion";
import { normalizarRol } from "@/lib/roles";

/**
 * Devuelve el usuario solo si es ADMIN. Si la variable de entorno
 * SOPORTE_ADMIN_EMAIL está definida, además exige que el correo del
 * administrador coincida con ella. Devuelve null si no cumple.
 */
export async function obtenerAdminSoporte() {
  const usuario = await obtenerUsuarioSesion();

  const rol = normalizarRol(usuario.rol);
  if (!rol.valido || rol.rol !== "ADMIN") {
    return null;
  }

  const correoRestringido = process.env.SOPORTE_ADMIN_EMAIL?.trim();
  if (
    correoRestringido &&
    usuario.email.trim().toLowerCase() !== correoRestringido.toLowerCase()
  ) {
    return null;
  }

  return usuario;
}
