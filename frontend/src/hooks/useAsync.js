import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../utils/errors';

/**
 * Runs an async loader and tracks { data, loading, error }.
 * Re-runs whenever `deps` change; ignores results from outdated runs.
 * `reload()` runs it again (e.g. a "Try again" button), `setData` allows optimistic updates.
 */
export function useAsync(loader, deps = []) {
  const [state, setState] = useState({ data: undefined, loading: true, error: null });
  const runId = useRef(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- callers control re-runs through `deps`
  const load = useCallback(loader, deps);

  const run = useCallback(async () => {
    runId.current += 1;
    const id = runId.current;
    setState((current) => ({ ...current, loading: true, error: null }));
    try {
      const data = await load();
      if (id === runId.current) setState({ data, loading: false, error: null });
    } catch (error) {
      if (id === runId.current) {
        setState((current) => ({ ...current, loading: false, error: getErrorMessage(error) }));
      }
    }
  }, [load]);

  useEffect(() => {
    run();
  }, [run]);

  const setData = useCallback((updater) => {
    setState((current) => ({
      ...current,
      data: typeof updater === 'function' ? updater(current.data) : updater,
    }));
  }, []);

  return { ...state, reload: run, setData };
}
