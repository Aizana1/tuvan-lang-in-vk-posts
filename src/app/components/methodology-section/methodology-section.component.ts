import { Component } from '@angular/core';
import { TranslationService } from '../../services/translation.service';

@Component({
  selector: 'app-methodology-section',
  templateUrl: './methodology-section.component.html',
  styleUrls: ['./methodology-section.component.css'],
})
export class MethodologySectionComponent {
  constructor(public translationService: TranslationService) {}
}
