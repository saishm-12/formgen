/**
 * PropertyPanel — right-side configuration panel for the selected field.
 *
 * Tabs: General | Validation | Conditions | Data Source
 * Shows all configurable properties for the currently selected field.
 */

import { useState, useEffect } from 'react';
import { useFormStore } from '../../store/formStore';
import { componentRegistry } from '../../registry/componentRegistry';
import { ValidationEditor } from './ValidationEditor';
import { ConditionalLogicEditor } from './ConditionalLogicEditor';
import { DataSourceEditor } from './DataSourceEditor';
import type { ColSpan, TypeConfig } from '../../types/form';
import {
  X, Settings, ShieldCheck, Zap, Database,
  Type, Hash, Calendar, ChevronDown, ToggleRight,
  Plus, GripVertical, Trash2,
} from 'lucide-react';

const COL_SPAN_OPTIONS: { value: ColSpan; label: string }[] = [
  { value: 4, label: '4 (33%)' },
  { value: 6, label: '6 (50%)' },
  { value: 8, label: '8 (66%)' },
  { value: 12, label: '12 (100%)' },
];

const PANEL_TABS = [
  { id: 'general', label: 'General', icon: Settings },
  { id: 'validation', label: 'Validation', icon: ShieldCheck },
  { id: 'conditions', label: 'Conditions', icon: Zap },
  { id: 'datasource', label: 'Data Source', icon: Database },
] as const;

type PanelTab = typeof PANEL_TABS[number]['id'];

// Types that support data source binding
const DATA_SOURCE_TYPES = new Set(['select', 'multiselect', 'radio', 'checkbox', 'radio-clubbed']);

// Types with icon display in header
const TYPE_ICONS: Record<string, typeof Type> = {
  input: Type, preset: Hash, selection: ChevronDown,
  date: Calendar, special: ToggleRight, layout: Settings,
  upload: Settings, display: Type,
};

