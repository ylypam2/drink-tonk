# Manual de usuario — Drink Tonk

Guía de uso por módulo. Las diferencias entre roles están marcadas.
Los recuadros `[CAPTURA: ...]` indican dónde insertar capturas de
pantalla.

## Inicio de sesión

1. Abre la aplicación en el navegador.
2. Verás la pantalla de login con correo y contraseña.
   [CAPTURA: pantalla de login]
3. Ingresa tus credenciales y pulsa **Entrar al sistema**.
4. Según tu rol aterrizarás en la página de inicio con el mensaje
   "Bienvenido al sistema de minimarket" y el logo.
   [CAPTURA: inicio tras login]

- **ADMIN**: ve todos los módulos, incluido el panel de administrador.
- **EMPLEADO**: ve solo los módulos operativos (productos, ventas,
  clientes, compras, soporte). No ve usuarios, proveedores ni reportes.
- Si estabas en el catálogo y pediste acceso para vender, tras el
  login regresas directamente a `/ventas`.

Para salir: botón **Salir** en la barra superior.

## Catálogo de productos (`/productos`)

- Público: cualquier persona puede ver productos, precios e imágenes
  sin iniciar sesión.
- Desde el catálogo se puede armar un carrito (se guarda en el
  navegador). Para comprar hay que iniciar sesión como ADMIN o
  EMPLEADO.
  [CAPTURA: catálogo con carrito]

## Ventas (`/ventas`)

Disponible para ADMIN y EMPLEADO.

### Registrar venta

1. Abre **Registrar venta** en el menú.
2. Verás los productos del catálogo con buscador y las cantidades.
   [CAPTURA: formulario de venta]
3. Puedes elegir un cliente registrado o dejar **Cliente no
   registrado**. También puedes crear un cliente nuevo desde el
   mismo formulario.
4. Selecciona método de pago (efectivo, tarjeta, transferencia) y
   decide si aplicar IVA (19 %).
5. El total es **estimado**; al confirmar, el servidor recalcula los
   precios reales. Si cambiaron, te pedirá revisar el nuevo total.
6. Al registrar, el stock de cada producto se descuenta
   automáticamente y se genera una factura con número `DT-...`.
7. El formulario se limpia y la venta aparece en el historial.

### Historial de ventas

- Pestaña **Historial de ventas** dentro de `/ventas`.
- Lista de la más reciente a la más antigua, con paginación,
  búsqueda por cliente y filtro por rango de fechas.
- Ambos roles ven **todas** las ventas (no solo las propias).
- Cada fila se expande para ver productos, cantidades, precios y la
  factura asociada.
  [CAPTURA: historial de ventas]

## Compras de insumos (`/compras`)

Disponible para ADMIN y EMPLEADO.

### Registrar compra

1. Selecciona el **proveedor** de la lista.
   - Solo se listan proveedores activos existentes.
   - Al final verás la opción **"Otro (no registrado)"**.
2. Si elegiste un proveedor registrado:
   - Completa **fecha de compra** (opcional) y
     **observaciones** (opcional).
3. Si elegiste **"Otro (no registrado)"**:
   - Aparecen dos campos obligatorios: **nombre del proveedor**
     (3–100 caracteres) y **motivo** por el que no está registrado
     (10–500 caracteres).
   - El motivo se guarda como observación de la compra.
   - Puedes añadir observaciones adicionales opcionales.
4. Agrega los **insumos**: buscador por nombre, cantidad y costo
   unitario por línea. Un mismo insumo no puede repetirse con costos
   distintos.
5. Marca **"Aplicar IVA (19 %)"** solo si la compra lleva IVA; por
   defecto está desmarcado.
6. El subtotal/IVA/total mostrado es un **estimado**; el servidor
   recalcula todo al registrar.
7. Al confirmar, el stock de cada insumo **aumenta** y queda
   registrado un movimiento de tipo `ENTRADA_COMPRA` con el usuario
   que lo hizo.
   [CAPTURA: formulario de compra con insumos]
   [CAPTURA: opción "Otro (no registrado)"]

### Historial de compras

- Debajo del formulario: lista paginada con búsqueda por factura,
  proveedor u observación.
- Cada compra muestra fecha, factura, proveedor (o nombre libre con
  etiqueta "no registrado"), líneas de insumos, subtotal, IVA, total
  y quién la registró.
- **No se pueden editar ni eliminar compras** desde la aplicación.

### Agregar insumos (ADMIN y EMPLEADO)

- En el formulario de compra, botón **"+ Agregar insumo"**.
- Permite crear un insumo nuevo con nombre, unidad de medida, costo
  unitario, stock inicial y stock mínimo.
- Si el stock inicial es mayor a cero, queda trazado como
  `ENTRADA_INICIAL`.

## Gestión de productos (`/admin/productos`)

