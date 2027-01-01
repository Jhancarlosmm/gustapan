import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Product, StockMovement } from '../../core/models/inventory.models';
import { InventoryComponent } from './inventory.component';

const PRODUCTS: readonly Product[] = [
  { id: '1', code: 'INS-001', name: 'Harina', categoryId: '1', stock: 10, minimumStock: 2, unit: 'kg' },
  { id: '2', code: 'INS-002', name: 'Azúcar', categoryId: '1', stock: 0, minimumStock: 1, unit: 'kg' },
];
const MOVEMENTS: readonly StockMovement[] = [];

describe('InventoryComponent', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InventoryComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function createInventory() {
    const fixture = TestBed.createComponent(InventoryComponent);
    const component = fixture.componentInstance;
    http.expectOne('/api/catalog/products').flush(PRODUCTS);
    http.expectOne('/api/inventory/movements').flush(MOVEMENTS);
    fixture.detectChanges();
    return { fixture, component };
  }

  it('records an entry through the API and refreshes stock and history', () => {
    const { component } = createInventory();
    component.openMovementForm('entrada');
    component.movementForm.setValue({
      productId: '1',
      quantity: 3,
      reference: 'Compra de prueba',
    });

    component.submitMovement();
    const createRequest = http.expectOne('/api/inventory/movements');
    expect(createRequest.request.method).toBe('POST');
    createRequest.flush({
      id: '10',
      productId: '1',
      productName: 'Harina',
      productCode: 'INS-001',
      direction: 'entrada',
      quantity: 3,
      unit: 'kg',
      reference: 'Compra de prueba',
      occurredAt: '2026-01-10T12:00:00',
    });
    http.expectOne('/api/catalog/products').flush([
      { ...PRODUCTS[0], stock: 13 },
      PRODUCTS[1],
    ]);
    http.expectOne('/api/inventory/movements').flush([
      {
        id: '10',
        productId: '1',
        productName: 'Harina',
        productCode: 'INS-001',
        direction: 'entrada',
        quantity: 3,
        unit: 'kg',
        reference: 'Compra de prueba',
        occurredAt: '2026-01-10T12:00:00',
      },
    ]);

    expect(component.inventory().products[0].stock).toBe(13);
    expect(component.inventory().movements).toHaveLength(1);
    expect(component.notice()).toContain('Entrada registrada');
  });

  it('shows the server stock validation error without refreshing stale data', () => {
    const { component } = createInventory();

    component.openMovementForm('salida');
    component.movementForm.setValue({
      productId: '2',
      quantity: 1,
      reference: 'Salida de prueba',
    });
    component.submitMovement();
    http.expectOne('/api/inventory/movements').flush(
      { error: { code: 'INSUFFICIENT_STOCK', message: 'La salida supera las existencias disponibles.' } },
      { status: 409, statusText: 'Conflict' },
    );

    expect(component.formError()).toContain('supera las existencias');
    expect(component.inventory().products[1].stock).toBe(0);
  });
});
