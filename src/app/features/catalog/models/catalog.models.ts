export type {
  CategoryDraft,
  Product,
  ProductCategory,
  ProductDraft,
} from '../../../core/models/inventory.models';
import type {
  Product,
  ProductCategory,
} from '../../../core/models/inventory.models';

export interface CatalogData {
  readonly categories: readonly ProductCategory[];
  readonly products: readonly Product[];
}

export type StockFilter = 'all' | 'low' | 'out';

export interface CategoryFilterOption {
  readonly id: string | null;
  readonly name: string;
  readonly productCount: number;
}
