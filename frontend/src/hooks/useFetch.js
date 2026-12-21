import { useCallback, useEffect, useRef, useState } from 'react';

// Hook générique : exécute une fonction async et expose data / loading / error / reload.
export default function useFetch(fn, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const run = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fnRef.current()
      .then((d) => !cancelled && setData(d))
      .catch((e) => !cancelled && setError(e.message || 'Erreur'))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(run, deps);

  return { data, setData, loading, error, reload: run };
}
