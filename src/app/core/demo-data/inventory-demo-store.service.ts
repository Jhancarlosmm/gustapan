import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import {
  CategoryDraft,
  Product,
  ProductCategory,
  ProductDraft,
  StockMovement,
  StockMovementDraft,
  StockMovementResult,
} from '../models/inventory.models';

const DEMO_CATEGORIES: readonly ProductCategory[] = [
  { id: 'cat-flour', name: 'Harinas y granos' },
  { id: 'cat-dairy', name: 'Lácteos' },
  { id: 'cat-sweeteners', name: 'Azúcares y endulzantes' },
  { id: 'cat-yeast', name: 'Levaduras y fermentos' },
];

const DEMO_PRODUCTS: readonly Product[] = [
  { id: 'demo-product-001', code: 'INS-001', name: 'Harina de trigo', categoryId: 'cat-flour', stock: 42, minimumStock: 15, unit: 'kg' },
  { id: 'demo-product-002', code: 'INS-002', name: 'Harina integral', categoryId: 'cat-flour', stock: 8, minimumStock: 10, unit: 'kg' },
  { id: 'demo-product-003', code: 'INS-003', name: 'Harina de centeno', categoryId: 'cat-flour', stock: 0, minimumStock: 5, unit: 'kg' },
  { id: 'demo-product-004', code: 'INS-004', name: 'Avena en hojuelas', categoryId: 'cat-flour', stock: 18, minimumStock: 6, unit: 'kg' },
  { id: 'demo-product-005', code: 'INS-005', name: 'Maicena', categoryId: 'cat-flour', stock: 12, minimumStock: 4, unit: 'kg' },
  { id: 'demo-product-006', code: 'INS-006', name: 'Leche entera', categoryId: 'cat-dairy', stock: 16, minimumStock: 8, unit: 'L' },
  { id: 'demo-product-007', code: 'INS-007', name: 'Mantequilla', categoryId: 'cat-dairy', stock: 4, minimumStock: 8, unit: 'kg' },
  { id: 'demo-product-008', code: 'INS-008', name: 'Crema de leche', categoryId: 'cat-dairy', stock: 7, minimumStock: 5, unit: 'L' },
  { id: 'demo-product-009', code: 'INS-009', name: 'Leche en polvo', categoryId: 'cat-dairy', stock: 0, minimumStock: 3, unit: 'kg' },
  { id: 'demo-product-010', code: 'INS-010', name: 'Queso crema', categoryId: 'cat-dairy', stock: 6, minimumStock: 4, unit: 'kg' },
  { id: 'demo-product-011', code: 'INS-011', name: 'Azúcar blanca', categoryId: 'cat-sweeteners', stock: 30, minimumStock: 12, unit: 'kg' },
  { id: 'demo-product-012', code: 'INS-012', name: 'Azúcar rubia', categoryId: 'cat-sweeteners', stock: 10, minimumStock: 10, unit: 'kg' },
  { id: 'demo-product-013', code: 'INS-013', name: 'Miel', categoryId: 'cat-sweeteners', stock: 5, minimumStock: 3, unit: 'kg' },
  { id: 'demo-product-014', code: 'INS-014', name: 'Glucosa', categoryId: 'cat-sweeteners', stock: 0, minimumStock: 2, unit: 'kg' },
  { id: 'demo-product-015', code: 'INS-015', name: 'Levadura fresca', categoryId: 'cat-yeast', stock: 2, minimumStock: 5, unit: 'kg' },
  { id: 'demo-product-016', code: 'INS-016', name: 'Levadura seca', categoryId: 'cat-yeast', stock: 9, minimumStock: 3, unit: 'kg' },
  { id: 'demo-product-017', code: 'INS-017', name: 'Masa madre', categoryId: 'cat-yeast', stock: 1, minimumStock: 2, unit: 'kg' },
  { id: 'demo-product-018', code: 'INS-018', name: 'Polvo de hornear', categoryId: 'cat-yeast', stock: 14, minimumStock: 5, unit: 'kg' },
];

