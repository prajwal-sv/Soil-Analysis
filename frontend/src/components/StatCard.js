import React from 'react';

function StatCard({ value, label, detail, index = 0 }) {
  return (
    <article
      className="stat-card"
      style={{ '--stagger': `${index * 90}ms` }}
    >
      <p className="stat-value">{value}</p>
      <p className="stat-label">{label}</p>
      {detail && <p className="stat-detail">{detail}</p>}
    </article>
  );
}

export default StatCard;
