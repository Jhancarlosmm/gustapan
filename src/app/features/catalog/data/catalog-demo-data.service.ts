import { Injectable, inject } from '@angular/core';
import { combineLatest, map, Observable } from 'rxjs';
import { InventoryDemoStoreService } from '../../../core/demo-data/inventory-demo-store.service';
import { CatalogData } from '../models/catalog.models';
import { CategoryDraft, ProductDraft } from '../../../core/models/inventory.models';

@Injectable({ providedIn: 'root' })
export class CatalogDemoDataService {
  private readonly inventoryStore = inject(InventoryDemoStoreService);

  getCatalog(): Observable<CatalogData> {
    return combineLatest([
      this.inventoryStore.getCategories(),
      this.inventoryStore.getProducts(),
    ]).pipe(map(([categories, products]) => ({ categories, products })));
  }

  saveProduct(draft: ProductDraft): boolean {
    return this.inventoryStore.saveProduct(draft);
  }

  deleteProduct(id: string): boolean {
    return this.inventoryStore.deleteProduct(id);
  }

  saveCategory(draft: CategoryDraft): boolean {
    return this.inventoryStore.saveCategory(draft);
  }

  deleteCategory(id: string): boolean {
    return this.inventoryStore.deleteCategory(id);
  }
}
