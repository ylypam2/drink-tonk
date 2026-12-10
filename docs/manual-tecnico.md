# Manual técnico — Drink Tonk

Documento generado a partir del código real del repositorio. Solo describe
lo que existe hoy; lo pendiente está marcado explícitamente.

## 1. Arquitectura

- **Next.js 16.2.6** (App Router, Turbopack) + **React 19** + **TypeScript**.
- **Prisma 7.8** como ORM, con **PostgreSQL en Neon** a través del driver
  adapter `@prisma/adapter-neon` (`lib/prisma.ts`).
- **Autenticación propia**: JWT HS256 con `jose` + cookie httpOnly (sin NextAuth).
- **Contraseñas**: `bcryptjs` (costo 10).
- **Reportes**: `exceljs@4.4.0` para generar `.xlsx` en servidor.
- **Tailwind CSS 4** para estilos.
- Nota: `mongoose` figura en `package.json` pero **no se usa** en el código
  (la persistencia es 100 % Prisma/Postgres).

## 2. Estructura de carpetas

```
app/                  Rutas (App Router)
  actions/            Server actions (lógica de escritura con auth)
  admin/              Módulos administrativos
    clientes/         CRUD de clientes (ADMIN + EMPLEADO)
    productos/        Gestión de productos (ADMIN + EMPLEADO)
    proveedores/      Proveedores (solo ADMIN)
    reportes/         Descarga de reportes Excel (solo ADMIN)
    soporte/          Bandeja de mensajes de soporte (solo ADMIN)
    usuarios/         Gestión de usuarios (solo ADMIN)
  api/                Route handlers REST
    auth/             login, logout, me
    productos/        GET público/privado, POST, PATCH, DELETE
    reportes/         [tipo] y completo → .xlsx
    soporte/mensajes/ GET → CSV de mensajes de soporte
    admin/usuarios/   API de usuarios
    health/           Healthcheck
  compras/            Registro de compras de insumos + historial
  contacto/           Formulario de soporte ("Soporte")
  empleado/           Redirect a "/" (legado)
  login/              Inicio de sesión
  productos/          Catálogo público
  ventas/             Registrar venta + historial (?vista=)
components/           Componentes React (cliente y servidor)
lib/                  Utilidades: prisma, jwt, auth, autorización,
                      roles, carrito (localStorage), imagen, soporte,
                      reportes, permissions
prisma/               schema.prisma + migrations/
proxy.ts              Middleware de rutas (verificación de sesión)
scripts/              Scripts de soporte (p.ej. usuarios iniciales)
```

## 3. Modelo de datos (principales)

Modelos en `prisma/schema.prisma` (nombres de tabla en español vía `@@map`):

- **Usuario**: credenciales (password = hash bcrypt), rol
  (`ADMIN`/`EMPLEADO`), estado. Relaciones: ventas, movimientos de
  inventario, compras de insumo, movimientos de insumo, mensajes de
  soporte.
- **Producto**: nombre, descripción, precioVenta, costoProduccion,
  stock (Int), stockMinimo, unidadMedida, estado, imagenUrl.
- **Cliente**: nombre, identificación única, contacto, estado,
  historialCambiosCliente.
- **Venta** → **DetalleVenta** (líneas) + **Factura** (número único,
  subtotal/iva/total) — una factura por venta.
- **MovimientoInventario**: trazabilidad de stock de productos
  (tipo, cantidad, stockAnterior/Nuevo, motivo, usuario).
- **Proveedor**: datos de contacto, estado.
- **Insumo**: nombre, unidadMedida, costoUnitario, stock
  (**Decimal(10,2)** — admite fracciones), stockMinimo, estado.
- **CompraInsumo**: proveedorId **opcional** + proveedorOtro (nombre
  libre), numeroFactura, subtotal/iva/total, estado, observaciones.
  → **DetalleCompraInsumo** (líneas: cantidad Decimal, costoUnitario,
  subtotal) → **MovimientoInsumo** (`ENTRADA_COMPRA` /
  `ENTRADA_INICIAL`) para trazabilidad de stock de insumos.
- **Produccion** / **InsumoProduccion**: fabricación (existen en
  schema; sin flujo de UI implementado).
- **MensajeSoporte**: usuarioId (Restrict), rolUsuario, mensaje,
  estado (`PENDIENTE`/`RESUELTO`), createdAt.

Borrados: las relaciones nuevas de compras/insumos usan
`onDelete: Restrict` para no perder trazabilidad. `DetalleVenta`,
`Factura`, `HistorialCambiosCliente` usan `Cascade` desde su padre.

## 4. Autenticación y autorización

- **Password**: `bcrypt.hash(pwd, 10)` al crear usuario
  (`usuarioActions.ts`, `scripts/crear-usuarios-iniciales.ts`);
  `bcrypt.compare` en `POST /api/auth/login`. Nunca se guarda ni
  devuelve el hash.