const DEMO_MOVEMENTS: readonly StockMovement[] = [
  {
    id: 'demo-movement-001',
    productId: 'demo-product-001',
    productName: 'Harina de trigo',
    productCode: 'INS-001',
    direction: 'entrada',
    quantity: 25,
    unit: 'kg',
    reference: 'Compra demostrativa',
    occurredAt: '2026-12-04T09:20:00',
  },
  {
    id: 'demo-movement-002',
    productId: 'demo-product-015',
    productName: 'Levadura fresca',
    productCode: 'INS-015',
    direction: 'salida',
    quantity: 3,
    unit: 'kg',
    reference: 'Producción demostrativa',
    occurredAt: '2026-12-04T08:45:00',
  },
  {
    id: 'demo-movement-003',
    productId: 'demo-product-012',
    productName: 'Azúcar rubia',
    productCode: 'INS-012',
    direction: 'entrada',
    quantity: 10,
    unit: 'kg',
    reference: 'Compra demostrativa',
    occurredAt: '2026-12-03T16:10:00',
  },
  {
    id: 'demo-movement-004',
    productId: 'demo-product-007',
    productName: 'Mantequilla',
    productCode: 'INS-007',
    direction: 'salida',
    quantity: 2,
    unit: 'kg',
    reference: 'Producción demostrativa',
    occurredAt: '2026-12-03T11:30:00',
  },
];

@Injectable({ providedIn: 'root' })
export class InventoryDemoStoreService {
  private readonly categories = new BehaviorSubject<readonly ProductCategory[]>(DEMO_CATEGORIES);
  private readonly products = new BehaviorSubject<readonly Product[]>(DEMO_PRODUCTS);
  private readonly movements = new BehaviorSubject<readonly StockMovement[]>(DEMO_MOVEMENTS);
  private nextProductNumber = DEMO_PRODUCTS.length + 1;
  private nextCategoryNumber = DEMO_CATEGORIES.length + 1;
  private nextMovementNumber = DEMO_MOVEMENTS.length + 1;

  getCategories(): Observable<readonly ProductCategory[]> {
    return this.categories.asObservable();
  }

  getProducts(): Observable<readonly Product[]> {
    return this.products.asObservable();
  }

  getMovements(): Observable<readonly StockMovement[]> {
    return this.movements.asObservable();
  }

  saveProduct(draft: ProductDraft): boolean {
    const products = this.products.value;
    if (draft.id && !products.some((product) => product.id === draft.id)) {
      return false;
    }

    const product: Product = {
      ...draft,
      id: draft.id ?? `demo-product-${String(this.nextProductNumber++).padStart(3, '0')}`,
    };
    this.products.next(
      draft.id
        ? products.map((current) => (current.id === draft.id ? product : current))
        : [...products, product],
    );
    return true;
  }

  deleteProduct(id: string): boolean {
    const products = this.products.value;
    if (!products.some((product) => product.id === id)) {
      return false;
    }

    this.products.next(products.filter((product) => product.id !== id));
    return true;
  }

  saveCategory(draft: CategoryDraft): boolean {
    const categories = this.categories.value;
    if (draft.id && !categories.some((category) => category.id === draft.id)) {
      return false;
    }

    const category: ProductCategory = {
      ...draft,
      id: draft.id ?? `demo-category-${String(this.nextCategoryNumber++).padStart(3, '0')}`,
    };
    this.categories.next(
      draft.id
        ? categories.map((current) => (current.id === draft.id ? category : current))
        : [...categories, category],
    );
    return true;
  }

  deleteCategory(id: string): boolean {
    if (this.products.value.some((product) => product.categoryId === id)) {
      return false;
    }
    const categories = this.categories.value;
    if (!categories.some((category) => category.id === id)) {
      return false;
    }

    this.categories.next(categories.filter((category) => category.id !== id));
    return true;
  }

  recordMovement(draft: StockMovementDraft): StockMovementResult {
    if (!Number.isFinite(draft.quantity) || draft.quantity <= 0) {
      return { success: false, reason: 'invalid-quantity' };
    }

    const product = this.products.value.find((current) => current.id === draft.productId);
    if (!product) {
      return { success: false, reason: 'product-not-found' };
    }
    if (draft.direction === 'salida' && draft.quantity > product.stock) {
      return { success: false, reason: 'insufficient-stock' };
    }

    const nextStock =
      draft.direction === 'entrada'
        ? product.stock + draft.quantity
        : product.stock - draft.quantity;
    this.products.next(
      this.products.value.map((current) =>
        current.id === product.id ? { ...current, stock: nextStock } : current,
      ),
    );

    const movement: StockMovement = {
      ...draft,
      id: `demo-movement-${String(this.nextMovementNumber++).padStart(3, '0')}`,
      productName: product.name,
      productCode: product.code,
      unit: product.unit,
      reference: draft.reference.trim(),
      occurredAt: new Date().toISOString(),
    };
    this.movements.next([movement, ...this.movements.value]);
    return { success: true, movement };
  }
}
