import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, catchError, of, startWith, switchMap, tap } from 'rxjs';
import { apiErrorMessage } from '../../core/http/api-error-message';
import { InventoryDataService } from './data/inventory-data.service';
import {
  InventoryData,
  MovementDirectionFilter,
} from './models/inventory.models';

const EMPTY_INVENTORY: InventoryData = {
  products: [],
  movements: [],
};
const PAGE_SIZE = 8;

@Component({
  selector: 'app-inventory',
  imports: [DatePipe, ReactiveFormsModule],
  templateUrl: './inventory.component.html',
  styleUrl: './inventory.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InventoryComponent {
  private readonly inventoryService = inject(InventoryDataService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly refreshInventoryRequest = new Subject<void>();

  readonly isLoading = signal(true);
  readonly loadError = signal('');
  readonly inventory = toSignal(
    this.refreshInventoryRequest.pipe(
      startWith(void 0),
      switchMap(() => {
        this.isLoading.set(true);
        this.loadError.set('');
        return this.inventoryService.getInventory().pipe(
          tap(() => this.isLoading.set(false)),
          catchError((error: unknown) => {
            this.isLoading.set(false);
            this.loadError.set(apiErrorMessage(error, 'No se pudo cargar el inventario.'));
            return of(EMPTY_INVENTORY);
          }),
        );
      }),
    ),
    { initialValue: EMPTY_INVENTORY },
  );
  readonly isMovementFormOpen = signal(false);
  readonly movementDirection = signal<'entrada' | 'salida'>('entrada');
  readonly directionFilter = signal<MovementDirectionFilter>('all');
  readonly searchTerm = signal('');
  readonly currentPage = signal(1);
  readonly formError = signal('');
  readonly notice = signal('');

  readonly movementForm = this.formBuilder.nonNullable.group({
    productId: ['', Validators.required],
    quantity: [0.1, [Validators.required, Validators.min(0.01)]],
    reference: ['', Validators.maxLength(120)],
  });

  readonly stockAlerts = computed(() =>
    this.inventory().products.filter((product) => product.stock <= product.minimumStock),
  );
  readonly filteredMovements = computed(() => {
    const query = this.searchTerm().trim().toLocaleLowerCase();
    const direction = this.directionFilter();
    return this.inventory().movements.filter((movement) => {
      const matchesQuery =
        query.length === 0 ||
        movement.productName.toLocaleLowerCase().includes(query) ||
        movement.productCode.toLocaleLowerCase().includes(query) ||
        movement.reference.toLocaleLowerCase().includes(query);
      return matchesQuery && (direction === 'all' || movement.direction === direction);
    });
  });
  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredMovements().length / PAGE_SIZE)),
  );
  readonly pageNumbers = computed(() =>
    Array.from({ length: this.totalPages() }, (_, index) => index + 1),
  );
  readonly pageMovements = computed(() => {
    const start = (this.currentPage() - 1) * PAGE_SIZE;
    return this.filteredMovements().slice(start, start + PAGE_SIZE);
  });
  readonly firstVisibleItem = computed(() =>
    this.filteredMovements().length === 0 ? 0 : (this.currentPage() - 1) * PAGE_SIZE + 1,
  );
  readonly lastVisibleItem = computed(() =>
    Math.min(this.currentPage() * PAGE_SIZE, this.filteredMovements().length),
  );

  openMovementForm(direction: 'entrada' | 'salida'): void {
    this.movementDirection.set(direction);
    this.formError.set('');
    this.movementForm.reset({
      productId: this.inventory().products[0]?.id ?? '',
      quantity: 0.1,
      reference: '',
    });
    this.isMovementFormOpen.set(true);
  }

  closeMovementForm(): void {
    this.isMovementFormOpen.set(false);
    this.formError.set('');
  }

  submitMovement(): void {
    this.formError.set('');
    if (this.movementForm.invalid) {
      this.movementForm.markAllAsTouched();
      return;
    }

    this.inventoryService.registerMovement({
      ...this.movementForm.getRawValue(),
      direction: this.movementDirection(),
    }).subscribe({
      next: (movement) => {
        this.isMovementFormOpen.set(false);
        this.currentPage.set(1);
        this.notice.set(
          `${movement.direction === 'entrada' ? 'Entrada' : 'Salida'} registrada correctamente.`,
        );
        this.refreshInventoryRequest.next();
      },
      error: (error: unknown) =>
        this.formError.set(apiErrorMessage(error, 'No se pudo registrar el movimiento.')),
    });
  }

  updateSearch(searchTerm: string): void {
    this.searchTerm.set(searchTerm);
    this.currentPage.set(1);
  }

  setDirectionFilter(direction: MovementDirectionFilter): void {
    this.directionFilter.set(direction);
    this.currentPage.set(1);
  }

  setPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }
}
