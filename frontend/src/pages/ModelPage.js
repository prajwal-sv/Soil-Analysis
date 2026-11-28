import React from 'react';
import PageHeading from '../components/PageHeading';
import ReportNotice from '../components/ReportNotice';
import StatCard from '../components/StatCard';
import useModelOverview from '../hooks/useModelOverview';

const featureNames = {
  N: 'Nitrogen',
  P: 'Phosphorus',
  K: 'Potassium',
  temperature: 'Temperature',
  humidity: 'Humidity',
  ph: 'pH',
  rainfall: 'Rainfall',
};

const algorithmNotes = {
  'Baseline (most frequent)': 'Always guesses the most common crop; a useful floor, not a useful recommender.',
  'Logistic Regression': 'Fits a simple linear boundary between crop classes.',
  'K-Nearest Neighbors': 'Looks at the labels of the most similar training examples.',
  'Support Vector Machine': 'Finds decision boundaries with a large margin between classes.',
  'Random Forest': 'Combines votes from many decision trees trained on randomized samples.',
  'Extra Trees': 'A tree ensemble that adds extra randomness when choosing splits.',
  'Histogram Gradient Boosting': 'Builds trees in sequence, each improving on earlier errors.',
};

function percent(value, decimals = 2) {
  return `${(value * 100).toFixed(decimals)}%`;
}

function formatParameterName(name) {
  return name.replace(/^classifier__/, '').replace(/_/g, ' ');
}

function formatParameterValue(name, value) {
  return value === null && name.includes('max_depth') ? 'unlimited' : value;
}

function formatParameters(parameters) {
  const entries = Object.entries(parameters || {});
  if (!entries.length) {
    return 'No tunable parameters (fixed majority-class baseline)';
  }
  return entries
    .map(([name, value]) => {
      return `${formatParameterName(name)} = ${formatParameterValue(name, value)}`;
    })
    .join(' · ');
}

