import { AsyncPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MetricCardComponent } from '../../shared/ui/metric-card/metric-card.component';
import { DashboardDemoDataService } from './data/dashboard-demo-data.service';

@Component({
  selector: 'app-dashboard',
  imports: [AsyncPipe, DatePipe, MetricCardComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent {
  private readonly dashboardDataService = inject(DashboardDemoDataService);

  readonly dashboardData$ = this.dashboardDataService.getDashboardData();
}
