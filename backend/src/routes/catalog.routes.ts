import { Request, Router } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { mysqlPool } from '../database/mysql-pool';
import { ApiError } from '../errors/api-error';

interface CategoryRow extends RowDataPacket {
  id: string;
  name: string;
  description: string | null;
}

interface ProductRow extends RowDataPacket {
  id: string;
  categoryId: string;
  code: string;
  name: string;
  stock: number;
  minimumStock: number;
  unit: string;
}

const categorySchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(255).nullable().optional(),
});

const stockValueSchema = z
  .number()
  .finite()
  .min(0)
  .max(999999999.999)
  .refine((value) => Number(value.toFixed(3)) === value, 'Usa como máximo tres decimales.');

const productSchema = z.object({
  categoryId: z.coerce.number().int().positive(),
  code: z.string().trim().min(1).max(40),
  name: z.string().trim().min(1).max(120),
  unit: z.string().trim().min(1).max(20),
  stock: stockValueSchema,
  minimumStock: stockValueSchema,
});

const idSchema = z.coerce.number().int().positive();
type ApiRequest = Request<Record<string, string>, unknown, unknown>;

export const catalogRouter = Router();

async function getProduct(productId: number): Promise<ProductRow> {
  const [rows] = await mysqlPool.execute<ProductRow[]>(
    `SELECT
       CAST(product_id AS CHAR) AS id,
       CAST(category_id AS CHAR) AS categoryId,
       sku AS code,
       name,
       current_stock AS stock,
       minimum_stock AS minimumStock,
       unit
     FROM products
     WHERE product_id = ? AND is_active = 1`,
    [productId],
  );
  const product = rows[0];
  if (!product) {
    throw new ApiError(404, 'No se encontró el producto.', 'PRODUCT_NOT_FOUND');
  }
  return product;
}

catalogRouter.get('/', async (_request, response) => {
  const [[categories], [products]] = await Promise.all([
    mysqlPool.execute<CategoryRow[]>(
      `SELECT CAST(category_id AS CHAR) AS id, name, description
       FROM categories
       WHERE is_active = 1
       ORDER BY name`,
    ),
    mysqlPool.execute<ProductRow[]>(
      `SELECT
         CAST(p.product_id AS CHAR) AS id,
         CAST(p.category_id AS CHAR) AS categoryId,
         p.sku AS code,
         p.name,
         p.current_stock AS stock,
         p.minimum_stock AS minimumStock,
         p.unit
       FROM products AS p
       INNER JOIN categories AS c ON c.category_id = p.category_id
       WHERE p.is_active = 1 AND c.is_active = 1
       ORDER BY p.name`,
    ),
  ]);
  response.json({ categories, products });
});

catalogRouter.get('/categories', async (_request, response) => {
  const [categories] = await mysqlPool.execute<CategoryRow[]>(
    `SELECT CAST(category_id AS CHAR) AS id, name, description
     FROM categories
     WHERE is_active = 1
     ORDER BY name`,
  );
  response.json(categories);
});

catalogRouter.post(
  '/categories',
  async (request: ApiRequest, response) => {
    const category = categorySchema.parse(request.body);
    const [result] = await mysqlPool.execute<ResultSetHeader>(
      'INSERT INTO categories (name, description) VALUES (?, ?)',
      [category.name, category.description ?? null],
    );
    response.status(201).json({
      id: String(result.insertId),
      name: category.name,
      description: category.description ?? null,
    });
  },
);

catalogRouter.put('/categories/:id', async (request: ApiRequest, response) => {
  const categoryId = idSchema.parse(request.params['id']);
  const category = categorySchema.parse(request.body);
  const [result] = await mysqlPool.execute<ResultSetHeader>(
    `UPDATE categories
     SET name = ?, description = ?
     WHERE category_id = ? AND is_active = 1`,
    [category.name, category.description ?? null, categoryId],
  );
  if (result.affectedRows === 0) {
    const [rows] = await mysqlPool.execute<RowDataPacket[]>(
      'SELECT category_id FROM categories WHERE category_id = ? AND is_active = 1',
      [categoryId],
    );
    if (rows.length === 0) {
      throw new ApiError(404, 'No se encontró la categoría.', 'CATEGORY_NOT_FOUND');
    }
  }
  response.status(204).end();
});

catalogRouter.delete('/categories/:id', async (request: ApiRequest, response) => {
  const categoryId = idSchema.parse(request.params['id']);
  const [result] = await mysqlPool.execute<ResultSetHeader>(
    'DELETE FROM categories WHERE category_id = ?',
    [categoryId],
  );
  if (result.affectedRows === 0) {
    throw new ApiError(404, 'No se encontró la categoría.', 'CATEGORY_NOT_FOUND');
  }
  response.status(204).end();
});

catalogRouter.get('/products', async (_request, response) => {
  const [products] = await mysqlPool.execute<ProductRow[]>(
    `SELECT
       CAST(p.product_id AS CHAR) AS id,
       CAST(p.category_id AS CHAR) AS categoryId,
       p.sku AS code,
       p.name,
       p.current_stock AS stock,
       p.minimum_stock AS minimumStock,
       p.unit
     FROM products AS p
     INNER JOIN categories AS c ON c.category_id = p.category_id
     WHERE p.is_active = 1 AND c.is_active = 1
     ORDER BY p.name`,
  );
  response.json(products);
});

catalogRouter.post('/products', async (request: ApiRequest, response) => {
  const product = productSchema.parse(request.body);
  const [result] = await mysqlPool.execute<ResultSetHeader>(
    `INSERT INTO products
       (category_id, sku, name, unit, current_stock, minimum_stock)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      product.categoryId,
      product.code,
      product.name,
      product.unit,
      product.stock,
      product.minimumStock,
    ],
  );
  response.status(201).json(await getProduct(result.insertId));
});

catalogRouter.put('/products/:id', async (request: ApiRequest, response) => {
  const productId = idSchema.parse(request.params['id']);
  const product = productSchema.parse(request.body);
  const [result] = await mysqlPool.execute<ResultSetHeader>(
    `UPDATE products
     SET category_id = ?, sku = ?, name = ?, unit = ?,
         current_stock = ?, minimum_stock = ?
     WHERE product_id = ? AND is_active = 1`,
    [
      product.categoryId,
      product.code,
      product.name,
      product.unit,
      product.stock,
      product.minimumStock,
      productId,
    ],
  );
  if (result.affectedRows === 0) {
    await getProduct(productId);
  }
  response.status(200).json(await getProduct(productId));
});

catalogRouter.delete('/products/:id', async (request: ApiRequest, response) => {
  const productId = idSchema.parse(request.params['id']);
  const [result] = await mysqlPool.execute<ResultSetHeader>(
    'UPDATE products SET is_active = 0 WHERE product_id = ? AND is_active = 1',
    [productId],
  );
  if (result.affectedRows === 0) {
    throw new ApiError(404, 'No se encontró el producto.', 'PRODUCT_NOT_FOUND');
  }
  response.status(204).end();
});
