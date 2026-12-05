import { Request, Router } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { mysqlPool } from '../database/mysql-pool';
import { ApiError } from '../errors/api-error';

interface ProductStockRow extends RowDataPacket {
  product_id: number;
  sku: string;
  name: string;
  unit: string;
  current_stock: number;
}

interface MovementRow extends RowDataPacket {
  id: string;
  productId: string;
  productName: string;
  productCode: string;
  direction: 'entrada' | 'salida';
  quantity: number;
  unit: string;
  reference: string | null;
  occurredAt: string;
}

interface MovementTimestampRow extends RowDataPacket {
  occurredAt: string;
}

const movementSchema = z.object({
  productId: z.coerce.number().int().positive(),
  direction: z.enum(['entrada', 'salida']),
  quantity: z
    .number()
    .finite()
    .positive()
    .max(999999999.999)
    .refine((value) => Number(value.toFixed(3)) === value, 'Usa como máximo tres decimales.'),
  reference: z.string().trim().max(120).optional().default(''),
  notes: z.string().trim().max(500).optional().default(''),
});
type ApiRequest = Request<Record<string, string>, unknown, unknown>;

export const inventoryRouter = Router();

inventoryRouter.get('/movements', async (_request, response) => {
  const [movements] = await mysqlPool.execute<MovementRow[]>(
    `SELECT
       CAST(m.movement_id AS CHAR) AS id,
       CAST(i.product_id AS CHAR) AS productId,
       p.name AS productName,
       p.sku AS productCode,
       m.movement_type AS direction,
       i.quantity,
       i.unit,
       COALESCE(m.reference, '') AS reference,
       DATE_FORMAT(m.occurred_at, '%Y-%m-%dT%H:%i:%s') AS occurredAt
     FROM inventory_movements AS m
     INNER JOIN inventory_movement_items AS i ON i.movement_id = m.movement_id
     INNER JOIN products AS p ON p.product_id = i.product_id
     ORDER BY m.occurred_at DESC, m.movement_id DESC`,
  );
  response.json(movements);
});

inventoryRouter.post('/movements', async (request: ApiRequest, response) => {
  const movement = movementSchema.parse(request.body);
  const connection = await mysqlPool.getConnection();

  try {
    await connection.beginTransaction();
    const [products] = await connection.execute<ProductStockRow[]>(
      `SELECT product_id, sku, name, unit, current_stock
       FROM products
       WHERE product_id = ? AND is_active = 1
       FOR UPDATE`,
      [movement.productId],
    );
    const product = products[0];
    if (!product) {
      throw new ApiError(404, 'No se encontró el producto.', 'PRODUCT_NOT_FOUND');
    }

    const stockBefore = Number(product.current_stock);
    if (movement.direction === 'salida' && movement.quantity > stockBefore) {
      throw new ApiError(
        409,
        'La salida supera las existencias disponibles.',
        'INSUFFICIENT_STOCK',
      );
    }

    const stockAfter =
      movement.direction === 'entrada'
        ? stockBefore + movement.quantity
        : stockBefore - movement.quantity;
    const normalizedStockAfter = stockAfter.toFixed(3);

    await connection.execute(
      'UPDATE products SET current_stock = ? WHERE product_id = ?',
      [normalizedStockAfter, product.product_id],
    );
    const [movementResult] = await connection.execute<ResultSetHeader>(
      `INSERT INTO inventory_movements (movement_type, reference, notes)
       VALUES (?, ?, ?)`,
      [movement.direction, movement.reference || null, movement.notes || null],
    );
    await connection.execute(
      `INSERT INTO inventory_movement_items
         (movement_id, product_id, quantity, unit, stock_before, stock_after)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        movementResult.insertId,
        product.product_id,
        movement.quantity,
        product.unit,
        stockBefore,
        normalizedStockAfter,
      ],
    );
    const [[savedMovement]] = await connection.execute<MovementTimestampRow[]>(
      `SELECT DATE_FORMAT(occurred_at, '%Y-%m-%dT%H:%i:%s') AS occurredAt
       FROM inventory_movements
       WHERE movement_id = ?`,
      [movementResult.insertId],
    );
    await connection.commit();

    response.status(201).json({
      id: String(movementResult.insertId),
      productId: String(product.product_id),
      productName: product.name,
      productCode: product.sku,
      direction: movement.direction,
      quantity: movement.quantity,
      unit: product.unit,
      reference: movement.reference,
      occurredAt: savedMovement.occurredAt,
    });
  } catch (error: unknown) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
});
