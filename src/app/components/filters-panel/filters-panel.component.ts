import { Component, Input, Output, EventEmitter } from '@angular/core';
import { DataRow } from '../../services/csv-data.service';
import { TranslationService } from '../../services/translation.service';

@Component({
  selector: 'app-filters-panel',
  templateUrl: './filters-panel.component.html',
  styleUrls: ['./filters-panel.component.css'],
})
export class FiltersPanelComponent {
  @Input() availableYears: number[] = [];
  @Input() selectedYears: number[] = [];
  @Output() yearsChange = new EventEmitter<number[]>();

  @Input() availableTypes: string[] = [];
  @Input() selectedTypes: string[] = [];
  @Output() typesChange = new EventEmitter<string[]>();

  @Input() selectedSources: DataRow['source'][] = [];
  @Output() sourcesChange = new EventEmitter<DataRow['source'][]>();

  readonly allSources: Array<DataRow['source']> = ['community', 'government', 'official'];

  constructor(public translationService: TranslationService) {}

  onYearChange(year: number, checked: boolean): void {
    const updated = checked
      ? [...this.selectedYears, year].sort()
      : this.selectedYears.filter((y) => y !== year);
    this.yearsChange.emit(updated);
  }

  onTypeChange(type: string, checked: boolean): void {
    const updated = checked
      ? [...this.selectedTypes, type]
      : this.selectedTypes.filter((t) => t !== type);
    this.typesChange.emit(updated);
  }

  onSourceChange(source: DataRow['source'], checked: boolean): void {
    const updated = checked
      ? [...this.selectedSources, source]
      : this.selectedSources.filter((s) => s !== source);
    this.sourcesChange.emit(updated);
  }
}
