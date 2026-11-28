import React from 'react';

const Results = ({ results, loading, error }) => {
  if (loading) {
    return <p className="loading">Finding the best crop for these measurements...</p>;
  }

  if (error) {
    return <p className="error-message" role="alert">{error}</p>;
  }

  if (!results) {
    return (
      <div>
        <h2 className="results-title">Recommendation</h2>
        <p className="empty-results">
          Enter your soil measurements to get a crop recommendation.
        </p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="results-title">Recommended Crop</h2>
      <div className="recommended-crop">
        <p className="crop-value">{results.recommended_crop}</p>
        <p className="model-name">Model used: {results.model_name}</p>
      </div>
    </div>
  );
};

export default Results;
