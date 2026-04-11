/**
 * RepeaterConfigEditor — modal for configuring a repeatable section.
 *
 * Edits the section.repeaterConfig object that drives the
 * <UI.Table.ModalDataTable> codegen output.
 */

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Settings } from 'lucide-react';
import type { Section, RepeaterConfig, RepeaterAction } from '../../types/form';
import { useFormStore } from '../../store/formStore';
import { labelToFieldCode } from '../../registry/componentRegistry';

interface Props {
  open: boolean;
  onClose: () => void;
  tabId: string;
  section: Section;
}

const ALL_ACTIONS: RepeaterAction[] = ['edit', 'delete', 'view'];

// Defaults applied when a section is first made repeatable and has no config yet
function defaultConfig(section: Section): RepeaterConfig {
  return {
    addButtonLabel: `Add ${section.title || 'Row'}`,
    modalTitle: section.title || 'Details',
    modalWidth: '80%',
    allowedActions: ['edit', 'delete'],
    excludedColumns: [],
    filterDisable: true,
    showAddButton: true,
    controlled: true,
    pageSize: 5,
    emptyTextMsg: `No ${section.title || 'details'} added. Click the Add button above to add.`,
    showSaveAndClose: true,
    showSaveAndAddMore: true,
    showClose: true,
  };
}

