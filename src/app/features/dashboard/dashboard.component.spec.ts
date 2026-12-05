import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Product, StockMovement } from '../../core/models/inventory.models';
import { DashboardComponent } from './dashboard.component';

describe('DashboardComponent', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('renders the inventory summary from the API', async () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    const products: readonly Product[] = [
      { id: '1', code: 'INS-001', name: 'Harina', categoryId: '1', stock: 2, minimumStock: 3, unit: 'kg' },
    ];
    const movements: readonly StockMovement[] = [
      {
        id: '5',
        productId: '1',
        productName: 'Harina',
        productCode: 'INS-001',
        direction: 'entrada',
        quantity: 5,
        unit: 'kg',
        reference: 'Compra',
        occurredAt: '2026-01-10T12:00:00',
      },
    ];
    http.expectOne('/api/catalog/products').flush(products);
    http.expectOne('/api/inventory/movements').flush(movements);
    await fixture.whenStable();
    fixture.detectChanges();

    const rendered = fixture.nativeElement as HTMLElement;
    expect(rendered.textContent).toContain('Movimientos recientes');
    expect(rendered.textContent).toContain('Compra');
    expect(rendered.textContent).not.toContain('Datos de demostración');
  });
});
