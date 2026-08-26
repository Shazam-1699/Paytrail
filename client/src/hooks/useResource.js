import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Minimal data-fetching hook: enough for this app's handful of endpoints
 * without pulling in a query library.
 *
 * Pass a `useCallback`-memoised fetcher — its identity is what decides when the
 * request re-runs (e.g. an invoice list refetching when the status filter
 * changes).
 */
export function useResource(fetcher) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(
    async ({ quiet = false } = {}) => {
      if (!quiet) setLoading(true);
      try {
        const result = await fetcher();
        if (mounted.current) {
          setData(result);
          setError(null);
        }
        return result;
      } catch (err) {
        if (mounted.current) setError(err);
        return null;
      } finally {
        if (mounted.current) setLoading(false);
      }
    },
    [fetcher],
  );

  useEffect(() => {
    load();
  }, [load]);

  return { data, error, loading, reload: load, setData };
}

/**
 * Re-runs a callback when the tab regains focus, and on an interval while the
 * tab is visible. The invoice detail page uses this to notice a webhook-driven
 * status change without the user refreshing.
 */
export function usePollWhileVisible(callback, { intervalMs = 5000, enabled = true } = {}) {
  const savedCallback = useRef(callback);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled) return undefined;

    const run = () => {
      if (document.visibilityState === 'visible') savedCallback.current();
    };

    const timer = setInterval(run, intervalMs);
    window.addEventListener('focus', run);
    document.addEventListener('visibilitychange', run);

    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', run);
      document.removeEventListener('visibilitychange', run);
    };
  }, [intervalMs, enabled]);
}
