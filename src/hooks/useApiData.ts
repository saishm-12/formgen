/**
 * useApiData — fetches and manages API-driven field options.
 *
 * Handles loading states, errors, caching, and cascading dependencies.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import type { DataSource, FieldOption } from '../types/form';
import { fetchApiOptions, clearApiCache } from '../services/api';

interface ApiDataState {
  options: FieldOption[];
  loading: boolean;
  error: string | null;
}

export function useApiData(
  dataSource: DataSource | undefined,
  dependsValues?: Record<string, unknown>,
) {
  const [state, setState] = useState<ApiDataState>({
    options: [],
    loading: false,
    error: null,
  });

  // Track previous depends values to detect changes
  const prevDependsRef = useRef<string>('');

  const fetchData = useCallback(async () => {
    if (!dataSource || dataSource.type === 'static') {
      setState({ options: dataSource?.options || [], loading: false, error: null });
      return;
    }

    if (!dataSource.url) {
      setState({ options: [], loading: false, error: null });
      return;
    }

    // If there are dependencies, wait until all have values
    if (dataSource.dependsOn?.length) {
      const allDepsResolved = dataSource.dependsOn.every((dep) => {
        const val = dependsValues?.[dep];
        return val !== undefined && val !== null && val !== '';
      });
      if (!allDepsResolved) {
        setState({ options: [], loading: false, error: null });
        return;
      }
    }

    setState((prev) => ({ ...prev, loading: true, error: null }));

    const result = await fetchApiOptions(dataSource, dependsValues);

    setState({
      options: result.data,
      loading: false,
      error: result.error,
    });
  }, [dataSource, dependsValues]);

  useEffect(() => {
    const dependsKey = JSON.stringify(dependsValues || {});

    // Re-fetch when depends values change
    if (dependsKey !== prevDependsRef.current) {
      prevDependsRef.current = dependsKey;
      // Clear cache for this URL when dependencies change
      if (dataSource?.url) {
        clearApiCache(dataSource.url);
      }
    }

    fetchData();
  }, [fetchData]);

  const refetch = useCallback(() => {
    if (dataSource?.url) {
      clearApiCache(dataSource.url);
    }
    fetchData();
  }, [dataSource, fetchData]);

  return { ...state, refetch };
}