export function PropertyPanel() {
  const { selectedField, clearSelection, getSelectedField, updateField, setFieldColSpan, addFieldOption, removeFieldOption, updateFieldOption } = useFormStore();
  const [activeTab, setActiveTab] = useState<PanelTab>('general');

  const sel = getSelectedField();

  // Reset tab when selection changes
  useEffect(() => { setActiveTab('general'); }, [selectedField?.fieldId]);

  if (!sel || !selectedField) return null;

  const { field } = sel;
  const { tabId, sectionId } = selectedField;
  const entry = componentRegistry[field.type];
  const typeConfigKeys = entry?.typeConfigKeys ?? [];
  const showDataSource = DATA_SOURCE_TYPES.has(field.type);
  const CategoryIcon = TYPE_ICONS[entry?.category ?? 'input'] ?? Settings;

  const update = (updates: Record<string, unknown>) => updateField(tabId, sectionId, field.id, updates);
  const setTC = (patch: Partial<TypeConfig>) => update({ typeConfig: { ...(field.typeConfig || {}), ...patch } });

  // Filter visible tabs
  const visibleTabs = PANEL_TABS.filter((t) => {
    if (t.id === 'datasource') return showDataSource;
    return true;
  });

  return (
    <div className="w-[340px] border-l border-gray-200 bg-white flex flex-col shrink-0 min-h-0 overflow-hidden">
      {/* ── Header ── */}
      <div className="px-4 py-3 border-b border-gray-200 bg-gray-50 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center">
              <CategoryIcon size={14} className="text-blue-600" />
            </div>
            <div>
              <div className="text-sm font-semibold text-gray-800 leading-tight">{field.label || 'Untitled'}</div>
              <div className="text-[10px] text-gray-400">{entry?.builderLabel ?? field.type} &middot; {entry?.gelComponent}</div>
            </div>
          </div>
          <button onClick={clearSelection} className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded">
            <X size={14} />
          </button>
        </div>
      </div>

      {/* ── Tab bar ── */}
      <div className="flex border-b border-gray-200 bg-white shrink-0">
        {visibleTabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex-1 flex items-center justify-center gap-1 px-2 py-2.5 text-[11px] font-medium transition-colors relative ${activeTab === t.id ? 'text-blue-600' : 'text-gray-400 hover:text-gray-600'
                }`}
            >
              <Icon size={12} />
              {t.label}
              {activeTab === t.id && (
                <div className="absolute bottom-0 left-2 right-2 h-0.5 bg-blue-600 rounded-t" />
              )}
            </button>
          );
        })}
      </div>

      {/* ── Content ── */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">

        {/* ════════ GENERAL ════════ */}
        {activeTab === 'general' && (
          <>
            {/* Label */}
            <FieldGroup label="Label">
              <input
                type="text"
                value={field.label}
                onChange={(e) => update({ label: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-gray-200 rounded-md text-sm focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100"
              />
            </FieldGroup>

            {/* Field Code */}
            <FieldGroup label="Field Code" hint="Unique identifier for this field in form data">
              <input
                type="text"
                value={field.fieldCode ?? ''}
                onChange={(e) => update({ fieldCode: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-gray-200 rounded-md text-sm font-mono focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100"
                placeholder="auto-generated from label"
              />
            </FieldGroup>

            {/* Placeholder */}
            <FieldGroup label="Placeholder">
              <input
                type="text"
                value={field.placeholder ?? ''}
                onChange={(e) => update({ placeholder: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-gray-200 rounded-md text-sm focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100"
                placeholder={['select', 'multiselect'].includes(field.type) ? `Select ${field.label}` : `Enter ${field.label}`}
              />
            </FieldGroup>

            {/* Tooltip */}
            <FieldGroup label="Tooltip" hint="Shows as info icon next to label">
              <input
                type="text"
                value={field.tooltip ?? ''}
                onChange={(e) => update({ tooltip: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-gray-200 rounded-md text-sm focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100"
                placeholder="Hover help text..."
              />
            </FieldGroup>

            {/* Help Text */}
            <FieldGroup label="Help Text" hint="Displays below the field">
              <input
                type="text"
                value={field.helpText ?? ''}
                onChange={(e) => update({ helpText: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-gray-200 rounded-md text-sm focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100"
                placeholder="Additional guidance..."
              />
            </FieldGroup>

            {/* Column Span */}
            <FieldGroup label="Column Span">
              <div className="flex gap-1">
                {COL_SPAN_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setFieldColSpan(tabId, sectionId, field.id, opt.value)}
                    className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-colors ${field.colSpan === opt.value
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </FieldGroup>

            {/* Toggles row */}
            <div className="flex gap-4">
              <ToggleField
                label="Required"
                checked={field.required ?? false}
                onChange={(v) => update({ required: v })}
              />
              <ToggleField
                label="Disabled"
                checked={field.disabled ?? false}
                onChange={(v) => update({ disabled: v })}
              />
              <ToggleField
                label="Read-only"
                checked={field.readOnly ?? false}
                onChange={(v) => update({ readOnly: v })}
              />
            </div>

            {/* ── Default Value ── */}
            <FieldGroup label="Default Value" hint="Initial value when form loads">
              <input
                type="text"
                value={field.defaultValue !== undefined && field.defaultValue !== null ? String(field.defaultValue) : ''}
                onChange={(e) => update({ defaultValue: e.target.value || undefined })}
                className="w-full px-2.5 py-1.5 border border-gray-200 rounded-md text-sm focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100"
                placeholder="Leave empty for none"
              />
            </FieldGroup>

            {/* ── Options Editor (select, radio, checkbox) ── */}
            {DATA_SOURCE_TYPES.has(field.type) && field.options && (
              <div className="pt-2 border-t border-gray-100">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Options</div>
                  <button
                    onClick={() => addFieldOption(tabId, sectionId, field.id)}
                    className="flex items-center gap-0.5 text-[10px] text-blue-500 hover:text-blue-700 font-medium"
                  >
                    <Plus size={10} /> Add
                  </button>
                </div>
                <div className="space-y-1.5">
                  {field.options.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-1.5 group">
                      <GripVertical size={10} className="text-gray-300 shrink-0" />
                      <input
                        type="text"
                        value={opt.label}
                        onChange={(e) => updateFieldOption(tabId, sectionId, field.id, idx, {
                          label: e.target.value,
                          value: e.target.value.toLowerCase().replace(/\s+/g, '_'),
                        })}
                        className="flex-1 px-2 py-1 border border-gray-200 rounded text-xs focus:outline-none focus:border-blue-400"
                        placeholder="Label"
                      />
                      <input
                        type="text"
                        value={opt.value}
                        onChange={(e) => updateFieldOption(tabId, sectionId, field.id, idx, { value: e.target.value })}
                        className="w-24 px-2 py-1 border border-gray-200 rounded text-xs font-mono focus:outline-none focus:border-blue-400"
                        placeholder="Value"
                      />
                      <button
                        onClick={() => removeFieldOption(tabId, sectionId, field.id, idx)}
                        className="p-0.5 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  ))}
                  {field.options.length === 0 && (
                    <div className="text-[10px] text-gray-400 italic py-2 text-center">
                      No options yet. Click "Add" above.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── Type-Specific Config ── */}
            {typeConfigKeys.length > 0 && (
              <div className="pt-2 border-t border-gray-100">
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                  {entry?.builderLabel} Settings
                </div>
                <div className="space-y-2">
                  {typeConfigKeys.map((key) => (
                    <TypeConfigField
                      key={key}
                      configKey={key}
                      value={field.typeConfig?.[key]}
                      onChange={(val) => setTC({ [key]: val })}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* ════════ VALIDATION ════════ */}
        {activeTab === 'validation' && (
          <ValidationEditor
            tabId={tabId}
            sectionId={sectionId}
            fieldId={field.id}
            validators={field.validators ?? []}
          />
        )}

        {/* ════════ CONDITIONS ════════ */}
        {activeTab === 'conditions' && (
          <ConditionalLogicEditor tabId={tabId} targetType="field" targetId={field.id} />
        )}

        {/* ════════ DATA SOURCE ════════ */}
        {activeTab === 'datasource' && showDataSource && (
          <DataSourceEditor
            tabId={tabId}
            sectionId={sectionId}
            fieldId={field.id}
            dataSource={field.dataSource}
          />
        )}
      </div>
    </div>
  );
}

// ─── Sub-components ───

function FieldGroup({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-medium text-gray-600">{label}</label>
      {hint && <div className="text-[10px] text-gray-400 mt-0.5">{hint}</div>}
      <div className="mt-1">{children}</div>
    </div>
  );
}

function ToggleField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-1.5 cursor-pointer select-none">
      <button
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`w-7 h-4 rounded-full transition-colors relative ${checked ? 'bg-blue-600' : 'bg-gray-300'}`}
      >
        <span
          className={`block w-3 h-3 rounded-full bg-white shadow-sm absolute top-0.5 transition-transform ${checked ? 'translate-x-3.5' : 'translate-x-0.5'
            }`}
        />
      </button>
      <span className="text-xs text-gray-600">{label}</span>
    </label>
  );
}

// ─── TypeConfig field renderer ───

const TYPE_CONFIG_LABELS: Record<string, string> = {
  maxLength: 'Max Length', precision: 'Decimal Precision',
  min: 'Min Value', max: 'Max Value', minValue: 'Min Value', maxValue: 'Max Value',
  addon: 'Addon Text', addonPosition: 'Addon Position',
  commaFormat: 'Comma Formatting', allowZero: 'Allow Zero',
  numbersOnly: 'Numbers Only', rows: 'Textarea Rows',
  displayFormat: 'Display Format', disablePast: 'Disable Past Dates',
  disableFuture: 'Disable Future Dates', minDate: 'Min Date', maxDate: 'Max Date',
  fromYear: 'From Year', toYear: 'To Year', length: 'OTP Length',
  vertical: 'Vertical Layout', textCase: 'Text Case', prefix: 'Prefix',
  allowedyears: 'Min Age (years)',
  // Upload
  maxSelectCount: 'Max Files', maxSize: 'Max Size', minSize: 'Min Size',
  allowedExtensions: 'Allowed Extensions', note: 'Note Text',
  buttonText: 'Button Text', showFilename: 'Show Filename',
  tokenYN: 'Token Auth', uploadYN: 'Upload File', previewyn: 'Show Preview',
  validateFileName: 'Validate Filename', expectedFileName: 'Expected Filename',
  // Address
  showHouseNo: 'House No.', showAddress: 'Address', showDistrict: 'District',
  showState: 'State', showTaluka: 'Taluka', showVillageCity: 'Village/City',
  showPincode: 'Pincode', showCountry: 'Country', showPreview: 'Preview',
  // Bank
  btnName: 'Button Name', accountNoFieldShow: 'Account No.', preventEdit: 'Prevent Edit',
  // Collapsible
  defaultActive: 'Expanded by Default', keyId: 'Key ID',
  // Label
  level: 'Heading Level', notes: 'Notes', useDefault: 'Use Default',
  showIcon: 'Show Icon', closable: 'Closable', bulletPoints: 'Bullet Points',
  description: 'Description',
  // OTP
  serviceDtlId: 'Service Detail ID', statusKey: 'Status Key',
  otpLength: 'OTP Length', validitySeconds: 'Validity (sec)',
  resendInterval: 'Resend Interval', maxAttempts: 'Max Attempts',
  showEmailPanel: 'Show Email Panel', showMobilePanel: 'Show Mobile Panel',
  // Survey
  uniqueName: 'Unique Name', talukaid: 'Taluka ID', villageid: 'Village ID',
  showDistrictSurvey: 'Show District',
  // Select
  allowClear: 'Allow Clear',
  // Misc
  onlyDigits: 'Digits Only', allowCopy: 'Allow Copy', allowPaste: 'Allow Paste',
  compact: 'Compact Mode', BtnName: 'Button Name',
};

const BOOLEAN_KEYS = new Set([
  'commaFormat', 'allowZero', 'numbersOnly', 'disablePast', 'disableFuture',
  'vertical', 'showFilename', 'tokenYN', 'uploadYN', 'previewyn',
  'validateFileName', 'showHouseNo', 'showAddress', 'showDistrict',
  'showState', 'showTaluka', 'showVillageCity', 'showPincode', 'showCountry',
  'showPreview', 'accountNoFieldShow', 'preventEdit', 'defaultActive',
  'useDefault', 'showIcon', 'closable', 'bulletPoints',
  'showEmailPanel', 'showMobilePanel', 'showDistrictSurvey',
  'onlyDigits', 'allowCopy', 'allowPaste', 'compact', 'allowClear',
  'showAge',
]);

const SELECT_KEYS: Record<string, { options: { value: string; label: string }[] }> = {
  addonPosition: { options: [{ value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }] },
  textCase: { options: [{ value: '', label: 'None' }, { value: 'uppercase', label: 'UPPERCASE' }, { value: 'lowercase', label: 'lowercase' }] },
};

// Keys whose implicit default is true (matches inline FieldRenderer panel defaults)
const BOOL_TRUE_DEFAULTS = new Set([
  'allowClear',
  'showHouseNo', 'showAddress', 'showDistrict', 'showState',
  'showTaluka', 'showVillageCity', 'showPincode',
  'showIcon', 'accountNoFieldShow', 'defaultActive',
  'onlyDigits', 'previewyn',
]);

function TypeConfigField({
  configKey,
  value,
  onChange,
}: {
  configKey: string;
  value: unknown;
  onChange: (val: unknown) => void;
}) {
  const label = TYPE_CONFIG_LABELS[configKey] ?? configKey;

  // Boolean toggle
  if (BOOLEAN_KEYS.has(configKey)) {
    // When the field has never been set, use the canonical default so both
    // the inline panel and the PropertyPanel agree on the displayed state.
    const boolChecked = value !== undefined ? !!value : BOOL_TRUE_DEFAULTS.has(configKey);
    return (
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-600">{label}</span>
        <button
          role="switch"
          aria-checked={boolChecked}
          onClick={() => onChange(!boolChecked)}
          className={`w-7 h-4 rounded-full transition-colors relative ${boolChecked ? 'bg-blue-600' : 'bg-gray-300'}`}
        >
          <span
            className={`block w-3 h-3 rounded-full bg-white shadow-sm absolute top-0.5 transition-transform ${boolChecked ? 'translate-x-3.5' : 'translate-x-0.5'
              }`}
          />
        </button>
      </div>
    );
  }

  // Select dropdown
  if (configKey in SELECT_KEYS) {
    const { options } = SELECT_KEYS[configKey];
    return (
      <div>
        <label className="text-xs text-gray-600">{label}</label>
        <select
          value={String(value ?? '')}
          onChange={(e) => onChange(e.target.value || null)}
          className="w-full mt-0.5 px-2 py-1 border border-gray-200 rounded text-xs focus:outline-none focus:border-blue-400 bg-white"
        >
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>
    );
  }

  // Number
  if (['maxLength', 'precision', 'min', 'max', 'minValue', 'maxValue', 'rows', 'length',
    'fromYear', 'toYear', 'maxSelectCount', 'level', 'otpLength', 'validitySeconds',
    'resendInterval', 'maxAttempts', 'allowedyears'].includes(configKey)) {
    return (
      <div>
        <label className="text-xs text-gray-600">{label}</label>
        <input
          type="number"
          value={value !== undefined && value !== null ? String(value) : ''}
          onChange={(e) => onChange(e.target.value ? Number(e.target.value) : undefined)}
          className="w-full mt-0.5 px-2 py-1 border border-gray-200 rounded text-xs focus:outline-none focus:border-blue-400"
        />
      </div>
    );
  }

  // String default
  return (
    <div>
      <label className="text-xs text-gray-600">{label}</label>
      <input
        type="text"
        value={String(value ?? '')}
        onChange={(e) => onChange(e.target.value || undefined)}
        className="w-full mt-0.5 px-2 py-1 border border-gray-200 rounded text-xs focus:outline-none focus:border-blue-400"
      />
    </div>
  );
}
