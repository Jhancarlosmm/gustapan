-- GUSTAPAN - esquema inicial de base de datos
-- Compatible con MySQL 8.0.16 o superior.
-- Este script crea estructura y permisos de referencia; no crea usuarios ni contrasenas.

CREATE DATABASE IF NOT EXISTS gustapan
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE gustapan;

SET NAMES utf8mb4;
SET time_zone = '+00:00';

CREATE TABLE IF NOT EXISTS roles (
  role_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code VARCHAR(50) NOT NULL,
  name VARCHAR(80) NOT NULL,
  description VARCHAR(255) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (role_id),
  UNIQUE KEY uq_roles_code (code),
  UNIQUE KEY uq_roles_name (name),
  CONSTRAINT chk_roles_is_active CHECK (is_active IN (0, 1))
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS permissions (
  permission_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code VARCHAR(100) NOT NULL,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(255) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (permission_id),
  UNIQUE KEY uq_permissions_code (code)
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id BIGINT UNSIGNED NOT NULL,
  permission_id BIGINT UNSIGNED NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (role_id, permission_id),
  CONSTRAINT fk_role_permissions_role
    FOREIGN KEY (role_id) REFERENCES roles (role_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_role_permissions_permission
    FOREIGN KEY (permission_id) REFERENCES permissions (permission_id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS users (
  user_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(254) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  status ENUM('activo', 'inactivo', 'bloqueado') NOT NULL DEFAULT 'activo',
  last_login_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_id),
  UNIQUE KEY uq_users_email (email),
  KEY ix_users_status (status)
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS user_sessions (
  session_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  session_token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  expires_at DATETIME(3) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (session_id),
  UNIQUE KEY uq_user_sessions_token_hash (session_token_hash),
  KEY ix_user_sessions_user_expiry (user_id, expires_at),
  KEY ix_user_sessions_expiry (expires_at),
  CONSTRAINT fk_user_sessions_user
    FOREIGN KEY (user_id) REFERENCES users (user_id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS user_roles (
  user_id BIGINT UNSIGNED NOT NULL,
  role_id BIGINT UNSIGNED NOT NULL,
  assigned_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_id, role_id),
  CONSTRAINT fk_user_roles_user
    FOREIGN KEY (user_id) REFERENCES users (user_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_user_roles_role
    FOREIGN KEY (role_id) REFERENCES roles (role_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS categories (
  category_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(255) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (category_id),
  UNIQUE KEY uq_categories_name (name),
  CONSTRAINT chk_categories_is_active CHECK (is_active IN (0, 1))
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS products (
  product_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  category_id BIGINT UNSIGNED NOT NULL,
  sku VARCHAR(40) NOT NULL,
  name VARCHAR(120) NOT NULL,
  unit VARCHAR(20) NOT NULL,
  current_stock DECIMAL(12, 3) NOT NULL DEFAULT 0,
  minimum_stock DECIMAL(12, 3) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (product_id),
  UNIQUE KEY uq_products_sku (sku),
  KEY ix_products_category (category_id),
  KEY ix_products_name (name),
  KEY ix_products_stock (current_stock, minimum_stock),
  CONSTRAINT chk_products_current_stock CHECK (current_stock >= 0),
  CONSTRAINT chk_products_minimum_stock CHECK (minimum_stock >= 0),
  CONSTRAINT chk_products_is_active CHECK (is_active IN (0, 1)),
  CONSTRAINT fk_products_category
    FOREIGN KEY (category_id) REFERENCES categories (category_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS inventory_movements (
  movement_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  movement_type ENUM('entrada', 'salida') NOT NULL,
  reference VARCHAR(120) NULL,
  notes VARCHAR(500) NULL,
  occurred_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  created_by BIGINT UNSIGNED NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (movement_id),
  KEY ix_inventory_movements_occurred_at (occurred_at),
  KEY ix_inventory_movements_type_date (movement_type, occurred_at),
  KEY ix_inventory_movements_created_by (created_by),
  CONSTRAINT fk_inventory_movements_user
    FOREIGN KEY (created_by) REFERENCES users (user_id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE = InnoDB;

-- current_stock es el saldo actual para consultas rápidas. La API lo actualiza
-- junto con el movimiento y sus líneas dentro de una transacción.
CREATE TABLE IF NOT EXISTS inventory_movement_items (
  movement_item_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  movement_id BIGINT UNSIGNED NOT NULL,
  product_id BIGINT UNSIGNED NOT NULL,
  quantity DECIMAL(12, 3) NOT NULL,
  unit VARCHAR(20) NOT NULL,
  stock_before DECIMAL(12, 3) NOT NULL,
  stock_after DECIMAL(12, 3) NOT NULL,
  PRIMARY KEY (movement_item_id),
  UNIQUE KEY uq_movement_item_product (movement_id, product_id),
  KEY ix_movement_items_product (product_id),
  CONSTRAINT chk_movement_items_quantity CHECK (quantity > 0),
  CONSTRAINT chk_movement_items_stock_before CHECK (stock_before >= 0),
  CONSTRAINT chk_movement_items_stock_after CHECK (stock_after >= 0),
  CONSTRAINT fk_movement_items_movement
    FOREIGN KEY (movement_id) REFERENCES inventory_movements (movement_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_movement_items_product
    FOREIGN KEY (product_id) REFERENCES products (product_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE = InnoDB;

-- Las alertas se calculan a partir del stock actual; no se duplican en otra tabla.
CREATE OR REPLACE VIEW vw_stock_alerts AS
SELECT
  p.product_id,
  p.sku,
  p.name AS product_name,
  c.category_id,
  c.name AS category_name,
  p.current_stock,
  p.minimum_stock,
  p.unit,
  CASE
    WHEN p.current_stock = 0 THEN 'sin_existencias'
    ELSE 'stock_bajo'
  END AS alert_type
FROM products AS p
INNER JOIN categories AS c ON c.category_id = p.category_id
WHERE p.is_active = 1
  AND c.is_active = 1
  AND p.current_stock <= p.minimum_stock;

-- Roles base. No se crea ningun usuario administrador ni contrasena predeterminada.
INSERT IGNORE INTO roles (code, name, description) VALUES
  ('ADMIN', 'Administración', 'Administración del sistema.'),
  ('INVENTORY', 'Inventario', 'Gestión de productos y movimientos de inventario.'),
  ('PRODUCTION', 'Producción', 'Consulta de productos y registro de salidas.'),
  ('VIEWER', 'Consulta', 'Consulta de productos y movimientos.');

INSERT IGNORE INTO permissions (code, name, description) VALUES
  ('dashboard.read', 'Consultar dashboard', 'Consultar el resumen del inventario.'),
  ('products.read', 'Consultar productos', 'Consultar productos y existencias.'),
  ('products.manage', 'Administrar productos', 'Crear, editar y desactivar productos.'),
  ('categories.read', 'Consultar categorías', 'Consultar categorías de productos.'),
  ('categories.manage', 'Administrar categorías', 'Crear, editar y desactivar categorías.'),
  ('movements.read', 'Consultar movimientos', 'Consultar el historial de movimientos.'),
  ('movements.entry.create', 'Registrar entradas', 'Registrar entradas de inventario.'),
  ('movements.exit.create', 'Registrar salidas', 'Registrar salidas de inventario.'),
  ('alerts.read', 'Consultar alertas', 'Consultar alertas de stock bajo.'),
  ('users.read', 'Consultar usuarios', 'Consultar usuarios del sistema.'),
  ('users.manage', 'Administrar usuarios', 'Crear, editar y desactivar usuarios.'),
  ('roles.read', 'Consultar roles', 'Consultar roles del sistema.'),
  ('roles.manage', 'Administrar roles', 'Crear, editar y asignar roles.'),
  ('permissions.read', 'Consultar permisos', 'Consultar permisos disponibles.'),
  ('permissions.manage', 'Administrar permisos', 'Administrar permisos y sus asignaciones.');

-- Administración recibe todos los permisos de referencia.
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.role_id, p.permission_id
FROM roles AS r
CROSS JOIN permissions AS p
WHERE r.code = 'ADMIN';

-- Inventario puede gestionar productos y registrar entradas/salidas.
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.role_id, p.permission_id
FROM roles AS r
INNER JOIN permissions AS p
  ON p.code IN (
    'dashboard.read',
    'products.read',
    'products.manage',
    'categories.read',
    'categories.manage',
    'movements.read',
    'movements.entry.create',
    'movements.exit.create',
    'alerts.read'
  )
WHERE r.code = 'INVENTORY';

-- Producción consulta productos y registra salidas.
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.role_id, p.permission_id
FROM roles AS r
INNER JOIN permissions AS p
  ON p.code IN (
    'dashboard.read',
    'products.read',
    'categories.read',
    'movements.read',
    'movements.exit.create',
    'alerts.read'
  )
WHERE r.code = 'PRODUCTION';

-- Consulta solo puede leer información.
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.role_id, p.permission_id
FROM roles AS r
INNER JOIN permissions AS p
  ON p.code IN (
    'dashboard.read',
    'products.read',
    'categories.read',
    'movements.read',
    'alerts.read'
  )
WHERE r.code = 'VIEWER';
