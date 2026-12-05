import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, catchError, of, startWith, switchMap, tap } from 'rxjs';
import { apiErrorMessage } from '../../core/http/api-error-message';
import { CatalogDataService } from './data/catalog-data.service';
import {
  CategoryDraft,
  CategoryFilterOption,
  CatalogData,
  Product,
  ProductCategory,
  ProductDraft,
  StockFilter,
} from './models/catalog.models';

const EMPTY_CATALOG: CatalogData = {
  categories: [],
  products: [],
};

const PAGE_SIZE = 8;

@Component({
  selector: 'app-catalog',
  imports: [ReactiveFormsModule],
  templateUrl: './catalog.component.html',
  styleUrl: './catalog.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogComponent {
  private readonly catalogDataService = inject(CatalogDataService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly refreshCatalogRequest = new Subject<void>();

  readonly isLoading = signal(true);
  readonly loadError = signal('');
  readonly catalog = toSignal(
    this.refreshCatalogRequest.pipe(
      startWith(void 0),
      switchMap(() => {
        this.isLoading.set(true);
        this.loadError.set('');
        return this.catalogDataService.getCatalog().pipe(
          tap(() => this.isLoading.set(false)),
          catchError((error: unknown) => {
            this.isLoading.set(false);
            this.loadError.set(apiErrorMessage(error, 'No se pudo cargar el catálogo.'));
            return of(EMPTY_CATALOG);
          }),
        );
      }),
    ),
    { initialValue: EMPTY_CATALOG },
  );
  readonly searchTerm = signal('');
  readonly selectedCategoryId = signal<string | null>(null);
  readonly selectedStockFilter = signal<StockFilter>('all');
  readonly currentPage = signal(1);
  readonly productFormOpen = signal(false);
  readonly categoryFormOpen = signal(false);
  readonly editingProductId = signal<string | null>(null);
  readonly editingCategoryId = signal<string | null>(null);
  readonly pendingDeleteProductId = signal<string | null>(null);
  readonly pendingDeleteCategoryId = signal<string | null>(null);
  readonly editorError = signal('');
  readonly operationNotice = signal('');

  readonly productForm = this.formBuilder.nonNullable.group({
    code: ['', Validators.required],
    name: ['', Validators.required],
    categoryId: ['', Validators.required],
    stock: [0, [Validators.required, Validators.min(0)]],
    minimumStock: [0, [Validators.required, Validators.min(0)]],
    unit: ['kg', Validators.required],
  });
  readonly categoryForm = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
  });

  readonly categoryOptions = computed<readonly CategoryFilterOption[]>(() => {
    const { categories, products } = this.catalog();
    return [
      { id: null, name: 'Todas', productCount: products.length },
      ...categories.map((category) => ({
        id: category.id,
        name: category.name,
        productCount: products.filter((product) => product.categoryId === category.id).length,
      })),
    ];
  });

  readonly filteredProducts = computed<readonly Product[]>(() => {
    const query = this.searchTerm().trim().toLocaleLowerCase();
    const categoryId = this.selectedCategoryId();
    const stockFilter = this.selectedStockFilter();

    return this.catalog().products.filter((product) => {
      const matchesQuery =
        query.length === 0 ||
        product.name.toLocaleLowerCase().includes(query) ||
        product.code.toLocaleLowerCase().includes(query);
      const matchesCategory = categoryId === null || product.categoryId === categoryId;
      const matchesStock =
        stockFilter === 'all' ||
        (stockFilter === 'out' && product.stock === 0) ||
        (stockFilter === 'low' && product.stock > 0 && product.stock <= product.minimumStock);

      return matchesQuery && matchesCategory && matchesStock;
    });
  });

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredProducts().length / PAGE_SIZE)),
  );
  readonly pageNumbers = computed(() =>
    Array.from({ length: this.totalPages() }, (_, index) => index + 1),
  );
  readonly pageProducts = computed(() => {
    const start = (this.currentPage() - 1) * PAGE_SIZE;
    return this.filteredProducts().slice(start, start + PAGE_SIZE);
  });
  readonly firstVisibleItem = computed(() =>
    this.filteredProducts().length === 0 ? 0 : (this.currentPage() - 1) * PAGE_SIZE + 1,
  );
  readonly lastVisibleItem = computed(() =>
    Math.min(this.currentPage() * PAGE_SIZE, this.filteredProducts().length),
  );

  openNewProduct(): void {
    this.editingProductId.set(null);
    this.editorError.set('');
    this.productForm.reset({
      code: '',
      name: '',
      categoryId: this.catalog().categories[0]?.id ?? '',
      stock: 0,
      minimumStock: 0,
      unit: 'kg',
    });
    this.productFormOpen.set(true);
    this.categoryFormOpen.set(false);
  }

  editProduct(product: Product): void {
    this.editingProductId.set(product.id);
    this.editorError.set('');
    this.productForm.reset({
      code: product.code,
      name: product.name,
      categoryId: product.categoryId,
      stock: product.stock,
      minimumStock: product.minimumStock,
      unit: product.unit,
    });
    this.productFormOpen.set(true);
    this.categoryFormOpen.set(false);
  }

  saveProduct(): void {
    this.editorError.set('');
    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      return;
    }

    const values = this.productForm.getRawValue();
    const code = values.code.trim().toLocaleUpperCase();
    const editingId = this.editingProductId();
    const duplicateCode = this.catalog().products.some(
      (product) =>
        product.id !== editingId && product.code.toLocaleUpperCase() === code,
    );
    if (duplicateCode) {
      this.editorError.set('Ya existe un producto con ese código.');
      return;
    }

    const draft: ProductDraft = {
      id: editingId ?? undefined,
      code,
      name: values.name.trim(),
      categoryId: values.categoryId,
      stock: values.stock,
      minimumStock: values.minimumStock,
      unit: values.unit,
    };
    this.catalogDataService.saveProduct(draft).subscribe({
      next: () => {
        this.productFormOpen.set(false);
        this.currentPage.set(1);
        this.operationNotice.set(editingId ? 'Producto actualizado.' : 'Producto agregado.');
        this.refreshCatalogRequest.next();
      },
      error: (error: unknown) =>
        this.editorError.set(apiErrorMessage(error, 'No se pudo guardar el producto.')),
    });
  }

  openNewCategory(): void {
    this.editingCategoryId.set(null);
    this.editorError.set('');
    this.categoryForm.reset({ name: '' });
    this.categoryFormOpen.set(true);
    this.productFormOpen.set(false);
  }

  editCategory(category: ProductCategory): void {
    this.editingCategoryId.set(category.id);
    this.editorError.set('');
    this.categoryForm.reset({ name: category.name });
    this.categoryFormOpen.set(true);
    this.productFormOpen.set(false);
  }

  saveCategory(): void {
    this.editorError.set('');
    if (this.categoryForm.invalid) {
      this.categoryForm.markAllAsTouched();
      return;
    }

    const name = this.categoryForm.getRawValue().name.trim();
    const editingId = this.editingCategoryId();
    const duplicateName = this.catalog().categories.some(
      (category) =>
        category.id !== editingId && category.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
    );
    if (duplicateName) {
      this.editorError.set('Ya existe una categoría con ese nombre.');
      return;
    }

    const draft: CategoryDraft = { id: editingId ?? undefined, name };
    this.catalogDataService.saveCategory(draft).subscribe({
      next: () => {
        this.categoryFormOpen.set(false);
        this.operationNotice.set(editingId ? 'Categoría actualizada.' : 'Categoría agregada.');
        this.refreshCatalogRequest.next();
      },
      error: (error: unknown) =>
        this.editorError.set(apiErrorMessage(error, 'No se pudo guardar la categoría.')),
    });
  }

  cancelProductForm(): void {
    this.productFormOpen.set(false);
    this.editorError.set('');
  }

  cancelCategoryForm(): void {
    this.categoryFormOpen.set(false);
    this.editorError.set('');
  }

  requestProductDelete(productId: string): void {
    this.pendingDeleteProductId.set(productId);
  }

  cancelProductDelete(): void {
    this.pendingDeleteProductId.set(null);
  }

  confirmProductDelete(): void {
    const productId = this.pendingDeleteProductId();
    if (productId === null) {
      return;
    }

    this.catalogDataService.deleteProduct(productId).subscribe({
      next: () => {
        this.pendingDeleteProductId.set(null);
        this.currentPage.set(1);
        this.operationNotice.set('Producto eliminado.');
        this.refreshCatalogRequest.next();
      },
      error: (error: unknown) =>
        this.editorError.set(apiErrorMessage(error, 'No se pudo eliminar el producto.')),
    });
  }

  requestCategoryDelete(categoryId: string): void {
    this.pendingDeleteCategoryId.set(categoryId);
  }

  cancelCategoryDelete(): void {
    this.pendingDeleteCategoryId.set(null);
  }

  confirmCategoryDelete(categoryId: string): void {
    this.catalogDataService.deleteCategory(categoryId).subscribe({
      next: () => {
        if (this.selectedCategoryId() === categoryId) {
          this.selectCategory(null);
        }
        this.pendingDeleteCategoryId.set(null);
        this.operationNotice.set('Categoría eliminada.');
        this.editorError.set('');
        this.refreshCatalogRequest.next();
      },
      error: (error: unknown) =>
        this.editorError.set(apiErrorMessage(error, 'No se pudo eliminar la categoría.')),
    });
  }

  updateSearch(searchTerm: string): void {
    this.searchTerm.set(searchTerm);
    this.currentPage.set(1);
  }

  selectCategory(categoryId: string | null): void {
    this.selectedCategoryId.set(categoryId);
    this.currentPage.set(1);
  }

  selectStockFilter(stockFilter: StockFilter): void {
    this.selectedStockFilter.set(stockFilter);
    this.currentPage.set(1);
  }

  setPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  categoryName(categoryId: string): string {
    return this.catalog().categories.find((category) => category.id === categoryId)?.name ?? 'Sin categoría';
  }

  categoryProductCount(categoryId: string): number {
    return this.catalog().products.filter((product) => product.categoryId === categoryId).length;
  }
}
