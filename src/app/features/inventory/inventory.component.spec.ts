import { TestBed } from '@angular/core/testing';
import { InventoryComponent } from './inventory.component';

describe('InventoryComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InventoryComponent],
    }).compileComponents();
  });

  it('records an entry and updates the shared demo stock and history', () => {
    const fixture = TestBed.createComponent(InventoryComponent);
    const component = fixture.componentInstance;
    const initialStock = component.inventory().products[0].stock;
    const initialMovementCount = component.inventory().movements.length;

    component.openMovementForm('entrada');
    component.movementForm.setValue({
      productId: 'demo-product-001',
      quantity: 3,
      reference: 'Compra de prueba',
    });
    component.submitMovement();

    expect(component.inventory().products[0].stock).toBe(initialStock + 3);
    expect(component.inventory().movements.length).toBe(initialMovementCount + 1);
    expect(component.notice()).toContain('Entrada registrada');
  });

  it('rejects an exit that exceeds available stock without changing inventory', () => {
    const fixture = TestBed.createComponent(InventoryComponent);
    const component = fixture.componentInstance;
    const product = component.inventory().products.find(
      (item) => item.id === 'demo-product-003',
    );
    const movementCount = component.inventory().movements.length;

    if (!product) {
      throw new Error('Expected the seeded demo product to exist.');
    }

    component.openMovementForm('salida');
    component.movementForm.setValue({
      productId: product.id,
      quantity: 1,
      reference: 'Salida de prueba',
    });
    component.submitMovement();

    expect(component.formError()).toContain('supera las existencias');
    expect(component.inventory().products.find((item) => item.id === product.id)?.stock).toBe(0);
    expect(component.inventory().movements.length).toBe(movementCount);
  });
});
