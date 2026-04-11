/**
 * ValidationEditor — configures field-level validation rules.
 *
 * Supports: required, min/max length, min/max value, regex, preset (PAN/AADHAAR/etc.), custom.
 */

import { useState } from 'react';
import { useFormStore } from '../../store/formStore';
import type { FieldValidator, ValidatorType } from '../../types/form';
import { Plus, Trash2, ChevronDown, ChevronUp } from 'lucide-react';

const VALIDATOR_OPTIONS: { value: ValidatorType; label: string; group: string }[] = [
  { value: 'REQUIRED', label: 'Required', group: 'Basic' },
  { value: 'MIN_LENGTH', label: 'Min Length', group: 'Text' },
  { value: 'MAX_LENGTH', label: 'Max Length', group: 'Text' },
  { value: 'REGEX', label: 'Regex Pattern', group: 'Text' },
  { value: 'MIN_VALUE', label: 'Min Value', group: 'Number' },
  { value: 'MAX_VALUE', label: 'Max Value', group: 'Number' },
  { value: 'EMAIL', label: 'Email Format', group: 'Preset' },
  { value: 'MOBILE', label: 'Mobile Number', group: 'Preset' },
  { value: 'PAN', label: 'PAN Number', group: 'Preset' },
  { value: 'AADHAAR', label: 'Aadhaar Number', group: 'Preset' },
  { value: 'PINCODE', label: 'Pincode', group: 'Preset' },
  { value: 'DATE_MIN', label: 'Min Date', group: 'Date' },
  { value: 'DATE_MAX', label: 'Max Date', group: 'Date' },
  { value: 'CUSTOM', label: 'Custom Function', group: 'Advanced' },
];

interface Props {
  tabId: string;
  sectionId: string;
  fieldId: string;
  validators: FieldValidator[];
}

