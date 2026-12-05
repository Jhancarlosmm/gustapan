# GUSTAPAN

Frontend de inventario para panadería, desarrollado con Angular standalone.

## Requisitos

- Node.js compatible con Angular CLI 22.
- npm.

## Desarrollo local

```bash
npm install
npm start
```

Abre `http://localhost:4200/`. La ruta inicial redirige a la pantalla de acceso.

## FASE 1: base visual y navegación

La aplicación utiliza Angular Router, formularios reactivos y Bootstrap 5 con Bootstrap Icons. La pantalla de acceso de esta fase solo valida los campos en el navegador; no se comunica con una API, no conserva las credenciales y no inicia una sesión real.

## FASE 2: dashboard demostrativo

El dashboard usa un layout adaptable y un servicio de datos de demostración con modelos TypeScript explícitos. Las cifras, alertas y movimientos son ficticios; no se guardan ni se consultan en un backend. El acceso a `/dashboard` tampoco representa una sesión autenticada.

## FASE 3: catálogo demostrativo

La ruta `/productos` muestra productos y sus categorías con búsqueda por nombre o código, filtros por categoría y stock, y paginación en el navegador. Los datos se mantienen en memoria y la interacción no usa una API.

## FASE 4: mantenimiento demostrativo del catálogo

Se pueden crear, editar y eliminar productos y categorías en memoria. Los cambios se pierden al recargar la aplicación; no hay persistencia ni API. No se permite eliminar una categoría que todavía tenga productos asignados.

## FASE 5: movimientos y alertas demostrativas

La ruta `/movimientos` permite registrar entradas y salidas, consultar el historial con búsqueda, filtros y paginación, y ver alertas de stock. Las salidas no pueden superar las existencias. Los cambios se comparten entre catálogo y dashboard en una tienda de demostración en memoria y se reinician al recargar.

## FASE 6: usuarios, roles y permisos demostrativos

La ruta `/administracion/usuarios` presenta usuarios ficticios con filtros, roles de ejemplo y una matriz descriptiva de permisos. No crea cuentas de autenticación, no guarda credenciales y los roles/permisos no controlan el acceso a otras pantallas.

## FASE 7: mantenimiento demostrativo de acceso

Permite crear, editar y eliminar usuarios, roles y permisos ficticios. Los formularios validan campos y duplicados, mantienen las relaciones entre roles y permisos, y evitan eliminar roles que todavía estén asignados. Los cambios permanecen solo en memoria; no existe autenticación ni autorización real.

Para comprobar la compilación y las pruebas:

```bash
npm run build
npm test
```

El backend, los endpoints, la autenticación y las áreas de inventario todavía no están implementados.
