export interface DashboardSummary {
  readonly totalProducts: number;
  readonly lowStockProducts: number;
  readonly entriesRecorded: number;
  readonly exitsRecorded: number;
}

export type MovementType = 'entrada' | 'salida';

export interface InventoryMovement {
  readonly id: string;
  readonly productName: string;
  readonly type: MovementType;
  readonly quantity: number;
  readonly unit: string;
  readonly reference: string;
  readonly occurredAt: string;
}

export interface StockAlert {
  readonly id: string;
  readonly productName: string;
  readonly quantity: number;
  readonly unit: string;
  readonly minimumQuantity: number;
}

export interface DashboardData {
  readonly summary: DashboardSummary;
  readonly recentMovements: readonly InventoryMovement[];
  readonly stockAlerts: readonly StockAlert[];
}
