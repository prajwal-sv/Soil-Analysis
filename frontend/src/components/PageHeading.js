import React from 'react';

function PageHeading({ eyebrow, title, description, aside }) {
  return (
    <section className="page-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="page-title">{title}</h1>
        <p className="page-description">{description}</p>
      </div>
      {aside && <div className="heading-aside">{aside}</div>}
    </section>
  );
}

export default PageHeading;