function ModelPage() {
  const { overview, loading, error } = useModelOverview();
  const comparison = overview?.model_comparison || [];
  const importances = overview?.feature_importances || [];
  const maxImportance = importances.length
    ? Math.max(...importances.map((item) => item.importance))
    : 1;
  const parameters = overview?.best_parameters || {};
  const parameterChips = Object.entries(parameters)
    .slice(0, 3)
    .map(([name, value]) => (
      `${formatParameterName(name)}: ${formatParameterValue(name, value)}`
    ));
  const correctPredictions = overview
    ? Math.round(overview.test_metrics.accuracy * overview.test_rows)
    : 0;
  const baseline = comparison.find((model) => model.model === 'Baseline (most frequent)');

  return (
    <div className="page info-page">
      <PageHeading
        eyebrow="02 / The model"
        title={<>A model should earn your <span>trust.</span></>}
        description="See what we compared, how we chose the winner, and how it performed on examples it had never seen."
        aside={<span className="page-index">MODEL / 02</span>}
      />

      <ReportNotice loading={loading} error={error} />
      {overview && (
        <>
          <section className="model-highlight">
            <div className="model-highlight-copy">
              <p className="eyebrow">Selected after cross-validation</p>
              <h2>{overview.selected_model}</h2>
              <p>
                {algorithmNotes[overview.selected_model]
                  || 'The selected classifier learned patterns from the training examples.'}
              </p>
              <div className="model-chip-row">
                {parameterChips.map((parameter) => (
                  <span className="model-chip" key={parameter}>{parameter}</span>
                ))}
                <span className="model-chip">
                  Stratified {overview.cross_validation_folds}-fold CV
                </span>
                <span className="model-chip">Macro-F1 selection</span>
              </div>
            </div>
            <div className="model-highlight-score">
              <span className="score-orbit" aria-hidden="true" />
              <span className="score-value">{percent(overview.test_metrics.accuracy)}</span>
              <span className="score-label">held-out accuracy</span>
              <span className="score-caption">on {overview.test_rows} unseen examples</span>
            </div>
          </section>

          <section className="stat-grid model-stat-grid" aria-label="Evaluation metrics">
            <StatCard
              value={percent(overview.cv_macro_f1)}
              label="cross-validation macro-F1"
              detail={`${overview.cross_validation_folds} stratified folds`}
              index={0}
            />
            <StatCard
              value={percent(overview.test_metrics.macro_f1)}
              label="held-out macro-F1"
              detail="Average F1 across crop classes"
              index={1}
            />
            <StatCard
              value={overview.training_rows.toLocaleString()}
              label="training examples"
              detail="Used for tuning and fitting"
              index={2}
            />
            <StatCard
              value={overview.test_rows.toLocaleString()}
              label="held-out examples"
              detail="Kept aside until final evaluation"
              index={3}
            />
          </section>

          <section className="content-panel comparison-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">The model bake-off</p>
                <h2>Same data. Different approaches.</h2>
              </div>
              <span className="panel-note">STRATIFIED 5-FOLD CV</span>
            </div>
            <p className="panel-intro">
              All candidates use the same stratified folds; parameterized
              models are tuned using training data only. Bars show mean
              cross-validation macro-F1 and accuracy. Macro-F1 selects the
              winner, with accuracy only breaking a tie.
            </p>
            <div className="algorithm-list">
              {comparison.map((model, index) => (
                <article
                  className={`algorithm-row ${index === 0 ? 'algorithm-winner' : ''}`}
                  key={model.model}
                  style={{ '--stagger': `${index * 70}ms` }}
                >
                  <div className="algorithm-name">
                    <span className="algorithm-rank">{String(index + 1).padStart(2, '0')}</span>
                    <div>
                      <h3>{model.model}</h3>
                      <p>{algorithmNotes[model.model] || 'Candidate classification algorithm.'}</p>
                      <p className="algorithm-params">
                        <span>Best parameters</span>
                        {formatParameters(model.best_parameters)}
                      </p>
                    </div>
                  </div>
                  <div className="algorithm-metrics">
                    <div className="algorithm-metric">
                      <div className="metric-caption">
                        <span>CV macro-F1</span>
                        <strong>{percent(model.cv_macro_f1)}</strong>
                      </div>
                      <div className="score-track" aria-hidden="true">
                        <span className="score-fill" style={{ width: `${model.cv_macro_f1 * 100}%` }} />
                      </div>
                    </div>
                    <div className="algorithm-metric">
                      <div className="metric-caption">
                        <span>CV accuracy</span>
                        <strong>{percent(model.cv_accuracy)}</strong>
                      </div>
                      <div className="score-track" aria-hidden="true">
                        <span className="score-fill" style={{ width: `${model.cv_accuracy * 100}%` }} />
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="content-panel accuracy-explainer">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">How the score is earned</p>
                <h2>How {percent(overview.test_metrics.accuracy)} was measured.</h2>
              </div>
              <span className="panel-note">FINAL HOLDOUT</span>
            </div>
            <p className="panel-intro">
              Accuracy is the share of predictions that match the known crop
              label. In this curated dataset, the seven measurements contain
              strong patterns associated with the crop labels. The selected{' '}
              {overview.selected_model} correctly classified{' '}
              <strong>{correctPredictions} of {overview.test_rows.toLocaleString()}</strong>{' '}
              held-out examples ({percent(overview.test_metrics.accuracy)}).
              {` The ${overview.test_rows - correctPredictions} remaining examples were misclassified.`}
            </p>
            <div className="accuracy-facts">
              <article className="accuracy-fact">
                <span>01 / Balanced labels</span>
                <h3>{overview.dataset.crop_count} crops × {overview.dataset.samples_per_crop_min} examples</h3>
                <p>Each crop has the same number of rows, so the model cannot get a high score by favoring a majority class.</p>
              </article>
              <article className="accuracy-fact">
                <span>02 / Separate final check</span>
                <h3>{overview.training_rows.toLocaleString()} train · {overview.test_rows} test</h3>
                <p>The stratified test split was held out while models and hyperparameters were selected using training data only.</p>
              </article>
              <article className="accuracy-fact">
                <span>03 / Beat the baseline</span>
                <h3>{baseline ? percent(baseline.cv_accuracy) : '—'} CV accuracy</h3>
                <p>The most-frequent baseline is the floor; tuned models learn patterns across all seven measurements.</p>
              </article>
            </div>
            <p className="footnote">
              Split audit: {overview.dataset.duplicate_rows ?? '—'} exact
              duplicate rows, {overview.dataset.duplicate_measurement_rows ?? '—'} repeated
              measurement rows, and {overview.train_test_shared_measurements ?? '—'} shared
              measurement vectors between training and test.
            </p>
            <p className="footnote">
              High scores describe this fixed dataset and split, not a guarantee
              for a different farm, season, lab method or crop variety. The
              model has no field-trial or yield validation.
            </p>
          </section>

          <section className="content-panel importance-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">What the trees used</p>
                <h2>Signals with the most overall influence.</h2>
              </div>
              <span className="panel-note">GLOBAL FEATURE IMPORTANCE</span>
            </div>
            {importances.length ? (
              <>
                <div className="importance-list">
                  {importances.map((item, index) => (
                    <div className="importance-row" key={item.feature}>
                      <span className="importance-rank">{String(index + 1).padStart(2, '0')}</span>
                      <span className="importance-name">{featureNames[item.feature] || item.feature}</span>
                      <span className="importance-track">
                        <span
                          className="importance-fill"
                          style={{ width: `${(item.importance / maxImportance) * 100}%` }}
                        />
                      </span>
                      <span className="importance-value">{percent(item.importance, 1)}</span>
                    </div>
                  ))}
                </div>
                <p className="footnote">
                  These are global, tree-based importance scores—not causal
                  effects or an explanation of one individual recommendation.
                </p>
              </>
            ) : (
              <p className="panel-intro">
                This selected algorithm does not provide tree-based feature
                importance scores.
              </p>
            )}
          </section>
        </>
      )}

      <aside className="notice-panel">
        <span className="notice-mark" aria-hidden="true">i</span>
        <div>
          <h2>Read the score in context</h2>
          <p>
            These results measure performance on a balanced, bundled dataset.
            Real fields can differ. The app does not calculate yield, profit,
            or a per-recommendation confidence score.
          </p>
        </div>
      </aside>
    </div>
  );
}

export default ModelPage;
