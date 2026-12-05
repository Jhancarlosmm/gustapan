import { Product, StockMovement } from '../../../core/models/inventory.models';

export interface InventoryData {
  readonly products: readonly Product[];
  readonly movements: readonly StockMovement[];
}

export type MovementDirectionFilter = 'all' | 'entrada' | 'salida';
