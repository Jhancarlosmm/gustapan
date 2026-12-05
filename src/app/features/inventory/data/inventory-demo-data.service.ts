import { Injectable, inject } from '@angular/core';
import { combineLatest, map, Observable } from 'rxjs';
import { InventoryDemoStoreService } from '../../../core/demo-data/inventory-demo-store.service';
import { StockMovementDraft, StockMovementResult } from '../../../core/models/inventory.models';
import { InventoryData } from '../models/inventory.models';

@Injectable({ providedIn: 'root' })
export class InventoryDemoDataService {
  private readonly inventoryStore = inject(InventoryDemoStoreService);

  getInventory(): Observable<InventoryData> {
    return combineLatest([
      this.inventoryStore.getProducts(),
      this.inventoryStore.getMovements(),
    ]).pipe(map(([products, movements]) => ({ products, movements })));
  }

  registerMovement(draft: StockMovementDraft): StockMovementResult {
    return this.inventoryStore.recordMovement(draft);
  }
}
