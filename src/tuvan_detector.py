import pandas as pd
import re
from collections import defaultdict

TUVAN_CHARS = set('ңөүҢӨҮ')

def contains_tuvan_chars(text):
    if pd.isna(text):
        return False
    return any(char in TUVAN_CHARS for char in str(text))

def is_tuvan_with_russian_keyboard(text):
    """
    Эвристическая проверка тувинского языка с русской клавиатурой.
    Ищет характерные паттерны тувинских слов без спецбукв.
    """
    if pd.isna(text):
        return False

    text_lower = str(text).lower()

    # Характерные тувинские слова/паттерны без спецбукв
    tuvan_words = [
        # Местоимения и частые слова
        r'\bмен\b', r'\bсен\b', r'\bбис\b', r'\bсилер\b',
        r'\bчуве\b', r'\bчок\b', r'\bбар\b', r'\bтур\b',
        r'\bболур\b', r'\bдээш\b', r'\bкылыр\b',

        # Часто встречающиеся слова
        r'\bбистин\b', r'\bмээн\b', r'\bсилернин\b',
        r'\bачамнын\b', r'\bавамнын\b', r'\bачазы\b', r'\bавазы\b',
        r'\bооренир\b', r'\bооренип\b', r'\bооредилге\b', r'\bоршээ\b',
        r'\bог-буле\b', r'\bтыванын\b', r'\bог-буленин\b',
        r'\bог-булезинге\b', r'\bог-булелиг\b',
        r'\bменээ\b', r'\bортек\b', r'\bортээ\b',
        r'\bкожууннун\b', r'\bторуттунген\b',
        r'\bчуректиг\b', r'\bчуректеривиске\b', r'\bчурек\b', r'\bчуректер\b',
        r'\bмонгеде\b', r'\bсоолгу\b', r'\bулегер\b',
        r'\bбригадазынын\b', r'\bоглувустун\b', r'\bсумузунун\b', r'\bозуп\b',

        # Характерные суффиксы и окончания тувинского языка
        r'\w+нын\b',      # родительный падеж: кожууннун, ачамнын
        r'\w+зы\b',       # притяжательный: ачазы, авазы
        r'\w+ынын\b',     # родительный: бригадазынын
        r'\w+устун\b',    # оглувустун
        r'\w+узунун\b',   # сумузунун
        r'\w+ээ\b',       # оршээ, менээ, ортээ
        r'\w+иг\b',       # чуректиг, ог-булелиг
        r'\w+иске\b',     # чуректеривиске
        r'\w+илге\b',     # ооредилге
        r'\bоо\w+\b',     # слова начинающиеся с "оо": ооренир, ооренип
    ]

    matches = 0
    for pattern in tuvan_words:
        if re.search(pattern, text_lower):
            matches += 1
            if matches >= 1:
                return True

    return False

def classify_text(text):
    """
    Классифицирует текст по категориям:
    a) тувинский с тувинскими буквами
    b) тувинский с русской клавиатурой
    c) русский
    """
    if pd.isna(text):
        return 'c'

    has_tuvan_chars = contains_tuvan_chars(text)
    has_tuvan_keyboard = is_tuvan_with_russian_keyboard(text)

    if has_tuvan_chars:
        return 'a'
    elif has_tuvan_keyboard:
        return 'b'
    else:
        return 'c'

def _load_dataframe(file_path):
    """Загружает CSV-файл с несколькими вариантами кодировки."""
    for enc in ('utf-8', 'cp1251', 'utf-8-sig'):
        try:
            return pd.read_csv(
                file_path, encoding=enc, quoting=1,
                escapechar='\\', on_bad_lines='skip'
            )
        except Exception:
            continue
    raise ValueError(f"Не удалось прочитать файл: {file_path}")

def _prepare_df(df):
    """Добавляет вспомогательные колонки year, month, text."""
    df['year'] = df.apply(
        lambda row: row['post_year'] if row['type'] == 'post' else row['comment_year'],
        axis=1
    )
    df['text'] = df.apply(
        lambda row: row['post_text'] if row['type'] == 'post' else row['comment_text'],
        axis=1
    )
    # Извлекаем месяц из строки даты (формат ГГГГ-ММ-ДД ЧЧ:ММ:СС)
    def _get_month(row):
        date_str = row['post_date'] if row['type'] == 'post' else row.get('comment_date')
        if pd.isna(date_str) or not isinstance(date_str, str) or len(date_str) < 7:
            return None
        return date_str[:7]  # ГГГГ-ММ
    df['month'] = df.apply(_get_month, axis=1)
    df['language_category'] = df['text'].apply(classify_text)
    return df

