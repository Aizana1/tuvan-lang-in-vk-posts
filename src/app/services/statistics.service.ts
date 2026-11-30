import { Injectable } from '@angular/core';
import { DataRow } from './csv-data.service';

export interface AggregatedYearData {
  year: number;
  total: number;
  tuvanNguSum: number;
  tuvanRusSum: number;
  russianSum: number;
  tuvanNguPercent: number;
  tuvanRusPercent: number;
  russianPercent: number;
}

export interface RatioDataPoint {
  source: 'community' | 'government' | 'official';
  postsRatio: number | null;
  commentsRatio: number | null;
  postsN: number;
  commentsN: number;
}

@Injectable({ providedIn: 'root' })
export class StatisticsService {
  getTotal(data: DataRow[]): number {
    return data.reduce((sum, row) => sum + row.total, 0);
  }

  getTuvanNguSum(data: DataRow[]): number {
    return data.reduce((sum, row) => sum + row.tuvanNguCol, 0);
  }

  getTuvanRusSum(data: DataRow[]): number {
    return data.reduce((sum, row) => sum + row.tuvanRusCol, 0);
  }

  getRussianSum(data: DataRow[]): number {
    return data.reduce((sum, row) => sum + row.russianCol, 0);
  }

  getWeightedPercent(numerator: number, total: number): number {
    if (total === 0) return 0;
    return parseFloat(((numerator / total) * 100).toFixed(2));
  }

  getTuvanNguPercent(data: DataRow[]): number {
    return this.getWeightedPercent(this.getTuvanNguSum(data), this.getTotal(data));
  }

  getTuvanRusPercent(data: DataRow[]): number {
    return this.getWeightedPercent(this.getTuvanRusSum(data), this.getTotal(data));
  }

  getRussianPercent(data: DataRow[]): number {
    return this.getWeightedPercent(this.getRussianSum(data), this.getTotal(data));
  }

  aggregateByYear(data: DataRow[]): AggregatedYearData[] {
    const grouped = data.reduce(
      (acc, row) => {
        if (!acc[row.year]) {
          acc[row.year] = { total: 0, tuvanNguSum: 0, tuvanRusSum: 0, russianSum: 0 };
        }
        acc[row.year].total += row.total;
        acc[row.year].tuvanNguSum += row.tuvanNguCol;
        acc[row.year].tuvanRusSum += row.tuvanRusCol;
        acc[row.year].russianSum += row.russianCol;
        return acc;
      },
      {} as Record<number, { total: number; tuvanNguSum: number; tuvanRusSum: number; russianSum: number }>
    );

    return Object.entries(grouped)
      .sort(([a], [b]) => +a - +b)
      .map(([year, g]) => ({
        year: +year,
        total: g.total,
        tuvanNguSum: g.tuvanNguSum,
        tuvanRusSum: g.tuvanRusSum,
        russianSum: g.russianSum,
        tuvanNguPercent: this.getWeightedPercent(g.tuvanNguSum, g.total),
        tuvanRusPercent: this.getWeightedPercent(g.tuvanRusSum, g.total),
        russianPercent: this.getWeightedPercent(g.russianSum, g.total),
      }));
  }

  getRatioData(data: DataRow[]): RatioDataPoint[] {
    const sources: Array<'community' | 'government' | 'official'> = [
      'community',
      'government',
      'official',
    ];

    return sources.map((source) => {
      const sourceData = data.filter((r) => r.source === source);

      const postsData = sourceData.filter((r) => r.type === 'Посты');
      const postsNgu = postsData.reduce((s, r) => s + r.tuvanNguCol, 0);
      const postsRus = postsData.reduce((s, r) => s + r.tuvanRusCol, 0);
      const postsN = postsData.reduce((s, r) => s + r.total, 0);

      const commentsData = sourceData.filter((r) => r.type === 'Комментарии');
      const commentsNgu = commentsData.reduce((s, r) => s + r.tuvanNguCol, 0);
      const commentsRus = commentsData.reduce((s, r) => s + r.tuvanRusCol, 0);
      const commentsN = commentsData.reduce((s, r) => s + r.total, 0);

      return {
        source,
        postsRatio: postsNgu > 0 ? parseFloat((postsRus / postsNgu).toFixed(2)) : null,
        commentsRatio: commentsNgu > 0 ? parseFloat((commentsRus / commentsNgu).toFixed(2)) : null,
        postsN,
        commentsN,
      };
    });
  }

  downloadPng(canvas: HTMLCanvasElement, filename: string): void {
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
  }

  downloadCsv(data: DataRow[], filename: string): void {
    const headers = [
      'Год',
      'Тип',
      'Источник',
      'Всего',
      'Тувинский_ңөү_кол',
      'Тувинский_ңөү_%',
      'Тувинский_рус_клав_кол',
      'Тувинский_рус_клав_%',
      'Русский_кол',
      'Русский_%',
    ];
    const rows = data.map((r) => [
      r.year,
      r.type,
      r.source,
      r.total,
      r.tuvanNguCol,
      r.tuvanNguPercent,
      r.tuvanRusCol,
      r.tuvanRusPercent,
      r.russianCol,
      r.russianPercent,
    ]);

    const csv = [headers, ...rows].map((row) => row.join(',')).join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
}
