export interface ProductCategory {
  readonly id: string;
  readonly name: string;
}

export interface Product {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly categoryId: string;
  readonly stock: number;
  readonly minimumStock: number;
  readonly unit: string;
}

export interface ProductDraft {
  readonly id?: string;
  readonly code: string;
  readonly name: string;
  readonly categoryId: string;
  readonly stock: number;
  readonly minimumStock: number;
  readonly unit: string;
}

export interface CategoryDraft {
  readonly id?: string;
  readonly name: string;
}

export interface StockMovement {
  readonly id: string;
  readonly productId: string;
  readonly productName: string;
  readonly productCode: string;
  readonly direction: 'entrada' | 'salida';
  readonly quantity: number;
  readonly unit: string;
  readonly reference: string;
  readonly occurredAt: string;
}

export interface StockMovementDraft {
  readonly productId: string;
  readonly direction: StockMovement['direction'];
  readonly quantity: number;
  readonly reference: string;
}

export type StockMovementResult =
  | { readonly success: true; readonly movement: StockMovement }
  | {
      readonly success: false;
      readonly reason: 'product-not-found' | 'insufficient-stock' | 'invalid-quantity';
    };
