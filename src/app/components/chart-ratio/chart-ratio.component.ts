import {
  Component,
  Input,
  OnChanges,
  OnDestroy,
  AfterViewInit,
  ViewChild,
  ElementRef,
} from '@angular/core';
import { Chart, TooltipItem } from 'chart.js';
import { Subject, takeUntil } from 'rxjs';
import { DataRow } from '../../services/csv-data.service';
import { StatisticsService, RatioDataPoint } from '../../services/statistics.service';
import { TranslationService } from '../../services/translation.service';

@Component({
  selector: 'app-chart-ratio',
  templateUrl: './chart-ratio.component.html',
  styleUrls: ['./chart-ratio.component.css'],
})
export class ChartRatioComponent implements AfterViewInit, OnChanges, OnDestroy {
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

  private sourceLabel(source: RatioDataPoint['source']): string {
    return this.translationService.translateSource(source);
  }

  private update(): void {
    if (!this.canvasRef) return;
    if (this.chart) {
      this.chart.destroy();
      this.chart = undefined;
    }
    if (!this.data.length) return;

    const ratioData = this.statistics.getRatioData(this.data);
    const labels = ratioData.map((d) => this.sourceLabel(d.source));
    const postsValues = ratioData.map((d) => d.postsRatio ?? 0);
    const commentsValues = ratioData.map((d) => d.commentsRatio ?? 0);
    const isNullPosts = ratioData.map((d) => d.postsRatio === null);
    const isNullComments = ratioData.map((d) => d.commentsRatio === null);

    const noData = this.translationService.translate('noDataRatio');

    this.chart = new Chart(this.canvasRef.nativeElement, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: this.translationService.translate('posts'),
            data: postsValues,
            backgroundColor: 'rgba(255, 99, 132, 0.8)',
            isNull: isNullPosts,
          } as any,
          {
            label: this.translationService.translate('comments'),
            data: commentsValues,
            backgroundColor: 'rgba(54, 162, 235, 0.8)',
            isNull: isNullComments,
          } as any,
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: {
            display: true,
            text: this.translationService.translate('chartRatioTitle'),
            font: { size: 15 },
          },
          legend: { position: 'top' },
          tooltip: {
            callbacks: {
              label: (context: TooltipItem<'bar'>) => {
                if ((context.dataset as any).isNull?.[context.dataIndex]) {
                  return `${context.dataset.label}: ${noData}`;
                }
                const val = (context.raw as number).toFixed(2);
                return `${context.dataset.label}: ${val}`;
              },
            },
          },
        },
        scales: {
          x: {
            title: {
              display: true,
              text: this.translationService.translate('axisSource'),
            },
          },
          y: {
            beginAtZero: true,
            title: {
              display: true,
              text: this.translationService.translate('ratioAxisY'),
            },
          },
        },
      },
    } as any);
  }

  downloadPng(): void {
    if (this.canvasRef) {
      this.statistics.downloadPng(
        this.canvasRef.nativeElement,
        'chart-ratio.png'
      );
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.chart) this.chart.destroy();
  }
}
