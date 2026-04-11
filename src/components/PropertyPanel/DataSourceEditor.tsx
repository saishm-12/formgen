/**
 * DataSourceEditor — configures API/static data binding for select/radio/checkbox fields.
 *
 * Supports:
 * - Static options (inline list)
 * - API endpoint with GET/POST, labelKey/valueKey mapping
 * - Cascading dependencies (dependsOn other fields)
 */

import { useState } from 'react';
import { useFormStore } from '../../store/formStore';
import type { DataSource, DataSourceType } from '../../types/form';
import { Database, Globe, Link2, Plus, Trash2 } from 'lucide-react';

interface Props {
  tabId: string;
  sectionId: string;
  fieldId: string;
  dataSource?: DataSource;
}

export function DataSourceEditor({ tabId, sectionId, fieldId, dataSource }: Props) {
  const { updateFieldDataSource, updateField, getAllFields } = useFormStore();
  const allFields = getAllFields();
  const [showAdvanced, setShowAdvanced] = useState(false);

  const currentType: DataSourceType = dataSource?.type ?? 'static';

  const setDataSource = (updates: Partial<DataSource>) => {
    updateFieldDataSource(tabId, sectionId, fieldId, { ...dataSource, type: currentType, ...updates } as DataSource);
  };

  const switchType = (type: DataSourceType) => {
    if (type === 'static') {
      updateFieldDataSource(tabId, sectionId, fieldId, undefined);
    } else {
      updateFieldDataSource(tabId, sectionId, fieldId, {
        type,
        url: dataSource?.url ?? '',
        method: 'GET',
        labelKey: dataSource?.labelKey ?? 'name',
        valueKey: dataSource?.valueKey ?? 'id',
      });
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Data Source</label>
      </div>

      {/* Type selector */}
      <div className="flex gap-1 bg-gray-100 rounded-lg p-0.5">
        {([
          { value: 'static' as DataSourceType, label: 'Static', icon: Database },
          { value: 'api' as DataSourceType, label: 'API', icon: Globe },
        ]).map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            onClick={() => switchType(value)}
            className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              currentType === value
                ? 'bg-white text-gray-800 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Icon size={12} />
            {label}
          </button>
        ))}
      </div>

      {/* Static — managed via inline options in FieldRenderer, so just a note */}
      {currentType === 'static' && (
        <div className="text-xs text-gray-400 italic">
          Options are managed in the field's inline options editor (click the field card).
        </div>
      )}

      {/* API Configuration */}
      {currentType === 'api' && (
        <div className="space-y-2.5">
          {/* URL */}
          <div>
            <label className="text-[10px] text-gray-500 font-medium">Endpoint URL</label>
            <input
              type="text"
              value={dataSource?.url ?? ''}
              onChange={(e) => setDataSource({ url: e.target.value })}
              className="w-full mt-0.5 px-2 py-1.5 border border-gray-200 rounded text-xs font-mono focus:outline-none focus:border-blue-400"
              placeholder="https://api.example.com/options"
            />
          </div>

          {/* Method */}
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="text-[10px] text-gray-500 font-medium">Method</label>
              <select
                value={dataSource?.method ?? 'GET'}
                onChange={(e) => setDataSource({ method: e.target.value as 'GET' | 'POST' })}
                className="w-full mt-0.5 px-2 py-1.5 border border-gray-200 rounded text-xs focus:outline-none focus:border-blue-400 bg-white"
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
              </select>
            </div>
            <div className="flex-1">
              <label className="text-[10px] text-gray-500 font-medium">Label Key</label>
              <input
                type="text"
                value={dataSource?.labelKey ?? 'name'}
                onChange={(e) => setDataSource({ labelKey: e.target.value })}
                className="w-full mt-0.5 px-2 py-1.5 border border-gray-200 rounded text-xs font-mono focus:outline-none focus:border-blue-400"
                placeholder="name"
              />
            </div>
            <div className="flex-1">
              <label className="text-[10px] text-gray-500 font-medium">Value Key</label>
              <input
                type="text"
                value={dataSource?.valueKey ?? 'id'}
                onChange={(e) => setDataSource({ valueKey: e.target.value })}
                className="w-full mt-0.5 px-2 py-1.5 border border-gray-200 rounded text-xs font-mono focus:outline-none focus:border-blue-400"
                placeholder="id"
              />
            </div>
          </div>

          {/* Depends On (cascading) */}
          <div>
            <div className="flex items-center justify-between">
              <label className="text-[10px] text-gray-500 font-medium flex items-center gap-1">
                <Link2 size={10} /> Depends On (Cascading)
              </label>
              <button
                onClick={() => {
                  const deps = dataSource?.dependsOn ?? [];
                  setDataSource({ dependsOn: [...deps, ''] });
                }}
                className="text-[10px] text-blue-600 hover:text-blue-700 font-medium"
              >
                + Add
              </button>
            </div>
            {(dataSource?.dependsOn ?? []).length === 0 && (
              <div className="text-[10px] text-gray-400 italic mt-0.5">No dependencies — loads independently</div>
            )}
            {(dataSource?.dependsOn ?? []).map((dep, i) => (
              <div key={i} className="flex items-center gap-1 mt-1">
                <select
                  value={dep}
                  onChange={(e) => {
                    const deps = [...(dataSource?.dependsOn ?? [])];
                    deps[i] = e.target.value;
                    setDataSource({ dependsOn: deps });
                  }}
                  className="flex-1 px-1.5 py-1 border border-gray-200 rounded text-[11px] focus:outline-none focus:border-blue-400 bg-white"
                >
                  <option value="">Select field...</option>
                  {allFields
                    .filter(({ field: f }) => f.id !== fieldId)
                    .map(({ field: f }) => (
                      <option key={f.id} value={f.fieldCode || f.id}>{f.label}</option>
                    ))}
                </select>
                <button
                  onClick={() => {
                    const deps = (dataSource?.dependsOn ?? []).filter((_, j) => j !== i);
                    setDataSource({ dependsOn: deps.length > 0 ? deps : undefined });
                  }}
                  className="p-0.5 text-gray-300 hover:text-red-500"
                >
                  <Trash2 size={11} />
                </button>
              </div>
            ))}
          </div>

          {/* Advanced: Headers & Params */}
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="text-[10px] text-gray-500 hover:text-gray-700 font-medium"
          >
            {showAdvanced ? '▾ Hide Advanced' : '▸ Show Advanced (Headers & Params)'}
          </button>

          {showAdvanced && (
            <div className="space-y-2 pl-2 border-l-2 border-gray-100">
              {/* Headers */}
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-[10px] text-gray-500 font-medium">Headers</label>
                  <button
                    onClick={() => setDataSource({ headers: { ...dataSource?.headers, '': '' } })}
                    className="text-[10px] text-blue-600 font-medium"
                  >
                    + Add
                  </button>
                </div>
                {Object.entries(dataSource?.headers ?? {}).map(([key, val], i) => (
                  <div key={i} className="flex items-center gap-1 mt-1">
                    <input
                      type="text"
                      value={key}
                      onChange={(e) => {
                        const headers = { ...dataSource?.headers };
                        delete headers[key];
                        headers[e.target.value] = val;
                        setDataSource({ headers });
                      }}
                      className="flex-1 px-1.5 py-1 border border-gray-200 rounded text-[11px] font-mono focus:outline-none focus:border-blue-400"
                      placeholder="key"
                    />
                    <input
                      type="text"
                      value={val}
                      onChange={(e) => setDataSource({ headers: { ...dataSource?.headers, [key]: e.target.value } })}
                      className="flex-1 px-1.5 py-1 border border-gray-200 rounded text-[11px] font-mono focus:outline-none focus:border-blue-400"
                      placeholder="value"
                    />
                    <button
                      onClick={() => {
                        const headers = { ...dataSource?.headers };
                        delete headers[key];
                        setDataSource({ headers: Object.keys(headers).length > 0 ? headers : undefined });
                      }}
                      className="p-0.5 text-gray-300 hover:text-red-500"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                ))}
              </div>

              {/* Params */}
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-[10px] text-gray-500 font-medium">Query Params</label>
                  <button
                    onClick={() => setDataSource({ params: { ...dataSource?.params, '': '' } })}
                    className="text-[10px] text-blue-600 font-medium"
                  >
                    + Add
                  </button>
                </div>
                {Object.entries(dataSource?.params ?? {}).map(([key, val], i) => (
                  <div key={i} className="flex items-center gap-1 mt-1">
                    <input
                      type="text"
                      value={key}
                      onChange={(e) => {
                        const params = { ...dataSource?.params };
                        delete params[key];
                        params[e.target.value] = val;
                        setDataSource({ params });
                      }}
                      className="flex-1 px-1.5 py-1 border border-gray-200 rounded text-[11px] font-mono focus:outline-none focus:border-blue-400"
                      placeholder="key"
                    />
                    <input
                      type="text"
                      value={val}
                      onChange={(e) => setDataSource({ params: { ...dataSource?.params, [key]: e.target.value } })}
                      className="flex-1 px-1.5 py-1 border border-gray-200 rounded text-[11px] font-mono focus:outline-none focus:border-blue-400"
                      placeholder="value"
                    />
                    <button
                      onClick={() => {
                        const params = { ...dataSource?.params };
                        delete params[key];
                        setDataSource({ params: Object.keys(params).length > 0 ? params : undefined });
                      }}
                      className="p-0.5 text-gray-300 hover:text-red-500"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
