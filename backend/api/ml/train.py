import argparse
import json
import time
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import (
    ExtraTreesClassifier,
    HistGradientBoostingClassifier,
    RandomForestClassifier,
)
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, f1_score
from sklearn.model_selection import GridSearchCV, StratifiedKFold, train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

from .features import FEATURE_COLUMNS

RANDOM_STATE = 42
TARGET_COLUMN = 'label'
DEFAULT_DATA_PATH = Path(__file__).resolve().parents[1] / 'data' / 'Crop_recommendation.csv'
DEFAULT_OUTPUT_DIR = Path(__file__).resolve().parent / 'artifacts'


def load_dataset(data_path):
    """Load and validate the labelled crop dataset."""
    data = pd.read_csv(data_path)
    required_columns = set(FEATURE_COLUMNS) | {TARGET_COLUMN}
    missing_columns = required_columns.difference(data.columns)
    if missing_columns:
        raise ValueError(
            'Dataset is missing required columns: '
            + ', '.join(sorted(missing_columns))
        )
    if data.empty:
        raise ValueError('Dataset has no rows.')

    data = data.loc[:, list(FEATURE_COLUMNS) + [TARGET_COLUMN]].copy()
    for column in FEATURE_COLUMNS:
        data[column] = pd.to_numeric(data[column], errors='raise')
    if not np.isfinite(data.loc[:, FEATURE_COLUMNS].to_numpy(dtype=float)).all():
        raise ValueError('Feature columns contain missing or infinite values.')
    data[TARGET_COLUMN] = data[TARGET_COLUMN].astype('string').str.strip()
    if data[TARGET_COLUMN].isna().any() or (data[TARGET_COLUMN] == '').any():
        raise ValueError('Target column contains missing or empty crop labels.')

    class_counts = data[TARGET_COLUMN].value_counts()
    if len(class_counts) < 2:
        raise ValueError('Dataset must contain at least two crop classes.')
    if class_counts.min() < 7:
        raise ValueError(
            'Each crop class needs at least 7 rows for a stratified test split '
            'and 5-fold cross-validation.'
        )
    return data


def build_model_searches():
    """Return small, readable parameter grids for common classifiers."""
    return {
        'Baseline (most frequent)': (
            Pipeline([
                ('scaler', 'passthrough'),
                ('classifier', DummyClassifier(strategy='most_frequent')),
            ]),
            {},
        ),
        'Logistic Regression': (
            Pipeline([
                ('scaler', StandardScaler()),
                ('classifier', LogisticRegression(max_iter=3000, random_state=RANDOM_STATE)),
            ]),
            {'classifier__C': [0.1, 1, 10]},
        ),
        'K-Nearest Neighbors': (
            Pipeline([
                ('scaler', StandardScaler()),
                ('classifier', KNeighborsClassifier()),
            ]),
            {
                'classifier__n_neighbors': [3, 5, 7, 9],
                'classifier__weights': ['uniform', 'distance'],
                'classifier__p': [1, 2],
            },
        ),
        'Support Vector Machine': (
            Pipeline([
                ('scaler', StandardScaler()),
                ('classifier', SVC()),
            ]),
            [
                {
                    'classifier__kernel': ['rbf'],
                    'classifier__C': [0.1, 1, 10, 100],
                    'classifier__gamma': ['scale', 'auto'],
                },
                {
                    'classifier__kernel': ['linear'],
                    'classifier__C': [0.1, 1, 10, 100],
                },
            ],
        ),
        'Random Forest': (
            Pipeline([
                ('scaler', 'passthrough'),
                ('classifier', RandomForestClassifier(random_state=RANDOM_STATE)),
            ]),
            {
                'classifier__n_estimators': [150, 300],
                'classifier__max_depth': [None, 20],
                'classifier__min_samples_leaf': [1, 2],
                'classifier__max_features': ['sqrt'],
            },
        ),
        'Extra Trees': (
            Pipeline([
                ('scaler', 'passthrough'),
                ('classifier', ExtraTreesClassifier(random_state=RANDOM_STATE)),
            ]),
            {
                'classifier__n_estimators': [150, 300],
                'classifier__max_depth': [None, 20],
                'classifier__min_samples_leaf': [1, 2],
                'classifier__max_features': ['sqrt'],
            },
        ),
        'Histogram Gradient Boosting': (
            Pipeline([
                ('scaler', 'passthrough'),
                ('classifier', HistGradientBoostingClassifier(random_state=RANDOM_STATE)),
            ]),
            {
                'classifier__max_iter': [100, 200],
                'classifier__learning_rate': [0.05, 0.1],
                'classifier__max_leaf_nodes': [15, 31],
            },
        ),
    }


