import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';

import { AppComponent } from './app.component';
import { DataVisualizationComponent } from './data-visualization/data-visualization.component';
import { FiltersPanelComponent } from './components/filters-panel/filters-panel.component';
import { SummaryCardsComponent } from './components/summary-cards/summary-cards.component';
import { ChartLineComponent } from './components/chart-line/chart-line.component';
import { ChartBarComponent } from './components/chart-bar/chart-bar.component';
import { ChartStackedComponent } from './components/chart-stacked/chart-stacked.component';
import { ChartPieComponent } from './components/chart-pie/chart-pie.component';
import { ChartRatioComponent } from './components/chart-ratio/chart-ratio.component';
import { MethodologySectionComponent } from './components/methodology-section/methodology-section.component';

@NgModule({
  declarations: [
    AppComponent,
    DataVisualizationComponent,
    FiltersPanelComponent,
    SummaryCardsComponent,
    ChartLineComponent,
    ChartBarComponent,
    ChartStackedComponent,
    ChartPieComponent,
    ChartRatioComponent,
    MethodologySectionComponent,
  ],
  imports: [BrowserModule, CommonModule, HttpClientModule],
  providers: [],
  bootstrap: [AppComponent],
})
export class AppModule {}
