import React, { useState } from 'react';
import axios from 'axios';

const fields = [
  { name: 'nitrogen', label: 'Nitrogen (N)', min: 0 },
  { name: 'phosphorus', label: 'Phosphorus (P)', min: 0 },
  { name: 'potassium', label: 'Potassium (K)', min: 0 },
  { name: 'ph', label: 'pH value', min: 0, max: 14 },
  { name: 'rainfall', label: 'Rainfall (mm)', min: 0 },
  { name: 'humidity', label: 'Humidity (%)', min: 0, max: 100 },
  { name: 'temperature', label: 'Temperature (°C)', min: -50, max: 60 },
];

const emptyForm = {
  nitrogen: '',
  phosphorus: '',
  potassium: '',
  ph: '',
  rainfall: '',
  humidity: '',
  temperature: '',
};

const SoilForm = ({ setResults, setLoading, setError, loading }) => {
  const [formData, setFormData] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((currentData) => ({ ...currentData, [name]: value }));
  };

  const validateForm = () => {
    const errors = {};
    fields.forEach(({ name, label }) => {
      if (formData[name] === '') {
        errors[name] = `${label} is required`;
      }
    });
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validateForm()) {
      return;
    }

    const measurements = Object.keys(formData).reduce((values, name) => {
      values[name] = Number(formData[name]);
      return values;
    }, {});
    const apiBaseUrl = (process.env.REACT_APP_API_BASE_URL || '').replace(/\/$/, '');

    setLoading(true);
    setError(null);
    try {
      const response = await axios.post(
        `${apiBaseUrl}/api/recommend-crop/`,
        measurements,
      );
      setResults(response.data);
    } catch (error) {
      console.error('Crop recommendation request failed:', error);
      setError(
        error.response?.data?.detail
          || 'Could not get a recommendation. Check the API and trained model.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2 className="form-title">Enter Soil Measurements</h2>
      <form onSubmit={handleSubmit}>
        {fields.map(({ name, label, min, max }) => (
          <div className="form-group" key={name}>
            <label htmlFor={name} className="form-label">{label}</label>
            <input
              type="number"
              name={name}
              id={name}
              value={formData[name]}
              onChange={handleChange}
              className="form-input"
              min={min}
              max={max}
              step="any"
              required
              aria-invalid={Boolean(formErrors[name])}
            />
            {formErrors[name] && (
              <p className="error-message">{formErrors[name]}</p>
            )}
          </div>
        ))}
        <button type="submit" className="submit-button" disabled={loading}>
          {loading ? 'Finding crop...' : 'Recommend a Crop'}
        </button>
      </form>
    </div>
  );
};

export default SoilForm;