export function ValidationEditor({ tabId, sectionId, fieldId, validators }: Props) {
  const { addFieldValidator, updateFieldValidator, removeFieldValidator } = useFormStore();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const handleAdd = (type: ValidatorType) => {
    const option = VALIDATOR_OPTIONS.find((o) => o.value === type);
    addFieldValidator(tabId, sectionId, fieldId, {
      type,
      message: getDefaultMessage(type),
      value: getDefaultValue(type),
    });
    setShowAdd(false);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Validation Rules</label>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium"
        >
          <Plus size={12} /> Add Rule
        </button>
      </div>

      {/* Add dropdown */}
      {showAdd && (
        <div className="border border-blue-200 rounded-lg bg-blue-50/50 p-2 space-y-1 max-h-48 overflow-y-auto">
          {groupBy(VALIDATOR_OPTIONS, 'group').map(([group, items]) => (
            <div key={group}>
              <div className="text-[10px] font-semibold text-gray-400 uppercase px-1 pt-1">{group}</div>
              {items.map((opt) => {
                const exists = validators.some((v) => v.type === opt.value);
                return (
                  <button
                    key={opt.value}
                    onClick={() => handleAdd(opt.value)}
                    disabled={exists}
                    className={`w-full text-left px-2 py-1 rounded text-xs transition-colors ${
                      exists
                        ? 'text-gray-300 cursor-not-allowed'
                        : 'text-gray-700 hover:bg-blue-100'
                    }`}
                  >
                    {opt.label}
                    {exists && <span className="text-[10px] ml-1">(added)</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {/* Validator list */}
      {validators.length === 0 && !showAdd && (
        <div className="text-xs text-gray-400 italic py-2">No validation rules configured</div>
      )}

      {validators.map((v) => {
        const expanded = expandedId === v.id;
        const label = VALIDATOR_OPTIONS.find((o) => o.value === v.type)?.label ?? v.type;
        return (
          <div key={v.id} className="border border-gray-200 rounded-lg bg-white overflow-hidden">
            <div
              className="flex items-center justify-between px-3 py-2 cursor-pointer hover:bg-gray-50"
              onClick={() => setExpandedId(expanded ? null : v.id)}
            >
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                <span className="text-xs font-medium text-gray-700">{label}</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={(e) => { e.stopPropagation(); removeFieldValidator(tabId, sectionId, fieldId, v.id); }}
                  className="p-0.5 text-gray-300 hover:text-red-500"
                >
                  <Trash2 size={12} />
                </button>
                {expanded ? <ChevronUp size={12} className="text-gray-400" /> : <ChevronDown size={12} className="text-gray-400" />}
              </div>
            </div>
            {expanded && (
              <div className="px-3 pb-3 pt-1 space-y-2 border-t border-gray-100">
                {/* Message */}
                <div>
                  <label className="text-[10px] text-gray-500 font-medium">Error Message</label>
                  <input
                    type="text"
                    value={v.message}
                    onChange={(e) => updateFieldValidator(tabId, sectionId, fieldId, v.id, { message: e.target.value })}
                    className="w-full mt-0.5 px-2 py-1 border border-gray-200 rounded text-xs focus:outline-none focus:border-blue-400"
                    placeholder="Error message..."
                  />
                </div>

                {/* Value config — depends on type */}
                {(v.type === 'MIN_LENGTH' || v.type === 'MAX_LENGTH' || v.type === 'MIN_VALUE' || v.type === 'MAX_VALUE') && (
                  <div>
                    <label className="text-[10px] text-gray-500 font-medium">Value</label>
                    <input
                      type="number"
                      value={v.value?.value ?? ''}
                      onChange={(e) => updateFieldValidator(tabId, sectionId, fieldId, v.id, {
                        value: { ...v.value, value: Number(e.target.value) },
                      })}
                      className="w-full mt-0.5 px-2 py-1 border border-gray-200 rounded text-xs focus:outline-none focus:border-blue-400"
                    />
                  </div>
                )}

                {v.type === 'REGEX' && (
                  <div>
                    <label className="text-[10px] text-gray-500 font-medium">Pattern</label>
                    <input
                      type="text"
                      value={v.value?.pattern ?? ''}
                      onChange={(e) => updateFieldValidator(tabId, sectionId, fieldId, v.id, {
                        value: { ...v.value, pattern: e.target.value },
                      })}
                      className="w-full mt-0.5 px-2 py-1 border border-gray-200 rounded text-xs font-mono focus:outline-none focus:border-blue-400"
                      placeholder="^[A-Z]+$"
                    />
                  </div>
                )}

                {v.type === 'CUSTOM' && (
                  <div>
                    <label className="text-[10px] text-gray-500 font-medium">Validator Function</label>
                    <textarea
                      value={v.value?.fn ?? ''}
                      onChange={(e) => updateFieldValidator(tabId, sectionId, fieldId, v.id, {
                        value: { ...v.value, fn: e.target.value },
                      })}
                      className="w-full mt-0.5 px-2 py-1 border border-gray-200 rounded text-xs font-mono focus:outline-none focus:border-blue-400 h-16"
                      placeholder="(rule, value) => { ... }"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Helpers ──

function getDefaultMessage(type: ValidatorType): string {
  const map: Partial<Record<ValidatorType, string>> = {
    REQUIRED: 'This field is required',
    MIN_LENGTH: 'Too short',
    MAX_LENGTH: 'Too long',
    MIN_VALUE: 'Value is too low',
    MAX_VALUE: 'Value is too high',
    REGEX: 'Invalid format',
    EMAIL: 'Please enter a valid email address',
    MOBILE: 'Please enter a valid 10-digit mobile number',
    PAN: 'Please enter a valid PAN number',
    AADHAAR: 'Aadhaar number must be 12 digits',
    PINCODE: 'Pincode must be 6 digits',
    DATE_MIN: 'Date is too early',
    DATE_MAX: 'Date is too late',
    CUSTOM: 'Validation failed',
  };
  return map[type] ?? 'Invalid value';
}

function getDefaultValue(type: ValidatorType): FieldValidator['value'] {
  if (['MIN_LENGTH', 'MAX_LENGTH'].includes(type)) return { value: 1 };
  if (['MIN_VALUE', 'MAX_VALUE'].includes(type)) return { value: 0 };
  if (type === 'REGEX') return { pattern: '' };
  if (type === 'CUSTOM') return { fn: '' };
  return undefined;
}

function groupBy<T>(arr: T[], key: keyof T): [string, T[]][] {
  const map = new Map<string, T[]>();
  for (const item of arr) {
    const k = String(item[key]);
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(item);
  }
  return Array.from(map.entries());
}