def train_and_evaluate(data, output_dir, jobs=2):
    """Tune candidate models on training data and evaluate the winner once."""
    features = data.loc[:, FEATURE_COLUMNS]
    labels = data[TARGET_COLUMN].astype(str)
    x_train, x_test, y_train, y_test = train_test_split(
        features,
        labels,
        test_size=0.2,
        random_state=RANDOM_STATE,
        stratify=labels,
    )
    cross_validation = StratifiedKFold(
        n_splits=5,
        shuffle=True,
        random_state=RANDOM_STATE,
    )
    searches = build_model_searches()
    comparison = []
    best_name = None
    best_search = None
    best_score = (float('-inf'), float('-inf'))
    started_at = time.time()

    for model_name, (pipeline, parameter_grid) in searches.items():
        print(f'\nTuning {model_name}...')
        search = GridSearchCV(
            estimator=pipeline,
            param_grid=parameter_grid,
            scoring={
                'macro_f1': 'f1_macro',
                'accuracy': 'accuracy',
            },
            refit='macro_f1',
            cv=cross_validation,
            n_jobs=jobs,
            pre_dispatch=jobs,
            error_score='raise',
            verbose=1,
        )
        search.fit(x_train, y_train)
        best_index = search.best_index_
        row = {
            'model': model_name,
            'cv_macro_f1': float(search.cv_results_['mean_test_macro_f1'][best_index]),
            'cv_macro_f1_std': float(search.cv_results_['std_test_macro_f1'][best_index]),
            'cv_accuracy': float(search.cv_results_['mean_test_accuracy'][best_index]),
            'best_parameters': search.best_params_,
        }
        comparison.append(row)
        print(
            f"Best CV macro-F1: {row['cv_macro_f1']:.4f}; "
            f"CV accuracy: {row['cv_accuracy']:.4f}"
        )
        row_score = (row['cv_macro_f1'], row['cv_accuracy'])
        if row_score > best_score:
            best_score = row_score
            best_name = model_name
            best_search = search

    predictions = best_search.best_estimator_.predict(x_test)
    test_metrics = {
        'accuracy': float(accuracy_score(y_test, predictions)),
        'macro_f1': float(f1_score(y_test, predictions, average='macro')),
        'classification_report': classification_report(
            y_test,
            predictions,
            output_dict=True,
            zero_division=0,
        ),
    }
    comparison.sort(
        key=lambda row: (row['cv_macro_f1'], row['cv_accuracy']),
        reverse=True,
    )
    elapsed_seconds = round(time.time() - started_at, 2)
    class_counts = labels.value_counts().sort_index()
    training_feature_rows = set(map(tuple, x_train.to_numpy().tolist()))
    test_feature_rows = set(map(tuple, x_test.to_numpy().tolist()))
    feature_ranges = {
        feature: {
            'min': float(data[feature].min()),
            'max': float(data[feature].max()),
        }
        for feature in FEATURE_COLUMNS
    }
    classifier = best_search.best_estimator_.named_steps['classifier']
    feature_importances = None
    if hasattr(classifier, 'feature_importances_'):
        feature_importances = [
            {
                'feature': feature,
                'importance': float(importance),
            }
            for feature, importance in zip(
                FEATURE_COLUMNS,
                classifier.feature_importances_,
            )
        ]
        feature_importances.sort(
            key=lambda item: item['importance'],
            reverse=True,
        )

    output_dir.mkdir(parents=True, exist_ok=True)
    artifact = {
        'model': best_search.best_estimator_,
        'model_name': best_name,
        'feature_columns': list(FEATURE_COLUMNS),
        'best_parameters': best_search.best_params_,
        'cv_macro_f1': comparison[0]['cv_macro_f1'],
        'test_metrics': test_metrics,
    }
    joblib.dump(artifact, output_dir / 'crop_recommender.joblib')
    with (output_dir / 'model_comparison.csv').open('w', encoding='utf-8', newline='') as report_file:
        pd.DataFrame(comparison).to_csv(report_file, index=False)
    with (output_dir / 'training_report.json').open('w', encoding='utf-8') as report_file:
        json.dump(
            {
                'selected_model': best_name,
                'best_parameters': best_search.best_params_,
                'cv_macro_f1': comparison[0]['cv_macro_f1'],
                'test_metrics': test_metrics,
                'dataset': {
                    'rows': int(len(data)),
                    'crop_count': int(len(class_counts)),
                    'samples_per_crop_min': int(class_counts.min()),
                    'samples_per_crop_max': int(class_counts.max()),
                    'duplicate_rows': int(data.duplicated().sum()),
                    'duplicate_measurement_rows': int(features.duplicated().sum()),
                    'class_counts': {
                        str(crop): int(count)
                        for crop, count in class_counts.items()
                    },
                },
                'feature_ranges': feature_ranges,
                'feature_importances': feature_importances,
                'training_rows': len(x_train),
                'test_rows': len(x_test),
                'train_test_shared_measurements': len(
                    training_feature_rows.intersection(test_feature_rows)
                ),
                'cross_validation_folds': 5,
                'random_state': RANDOM_STATE,
                'training_time_seconds': elapsed_seconds,
                'model_comparison': comparison,
            },
            report_file,
            indent=2,
        )

    print(f'\nSelected model: {best_name}')
    print(f"Holdout accuracy: {test_metrics['accuracy']:.4f}")
    print(f"Holdout macro-F1: {test_metrics['macro_f1']:.4f}")
    print(f'Reports and model saved to: {output_dir}')
    return artifact


def main():
    parser = argparse.ArgumentParser(
        description='Compare and tune crop recommendation classifiers.'
    )
    parser.add_argument(
        '--data-path',
        type=Path,
        default=DEFAULT_DATA_PATH,
        help='Path to the CSV dataset (default: the bundled crop dataset).',
    )
    parser.add_argument(
        '--output-dir',
        type=Path,
        default=DEFAULT_OUTPUT_DIR,
        help='Folder for the trained model and evaluation reports.',
    )
    parser.add_argument(
        '--jobs',
        type=int,
        default=2,
        help='Parallel cross-validation jobs (default: 2 to limit memory use).',
    )
    args = parser.parse_args()
    if args.jobs < 1:
        parser.error('--jobs must be at least 1.')

    try:
        data = load_dataset(args.data_path)
    except (OSError, ValueError, pd.errors.ParserError) as error:
        parser.error(f'Could not load crop dataset: {error}')

    print(
        f'Loaded {len(data)} rows and {data[TARGET_COLUMN].nunique()} crop classes '
        f'from {args.data_path}.'
    )
    train_and_evaluate(data, args.output_dir, jobs=args.jobs)


if __name__ == '__main__':
    main()
