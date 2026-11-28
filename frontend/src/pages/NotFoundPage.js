import React from 'react';
import { Link } from 'react-router-dom';

function NotFoundPage() {
  return (
    <section className="not-found-panel">
      <p className="eyebrow">404 / Field not found</p>
      <h1>This path hasn’t been planted.</h1>
      <Link className="button button-primary" to="/">Back to recommendations</Link>
    </section>
  );
}

export default NotFoundPage;