export function RepeaterConfigEditor({ open, onClose, tabId, section }: Props) {
  const { updateSection } = useFormStore();
  const [cfg, setCfg] = useState<RepeaterConfig>(() => ({
    ...defaultConfig(section),
    ...(section.repeaterConfig ?? {}),
  }));

  // Re-sync when a different section is opened; merge defaults to cover older configs
  useEffect(() => {
    if (open) {
      setCfg({ ...defaultConfig(section), ...(section.repeaterConfig ?? {}) });
    }
  }, [open, section.id]);

  if (!open) return null;

  const save = () => {
    updateSection(tabId, section.id, { repeaterConfig: cfg });
    onClose();
  };

  const patch = (p: Partial<RepeaterConfig>) => setCfg((c) => ({ ...c, ...p }));

  const toggleAction = (action: RepeaterAction) => {
    const has = cfg.allowedActions.includes(action);
    patch({
      allowedActions: has
        ? cfg.allowedActions.filter((a) => a !== action)
        : [...cfg.allowedActions, action],
    });
  };

  const toggleExcluded = (code: string) => {
    const has = cfg.excludedColumns.includes(code);
    patch({
      excludedColumns: has
        ? cfg.excludedColumns.filter((c) => c !== code)
        : [...cfg.excludedColumns, code],
    });
  };

  // Field codes available for grid column exclusion
  const fieldCodes = section.fields
    .filter((f) => f.type !== 'spacer' && f.type !== 'divider' && f.type !== 'heading')
    .map((f) => ({
      code: f.fieldCode || labelToFieldCode(f.label),
      label: f.label || f.fieldCode || '(unnamed)',
    }));

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg shadow-2xl w-[520px] max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between bg-gray-50 rounded-t-lg">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-purple-50 flex items-center justify-center">
              <Settings size={14} className="text-purple-600" />
            </div>
            <div>
              <div className="text-sm font-semibold text-gray-800">Repeater Settings</div>
              <div className="text-[10px] text-gray-400">{section.title || 'Untitled section'}</div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded"
          >
            <X size={14} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <Field label="Add Button Label" hint="Text shown on the 'Add row' button">
            <input
              type="text"
              value={cfg.addButtonLabel}
              onChange={(e) => patch({ addButtonLabel: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-gray-200 rounded-md text-sm focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100"
              placeholder="Add Education Details"
            />
          </Field>

          <Field label="Modal Title" hint="Title shown in the add/edit modal header">
            <input
              type="text"
              value={cfg.modalTitle}
              onChange={(e) => patch({ modalTitle: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-gray-200 rounded-md text-sm focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100"
              placeholder="Education Details"
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Modal Width">
              <input
                type="text"
                value={cfg.modalWidth ?? ''}
                onChange={(e) => patch({ modalWidth: e.target.value || undefined })}
                className="w-full px-2.5 py-1.5 border border-gray-200 rounded-md text-sm focus:outline-none focus:border-blue-400"
                placeholder="80%"
              />
            </Field>
            <Field label="Page Size">
              <input
                type="number"
                min={1}
                value={cfg.pageSize ?? 5}
                onChange={(e) => patch({ pageSize: Number(e.target.value) || 5 })}
                className="w-full px-2.5 py-1.5 border border-gray-200 rounded-md text-sm focus:outline-none focus:border-blue-400"
              />
            </Field>
          </div>

          <Field label="Allowed Row Actions" hint="Icons shown on each grid row">
            <div className="flex gap-2">
              {ALL_ACTIONS.map((a) => {
                const active = cfg.allowedActions.includes(a);
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => toggleAction(a)}
                    className={`flex-1 py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {a}
                  </button>
                );
              })}
            </div>
          </Field>

          <Field
            label="Excluded Columns"
            hint="Fields that stay in the modal form but are hidden from the grid view"
          >
            {fieldCodes.length === 0 ? (
              <div className="text-[11px] text-gray-400 italic py-2">
                Add fields to the section to see them here.
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {fieldCodes.map((fc) => {
                  const excluded = cfg.excludedColumns.includes(fc.code);
                  return (
                    <button
                      key={fc.code}
                      type="button"
                      onClick={() => toggleExcluded(fc.code)}
                      className={`px-2 py-1 rounded text-[11px] font-medium border transition-colors ${
                        excluded
                          ? 'bg-gray-100 text-gray-400 border-gray-200 line-through'
                          : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                      }`}
                      title={excluded ? 'Hidden from grid' : 'Shown in grid'}
                    >
                      {fc.label}
                    </button>
                  );
                })}
              </div>
            )}
          </Field>

          <Field label="Empty State Message">
            <input
              type="text"
              value={cfg.emptyTextMsg ?? ''}
              onChange={(e) => patch({ emptyTextMsg: e.target.value || undefined })}
              className="w-full px-2.5 py-1.5 border border-gray-200 rounded-md text-sm focus:outline-none focus:border-blue-400"
              placeholder="No details added..."
            />
          </Field>

          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-gray-100">
            <Toggle
              label="Show Add Button"
              checked={cfg.showAddButton}
              onChange={(v) => patch({ showAddButton: v })}
            />
            <Toggle
              label="Disable Filter"
              checked={cfg.filterDisable}
              onChange={(v) => patch({ filterDisable: v })}
            />
            <Toggle
              label="Controlled Mode"
              checked={cfg.controlled}
              onChange={(v) => patch({ controlled: v })}
            />
          </div>

          <Field label="Modal Footer Buttons" hint="Buttons shown in the add/edit modal footer">
            <div className="grid grid-cols-3 gap-3">
              <Toggle
                label="Save & Close"
                checked={cfg.showSaveAndClose}
                onChange={(v) => patch({ showSaveAndClose: v })}
              />
              <Toggle
                label="Save & Add More"
                checked={cfg.showSaveAndAddMore}
                onChange={(v) => patch({ showSaveAndAddMore: v })}
              />
              <Toggle
                label="Close"
                checked={cfg.showClose}
                onChange={(v) => patch({ showClose: v })}
              />
            </div>
          </Field>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-gray-200 bg-gray-50 flex justify-end gap-2 rounded-b-lg">
          <button
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-200 rounded-md transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={save}
            className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors"
          >
            Save
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ─── Sub-components ───

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="text-xs font-medium text-gray-600">{label}</label>
      {hint && <div className="text-[10px] text-gray-400 mt-0.5">{hint}</div>}
      <div className="mt-1">{children}</div>
    </div>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-1.5 cursor-pointer select-none">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`w-7 h-4 rounded-full transition-colors relative ${
          checked ? 'bg-blue-600' : 'bg-gray-300'
        }`}
      >
        <span
          className={`block w-3 h-3 rounded-full bg-white shadow-sm absolute top-0.5 transition-transform ${
            checked ? 'translate-x-3.5' : 'translate-x-0.5'
          }`}
        />
      </button>
      <span className="text-[11px] text-gray-600">{label}</span>
    </label>
  );
}
