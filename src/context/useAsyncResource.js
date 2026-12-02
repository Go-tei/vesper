import { useEffect, useState } from 'react';

export function useAsyncResource(load) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!load) return;
    const controller = new AbortController();
    const { signal } = controller;
    load({ signal }).then(
      (data) => {
        if (!signal.aborted) setResult({ load, version, data });
      },
      (error) => {
        if (!signal.aborted) setResult({ load, version, error });
      },
    );
    return () => controller.abort();
  }, [load, version]);

  const current = result && result.load === load && result.version === version ? result : null;
  return {
    data: current?.data,
    error: current?.error,
    loading: Boolean(load && !current),
    retry: () => setVersion((previous) => previous + 1),
  };
}
