import React from 'react';

function ReportNotice({ loading, error }) {
  if (loading) {
    return (
      <div className="report-notice" role="status">
        <span className="loader-ring" aria-hidden="true" />
        <span>Loading the latest evaluation report…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="report-notice report-notice-error" role="alert">
        <span>{error}</span>
        <span>Train the model to generate its evaluation report.</span>
      </div>
    );
  }

  return null;
}

export default ReportNotice;
