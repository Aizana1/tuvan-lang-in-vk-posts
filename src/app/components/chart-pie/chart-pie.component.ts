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
  selector: 'app-chart-pie',
  templateUrl: './chart-pie.component.html',
  styleUrls: ['./chart-pie.component.css'],
})
export class ChartPieComponent implements AfterViewInit, OnChanges, OnDestroy {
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

    const ngu = this.statistics.getTuvanNguSum(this.data);
    const rus = this.statistics.getTuvanRusSum(this.data);
    const russian = this.statistics.getRussianSum(this.data);

    this.chart = new Chart(this.canvasRef.nativeElement, {
      type: 'pie',
      data: {
        labels: [
          this.translationService.translate('tuvanNgu'),
          this.translationService.translate('tuvanRusKeyboard'),
          this.translationService.translate('russian'),
        ],
        datasets: [
          {
            data: [ngu, rus, russian],
            backgroundColor: [
              'rgba(255, 99, 132, 0.8)',
              'rgba(54, 162, 235, 0.8)',
              'rgba(75, 192, 192, 0.8)',
            ],
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: {
            display: true,
            text: this.translationService.translate('chartPieTitle'),
            font: { size: 16 },
          },
          legend: { position: 'right' },
        },
      },
    });
  }

  downloadPng(): void {
    if (this.canvasRef) {
      this.statistics.downloadPng(this.canvasRef.nativeElement, 'chart-pie.png');
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.chart) this.chart.destroy();
  }
}
