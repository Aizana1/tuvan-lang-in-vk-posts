import { Component, Input, Output, EventEmitter } from '@angular/core';
import { DataRow } from '../../services/csv-data.service';
import { StatisticsService } from '../../services/statistics.service';
import { TranslationService } from '../../services/translation.service';

@Component({
  selector: 'app-summary-cards',
  templateUrl: './summary-cards.component.html',
  styleUrls: ['./summary-cards.component.css'],
})
export class SummaryCardsComponent {
  @Input() data: DataRow[] = [];
  @Output() downloadCsvRequest = new EventEmitter<void>();

  constructor(
    public statistics: StatisticsService,
    public translationService: TranslationService
  ) {}
}
