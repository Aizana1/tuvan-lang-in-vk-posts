import {
  Component,
  Input,
  OnChanges,
  OnDestroy,
  AfterViewInit,
  ViewChild,
  ElementRef,
} from '@angular/core';
import { Chart } from 'chart.js';
import { Subject, takeUntil } from 'rxjs';
import { DataRow } from '../../services/csv-data.service';
import { StatisticsService } from '../../services/statistics.service';
import { TranslationService } from '../../services/translation.service';

const SOURCE_COLORS: Record<string, string> = {
  community: 'rgba(255, 99, 132, 0.8)',
  government: 'rgba(54, 162, 235, 0.8)',
  official: 'rgba(75, 192, 192, 0.8)',
};

@Component({
  selector: 'app-chart-stacked',
  templateUrl: './chart-stacked.component.html',
  styleUrls: ['./chart-stacked.component.css'],
})
export class ChartStackedComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() data: DataRow[] = [];
  @ViewChild('canvas') canvasRef!: ElementRef<HTMLCanvasElement>;

  private chart?: Chart;
  private destroy$ = new Subject<void>();
  private viewReady = false;

  constructor(
    private statistics: StatisticsService,
    public translationService: TranslationService
  ) {}

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.translationService
      .getCurrentLanguage$()
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.update());
  }

  ngOnChanges(): void {
    if (this.viewReady) this.update();
  }

  private update(): void {
    if (!this.canvasRef) return;
    if (this.chart) {
      this.chart.destroy();
      this.chart = undefined;
    }
    if (!this.data.length) return;

    const years = [...new Set(this.data.map((r) => r.year))].sort();
    const sources = [...new Set(this.data.map((r) => r.source))] as Array<
      'community' | 'government' | 'official'
    >;

    const grouped = this.data.reduce(
      (acc, row) => {
        const key = `${row.year}-${row.source}`;
        acc[key] = (acc[key] || 0) + row.total;
        return acc;
      },
      {} as Record<string, number>
    );

    const datasets = sources.map((source) => ({
      label: this.translationService.translateSource(source),
      data: years.map((year) => grouped[`${year}-${source}`] || 0),
      backgroundColor: SOURCE_COLORS[source],
    }));

    this.chart = new Chart(this.canvasRef.nativeElement, {
      type: 'bar',
      data: {
        labels: years.map(String),
        datasets,
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: {
            display: true,
            text: this.translationService.translate('chartStackedTitle'),
            font: { size: 16 },
          },
          legend: { position: 'top' },
        },
        scales: {
          x: { stacked: true },
          y: {
            stacked: true,
            beginAtZero: true,
            title: {
              display: true,
              text: this.translationService.translate('axisCount'),
            },
          },
        },
      },
    });
  }

  downloadPng(): void {
    if (this.canvasRef) {
      this.statistics.downloadPng(
        this.canvasRef.nativeElement,
        'chart-stacked.png'
      );
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.chart) this.chart.destroy();
  }
}
