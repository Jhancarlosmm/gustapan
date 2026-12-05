import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { combineLatest, map, Observable } from 'rxjs';
import { API_BASE_URL } from '../../../core/http/api-base-url';
import { Product, StockMovement, StockMovementDraft } from '../../../core/models/inventory.models';
import { InventoryData } from '../models/inventory.models';

@Injectable({ providedIn: 'root' })
export class InventoryDataService {
  private readonly http = inject(HttpClient);

  getInventory(): Observable<InventoryData> {
    return combineLatest([
      this.http.get<readonly Product[]>(`${API_BASE_URL}/catalog/products`),
      this.http.get<readonly StockMovement[]>(`${API_BASE_URL}/inventory/movements`),
    ]).pipe(map(([products, movements]) => ({ products, movements })));
  }

  registerMovement(draft: StockMovementDraft): Observable<StockMovement> {
    return this.http.post<StockMovement>(`${API_BASE_URL}/inventory/movements`, draft);
  }
}