Disponible para ADMIN y EMPLEADO (ruta compartida).

- **ADMIN y EMPLEADO** pueden crear y editar: nombre, descripción,
  precio de venta, costo de producción, unidad de medida e imagen
  por URL.
- **Solo ADMIN** puede: definir stock inicial, cambiar stock
  (mediante movimientos de inventario), ajustar stock mínimo,
  eliminar productos y activarlos/desactivarlos.
- **EMPLEADO**: al crear un producto queda con stock 0 y el
  formulario avisa que las existencias las registra un
  administrador. No ve campos de stock ni stock mínimo.
  [CAPTURA: formulario de producto como empleado]
  [CAPTURA: formulario de producto como admin]

## Clientes (`/admin/clientes`)

Disponible para ADMIN y EMPLEADO.

- Lista con buscador, creación y edición en ventana modal.
- Activar/desactivar cliente.
- **Eliminar** solo si el cliente no tiene ventas ni historial;
  en caso contrario el sistema sugiere desactivarlo.
  [CAPTURA: lista de clientes]

## Inventario

- El stock de **productos** cambia con las ventas (salida) y con los
  movimientos de inventario registrados por ADMIN.
- El stock de **insumos** cambia con las compras de insumos
  (`ENTRADA_COMPRA`) y con el stock inicial de insumos
  (`ENTRADA_INICIAL`).
- No existe edición directa de existencias en la interfaz.

## Reportes en Excel (`/admin/reportes`) — solo ADMIN

1. Selecciona el rango **Desde** / **Hasta** (por defecto el mes en
   curso; máximo 366 días; zona horaria America/Bogota).
2. Pulsa **Aplicar filtro**.
3. Descarga individual con **"Descargar Excel"** en cada tarjeta, o
   todo junto con **"Descargar reporte completo"** (un archivo con
   una hoja por reporte).
   [CAPTURA: página de reportes]

Reportes disponibles:

| Reporte | Contenido |
|---|---|
| Ventas | fecha, factura, cliente, vendedor, método de pago, subtotal, IVA, total, estado |
| Detalle de ventas por producto | fecha, venta, producto, cantidad, precio, subtotal |
| Productos más vendidos | producto, unidades, ingresos (descendente) |
| Compras de insumos | fecha, factura, proveedor (o "no registrado"), observación, montos, usuario |
| Insumos comprados | insumo, cantidad total, costo promedio, total gastado |
| Movimientos de insumos | fecha, insumo, tipo, cantidad, stock anterior/nuevo, usuario, motivo |
| Inventario actual | productos e insumos con stock, stock mínimo y estado (sin fechas) |
| Stock bajo | ítems con stock ≤ stock mínimo (sin fechas) |
| Clientes | nombre, identificación, número de compras y total comprado en el rango |

## Soporte (`/contacto`)

Disponible para ADMIN y EMPLEADO (requiere sesión).

1. Escribe tu mensaje en el cuadro de texto (10 a 1000 caracteres;
   el contador aparece debajo).
   [CAPTURA: formulario de soporte]
2. Pulsa **Enviar**. El nombre mostrado es el de tu sesión y no es
   editable.
3. Verás "Mensaje enviado al soporte." si salió bien, o un mensaje
   de error.
4. Límite: máximo **3 mensajes cada 10 minutos** por usuario.

### Bandeja de soporte (`/admin/soporte`) — solo ADMIN

- Visible en el menú como **"Bandeja de soporte"** solo para ADMIN.
- Lista paginada de mensajes con fecha, usuario, rol, mensaje y
  estado (PENDIENTE / RESUELTO).
- Filtros: Todos / Pendientes / Resueltos.
- **Marcar como resuelto** cambia el estado del mensaje.
- **Descargar CSV** exporta todos los mensajes (UTF-8, compatible
  con Excel).
  [CAPTURA: bandeja de soporte]

## Panel de administrador (`/admin`) — solo ADMIN

- Panel principal con accesos a Usuarios, Proveedores, Reportes y
  las secciones compartidas.
  [CAPTURA: panel admin]

## Usuarios (`/admin/usuarios`) — solo ADMIN

- Crear usuarios con nombre, email, contraseña (mínimo 6 caracteres)
  y rol.
- Activar/desactivar usuarios.
- **EMPLEADO no puede** gestionar usuarios.

## Proveedores (`/admin/proveedores`) — solo ADMIN

- Crear proveedores (nombre e identificación obligatorios).
- Los empleados solo **eligen** entre los proveedores existentes al
  registrar compras; no pueden crearlos.

## Funciones pendientes (no existen aún)

- Cambio de contraseña por el propio usuario.
- Recuperación de contraseña ("olvidé mi contraseña").
- Edición o eliminación de compras y de insumos.
- Impresión o vista previa de factura desde la aplicación.
