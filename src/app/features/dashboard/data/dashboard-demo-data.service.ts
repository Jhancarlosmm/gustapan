import { Injectable, inject } from '@angular/core';
import { combineLatest, map, Observable } from 'rxjs';
import { InventoryDemoStoreService } from '../../../core/demo-data/inventory-demo-store.service';
import { DashboardData } from '../models/dashboard.models';

@Injectable({ providedIn: 'root' })
export class DashboardDemoDataService {
  private readonly inventoryStore = inject(InventoryDemoStoreService);

  getDashboardData(): Observable<DashboardData> {
    return combineLatest([
      this.inventoryStore.getProducts(),
      this.inventoryStore.getMovements(),
    ]).pipe(
      map(([products, movements]) => ({
        summary: {
          totalProducts: products.length,
          lowStockProducts: products.filter(
            (product) => product.stock <= product.minimumStock,
          ).length,
          entriesRecorded: movements.filter((movement) => movement.direction === 'entrada').length,
          exitsRecorded: movements.filter((movement) => movement.direction === 'salida').length,
        },
        recentMovements: movements.slice(0, 4).map((movement) => ({
          id: movement.id,
          productName: movement.productName,
          type: movement.direction,
          quantity: movement.quantity,
          unit: movement.unit,
          reference: movement.reference,
          occurredAt: movement.occurredAt,
        })),
        stockAlerts: products
          .filter((product) => product.stock <= product.minimumStock)
          .slice(0, 4)
          .map((product) => ({
            id: product.id,
            productName: product.name,
            quantity: product.stock,
            unit: product.unit,
            minimumQuantity: product.minimumStock,
          })),
      })),
    );
  }
}
