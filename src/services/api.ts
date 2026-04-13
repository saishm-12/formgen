/**
 * API Binding Layer — fetches data for API-driven fields (dropdowns, etc.)
 *
 * Supports:
 * - GET/POST requests to configurable endpoints
 * - Label/value key mapping
 * - Cascading dependencies (dependsOn)
 * - Response caching
 * - Loading and error states
 */

import type { DataSource, FieldOption } from '../types/form';

// ─── Cache ───
const cache = new Map<string, { data: FieldOption[]; timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

function getCacheKey(url: string, params?: Record<string, string>): string {
  const paramStr = params ? JSON.stringify(params) : '';
  return `${url}:${paramStr}`;
}

/**
 * Fetch options from an API data source.
 */
export async function fetchApiOptions(
  dataSource: DataSource,
  dependsValues?: Record<string, unknown>,
): Promise<{ data: FieldOption[]; error: string | null }> {
  if (dataSource.type === 'static') {
    return { data: dataSource.options || [], error: null };
  }

  if (!dataSource.url) {
    return { data: [], error: 'No API URL configured' };
  }

  // Build URL with params
  const url = dataSource.url;
  const params = { ...dataSource.params };

  // Inject dependent field values into params
  if (dataSource.dependsOn && dependsValues) {
    for (const depField of dataSource.dependsOn) {
      const val = dependsValues[depField];
      if (val !== undefined && val !== null) {
        params[depField] = String(val);
      }
    }
  }

  // Check cache
  const cacheKey = getCacheKey(url, params);
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return { data: cached.data, error: null };
  }

  try {
    const method = dataSource.method || 'GET';
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...dataSource.headers,
    };

    let response: Response;
    if (method === 'GET') {
      const queryString = new URLSearchParams(params).toString();
      const fullUrl = queryString ? `${url}?${queryString}` : url;
      response = await fetch(fullUrl, { method, headers });
    } else {
      response = await fetch(url, {
        method,
        headers,
        body: JSON.stringify(params),
      });
    }

    if (!response.ok) {
      return { data: [], error: `API returned ${response.status}` };
    }

    const json = await response.json();
    const rawData = Array.isArray(json) ? json : json.data || json.result || [];
    const labelKey = dataSource.labelKey || 'name';
    const valueKey = dataSource.valueKey || 'id';

    const options: FieldOption[] = rawData.map((item: Record<string, unknown>) => ({
      label: String(item[labelKey] ?? ''),
      value: String(item[valueKey] ?? ''),
    }));

    // Cache the result
    cache.set(cacheKey, { data: options, timestamp: Date.now() });

    return { data: options, error: null };
  } catch (err) {
    return { data: [], error: err instanceof Error ? err.message : 'Failed to fetch data' };
  }
}

/** Clear cache for a specific URL or all entries */
export function clearApiCache(url?: string): void {
  if (url) {
    for (const key of cache.keys()) {
      if (key.startsWith(url)) cache.delete(key);
    }
  } else {
    cache.clear();
  }
}
