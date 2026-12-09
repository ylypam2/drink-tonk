import { obtenerUsuarioSesion } from "@/lib/autorizacion";
import { normalizarRol } from "@/lib/roles";

/**
 * Devuelve el usuario solo si tiene sesión válida, está activo
 * y su rol es ADMIN. Devuelve null en cualquier otro caso.
 */
export async function obtenerAdminSoporte() {
  const usuario = await obtenerUsuarioSesion();

  const rol = normalizarRol(usuario.rol);
  if (!rol.valido || rol.rol !== "ADMIN") {
    return null;
  }

  return usuario;
}