def analyze_group(data):
    """Анализирует группу данных (посты или комментарии)."""
    total = len(data)
    if total == 0:
        return {
            'total': 0,
            'a_count': 0, 'a_percent': 0,
            'b_count': 0, 'b_percent': 0,
            'c_count': 0, 'c_percent': 0
        }
    counts = data['language_category'].value_counts()
    a_count = counts.get('a', 0)
    b_count = counts.get('b', 0)
    c_count = counts.get('c', 0)
    return {
        'total': total,
        'a_count': int(a_count),
        'a_percent': round(a_count / total * 100, 2),
        'b_count': int(b_count),
        'b_percent': round(b_count / total * 100, 2),
        'c_count': int(c_count),
        'c_percent': round(c_count / total * 100, 2)
    }

def analyze_dataset(file_path):
    """Агрегирует данные по годам (оригинальный формат)."""
    df = _prepare_df(_load_dataframe(file_path))
    results = {}
    for year in sorted(df['year'].dropna().unique()):
        year_data = df[df['year'] == year]
        posts = year_data[year_data['type'] == 'post']
        comments = year_data[year_data['type'] == 'comment']
        results[int(year)] = {
            'posts': analyze_group(posts),
            'comments': analyze_group(comments)
        }
    return results

def analyze_dataset_by_group(file_path):
    """Агрегирует данные по отдельным сообществам и годам."""
    df = _prepare_df(_load_dataframe(file_path))
    results = {}
    for group_name in sorted(df['group'].dropna().unique()):
        group_df = df[df['group'] == group_name]
        results[str(group_name)] = {}
        for year in sorted(group_df['year'].dropna().unique()):
            year_data = group_df[group_df['year'] == year]
            posts = year_data[year_data['type'] == 'post']
            comments = year_data[year_data['type'] == 'comment']
            results[str(group_name)][int(year)] = {
                'posts': analyze_group(posts),
                'comments': analyze_group(comments)
            }
    return results

def analyze_dataset_by_month(file_path):
    """Агрегирует данные по месяцам (формат ГГГГ-ММ)."""
    df = _prepare_df(_load_dataframe(file_path))
    results = {}
    for month in sorted(df['month'].dropna().unique()):
        month_data = df[df['month'] == month]
        posts = month_data[month_data['type'] == 'post']
        comments = month_data[month_data['type'] == 'comment']
        results[str(month)] = {
            'posts': analyze_group(posts),
            'comments': analyze_group(comments)
        }
    return results

def print_results(results, dataset_name):
    print(f"\n{'='*60}")
    print(f"РЕЗУЛЬТАТЫ ДЛЯ: {dataset_name}")
    print(f"{'='*60}")
    for year, data in results.items():
        print(f"\n--- ГОД: {year} ---")
        print("\nПОСТЫ:")
        p = data['posts']
        print(f"  Всего: {p['total']}")
        print(f"  (a) Тувинский с ң,ө,ү: {p['a_count']} ({p['a_percent']}%)")
        print(f"  (b) Тувинский (рус. клавиатура): {p['b_count']} ({p['b_percent']}%)")
        print(f"  (c) Русский: {p['c_count']} ({p['c_percent']}%)")
        print("\nКОММЕНТАРИИ:")
        c = data['comments']
        print(f"  Всего: {c['total']}")
        print(f"  (a) Тувинский с ң,ө,ү: {c['a_count']} ({c['a_percent']}%)")
        print(f"  (b) Тувинский (рус. клавиатура): {c['b_count']} ({c['b_percent']}%)")
        print(f"  (c) Русский: {c['c_count']} ({c['c_percent']}%)")

def _make_rows(key_col, key_name, results):
    """Вспомогательная функция для построения DataFrame из словаря результатов."""
    rows = []
    for key, year_data in results.items():
        for year_or_period, data in year_data.items():
            for content_type in ['posts', 'comments']:
                d = data[content_type]
                row = {
                    key_col: key,
                    'Год': year_or_period,
                    'Тип': 'Посты' if content_type == 'posts' else 'Комментарии',
                    'Всего': d['total'],
                    'Тувинский_ңөү_кол': d['a_count'],
                    'Тувинский_ңөү_%': d['a_percent'],
                    'Тувинский_рус_клав_кол': d['b_count'],
                    'Тувинский_рус_клав_%': d['b_percent'],
                    'Русский_кол': d['c_count'],
                    'Русский_%': d['c_percent'],
                }
                rows.append(row)
    return rows

def export_results_to_csv(results, output_file):
    """Экспортирует годовую агрегацию (оригинальный формат без колонки Группа)."""
    rows = []
    for year, data in results.items():
        for content_type in ['posts', 'comments']:
            d = data[content_type]
            rows.append({
                'Год': year,
                'Тип': 'Посты' if content_type == 'posts' else 'Комментарии',
                'Всего': d['total'],
                'Тувинский_ңөү_кол': d['a_count'],
                'Тувинский_ңөү_%': d['a_percent'],
                'Тувинский_рус_клав_кол': d['b_count'],
                'Тувинский_рус_клав_%': d['b_percent'],
                'Русский_кол': d['c_count'],
                'Русский_%': d['c_percent']
            })
    df_results = pd.DataFrame(rows)
    df_results.to_csv(output_file, index=False, encoding='utf-8-sig')
    print(f"\nРезультаты сохранены в: {output_file}")

