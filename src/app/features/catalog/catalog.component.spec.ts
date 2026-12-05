import { TestBed } from '@angular/core/testing';
import { CatalogComponent } from './catalog.component';

describe('CatalogComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CatalogComponent],
    }).compileComponents();
  });

  it('filters products by category and resets pagination', () => {
    const fixture = TestBed.createComponent(CatalogComponent);
    const component = fixture.componentInstance;

    component.setPage(3);
    component.selectCategory('cat-flour');

    expect(component.currentPage()).toBe(1);
    expect(component.filteredProducts().length).toBe(5);
    expect(component.filteredProducts().every((product) => product.categoryId === 'cat-flour')).toBe(true);
  });

  it('searches by product code and identifies stock-outs', () => {
    const fixture = TestBed.createComponent(CatalogComponent);
    const component = fixture.componentInstance;

    component.updateSearch('INS-003');
    expect(component.filteredProducts().map((product) => product.name)).toEqual(['Harina de centeno']);

    component.updateSearch('');
    component.selectStockFilter('out');
    expect(component.filteredProducts().every((product) => product.stock === 0)).toBe(true);
  });

  it('creates and updates a demo product without duplicate product codes', () => {
    const fixture = TestBed.createComponent(CatalogComponent);
    const component = fixture.componentInstance;
    const productCount = component.catalog().products.length;

    component.openNewProduct();
    component.productForm.setValue({
      code: 'new-001',
      name: 'Producto de prueba',
      categoryId: 'cat-flour',
      stock: 3,
      minimumStock: 1,
      unit: 'kg',
    });
    component.saveProduct();

    const createdProduct = component.catalog().products.find((product) => product.code === 'NEW-001');
    expect(createdProduct).toBeTruthy();
    expect(component.catalog().products.length).toBe(productCount + 1);

    if (!createdProduct) {
      throw new Error('Expected the demo product to be created.');
    }

    component.editProduct(createdProduct);
    component.productForm.controls.name.setValue('Producto actualizado');
    component.saveProduct();
    expect(component.catalog().products.find((product) => product.id === createdProduct.id)?.name)
      .toBe('Producto actualizado');

    component.openNewProduct();
    component.productForm.setValue({
      code: 'NEW-001',
      name: 'Código duplicado',
      categoryId: 'cat-flour',
      stock: 1,
      minimumStock: 1,
      unit: 'kg',
    });
    component.saveProduct();
    expect(component.editorError()).toContain('Ya existe un producto');
    expect(component.catalog().products.length).toBe(productCount + 1);
  });

  it('prevents deleting categories in use and allows deleting an unused demo category', () => {
    const fixture = TestBed.createComponent(CatalogComponent);
    const component = fixture.componentInstance;

    component.requestCategoryDelete('cat-flour');
    component.confirmCategoryDelete('cat-flour');
    expect(component.catalog().categories.some((category) => category.id === 'cat-flour')).toBe(true);
    expect(component.editorError()).toContain('productos asignados');

    component.openNewCategory();
    component.categoryForm.controls.name.setValue('Temporal');
    component.saveCategory();
    const temporaryCategory = component.catalog().categories.find(
      (category) => category.name === 'Temporal',
    );
    expect(temporaryCategory).toBeTruthy();

    if (!temporaryCategory) {
      throw new Error('Expected the demo category to be created.');
    }

    component.requestCategoryDelete(temporaryCategory.id);
    component.confirmCategoryDelete(temporaryCategory.id);
    expect(component.catalog().categories.some((category) => category.id === temporaryCategory.id)).toBe(false);
  });
});
