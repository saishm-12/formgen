import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useFormStore } from '../../store/formStore';
import type { Field, ColSpan, FieldType } from '../../types/form';
import { X, MoveHorizontal, Plus, Settings, Trash2 } from 'lucide-react';

interface FieldRendererProps {
  field: Field;
  tabId: string;
  sectionId: string;
  index: number;
  onInsertAt: (index: number) => void;
}

const COL_SPAN_LABELS: Record<number, string> = { 4: '33%', 6: '50%', 8: '66%', 12: '100%' };

const COL_SPAN_OPTIONS: { value: ColSpan; label: string }[] = [
  { value: 4, label: '33%' },
  { value: 6, label: '50%' },
  { value: 8, label: '66%' },
  { value: 12, label: '100%' },
];

const BUTTON_VARIANT_STYLES: Record<string, string> = {
  primary: 'bg-red-500 text-white border-red-500',
  secondary: 'bg-gray-600 text-white border-gray-600',
  outline: 'bg-white text-red-500 border-red-400',
};

const MODAL_FIELD_TYPES: { value: FieldType; label: string }[] = [
  { value: 'text', label: 'Text' },
  { value: 'number', label: 'Number' },
  { value: 'select', label: 'Dropdown' },
  { value: 'date', label: 'Date' },
  { value: 'textarea', label: 'Textarea' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
];

export function FieldRenderer({ field, tabId, sectionId, index, onInsertAt }: FieldRendererProps) {
  const store = useFormStore();
  const { removeField, resizeField, updateField, setFieldColSpan, addFieldOption, removeFieldOption, updateFieldOption } = store;
  const [showModalConfig, setShowModalConfig] = useState(false);
  const [showOptions, setShowOptions] = useState(false);

  // ─── Shared toolbar ───
  const renderToolbar = () => (
    <div className="absolute -top-3 right-1 flex items-center gap-0.5 opacity-0 group-hover/field:opacity-100 transition-opacity z-10">
      <div className="flex items-center bg-white border border-gray-200 rounded shadow-sm overflow-hidden">
        {COL_SPAN_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => setFieldColSpan(tabId, sectionId, field.id, opt.value)}
            className={`px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
              field.colSpan === opt.value ? 'bg-blue-600 text-white' : 'text-gray-500 hover:bg-gray-100'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
      <button
        onClick={() => removeField(tabId, sectionId, field.id)}
        className="p-0.5 bg-white border border-gray-200 rounded text-gray-400 hover:text-red-500 hover:border-red-300 shadow-sm"
      >
        <X size={10} />
      </button>
    </div>
  );

  // ─── Insert handle (left edge) ───
  const renderInsertHandle = () => (
    <div className="absolute -left-2.5 top-1/2 -translate-y-1/2 z-20 opacity-0 group-hover/field:opacity-100 transition-opacity">
      <button
        onClick={() => onInsertAt(index)}
        className="w-5 h-5 rounded-full bg-blue-500 text-white flex items-center justify-center shadow-md hover:bg-blue-600 transition-colors"
        title="Insert before"
      >
        <Plus size={10} />
      </button>
    </div>
  );

  // ─── Options editor (for radio, checkbox, select, multiselect) ───
  const renderOptionsEditor = () => {
    if (!field.options) return null;
    return (
      <div className="mt-2 space-y-1">
        {showOptions && (
          <>
            {field.options.map((opt, i) => (
              <div key={i} className="flex items-center gap-1">
                <input
                  value={opt.label}
                  onChange={(e) => updateFieldOption(tabId, sectionId, field.id, i, { label: e.target.value, value: e.target.value.toLowerCase().replace(/\s+/g, '_') })}
                  className="flex-1 text-xs px-2 py-1 border border-gray-200 rounded bg-white outline-none focus:border-blue-400"
                  placeholder="Option label"
                />
                <button onClick={() => removeFieldOption(tabId, sectionId, field.id, i)} className="p-0.5 text-gray-300 hover:text-red-500">
                  <X size={10} />
                </button>
              </div>
            ))}
            <button
              onClick={() => addFieldOption(tabId, sectionId, field.id)}
              className="text-[10px] text-blue-500 hover:text-blue-700 flex items-center gap-0.5"
            >
              <Plus size={9} /> Add option
            </button>
          </>
        )}
        <button
          onClick={() => setShowOptions(!showOptions)}
          className="text-[10px] text-gray-400 hover:text-gray-600"
        >
          {showOptions ? 'Hide options' : `Edit options (${field.options.length})`}
        </button>
      </div>
    );
  };

  // ─── Required toggle ───
  const renderRequiredToggle = () => (
    <div className="mt-1">
      <label className="flex items-center gap-1.5 cursor-pointer opacity-0 group-hover/field:opacity-100 transition-opacity">
        <input
          type="checkbox"
          checked={field.required ?? false}
          onChange={(e) => updateField(tabId, sectionId, field.id, { required: e.target.checked })}
          className="w-3 h-3 rounded border-gray-300 accent-red-500"
        />
        <span className="text-[10px] text-gray-400">Required</span>
      </label>
    </div>
  );

  // ─── Label editor ───
  const renderLabel = () => (
    <div className="mb-1.5 flex items-center gap-1">
      {field.required && <span className="text-red-500 text-sm">*</span>}
      <input
        type="text"
        value={field.label}
        onChange={(e) => updateField(tabId, sectionId, field.id, { label: e.target.value })}
        className="text-sm font-medium text-gray-700 bg-transparent border-none outline-none w-full hover:text-blue-600 focus:text-blue-600 cursor-text"
        placeholder="Field label"
      />
    </div>
  );

  // =====================================================================
  // SPACER
  // =====================================================================
  if (field.type === 'spacer') {
    return (
      <div className="group/field relative" style={{ gridColumn: `span ${field.colSpan}` }}>
        {renderInsertHandle()}
        <div className="h-full min-h-[60px] border-2 border-dashed border-gray-200 rounded-lg bg-gray-50/50 flex items-center justify-center hover:border-gray-300 transition-colors">
          <span className="text-xs text-gray-300">Spacer ({COL_SPAN_LABELS[field.colSpan]})</span>
        </div>
        <div className="absolute -top-3 right-1 flex items-center gap-0.5 opacity-0 group-hover/field:opacity-100 transition-opacity z-10">
          <button onClick={() => resizeField(tabId, sectionId, field.id)} className="flex items-center gap-0.5 px-1.5 py-0.5 bg-white border border-gray-200 rounded text-[10px] text-gray-500 hover:text-blue-600 shadow-sm">
            <MoveHorizontal size={10} /> {COL_SPAN_LABELS[field.colSpan]}
          </button>
          <button onClick={() => removeField(tabId, sectionId, field.id)} className="p-0.5 bg-white border border-gray-200 rounded text-gray-400 hover:text-red-500 shadow-sm">
            <X size={10} />
          </button>
        </div>
      </div>
    );
  }

  // =====================================================================
  // DIVIDER
  // =====================================================================
  if (field.type === 'divider') {
    return (
      <div className="group/field relative flex items-center py-2" style={{ gridColumn: `span ${field.colSpan}` }}>
        {renderInsertHandle()}
        <div className="flex-1 h-px bg-gray-300" />
        <div className="absolute -top-3 right-1 flex items-center gap-0.5 opacity-0 group-hover/field:opacity-100 transition-opacity z-10">
          <button onClick={() => removeField(tabId, sectionId, field.id)} className="p-0.5 bg-white border border-gray-200 rounded text-gray-400 hover:text-red-500 shadow-sm">
            <X size={10} />
          </button>
        </div>
      </div>
    );
  }

  // =====================================================================
  // HEADING
  // =====================================================================
  if (field.type === 'heading') {
    return (
      <div className="group/field relative py-1" style={{ gridColumn: `span ${field.colSpan}` }}>
        {renderInsertHandle()}
        {renderToolbar()}
        <input
          type="text"
          value={field.label}
          onChange={(e) => updateField(tabId, sectionId, field.id, { label: e.target.value })}
          className="text-base font-semibold text-gray-800 bg-transparent border-none outline-none w-full hover:text-blue-600 focus:text-blue-600"
          placeholder="Heading text"
        />
        <div className="mt-1 flex items-center gap-2 opacity-0 group-hover/field:opacity-100 transition-opacity">
          {(['h3', 'h4', 'h5'] as const).map((lvl) => (
            <button
              key={lvl}
              onClick={() => updateField(tabId, sectionId, field.id, { headingLevel: lvl })}
              className={`text-[10px] px-1.5 py-0.5 rounded ${field.headingLevel === lvl ? 'bg-blue-100 text-blue-700' : 'text-gray-400 hover:bg-gray-100'}`}
            >
              {lvl.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // =====================================================================
  // BUTTON (with modal config)
  // =====================================================================
  if (field.type === 'button') {
    const variant = field.buttonVariant ?? 'outline';
    const modal = field.buttonModal;
    return (
      <div className="group/field relative flex flex-col gap-2" style={{ gridColumn: `span ${field.colSpan}` }}>
        {renderInsertHandle()}
        {renderToolbar()}

        <div className="flex items-end gap-2 pb-1">
          <div className={`inline-flex items-center px-5 py-2 rounded border text-sm font-medium cursor-default ${BUTTON_VARIANT_STYLES[variant]}`}>
            <input
              type="text"
              value={field.label}
              onChange={(e) => updateField(tabId, sectionId, field.id, { label: e.target.value })}
              className="bg-transparent border-none outline-none text-center min-w-[50px] cursor-text text-inherit"
              style={{ width: `${Math.max(field.label.length * 8, 50)}px` }}
            />
          </div>
          {/* Controls */}
          <div className="flex items-center gap-1.5 opacity-0 group-hover/field:opacity-100 transition-opacity">
            <select
              value={variant}
              onChange={(e) => updateField(tabId, sectionId, field.id, { buttonVariant: e.target.value as Field['buttonVariant'] })}
              className="text-[10px] px-1 py-0.5 border border-gray-200 rounded bg-white text-gray-500 cursor-pointer"
            >
              <option value="primary">Primary</option>
              <option value="secondary">Secondary</option>
              <option value="outline">Outline</option>
            </select>
            {modal && (
              <button
                onClick={() => setShowModalConfig(true)}
                className={`flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded border shadow-sm ${
                  modal.enabled
                    ? 'bg-purple-50 border-purple-300 text-purple-600'
                    : 'bg-white border-gray-200 text-gray-500 hover:border-purple-300 hover:text-purple-500'
                }`}
              >
                <Settings size={9} />
                Modal {modal.enabled ? 'ON' : 'OFF'}
              </button>
            )}
          </div>
        </div>

        {/* Modal badge */}
        {modal?.enabled && (
          <div className="text-[10px] text-purple-500 bg-purple-50 border border-purple-200 rounded px-2 py-1 flex items-center gap-1">
            <Settings size={9} />
            Opens modal "{modal.title}" with {modal.fields.length} field{modal.fields.length !== 1 ? 's' : ''}
            <button onClick={() => setShowModalConfig(true)} className="ml-auto text-purple-400 hover:text-purple-700 underline">Edit</button>
          </div>
        )}

        {/* Modal config dialog */}
        {modal && (
          <ButtonModalConfig
            open={showModalConfig}
            onClose={() => setShowModalConfig(false)}
            modal={modal}
            tabId={tabId}
            sectionId={sectionId}
            buttonFieldId={field.id}
          />
        )}
      </div>
    );
  }

  // =====================================================================
  // ALL STANDARD FIELDS
  // =====================================================================
  const renderFieldInput = () => {
    switch (field.type) {
      case 'text':
      case 'email':
      case 'phone':
      case 'password':
      case 'url':
        return (
          <input
            type={field.type === 'phone' ? 'tel' : field.type}
            placeholder={field.placeholder}
            className="w-full px-3 py-2 border border-gray-300 rounded text-sm bg-white text-gray-700 placeholder-gray-400"
            disabled
          />
        );

      case 'number':
        return (
          <div className="flex items-stretch">
            <input
              type="number"
              placeholder={field.placeholder}
              className={`flex-1 min-w-0 px-3 py-2 border border-gray-300 text-sm bg-white text-gray-700 placeholder-gray-400 ${field.unit ? 'rounded-l' : 'rounded'}`}
              disabled
            />
            {field.unit && (
              <span className="px-3 py-2 bg-gray-100 border border-l-0 border-gray-300 rounded-r text-xs text-gray-500 font-medium flex items-center whitespace-nowrap">
                {field.unit}
              </span>
            )}
          </div>
        );

      case 'textarea':
        return (
          <textarea placeholder={field.placeholder} rows={3} className="w-full px-3 py-2 border border-gray-300 rounded text-sm bg-white resize-none text-gray-700 placeholder-gray-400" disabled />
        );

      case 'select':
        return (
          <div className="relative">
            <select className="w-full px-3 py-2 border border-gray-300 rounded text-sm bg-white text-gray-400 appearance-none pr-8" disabled>
              <option>{field.placeholder || 'Select...'}</option>
            </select>
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </div>
          </div>
        );

      case 'multiselect':
        return (
          <div className="w-full px-3 py-2 border border-gray-300 rounded text-sm bg-white text-gray-400 flex items-center justify-between">
            <span>{field.placeholder || 'Select multiple...'}</span>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </div>
        );

      case 'date':
        return <input type="date" className="w-full px-3 py-2 border border-gray-300 rounded text-sm bg-white text-gray-400" disabled />;

      case 'time':
        return <input type="time" className="w-full px-3 py-2 border border-gray-300 rounded text-sm bg-white text-gray-400" disabled />;

      case 'radio':
        return (
          <div className="space-y-1.5">
            {(field.options ?? []).map((opt, i) => (
              <label key={i} className="flex items-center gap-2 text-sm text-gray-600">
                <input type="radio" name={field.id} disabled className="w-3.5 h-3.5 accent-red-500" />
                {opt.label}
              </label>
            ))}
          </div>
        );

      case 'checkbox':
        return (
          <div className="space-y-1.5">
            {(field.options ?? []).map((opt, i) => (
              <label key={i} className="flex items-center gap-2 text-sm text-gray-600">
                <input type="checkbox" disabled className="w-3.5 h-3.5 rounded accent-red-500" />
                {opt.label}
              </label>
            ))}
          </div>
        );

      case 'toggle':
        return (
          <div className="flex items-center gap-3">
            <div className="w-9 h-5 rounded-full bg-gray-300 relative">
              <div className="absolute left-0.5 top-0.5 w-4 h-4 rounded-full bg-white shadow" />
            </div>
            <span className="text-sm text-gray-500">Off</span>
          </div>
        );

      case 'file':
        return (
          <div className="w-full px-4 py-4 border-2 border-dashed border-gray-300 rounded-lg bg-gray-50 text-center">
            <div className="text-xs text-gray-400">
              <span className="text-blue-500 font-medium cursor-pointer hover:underline">Click to upload</span> or drag and drop
            </div>
            <div className="text-[10px] text-gray-300 mt-1">PDF, JPG, PNG up to 10MB</div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="group/field relative" style={{ gridColumn: `span ${field.colSpan}` }}>
      {renderInsertHandle()}
      {renderToolbar()}
      {renderLabel()}
      {renderFieldInput()}

      {/* Unit editor for number */}
      {field.type === 'number' && (
        <div className="mt-1">
          <input
            type="text"
            value={field.unit ?? ''}
            onChange={(e) => updateField(tabId, sectionId, field.id, { unit: e.target.value || undefined })}
            className="text-[11px] text-gray-400 bg-transparent border-none outline-none hover:text-blue-500 focus:text-blue-500"
            placeholder="+ unit (e.g. m², mtr)"
          />
        </div>
      )}

      {/* Options editor for radio/checkbox/select/multiselect */}
      {(field.type === 'radio' || field.type === 'checkbox' || field.type === 'select' || field.type === 'multiselect') && renderOptionsEditor()}

      {renderRequiredToggle()}
    </div>
  );
}

// ─── Button Modal Config Dialog ───
function ButtonModalConfig({
  open,
  onClose,
  modal,
  tabId,
  sectionId,
  buttonFieldId,
}: {
  open: boolean;
  onClose: () => void;
  modal: NonNullable<Field['buttonModal']>;
  tabId: string;
  sectionId: string;
  buttonFieldId: string;
}) {
  const store = useFormStore();
  const [addingType, setAddingType] = useState<FieldType>('text');

  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[60] w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100 bg-purple-50/50">
            <Dialog.Title className="text-sm font-semibold text-purple-900">
              Configure Button Modal
            </Dialog.Title>
            <Dialog.Close asChild>
              <button className="p-1 rounded-lg hover:bg-purple-100 text-purple-400 hover:text-purple-600 transition-colors">
                <X size={16} />
              </button>
            </Dialog.Close>
          </div>

          <div className="px-5 py-4 space-y-4 max-h-[60vh] overflow-y-auto">
            {/* Enable toggle */}
            <div className="flex items-center justify-between">
              <label className="text-sm text-gray-700 font-medium">Enable Modal on Click</label>
              <button
                onClick={() => store.toggleButtonModal(tabId, sectionId, buttonFieldId)}
                className={`relative w-10 h-5.5 rounded-full transition-colors ${modal.enabled ? 'bg-purple-500' : 'bg-gray-300'}`}
              >
                <div className={`absolute top-0.5 w-4.5 h-4.5 rounded-full bg-white shadow transition-transform ${modal.enabled ? 'translate-x-5' : 'translate-x-0.5'}`} />
              </button>
            </div>

            {modal.enabled && (
              <>
                {/* Modal title */}
                <div>
                  <label className="text-xs text-gray-500 font-medium mb-1 block">Modal Title</label>
                  <input
                    value={modal.title}
                    onChange={(e) => store.updateButtonModalTitle(tabId, sectionId, buttonFieldId, e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                    placeholder="Modal title"
                  />
                </div>

                {/* Modal fields */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs text-gray-500 font-medium">Modal Fields</label>
                    <div className="flex items-center gap-1">
                      <select
                        value={addingType}
                        onChange={(e) => setAddingType(e.target.value as FieldType)}
                        className="text-xs px-2 py-1 border border-gray-200 rounded"
                      >
                        {MODAL_FIELD_TYPES.map((t) => (
                          <option key={t.value} value={t.value}>{t.label}</option>
                        ))}
                      </select>
                      <button
                        onClick={() => store.addButtonModalField(tabId, sectionId, buttonFieldId, addingType)}
                        className="flex items-center gap-1 px-2 py-1 bg-purple-500 text-white rounded text-xs hover:bg-purple-600"
                      >
                        <Plus size={10} /> Add
                      </button>
                    </div>
                  </div>

                  {modal.fields.length === 0 ? (
                    <div className="text-xs text-gray-400 text-center py-4 border border-dashed border-gray-200 rounded-lg">
                      No fields yet. Add fields that will appear inside the modal.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {modal.fields.map((mf) => (
                        <div key={mf.id} className="flex items-center gap-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg">
                          <span className="text-[10px] uppercase text-gray-400 font-bold w-14 shrink-0">{mf.type}</span>
                          <input
                            value={mf.label}
                            onChange={(e) => store.updateButtonModalField(tabId, sectionId, buttonFieldId, mf.id, { label: e.target.value })}
                            className="flex-1 text-sm bg-transparent border-none outline-none"
                            placeholder="Field label"
                          />
                          <select
                            value={mf.colSpan}
                            onChange={(e) => store.updateButtonModalField(tabId, sectionId, buttonFieldId, mf.id, { colSpan: Number(e.target.value) as ColSpan })}
                            className="text-[10px] px-1 py-0.5 border border-gray-200 rounded bg-white"
                          >
                            <option value={4}>33%</option>
                            <option value={6}>50%</option>
                            <option value={8}>66%</option>
                            <option value={12}>100%</option>
                          </select>
                          <button
                            onClick={() => store.removeButtonModalField(tabId, sectionId, buttonFieldId, mf.id)}
                            className="p-0.5 text-gray-400 hover:text-red-500"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="px-5 py-3 border-t border-gray-100 flex justify-end">
            <button onClick={onClose} className="px-4 py-2 bg-purple-500 text-white text-sm rounded-lg hover:bg-purple-600">
              Done
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
