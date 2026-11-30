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

@Component({
  selector: 'app-chart-bar',
  templateUrl: './chart-bar.component.html',
  styleUrls: ['./chart-bar.component.css'],
})
export class ChartBarComponent implements AfterViewInit, OnChanges, OnDestroy {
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

    const yearData = this.statistics.aggregateByYear(this.data);

    this.chart = new Chart(this.canvasRef.nativeElement, {
      type: 'bar',
      data: {
        labels: yearData.map((y) => String(y.year)),
        datasets: [
          {
            label: this.translationService.translate('tuvanNgu'),
            data: yearData.map((y) => y.tuvanNguSum),
            backgroundColor: 'rgba(255, 99, 132, 0.8)',
          },
          {
            label: this.translationService.translate('tuvanRusKeyboard'),
            data: yearData.map((y) => y.tuvanRusSum),
            backgroundColor: 'rgba(54, 162, 235, 0.8)',
          },
          {
            label: this.translationService.translate('russian'),
            data: yearData.map((y) => y.russianSum),
            backgroundColor: 'rgba(75, 192, 192, 0.8)',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: {
            display: true,
            text: this.translationService.translate('chartBarTitle'),
            font: { size: 16 },
          },
          legend: { position: 'top' },
        },
        scales: {
          y: {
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
      this.statistics.downloadPng(this.canvasRef.nativeElement, 'chart-bar.png');
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.chart) this.chart.destroy();
  }
}
