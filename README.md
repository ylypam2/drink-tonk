# Drink Tonk

Sistema de gestión para minimarket: catálogo público de productos,
ventas, compras de insumos, inventario, clientes, proveedores,
reportes en Excel y bandeja de soporte.

- **Stack**: Next.js 16 (App Router) · React 19 · TypeScript ·
  Prisma 7 · PostgreSQL (Neon) · Tailwind CSS 4
- **Auth**: JWT HS256 (`jose`) en cookie httpOnly + bcryptjs
- **Docs**: [manual técnico](docs/manual-tecnico.md) ·
  [manual de usuario](docs/manual-usuario.md)

## Requisitos

- Node.js 20+ (recomendado 22/24 LTS)
- pnpm (`npm i -g pnpm` o `corepack enable`)
- Una base de datos PostgreSQL (Neon recomendado)

## Instalación

```bash
git clone <url-del-repo>
cd drink-tonk
pnpm install
```

`pnpm install` ejecuta `postinstall` → `prisma generate` automáticamente.

## Configuración

```bash
cp .env.example .env.local
```

Edita `.env.local` y completa:

| Variable | Descripción |
|---|---|
| `DATABASE_URL` | Cadena de conexión PostgreSQL/Neon (runtime). |
| `DIRECT_URL` | URL para migraciones de Prisma CLI. |
| `JWT_SECRET` | Secreto HS256 para sesiones (mín. 32 caracteres). |

Nunca subas `.env.local` (ya está en `.gitignore`).

## Base de datos

Aplicar migraciones (no usa `migrate dev` en producción):

```bash
pnpm prisma migrate deploy
pnpm prisma generate   # si no corrió por postinstall
```

## Usuarios iniciales

Crea los usuarios semilla (admin y empleado de ejemplo):

```bash
pnpm crear:usuarios
```

> **Importante**: las credenciales del script son públicas en el repo.
> Cambia las contraseñas al primer ingreso (cada usuario puede hacerlo
> en **Mi cuenta**) o edita el script antes de ejecutarlo en
> producción.

## Desarrollo

```bash
pnpm dev
```

Abre http://localhost:3000

## Producción (local)

```bash
pnpm build
pnpm start
```

## Estructura rápida

- `app/` — rutas y páginas (App Router)
- `app/actions/` — server actions (ventas, compras, usuarios…)
- `app/api/` — route handlers (auth, productos, reportes, soporte)
- `components/` — componentes React
- `lib/` — prisma, jwt, autorización, reportes, soporte
- `prisma/` — schema y migraciones
- `docs/` — manuales técnico y de usuario
