import { useCallback, useEffect, useState } from 'react';
import { api, queryString } from '../../api';

// Loads data from an admin endpoint again whenever the filters change.
export default function useApiList(path, params) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const url = `${path}${queryString(params)}`;

  const load = useCallback(() => {
    let cancelled = false;
    api(url)
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setError('');
      })
      .catch((problem) => {
        if (!cancelled) setError(problem.message);
      });
    return () => {
      cancelled = true;
    };
  }, [url]);

  useEffect(load, [load]);
  return { data, error, reload: load };
}
