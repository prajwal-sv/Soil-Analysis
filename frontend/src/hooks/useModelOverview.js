import { useEffect, useState } from 'react';
import api from '../services/api';

function useModelOverview() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;

    api.get('/api/model-overview/')
      .then((response) => {
        if (active) {
          setOverview(response.data);
          setError(null);
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.detail
              || 'Model evaluation data is not available right now.',
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return { overview, loading, error };
}

export default useModelOverview;