def export_results_by_group_to_csv(results_by_group, output_file):
    """Экспортирует агрегацию по отдельным сообществам (добавляет колонку Группа)."""
    rows = _make_rows('Группа', 'Группа', results_by_group)
    df_results = pd.DataFrame(rows)
    # Упорядочим колонки
    cols = ['Группа', 'Год', 'Тип', 'Всего',
            'Тувинский_ңөү_кол', 'Тувинский_ңөү_%',
            'Тувинский_рус_клав_кол', 'Тувинский_рус_клав_%',
            'Русский_кол', 'Русский_%']
    df_results = df_results[cols]
    df_results.to_csv(output_file, index=False, encoding='utf-8-sig')
    print(f"Результаты по группам сохранены в: {output_file}")

def export_results_by_month_to_csv(results_by_month, output_file):
    """Экспортирует помесячную агрегацию (добавляет колонку Месяц)."""
    rows = []
    for month, data in results_by_month.items():
        for content_type in ['posts', 'comments']:
            d = data[content_type]
            rows.append({
                'Месяц': month,
                'Тип': 'Посты' if content_type == 'posts' else 'Комментарии',
                'Всего': d['total'],
                'Тувинский_ңөү_кол': d['a_count'],
                'Тувинский_ңөү_%': d['a_percent'],
                'Тувинский_рус_клав_кол': d['b_count'],
                'Тувинский_рус_клав_%': d['b_percent'],
                'Русский_кол': d['c_count'],
                'Русский_%': d['c_percent']
            })
    df_results = pd.DataFrame(rows)
    df_results.to_csv(output_file, index=False, encoding='utf-8-sig')
    print(f"Результаты по месяцам сохранены в: {output_file}")

def export_sample_to_csv(file_path, output_file, sample_size=200, random_state=42):
    """
    Экспортирует случайную выборку по 200 текстов каждой категории
    для ручной проверки эвристики (без id и имён пользователей).
    """
    df = _prepare_df(_load_dataframe(file_path))
    samples = []
    for category in ['a', 'b', 'c']:
        cat_df = df[df['language_category'] == category]
        n = min(sample_size, len(cat_df))
        if n == 0:
            continue
        sample = cat_df.sample(n, random_state=random_state)
        # Оставляем только анонимизированные поля
        sample_out = sample[['text', 'language_category', 'type', 'year']].copy()
        samples.append(sample_out)
    if not samples:
        print(f"Нет данных для выборки в файле: {file_path}")
        return
    combined = pd.concat(samples).sample(frac=1, random_state=random_state).reset_index(drop=True)
    combined.to_csv(output_file, index=False, encoding='utf-8-sig')
    print(f"Выборка для ручной проверки сохранена в: {output_file} ({len(combined)} текстов)")

if __name__ == "__main__":
    import os
    os.makedirs('../dataset/results', exist_ok=True)

    datasets = [
        '../dataset/raw/official_media_posts.csv',
        '../dataset/raw/community_media_posts.csv',
        '../dataset/raw/gov_institutions_posts.csv'
    ]

    all_results = {}

    for dataset_file in datasets:
        print(f"\nОбработка {dataset_file}...")

        results = analyze_dataset(dataset_file)
        all_results[dataset_file] = results
        print_results(results, dataset_file)

        filename = dataset_file.split('/')[-1].replace('.csv', '')
        base_out = f"../dataset/results/results_{filename}"

        # --- Оригинальный формат (не ломать сайт) ---
        export_results_to_csv(results, f"{base_out}.csv")

        # --- По отдельным сообществам ---
        try:
            results_by_group = analyze_dataset_by_group(dataset_file)
            export_results_by_group_to_csv(results_by_group, f"{base_out}_by_group.csv")
        except Exception as e:
            print(f"  Пропуск агрегации по группам: {e}")

        # --- По месяцам ---
        try:
            results_by_month = analyze_dataset_by_month(dataset_file)
            export_results_by_month_to_csv(results_by_month, f"{base_out}_by_month.csv")
        except Exception as e:
            print(f"  Пропуск агрегации по месяцам: {e}")

        # --- Выборка для ручной проверки (200 текстов/категорию) ---
        try:
            export_sample_to_csv(
                dataset_file,
                f"{base_out}_sample.csv",
                sample_size=200
            )
        except Exception as e:
            print(f"  Пропуск экспорта выборки: {e}")

    print("\n" + "="*60)
    print("АНАЛИЗ ЗАВЕРШЁН")
    print("="*60)
