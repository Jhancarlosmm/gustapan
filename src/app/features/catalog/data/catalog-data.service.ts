import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_BASE_URL } from '../../../core/http/api-base-url';
import { CatalogData } from '../models/catalog.models';
import { CategoryDraft, ProductDraft } from '../../../core/models/inventory.models';

@Injectable({ providedIn: 'root' })
export class CatalogDataService {
  private readonly http = inject(HttpClient);

  getCatalog(): Observable<CatalogData> {
    return this.http.get<CatalogData>(`${API_BASE_URL}/catalog`);
  }

  saveProduct(draft: ProductDraft): Observable<void> {
    const { id, ...product } = draft;
    const request = id
      ? this.http.put(`${API_BASE_URL}/catalog/products/${encodeURIComponent(id)}`, product)
      : this.http.post(`${API_BASE_URL}/catalog/products`, product);
    return request.pipe(map(() => undefined));
  }

  deleteProduct(id: string): Observable<void> {
    return this.http
      .delete(`${API_BASE_URL}/catalog/products/${encodeURIComponent(id)}`)
      .pipe(map(() => undefined));
  }

  saveCategory(draft: CategoryDraft): Observable<void> {
    const { id, ...category } = draft;
    const request = id
      ? this.http.put(`${API_BASE_URL}/catalog/categories/${encodeURIComponent(id)}`, category)
      : this.http.post(`${API_BASE_URL}/catalog/categories`, category);
    return request.pipe(map(() => undefined));
  }

  deleteCategory(id: string): Observable<void> {
    return this.http
      .delete(`${API_BASE_URL}/catalog/categories/${encodeURIComponent(id)}`)
      .pipe(map(() => undefined));
  }
}
