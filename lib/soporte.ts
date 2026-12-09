import { obtenerUsuarioSesion } from "@/lib/autorizacion";
import { normalizarRol } from "@/lib/roles";

/**
 * Fallo cerrado: sin SOPORTE_ADMIN_EMAIL definida y no vacía,
 * nadie coincide (ni siquiera un ADMIN).
 */
export function correoSoporteCoincide(email: string): boolean {
  const restringido = process.env.SOPORTE_ADMIN_EMAIL?.trim();
  if (!restringido) {
    return false;
  }
  return email.trim().toLowerCase() === restringido.toLowerCase();
}

/**
 * Devuelve el usuario solo si es ADMIN y su correo coincide con
 * SOPORTE_ADMIN_EMAIL (sin distinguir mayúsculas). Devuelve null
 * en cualquier otro caso.
 */
export async function obtenerAdminSoporte() {
  const usuario = await obtenerUsuarioSesion();

  const rol = normalizarRol(usuario.rol);
  if (!rol.valido || rol.rol !== "ADMIN" || !correoSoporteCoincide(usuario.email)) {
    return null;
  }

  return usuario;
}
