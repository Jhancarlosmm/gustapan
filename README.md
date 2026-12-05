# GUSTAPAN

Sistema de inventario para panadería: frontend Angular standalone y API REST Node.js con MySQL.

## Requisitos

- Node.js compatible con Angular CLI 22.
- npm.

## Desarrollo local

```bash
npm install
npm start
```

Abre `http://localhost:4200/`. La ruta inicial redirige a la pantalla de acceso.

## Acceso

El login valida las credenciales con la API. Las contraseñas se almacenan con scrypt; el servidor crea sesiones de ocho horas y entrega un token aleatorio en una cookie `HttpOnly`, `SameSite=Lax`. Los tokens de sesión se guardan en MySQL como hashes. El guard de Angular protege las rutas de inventario y los endpoints de catálogo/movimientos exigen una sesión activa.

El primer administrador se crea manualmente, sin contraseña predeterminada. Tras iniciar la API, ejecuta `npm run api:create-admin` desde una terminal interactiva; la contraseña se solicita oculta y debe tener al menos 12 caracteres. Si el correo ya pertenece a una cuenta activa, el comando pide escribir `SI` antes de restablecer su contraseña y asignarle el rol ADMIN. No la escribas en la línea de comandos ni la compartas por chat.

## Dashboard conectado

El dashboard obtiene productos y movimientos de la API. El acceso a `/dashboard` todavía no representa una sesión autenticada.

## Catálogo conectado

La ruta `/productos` consulta productos y categorías en MySQL a través de la API, y ofrece búsqueda, filtros y paginación en el navegador.

## Mantenimiento del catálogo

Se pueden crear, editar y eliminar productos y categorías. Los cambios se guardan en MySQL; la base de datos impide eliminar categorías que todavía tengan productos asignados.

## Movimientos y alertas

La ruta `/movimientos` registra entradas y salidas en MySQL, consulta el historial con búsqueda, filtros y paginación, y muestra alertas de stock. La API valida el stock y actualiza productos y movimientos dentro de una transacción.

## FASE 6: administración de usuarios, roles y permisos

La ruta `/administracion/usuarios` presenta usuarios ficticios con filtros, roles de ejemplo y una matriz descriptiva de permisos. Esta pantalla aún no administra las cuentas reales ni aplica autorización basada en roles/permisos.

## FASE 7: mantenimiento demostrativo de acceso

Permite crear, editar y eliminar usuarios, roles y permisos ficticios. Los formularios validan campos y duplicados, mantienen las relaciones entre roles y permisos, y evitan eliminar roles que todavía estén asignados. Los cambios permanecen solo en memoria; el acceso real se administra mediante el comando local de creación de administrador.

## Esquema MySQL

El esquema inicial para preparar MySQL Workbench está en `database/gustapan.sql`. Requiere MySQL 8.0.16 o superior, crea las tablas de inventario y acceso, una vista de alertas calculadas y permisos/roles de referencia. No crea usuarios de acceso ni contraseñas predeterminadas.

## API y conexión MySQL local

El backend REST está en `backend/` y se conecta a MySQL desde Node.js; Angular no se conecta directamente a la base de datos. Para iniciar la API:

1. Ejecuta el esquema `database/gustapan.sql` en MySQL Workbench.
2. En la raíz del proyecto, copia `.env.example` como `.env` y completa `DB_USER` y `DB_PASSWORD` con las credenciales locales de MySQL. En desarrollo HTTP deja `COOKIE_SECURE=false`; para HTTPS en producción establece `COOKIE_SECURE=true`. No compartas ni subas el archivo `.env`.
3. En una terminal ejecuta `npm run api:dev`. La API escucha por defecto en `http://127.0.0.1:3000`.
4. Aplica la migración de sesiones con `npm run api:migrate-auth`. Es idempotente y se puede ejecutar otra vez si la tabla ya existe.
5. Crea el usuario administrador con `npm run api:create-admin`. El comando solicita nombre, correo y contraseña de forma interactiva; no genera una cuenta ni una contraseña predeterminadas.
6. En otra terminal ejecuta `npm start`, abre `http://localhost:4200/` e inicia sesión con la cuenta creada. Angular reenvía `/api` a Node durante el desarrollo.
7. Comprueba la conexión abriendo `http://127.0.0.1:3000/api/health`; la respuesta debe indicar que el estado es `ok` y la base de datos está conectada.

El catálogo, dashboard e inventario Angular ya consumen la API. La API incluye lectura y mantenimiento de categorías/productos en `/api/catalog`, y consulta/registro transaccional de movimientos en `/api/inventory/movements`. Para compilarla ejecuta `npm run api:build`; para producción local, `npm run api:start` después de compilar. En despliegue, configura el proxy `/api` del servidor web para dirigir las solicitudes a Node.

**Importante:** la autenticación por sesión ya está implementada, pero la administración de usuarios/roles y la autorización por permisos aún son demostrativas. La API está pensada para desarrollo local; no la publiques en una red o servidor hasta configurar HTTPS, proxy de confianza, autorización por roles y controles operativos de producción.

Para comprobar la compilación y las pruebas:

```bash
npm run build
npm test
```

