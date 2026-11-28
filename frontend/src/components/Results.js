import React from 'react';

function Results({ results, loading, error }) {
  return (
    <section className={`result-card ${results ? 'has-result' : ''}`} aria-live="polite">
      <div className="card-heading result-heading">
        <div>
          <p className="eyebrow">02 / Model output</p>
          <h2>Your crop match</h2>
        </div>
        <span className={`result-status ${results ? 'status-ready' : ''}`}>
          <span className="pulse-dot" />
          {loading ? 'Updating' : results ? 'Ready' : 'Waiting'}
        </span>
      </div>

      {loading && (
        <div className="result-empty result-loading" role="status">
          <span className="loader-ring" aria-hidden="true" />
          <h3>Reading the signals</h3>
          <p>Comparing your measurements with learned crop patterns.</p>
        </div>
      )}

      {!loading && error && (
        <div className="result-error" role="alert">
          <span className="notice-mark" aria-hidden="true">!</span>
          <div>
            <h3>We couldn’t make a recommendation.</h3>
            <p>{error}</p>
          </div>
        </div>
      )}

      {!loading && !error && !results && (
        <div className="result-empty">
          <div className="empty-glyph" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <h3>Your result will grow here.</h3>
          <p>Submit a soil profile to see the crop selected by the model.</p>
        </div>
      )}

      {!loading && !error && results && (
        <div className="recommendation-result">
          <div className="result-spark" aria-hidden="true">✳</div>
          <p className="result-label">The model’s closest match</p>
          <h3>{results.recommended_crop}</h3>
          <p className="model-badge">
            <span className="badge-dot" />
            {results.model_name}
          </p>
          <p className="result-caveat">
            A pattern-based suggestion—not a yield or confidence estimate.
          </p>
        </div>
      )}
    </section>
  );
}

export default Results;
