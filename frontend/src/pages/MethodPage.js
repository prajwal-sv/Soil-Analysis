import React from 'react';
import PageHeading from '../components/PageHeading';

const stages = [
  {
    number: '01',
    title: 'Measure',
    text: 'Enter N, P, K, temperature, humidity, pH and rainfall for a soil sample.',
    mark: 'x',
  },
  {
    number: '02',
    title: 'Compare',
    text: 'The trained classifier compares those values with patterns learned from labelled examples.',
    mark: '↔',
  },
  {
    number: '03',
    title: 'Recommend',
    text: 'The Random Forest combines votes from its decision trees and returns the most-voted crop.',
    mark: '→',
  },
];

function MethodPage() {
  return (
    <div className="page info-page">
      <PageHeading
        eyebrow="03 / The method"
        title={<>A little math. A lot more <span>clarity.</span></>}
        description="A walk-through of how a measurement becomes a recommendation—and what the evaluation numbers actually mean."
        aside={<span className="page-index">METHOD / 03</span>}
      />

      <section className="method-flow" aria-label="Recommendation process">
        {stages.map((stage, index) => (
          <article
            className="method-step"
            key={stage.number}
            style={{ '--stagger': `${index * 110}ms` }}
          >
            <div className="step-topline">
              <span>{stage.number}</span>
              <span className="step-mark" aria-hidden="true">{stage.mark}</span>
            </div>
            <h2>{stage.title}</h2>
            <p>{stage.text}</p>
          </article>
        ))}
      </section>

      <section className="content-panel math-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">How we score it</p>
            <h2>Accuracy is only one part of the picture.</h2>
          </div>
          <span className="panel-note">EVALUATION / 101</span>
        </div>
        <div className="math-grid">
          <article className="math-card">
            <span className="math-symbol">01</span>
            <h3>Accuracy</h3>
            <code>correct predictions ÷ all predictions</code>
            <p>The share of held-out examples assigned the correct crop.</p>
          </article>
          <article className="math-card">
            <span className="math-symbol">02</span>
            <h3>F1 score</h3>
            <code>2 × (precision × recall) ÷ (precision + recall)</code>
            <p>Balances how often a crop prediction is right with how many examples of that crop are found.</p>
          </article>
          <article className="math-card">
            <span className="math-symbol">03</span>
            <h3>Macro-F1</h3>
            <code>average(F1 for each crop class)</code>
            <p>Gives every crop an equal voice, rather than letting common labels dominate the score.</p>
          </article>
        </div>
      </section>

      <section className="split-panel">
        <article className="content-panel split-card">
          <p className="eyebrow">A fair test</p>
          <h2>Learn on one set. Evaluate on another.</h2>
          <div className="split-visual" aria-label="80 percent training data and 20 percent held-out test data">
            <div className="split-train"><span>80%</span><small>training</small></div>
            <div className="split-test"><span>20%</span><small>held out</small></div>
          </div>
          <p>
            A stratified split keeps each crop represented. The held-out
            examples are not used to select hyperparameters, so they provide a
            cleaner final check.
          </p>
        </article>

        <article className="content-panel split-card">
          <p className="eyebrow">Tune without peeking</p>
          <h2>Five folds, rotated in turn.</h2>
          <div className="fold-visual" aria-label="Five-fold cross-validation diagram">
            {[0, 1, 2, 3, 4].map((fold) => (
              <div className="fold-row" key={fold}>
                <span>Fold {fold + 1}</span>
                <div className="fold-cells">
                  {[0, 1, 2, 3, 4].map((cell) => (
                    <i
                      className={cell === fold ? 'fold-cell is-validation' : 'fold-cell'}
                      key={cell}
                    />
                  ))}
                </div>
                <small>{fold === 0 ? 'validation' : 'training'}</small>
              </div>
            ))}
          </div>
          <p>
            Grid search tests parameter combinations across five stratified
            folds. Macro-F1 chooses the winner; accuracy breaks a tie.
          </p>
        </article>
      </section>

      <aside className="notice-panel">
        <span className="notice-mark" aria-hidden="true">!</span>
        <div>
          <h2>What the recommendation does—and doesn’t—explain</h2>
          <p>
            The model predicts a crop label from learned correlations. It
            doesn’t prove that any one measurement caused the recommendation,
            and it doesn’t replace local agronomy or field trials.
          </p>
        </div>
      </aside>
    </div>
  );
}

export default MethodPage;