- **Sesión**: `POST /api/auth/login` emite JWT **HS256** (`jose`,
  `lib/jwt.ts`) con `sub = usuario.id`, expiración **8 h**, secreto
  `JWT_SECRET` (mínimo 32 caracteres). Se guarda en cookie
  `drink_tonk_session`: `httpOnly`, `sameSite=lax`, `secure` en
  producción, `maxAge` 8 h. Logout borra la cookie.
- **Validación en dos capas**:
  1. `proxy.ts` (middleware): verifica el JWT en cada request; sin
     token válido → redirect a `/login` (o 401 en `/api/*`).
  2. Servidor (`lib/autorizacion.ts` → `obtenerUsuarioSesion`):
     re-verifica el JWT **y consulta la BD** exigiendo usuario
     existente, `estado = true` y rol válido. Desactivar un usuario
     invalida su sesión aunque el JWT no haya expirado.
- **Roles**:
  - `ADMIN`: todo, incluido panel `/admin`, usuarios, proveedores,
    eliminar/desactivar productos, stock y stockMínimo, reportes,
    bandeja de soporte.
  - `EMPLEADO`: catálogo, gestión de productos (sin stock ni
    eliminación/estado), clientes, registrar ventas, registrar
    compras, crear insumos, enviar mensajes de soporte. **Sin**
    acceso a `/admin`, `/admin/usuarios`, `/admin/proveedores`,
    `/admin/reportes`, `/admin/soporte`.
- Helpers: `exigirAdministrador()`, `exigirEmpleadoOAdmin()`
  (`lib/autorizacion.ts`); guards de página en
  `lib/autorizacionPaginas.ts` (`verificarAdministradorParaPagina`
  exige ADMIN real; `verificarEmpleadoOAdminParaPagina` para rutas
  compartidas como `/admin/productos` y `/admin/clientes`).
- Rutas públicas: `/login`, `/productos` (GET catálogo), `/api/auth/*`,
  `/api/productos` GET. Todo lo demás requiere sesión.

## 5. Variables de entorno (solo nombres)

| Variable | Uso |
|---|---|
| `DATABASE_URL` | Cadena de conexión PostgreSQL/Neon para Prisma (`lib/prisma.ts`). |
| `DIRECT_URL` | URL usada por Prisma CLI para migraciones (`prisma.config.ts`). |
| `JWT_SECRET` | Secreto HS256 para firmar/verificar el JWT (mín. 32 chars). |
| `NODE_ENV` | Activa `secure` en la cookie y cache del cliente Prisma en producción. |

## 6. Migraciones y despliegue

Flujo usado en desarrollo:

```bash
pnpm prisma migrate dev --create-only --name <nombre>   # genera SQL sin aplicar
pnpm prisma migrate deploy                              # aplica migraciones pendientes
pnpm prisma generate                                    # regenera el cliente Prisma
pnpm build                                              # build de producción
pnpm start                                              # servir (o pnpm dev en desarrollo)
```

- Migraciones versionadas en `prisma/migrations/`.
- Antes de aplicar en producción: respaldo (Neon branch o `pg_dump`).
- Verificación: `pnpm exec tsc --noEmit` y `pnpm build`.

## 7. Reportes y API

- `GET /api/reportes/[tipo]?desde=YYYY-MM-DD&hasta=YYYY-MM-DD` —
  un `.xlsx` por reporte. `tipo` ∈ `ventas`, `detalle-ventas`,
  `productos-mas-vendidos`, `compras-insumos`, `insumos-comprados`,
  `movimientos-insumos`, `inventario`, `stock-bajo`, `clientes`.
- `GET /api/reportes/completo?desde&hasta` — un `.xlsx` con una hoja
  por reporte.
- Ambos exigen ADMIN (401/403 si no) y validan rango ≤ 366 días con
  cortes de día en America/Bogota. Máx. 50.000 filas por hoja.
- `GET /api/soporte/mensajes` — CSV UTF-8 con BOM de mensajes de
  soporte (mismo guard ADMIN), neutraliza celdas `= + - @`.
- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`.
- `/api/productos` GET (público DTO limitado / completo a personal),
  POST y PATCH `/api/productos/[id]` con lógica por rol.
- `GET /api/health` — healthcheck.
- Página `/admin/reportes` con filtro de fechas y tarjetas de
  descarga.

## 8. Pendientes / no implementado

- Cambio de contraseña por el propio usuario: **no existe**.
- Recuperación de contraseña ("olvidé mi contraseña"): **no existe**.
- Idempotencia en ventas y compras (doble clic/reintento puede
  duplicar registros): documentado, **no implementado**.
- Edición/eliminación de compras y insumos: fuera de alcance actual
  (no existen acciones; `Insumo.estado` no se modifica por UI).
- Flujo de `Produccion`/`InsumoProduccion`: existe en schema, sin UI.
- Refresco de sesión / refresh tokens: no existe (JWT de 8 h fijo).
