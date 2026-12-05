import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CatalogComponent } from './catalog.component';
import { CatalogData } from './models/catalog.models';

const CATALOG: CatalogData = {
  categories: [{ id: '1', name: 'Harinas' }, { id: '2', name: 'Semillas' }],
  products: [
    { id: '1', code: 'INS-001', name: 'Harina de trigo', categoryId: '1', stock: 10, minimumStock: 2, unit: 'kg' },
    { id: '2', code: 'INS-002', name: 'Harina integral', categoryId: '1', stock: 4, minimumStock: 5, unit: 'kg' },
    { id: '3', code: 'INS-003', name: 'Harina de centeno', categoryId: '2', stock: 0, minimumStock: 1, unit: 'kg' },
  ],
};

describe('CatalogComponent', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CatalogComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function createCatalog() {
    const fixture = TestBed.createComponent(CatalogComponent);
    const component = fixture.componentInstance;
    http.expectOne('/api/catalog').flush(CATALOG);
    fixture.detectChanges();
    return { fixture, component };
  }

  it('filters products by category and resets pagination', () => {
    const { component } = createCatalog();

    component.setPage(2);
    component.selectCategory('1');

    expect(component.currentPage()).toBe(1);
    expect(component.filteredProducts().length).toBe(2);
    expect(component.filteredProducts().every((product) => product.categoryId === '1')).toBe(true);
  });

  it('searches by product code and identifies stock-outs', () => {
    const { component } = createCatalog();

    component.updateSearch('INS-003');
    expect(component.filteredProducts().map((product) => product.name)).toEqual(['Harina de centeno']);

    component.updateSearch('');
    component.selectStockFilter('out');
    expect(component.filteredProducts().every((product) => product.stock === 0)).toBe(true);
  });

  it('persists products through the API and refreshes the catalog', () => {
    const { component } = createCatalog();
    component.openNewProduct();
    component.productForm.setValue({
      code: 'new-001',
      name: 'Producto de prueba',
      categoryId: '1',
      stock: 3,
      minimumStock: 1,
      unit: 'kg',
    });

    component.saveProduct();
    const createRequest = http.expectOne('/api/catalog/products');
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body.code).toBe('NEW-001');
    createRequest.flush({ id: '4' });
    http.expectOne('/api/catalog').flush({
      ...CATALOG,
      products: [...CATALOG.products, { ...CATALOG.products[0], id: '4', code: 'NEW-001' }],
    });

    expect(component.catalog().products).toHaveLength(4);
    expect(component.operationNotice()).toContain('Producto agregado');
  });

  it('shows API errors when deleting a category that is still in use', () => {
    const { component } = createCatalog();

    component.confirmCategoryDelete('1');

    const deleteRequest = http.expectOne('/api/catalog/categories/1');
    expect(deleteRequest.request.method).toBe('DELETE');
    deleteRequest.flush(
      { error: { code: 'RELATED_RECORDS_EXIST', message: 'No se puede eliminar la categoría con productos asignados.' } },
      { status: 409, statusText: 'Conflict' },
    );

    expect(component.editorError()).toContain('productos asignados');
  });
});
