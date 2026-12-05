import { AsyncPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { catchError, of } from 'rxjs';
import { apiErrorMessage } from '../../core/http/api-error-message';
import { MetricCardComponent } from '../../shared/ui/metric-card/metric-card.component';
import { DashboardDataService } from './data/dashboard-data.service';

@Component({
  selector: 'app-dashboard',
  imports: [AsyncPipe, DatePipe, MetricCardComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent {
  private readonly dashboardDataService = inject(DashboardDataService);
  readonly loadError = signal('');

  readonly dashboardData$ = this.dashboardDataService.getDashboardData().pipe(
    catchError((error: unknown) => {
      this.loadError.set(apiErrorMessage(error, 'No se pudo cargar el dashboard.'));
      return of(null);
    }),
  );
}
