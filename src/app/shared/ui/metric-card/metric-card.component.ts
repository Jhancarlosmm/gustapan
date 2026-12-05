import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type MetricTone = 'amber' | 'olive' | 'blue' | 'rose';

@Component({
  selector: 'app-metric-card',
  templateUrl: './metric-card.component.html',
  styleUrl: './metric-card.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MetricCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<number>();
  readonly description = input.required<string>();
  readonly icon = input.required<string>();
  readonly tone = input<MetricTone>('amber');
}
