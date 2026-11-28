import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Results from '../components/Results';
import SoilForm from '../components/SoilForm';
import StatCard from '../components/StatCard';
import useModelOverview from '../hooks/useModelOverview';

function HomePage() {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const overviewState = useModelOverview();
  const overview = overviewState.overview;
  const testAccuracy = overview
    ? `${(overview.test_metrics.accuracy * 100).toFixed(2)}%`
    : '—';

  return (
    <div className="page home-page">
      <section className="hero-section">
        <div className="hero-copy">
          <p className="eyebrow"><span className="pulse-dot" /> Soil intelligence, made practical</p>
          <h1 className="hero-title">
            Better field decisions, <span>rooted in data.</span>
          </h1>
          <p className="hero-description">
            Turn seven soil and climate measurements into a clear crop
            recommendation, backed by a model you can actually understand.
          </p>
          <div className="hero-actions">
            <a className="button button-primary" href="#recommend">
              Explore your soil <span aria-hidden="true">↓</span>
            </a>
            <Link className="button button-quiet" to="/method">
              See how it works <span aria-hidden="true">↗</span>
            </Link>
          </div>
          <p className="hero-footnote">
            <span className="mini-check" aria-hidden="true">✓</span>
            No account needed · Built for informed decisions
          </p>
        </div>

        <div
          className="hero-visual"
          role="img"
          aria-label="Illustration of soil data flowing into a crop model"
        >
          <div className="visual-orbit orbit-one" />
          <div className="visual-orbit orbit-two" />
          <div className="visual-core">
            <svg viewBox="0 0 120 140" role="img" aria-label="Young plant growing from soil">
              <path className="plant-stem" d="M60 102V35" />
              <path className="plant-leaf leaf-left" d="M59 65C38 64 28 54 28 37c17 0 29 8 31 28Z" />
              <path className="plant-leaf leaf-right" d="M61 49c2-18 14-29 31-29 0 18-11 29-31 32Z" />
              <path className="plant-leaf leaf-low" d="M59 84c-17 0-25-8-26-21 14 0 23 6 26 21Z" />
              <path className="plant-ground" d="M23 104h74" />
              <path className="plant-root" d="M60 105v14m0-7-10 8m10-6 10 6" />
            </svg>
          </div>
          <span className="orbit-tag tag-top">N · P · K</span>
          <span className="orbit-tag tag-right">pH 6.5</span>
          <span className="orbit-tag tag-bottom">climate</span>
          <div className="visual-caption">
            <span className="caption-dot" />
            <span>7 signals · one considered recommendation</span>
          </div>
        </div>
      </section>

      <section className="home-metrics" aria-label="Model overview">
        <StatCard
          value={overview ? overview.dataset.rows.toLocaleString() : '—'}
          label="dataset examples"
          detail="In the bundled dataset"
          index={0}
        />
        <StatCard
          value={overview ? overview.dataset.crop_count : '—'}
          label="crop classes"
          detail="Compared across the same split"
          index={1}
        />
        <StatCard
          value={testAccuracy}
          label="held-out accuracy"
          detail={overview ? `${overview.test_rows.toLocaleString()} held-out examples` : 'Final test split'}
          index={2}
        />
        <Link className="metric-link" to="/model">
          Explore model performance <span aria-hidden="true">↗</span>
        </Link>
      </section>

      <section className="workbench-section" id="recommend">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Your field, in focus</p>
            <h2>Start with the soil.</h2>
          </div>
          <p>Enter a sample to see which crop best matches the model’s patterns.</p>
        </div>

        <div className="workbench-grid">
          <SoilForm
            setResults={setResults}
            setLoading={setLoading}
            setError={setError}
            loading={loading}
            featureRanges={overview?.feature_ranges}
          />
          <div className="result-column">
            <Results results={results} loading={loading} error={error} />
            <div className="result-context">
              <span className="context-icon" aria-hidden="true">i</span>
              <p>
                This is a data-based suggestion, not a guarantee of yield.
                Check local conditions and expert advice before planting.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="next-steps">
        <div>
          <p className="eyebrow">Go beyond the prediction</p>
          <h2>See what the model learned.</h2>
        </div>
        <div className="next-links">
          <Link to="/dataset">Explore the dataset <span aria-hidden="true">↗</span></Link>
          <Link to="/model">Compare the algorithms <span aria-hidden="true">↗</span></Link>
          <Link to="/method">Understand the math <span aria-hidden="true">↗</span></Link>
        </div>
      </section>
    </div>
  );
}

export default HomePage;
