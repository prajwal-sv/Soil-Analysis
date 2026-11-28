import React, { useState } from 'react';
import api from '../services/api';

const fields = [
  { name: 'nitrogen', feature: 'N', symbol: 'N', label: 'Nitrogen', min: 0 },
  { name: 'phosphorus', feature: 'P', symbol: 'P', label: 'Phosphorus', min: 0 },
  { name: 'potassium', feature: 'K', symbol: 'K', label: 'Potassium', min: 0 },
  { name: 'temperature', feature: 'temperature', symbol: '°C', label: 'Temperature', min: -50, max: 60 },
  { name: 'humidity', feature: 'humidity', symbol: '%', label: 'Humidity', min: 0, max: 100 },
  { name: 'ph', feature: 'ph', symbol: 'pH', label: 'Soil pH', min: 0, max: 14 },
  { name: 'rainfall', feature: 'rainfall', symbol: 'mm', label: 'Rainfall', min: 0 },
];

const sampleMeasurements = {
  nitrogen: '90',
  phosphorus: '42',
  potassium: '43',
  ph: '6.5',
  rainfall: '203',
  humidity: '82',
  temperature: '21',
};

const emptyForm = Object.keys(sampleMeasurements).reduce((form, name) => {
  form[name] = '';
  return form;
}, {});

function formatRangeValue(value) {
  return Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 });
}

function SoilForm({ setResults, setLoading, setError, loading, featureRanges }) {
  const [formData, setFormData] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((currentData) => ({ ...currentData, [name]: value }));
    setFormErrors((currentErrors) => {
      const nextErrors = { ...currentErrors };
      delete nextErrors[name];
      return nextErrors;
    });
  };

  const loadSample = () => {
    setFormData(sampleMeasurements);
    setFormErrors({});
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = {};
    fields.forEach(({ name, label }) => {
      if (formData[name] === '') {
        errors[name] = `${label} is required`;
      }
    });
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    const measurements = Object.keys(formData).reduce((values, name) => {
      values[name] = Number(formData[name]);
      return values;
    }, {});

    setLoading(true);
    setError(null);
    setResults(null);
    try {
      const response = await api.post('/api/recommend-crop/', measurements);
      setResults(response.data);
    } catch (requestError) {
      console.error('Crop recommendation request failed:', requestError);
      setError(
        requestError.response?.data?.detail
          || 'Could not get a recommendation. Check the API and trained model.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="measurement-card">
      <div className="card-heading">
        <div>
          <p className="eyebrow">01 / Soil profile</p>
          <h2>Enter your measurements</h2>
        </div>
        <button className="sample-button" type="button" onClick={loadSample}>
          Fill a sample <span aria-hidden="true">↗</span>
        </button>
      </div>
      <p className="measurement-note">
        Ranges show values seen in the training dataset, not strict agronomic
        limits. Use matching units; inputs outside those ranges may be unfamiliar
        to the model.
      </p>

      <form onSubmit={handleSubmit}>
        <div className="measurement-grid">
          {fields.map(({ name, feature, symbol, label, min, max }, index) => {
            const range = featureRanges?.[feature];
            return (
              <div
                className="measurement-field"
                key={name}
                style={{ '--stagger': `${index * 45}ms` }}
              >
                <label htmlFor={name}>
                  <span>{label}</span>
                  <span className="field-symbol">{symbol}</span>
                </label>
                <div className={`input-wrap ${formErrors[name] ? 'has-error' : ''}`}>
                  <input
                    type="number"
                    name={name}
                    id={name}
                    value={formData[name]}
                    onChange={handleChange}
                    min={min}
                    max={max}
                    step="any"
                    placeholder="—"
                    required
                    aria-invalid={Boolean(formErrors[name])}
                    aria-describedby={formErrors[name] ? `${name}-error` : undefined}
                  />
                  <span className="input-symbol" aria-hidden="true">{symbol}</span>
                </div>
                <p className="field-hint">
                  {range
                    ? `Dataset: ${formatRangeValue(range.min)}–${formatRangeValue(range.max)}`
                    : 'Dataset range unavailable'}
                  <span> · </span>
                  Example: {sampleMeasurements[name]}
                </p>
                {formErrors[name] && (
                  <p className="field-error" id={`${name}-error`}>
                    {formErrors[name]}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="form-footer">
          <p><span className="required-dot" /> All seven signals are required</p>
          <button className="button button-primary submit-button" type="submit" disabled={loading}>
            {loading ? (
              <>
                <span className="button-spinner" aria-hidden="true" />
                Reading your soil…
              </>
            ) : (
              <>
                Find a crop match <span aria-hidden="true">↗</span>
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}

export default SoilForm;
