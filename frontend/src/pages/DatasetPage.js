import React from 'react';
import PageHeading from '../components/PageHeading';
import ReportNotice from '../components/ReportNotice';
import StatCard from '../components/StatCard';
import useModelOverview from '../hooks/useModelOverview';

const features = [
  {
    key: 'N',
    name: 'Nitrogen',
    tag: 'NUTRIENT',
    description: 'A nutrient measurement that helps distinguish crop needs.',
  },
  {
    key: 'P',
    name: 'Phosphorus',
    tag: 'NUTRIENT',
    description: 'A second soil nutrient signal used by the classifier.',
  },
  {
    key: 'K',
    name: 'Potassium',
    tag: 'NUTRIENT',
    description: 'A third nutrient input; entered in the dataset’s units.',
  },
  {
    key: 'temperature',
    name: 'Temperature',
    tag: 'CLIMATE',
    description: 'Ambient temperature in degrees Celsius.',
  },
  {
    key: 'humidity',
    name: 'Humidity',
    tag: 'CLIMATE',
    description: 'Relative humidity as a percentage.',
  },
  {
    key: 'ph',
    name: 'pH',
    tag: 'SOIL',
    description: 'A measure of soil acidity or alkalinity.',
  },
  {
    key: 'rainfall',
    name: 'Rainfall',
    tag: 'CLIMATE',
    description: 'Rainfall in millimetres.',
  },
];

function DatasetPage() {
  const { overview, loading, error } = useModelOverview();
  const dataset = overview?.dataset;
  const classCounts = dataset ? Object.entries(dataset.class_counts) : [];
  const highestCount = classCounts.length
    ? Math.max(...classCounts.map(([, count]) => count))
    : 1;
  const balanced = dataset
    && dataset.samples_per_crop_min === dataset.samples_per_crop_max;

  return (
    <div className="page info-page">
      <PageHeading
        eyebrow="01 / The dataset"
        title={<>Every recommendation starts with <span>examples.</span></>}
        description="A transparent look at the measurements and crop labels used to teach and evaluate the model."
        aside={<span className="page-index">DATA / 01</span>}
      />

      <ReportNotice loading={loading} error={error} />
      {dataset && (
        <>
          <section className="stat-grid" aria-label="Dataset summary">
            <StatCard value={dataset.rows.toLocaleString()} label="examples" detail="Rows in the bundled CSV" index={0} />
            <StatCard value={dataset.crop_count} label="crop labels" detail="Classes the model can recommend" index={1} />
            <StatCard value="7" label="input signals" detail="Nutrients, soil and climate" index={2} />
            <StatCard
              value={balanced ? dataset.samples_per_crop_min : `${dataset.samples_per_crop_min}–${dataset.samples_per_crop_max}`}
              label="examples per crop"
              detail={balanced ? 'Balanced across every class' : 'Range across crop classes'}
              index={3}
            />
          </section>

          <section className="content-panel dataset-distribution">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Label distribution</p>
                <h2>One class, one fair share.</h2>
              </div>
              <span className="panel-note">{classCounts.length} crop classes</span>
            </div>
            <p className="panel-intro">
              The bars show the number of examples available for each crop.
              Balanced classes help prevent the model from favoring a label
              simply because it appears more often.
            </p>
            <div className="class-grid">
              {classCounts.map(([crop, count], index) => (
                <div
                  className="class-row"
                  key={crop}
                  style={{ '--stagger': `${index * 24}ms` }}
                >
                  <span className="class-name">{crop}</span>
                  <span className="class-track" aria-hidden="true">
                    <span
                      className="class-fill"
                      style={{ width: `${(count / highestCount) * 100}%` }}
                    />
                  </span>
                  <span className="class-count">{count}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      <section className="content-panel feature-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">What goes in</p>
            <h2>Seven signals from soil to sky.</h2>
          </div>
          <span className="panel-note">FEATURE MAP</span>
        </div>
        <div className="feature-grid">
          {features.map((feature, index) => (
            <article
              className="feature-card"
              key={feature.key}
              style={{ '--stagger': `${index * 55}ms` }}
            >
              <div className="feature-card-top">
                <span className="feature-key">{feature.key}</span>
                <span className="feature-tag">{feature.tag}</span>
              </div>
              <h3>{feature.name}</h3>
              <p>{feature.description}</p>
            </article>
          ))}
        </div>
      </section>

      <aside className="notice-panel">
        <span className="notice-mark" aria-hidden="true">!</span>
        <div>
          <h2>What this dataset can’t tell us</h2>
          <p>
            The model learns patterns in this bundled dataset. It does not
            include every local soil type, variety, season or farming practice,
            so strong test scores here are not a promise of field performance.
          </p>
        </div>
      </aside>
    </div>
  );
}

export default DatasetPage;
