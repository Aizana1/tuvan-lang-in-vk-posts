import { Component, OnInit, OnDestroy } from '@angular/core';
import { CsvDataService, DataRow } from '../services/csv-data.service';
import { TranslationService } from '../services/translation.service';
import { StatisticsService } from '../services/statistics.service';
import { Subject, takeUntil } from 'rxjs';

@Component({
  selector: 'app-data-visualization',
  templateUrl: './data-visualization.component.html',
  styleUrls: ['./data-visualization.component.css'],
})
export class DataVisualizationComponent implements OnInit, OnDestroy {
  allData: DataRow[] = [];
  filteredData: DataRow[] = [];
  isLoading = true;
  errorMessage = '';

  selectedYears: number[] = [];
  selectedTypes: string[] = [];
  selectedSources: DataRow['source'][] = [];

  availableYears: number[] = [];
  availableTypes: string[] = [];

  private destroy$ = new Subject<void>();

  constructor(
    private csvDataService: CsvDataService,
    private statisticsService: StatisticsService,
    public translationService: TranslationService
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  toggleLanguage(): void {
    this.translationService.toggleLanguage();
  }

  loadData(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.csvDataService
      .loadAllData()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.allData = data;
          this.initializeFilters();
          this.isLoading = false;
        },
        error: (error) => {
          this.errorMessage =
            this.translationService.translate('error') + ' ' + error.message;
          this.isLoading = false;
        },
      });
  }

  private initializeFilters(): void {
    this.availableYears = this.csvDataService.getUniqueYears(this.allData);
    this.availableTypes = this.csvDataService.getUniqueTypes(this.allData);

    this.selectedYears = [...this.availableYears];
    this.selectedTypes = [...this.availableTypes];
    this.selectedSources = ['community', 'government', 'official'];

    this.updateFilteredData();
  }

  onYearsChange(years: number[]): void {
    this.selectedYears = years;
    this.updateFilteredData();
  }

  onTypesChange(types: string[]): void {
    this.selectedTypes = types;
    this.updateFilteredData();
  }

  onSourcesChange(sources: DataRow['source'][]): void {
    this.selectedSources = sources;
    this.updateFilteredData();
  }

  private updateFilteredData(): void {
    this.filteredData = this.csvDataService.filterData(
      this.allData,
      this.selectedYears,
      this.selectedTypes,
      this.selectedSources
    );
  }

  downloadCsv(): void {
    this.statisticsService.downloadCsv(this.filteredData, 'tuvan-lang-data.csv');
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
