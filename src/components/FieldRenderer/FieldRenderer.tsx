import { useState, useCallback } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useFormStore } from '../../store/formStore';
import type { Field, ColSpan, FieldType, TypeConfig } from '../../types/form';
import { X, MoveHorizontal, Plus, Settings, Trash2, GripVertical } from 'lucide-react';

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

// Field types that contain their own built-in section header (HeaderDivider + sub-layout)
const SELF_CONTAINED_TYPES = new Set<FieldType>([
  'bank-input', 'email-otp', 'sms-otp', 'survey-subdivision',
  'declaration', 'auth-person', 'address',
]);

export function FieldRenderer({ field, tabId, sectionId, index, onInsertAt }: FieldRendererProps) {
  const store = useFormStore();
  const { removeField, resizeField, updateField, setFieldColSpan, addFieldOption, removeFieldOption, updateFieldOption, selectField, selectedField } = store;
  const [showModalConfig, setShowModalConfig] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [showTypeConfig, setShowTypeConfig] = useState(false);

  const isSelected = selectedField?.fieldId === field.id;

  // DnD sortable
  const {
    attributes, listeners, setNodeRef, transform, transition, isDragging,
  } = useSortable({ id: `field-${field.id}` });
  const sortableStyle = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const handleSelect = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    selectField(tabId, sectionId, field.id);
  }, [tabId, sectionId, field.id, selectField]);

  // ─── TypeConfig updater helper ───
  const setTC = (patch: Partial<TypeConfig>) => {
    updateField(tabId, sectionId, field.id, {
      typeConfig: { ...(field.typeConfig || {}), ...patch },
    });
  };

  // ─── Shared toolbar ───
  const renderToolbar = () => (
    <div className="absolute -top-3 right-1 flex items-center gap-0.5 opacity-0 group-hover/field:opacity-100 transition-opacity z-10">
      <div className="flex items-center bg-white border border-gray-200 rounded shadow-sm overflow-hidden">
        {COL_SPAN_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => setFieldColSpan(tabId, sectionId, field.id, opt.value)}
            className={`px-1.5 py-0.5 text-[10px] font-medium transition-colors ${field.colSpan === opt.value ? 'bg-blue-600 text-white' : 'text-gray-500 hover:bg-gray-100'
              }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
      {hasTypeConfig(field.type) && (
        <button
          onClick={() => setShowTypeConfig((v) => !v)}
          className={`p-0.5 bg-white border rounded shadow-sm transition-colors ${showTypeConfig ? 'border-blue-300 text-blue-500' : 'border-gray-200 text-gray-400 hover:text-blue-500 hover:border-blue-300'}`}
          title="Field settings"
        >
          <Settings size={10} />
        </button>
      )}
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

  // ─── Type Config Panel ───
  const renderTypeConfig = () => {
    if (!showTypeConfig) return null;
    const tc = field.typeConfig || {};
    const inputCls = 'w-full text-[11px] px-2 py-1 border border-gray-200 rounded bg-white outline-none focus:border-blue-400';
    const labelCls = 'text-[10px] text-gray-500 mb-0.5 block';
    const checkCls = 'w-3 h-3 rounded border-gray-300 accent-blue-500';

    const row = (label: string, input: React.ReactNode) => (
      <div key={label}>
        <label className={labelCls}>{label}</label>
        {input}
      </div>
    );
    const textRow = (label: string, key: keyof TypeConfig, placeholder = '') =>
      row(label, <input className={inputCls} value={(tc[key] as string) ?? ''} placeholder={placeholder}
        onChange={(e) => setTC({ [key]: e.target.value || undefined })} />);
    const numRow = (label: string, key: keyof TypeConfig, placeholder = '') =>
      row(label, <input type="number" className={inputCls} value={(tc[key] as number) ?? ''} placeholder={placeholder}
        onChange={(e) => setTC({ [key]: e.target.value !== '' ? Number(e.target.value) : undefined })} />);
    const checkRow = (label: string, key: keyof TypeConfig, defaultVal = false) =>
      <label key={key} className="flex items-center gap-1.5 cursor-pointer">
        <input type="checkbox" className={checkCls} checked={(tc[key] as boolean) ?? defaultVal}
          onChange={(e) => setTC({ [key]: e.target.checked })} />
        <span className="text-[11px] text-gray-600">{label}</span>
      </label>;

    const fields: React.ReactNode[] = [];

    switch (field.type) {
      case 'date-picker':
        fields.push(textRow('Min Date', 'minDate', 'today, today-1y, today+5d'));
        fields.push(textRow('Max Date', 'maxDate', 'today, today+30d'));
        fields.push(textRow('Format', 'displayFormat', 'DD-MMM-YYYY'));
        fields.push(checkRow('Disable Past', 'disablePast'));
        fields.push(checkRow('Disable Future', 'disableFuture'));
        break;
      case 'date':
      case 'datetime':
      case 'restricted-date':
        fields.push(textRow('Format', 'displayFormat', 'DD-MMM-YYYY'));
        fields.push(checkRow('Disable Past', 'disablePast'));
        fields.push(checkRow('Disable Future', 'disableFuture'));
        break;
      case 'year-picker':
        fields.push(numRow('From Year', 'fromYear', '1900'));
        fields.push(numRow('To Year', 'toYear', String(new Date().getFullYear())));
        break;
      case 'otp':
        fields.push(numRow('OTP Length', 'length', '6'));
        break;
      case 'masked':
        fields.push(checkRow('Only Digits', 'onlyDigits', true));
        fields.push(checkRow('Allow Copy', 'allowCopy', false));
        fields.push(checkRow('Allow Paste', 'allowPaste', false));
        break;
      case 'masked-number':
        fields.push(numRow('Max Length', 'maxLength', ''));
        fields.push(checkRow('Allow Copy', 'allowCopy', false));
        fields.push(checkRow('Allow Paste', 'allowPaste', false));
        break;
      case 'number':
      case 'amount':
      case 'unit':
      case 'integer':
        fields.push(numRow('Min Value', 'minValue', ''));
        fields.push(numRow('Max Value', 'maxValue', ''));
        fields.push(numRow('Precision', 'precision', '0'));
        fields.push(checkRow('Allow Zero', 'allowZero', false));
        fields.push(checkRow('Comma Format', 'commaFormat', false));
        break;
      case 'header-divider':
        fields.push(textRow('Button Label (BtnName)', 'BtnName', ''));
        fields.push(checkRow('Compact', 'compact', false));
        break;
      case 'collapsible-panel':
      case 'collapsible-section':
        fields.push(textRow('Key ID', 'keyId', 'unique-key'));
        fields.push(checkRow('Default Open', 'defaultActive', true));
        break;
      case 'title':
        fields.push(numRow('Heading Level (1-5)', 'level', '2'));
        break;
      case 'note-label':
      case 'warning-label':
        fields.push(checkRow('Show Icon', 'showIcon', true));
        fields.push(checkRow('Closable', 'closable', false));
        fields.push(checkRow('Bullet Points', 'bulletPoints', false));
        break;
      case 'error-label':
      case 'success-label':
        fields.push(textRow('Description', 'description', ''));
        fields.push(checkRow('Closable', 'closable', false));
        break;
      case 'address':
        fields.push(checkRow('Show House No.', 'showHouseNo', true));
        fields.push(checkRow('Show Address', 'showAddress', true));
        fields.push(checkRow('Show District', 'showDistrict', true));
        fields.push(checkRow('Show State', 'showState', true));
        fields.push(checkRow('Show Taluka', 'showTaluka', true));
        fields.push(checkRow('Show Village/City', 'showVillageCity', true));
        fields.push(checkRow('Show Pincode', 'showPincode', true));
        fields.push(checkRow('Show Country', 'showCountry', false));
        fields.push(checkRow('Show Preview', 'showPreview', false));
        break;
      case 'file':
        fields.push(textRow('Upload Note', 'note', ''));
        fields.push(textRow('Button Text', 'buttonText', 'Upload File'));
        fields.push(numRow('Max Files', 'maxSelectCount', '1'));
        fields.push(textRow('Max Size', 'maxSize', '5mb'));
        fields.push(textRow('Extensions', 'allowedExtensions', 'pdf,jpg,png'));
        fields.push(checkRow('Show Preview', 'previewyn', true));
        fields.push(checkRow('Show Filename', 'showFilename', false));
        fields.push(checkRow('Token Upload (tokenYN)', 'tokenYN', false));
        fields.push(checkRow('Upload File (uploadYN)', 'uploadYN', false));
        fields.push(checkRow('Validate Filename', 'validateFileName', false));
        fields.push(textRow('Expected Filename', 'expectedFileName', ''));
        break;
      case 'bank-input':
        fields.push(textRow('Button Label', 'btnName', 'Add Bank Details'));
        fields.push(checkRow('Show State Field', 'showState', false));
        fields.push(checkRow('Show Account No.', 'accountNoFieldShow', true));
        fields.push(checkRow('Prevent Edit', 'preventEdit', false));
        break;
      case 'email-otp':
        fields.push(textRow('Service Detail ID', 'serviceDtlId', ''));
        fields.push(textRow('Status Key', 'statusKey', ''));
        fields.push(numRow('OTP Length', 'otpLength', '6'));
        fields.push(numRow('Validity (seconds)', 'validitySeconds', '600'));
        fields.push(checkRow('Show Email Panel', 'showEmailPanel', false));
        break;
      case 'sms-otp':
        fields.push(textRow('Service Detail ID', 'serviceDtlId', ''));
        fields.push(textRow('Status Key', 'statusKey', ''));
        fields.push(numRow('OTP Length', 'otpLength', '6'));
        fields.push(numRow('Validity (seconds)', 'validitySeconds', '600'));
        fields.push(checkRow('Show Mobile Panel', 'showMobilePanel', false));
        break;
      case 'survey-subdivision':
        fields.push(textRow('Unique Name Prefix', 'uniqueName', 'prop'));
        fields.push(textRow('Pre-set Taluka ID', 'talukaid', ''));
        fields.push(textRow('Pre-set Village ID', 'villageid', ''));
        fields.push(checkRow('Show District', 'showDistrictSurvey', true));
        break;

      // ── Text & Input extras ──
      case 'text':
      case 'email':
      case 'url':
        fields.push(numRow('Max Length', 'maxLength', ''));
        fields.push(
          row('Text Case',
            <select className={inputCls} value={(tc.textCase as string) ?? ''}
              onChange={(e) => setTC({ textCase: (e.target.value || null) as TypeConfig['textCase'] })}>
              <option value=''>None</option>
              <option value='uppercase'>UPPERCASE</option>
              <option value='lowercase'>lowercase</option>
            </select>
          )
        );
        break;

      case 'phone':
      case 'mobile':
        fields.push(numRow('Max Length', 'maxLength', '10'));
        break;

      case 'textarea':
        fields.push(numRow('Rows', 'rows', '3'));
        fields.push(numRow('Max Length', 'maxLength', ''));
        break;

      // ── Selection fields ──
      case 'radio':
      case 'radio-clubbed':
        fields.push(checkRow('Vertical layout', 'vertical', false));
        break;

      case 'checkbox':
      case 'multiselect':
        fields.push(checkRow('Vertical layout', 'vertical', false));
        break;

      case 'select':
        fields.push(checkRow('Allow Clear (×)', 'allowClear', true));
        fields.push(textRow('Placeholder', 'placeholder' as keyof TypeConfig, ''));
        break;

      // ── DOB ──
      case 'dob':
        fields.push(numRow('Minimum Age (years)', 'allowedyears', '18'));
        break;

      default:
        return null;
    }

    if (fields.length === 0) return null;

    return (
      <div className="mt-2 pt-2 border-t border-dashed border-blue-100">
        <div className="text-[9px] font-bold text-blue-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
          <Settings size={9} /> Field Settings
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {fields}
        </div>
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
                className={`flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded border shadow-sm ${modal.enabled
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
            className="gel-input"
            disabled
          />
        );

      case 'number':
        return (
          <div className="gel-addon-wrap">
            <input
              type="number"
              placeholder={field.placeholder}
              className="gel-input"
              style={{ borderRadius: field.unit ? '6px 0 0 6px' : '6px' }}
              disabled
            />
            {field.unit && (
              <span className="gel-addon">{field.unit}</span>
            )}
          </div>
        );

      case 'textarea':
        return (
          <textarea placeholder={field.placeholder} rows={3} className="gel-textarea" disabled />
        );

      case 'select':
        return (
          <select className="gel-select" disabled>
            <option>{field.placeholder || 'Select...'}</option>
          </select>
        );

      case 'multiselect':
        return (
          <select className="gel-select" multiple disabled>
            <option>{field.placeholder || 'Select multiple...'}</option>
          </select>
        );

      case 'date':
        return <input type="date" className="gel-input" disabled />;

      case 'time':
        return <input type="time" className="gel-input" disabled />;

      case 'radio':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {(field.options ?? []).map((opt, i) => (
              <label key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: '#555' }}>
                <input type="radio" name={field.id} disabled style={{ accentColor: '#f5222d', width: 14, height: 14 }} />
                {opt.label}
              </label>
            ))}
          </div>
        );

      case 'checkbox':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {(field.options ?? []).map((opt, i) => (
              <label key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: '#555' }}>
                <input type="checkbox" disabled style={{ accentColor: '#f5222d', width: 14, height: 14 }} />
                {opt.label}
              </label>
            ))}
          </div>
        );

      case 'toggle':
        return (
          <div className="gel-switch">
            <div className="gel-switch-thumb" />
          </div>
        );

      case 'file':
        return (
          <div className="gel-upload-area">
            <div style={{ fontSize: 12, color: '#8c8c8c' }}>
              <span style={{ color: '#f5222d', fontWeight: 500 }}>Click to upload</span> or drag and drop
            </div>
            <div style={{ fontSize: 11, color: '#bfbfbf', marginTop: 4 }}>PDF, JPG, PNG up to 10MB</div>
          </div>
        );

      // ── Preset: Amount (₹) ──
      case 'amount':
        return (
          <div className="gel-addon-wrap">
            <span className="gel-addon-left">₹</span>
            <input type="text" inputMode="decimal" placeholder="0.00" disabled className="gel-input" style={{ borderRadius: '0 6px 6px 0' }} />
          </div>
        );

      // ── Preset: Unit (m²) ──
      case 'unit': {
        const unitAddon = field.typeConfig?.addon ?? field.unit ?? 'm²';
        const addonPos = field.typeConfig?.addonPosition ?? 'right';
        return (
          <div className="gel-addon-wrap">
            {addonPos === 'left' && (
              <span className="gel-addon-left">{unitAddon}</span>
            )}
            <input type="text" inputMode="decimal" placeholder="0" disabled className="gel-input"
              style={{ borderRadius: addonPos === 'left' ? '0 6px 6px 0' : addonPos === 'right' ? '6px 0 0 6px' : '6px' }} />
            {addonPos === 'right' && (
              <span className="gel-addon">{unitAddon}</span>
            )}
          </div>
        );
      }

      // ── Preset: Mobile (+91) ──
      case 'mobile':
        return (
          <div className="gel-addon-wrap">
            <span className="gel-addon-left">+91</span>
            <input type="tel" placeholder="XXXXX XXXXX" maxLength={10} disabled className="gel-input" style={{ borderRadius: '0 6px 6px 0' }} />
          </div>
        );

      // ── Preset: PAN ──
      case 'pan':
        return (
          <input type="text" placeholder="ABCDE1234F" maxLength={10} disabled
            className="gel-input" style={{ textTransform: 'uppercase', letterSpacing: '0.15em', fontFamily: 'monospace' }} />
        );

      // ── Preset: Aadhaar ──
      case 'aadhaar':
        return (
          <input type="text" placeholder="XXXX XXXX XXXX" maxLength={12} disabled
            className="gel-input" style={{ letterSpacing: '0.15em', fontFamily: 'monospace' }} />
        );

      // ── Preset: Pincode ──
      case 'pincode':
        return (
          <input type="text" placeholder="000000" maxLength={6} disabled
            className="gel-input" style={{ letterSpacing: '0.15em', fontFamily: 'monospace' }} />
        );

      // ── Preset: GSTN ──
      case 'gstn':
        return (
          <input type="text" placeholder="29ABCDE1234F1Z5" maxLength={15} disabled
            className="gel-input" style={{ textTransform: 'uppercase', letterSpacing: '0.1em', fontFamily: 'monospace' }} />
        );

      // ── Preset: IFSC ──
      case 'ifsc':
        return (
          <input type="text" placeholder="SBIN0001234" maxLength={11} disabled
            className="gel-input" style={{ textTransform: 'uppercase', letterSpacing: '0.1em', fontFamily: 'monospace' }} />
        );

      // ── Preset: OTP ──
      case 'otp':
        return (
          <div className="gel-otp-wrap">
            {Array.from({ length: 6 }).map((_, i) => (
              <input key={i} type="text" maxLength={1} disabled className="gel-otp-box" />
            ))}
          </div>
        );

      // ── Date types ──
      case 'datetime':
        return <input type="datetime-local" disabled className="gel-input" />;

      case 'dob':
        return (
          <div className="gel-addon-wrap">
            <input type="date" disabled className="gel-input" style={{ borderRadius: '6px 0 0 6px' }} />
            <span className="gel-addon">Age</span>
          </div>
        );

      case 'year-picker':
        return <input type="number" placeholder="YYYY" min={1900} max={2100} disabled className="gel-input" />;

      case 'month-picker':
        return <input type="month" disabled className="gel-input" />;

      case 'range-picker':
        return (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input type="date" disabled className="gel-input" style={{ flex: 1 }} />
            <span style={{ color: '#8c8c8c', fontSize: 12 }}>to</span>
            <input type="date" disabled className="gel-input" style={{ flex: 1 }} />
          </div>
        );

      // ── Radio-Clubbed (button style) ──
      case 'radio-clubbed':
        return (
          <div className="gel-radio-btn-group">
            {(field.options ?? []).map((opt, i) => (
              <span key={i} className={`gel-radio-btn${i === 0 ? ' active' : ''}`}>
                {opt.label}
              </span>
            ))}
          </div>
        );

      // ── Computed ──
      case 'computed':
        return (
          <input type="text" placeholder="Auto-calculated" disabled
            className="gel-input" style={{ borderStyle: 'dashed', background: '#fafafa', fontStyle: 'italic' }} />
        );

      // ── Repeater ──
      case 'repeater':
        return (
          <div style={{ border: '1px dashed #d9d9d9', borderRadius: 6, padding: '10px 12px', background: '#fafafa', textAlign: 'center', fontSize: 12, color: '#8c8c8c' }}>
            Repeater rows will appear here
          </div>
        );

      // ── Masked Inputs ──
      case 'masked':
      case 'masked-number':
        return (
          <input type="password" value="••••••••" readOnly className="gel-input" />
        );

      // ── Integer ──
      case 'integer':
        return (
          <input type="number" step="1" placeholder="0" disabled className="gel-input" />
        );

      // ── Restricted Date ──
      case 'restricted-date':
        return (
          <div className="gel-addon-wrap">
            <input type="text" value="DD-MMM-YYYY" readOnly className="gel-input" style={{ flex: 1, borderRadius: '6px 0 0 6px' }} />
            <span className="gel-addon">🔒</span>
          </div>
        );

      // ── Applicant Photo ──
      case 'photo':
        return (
          <div className="gel-upload-area" style={{ flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 24 }}>📷</span>
            <span style={{ fontSize: 12, color: '#8c8c8c' }}>Applicant Photo Upload</span>
            <span style={{ fontSize: 11, color: '#bfbfbf' }}>JPG / PNG</span>
          </div>
        );

      // ── Common Upload ──
      case 'common-upload':
        return (
          <div className="gel-upload-area" style={{ flexDirection: 'row', gap: 8, padding: '8px 12px' }}>
            <span style={{ fontSize: 16 }}>📁</span>
            <span style={{ fontSize: 13, color: '#8c8c8c' }}>Choose file to upload</span>
          </div>
        );

      // ── Address Block ──
      case 'address':
        return (
          <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 12, background: '#fafafa', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <input type="text" placeholder="House/Flat No." disabled className="gel-input" style={{ fontSize: 12 }} />
              <input type="text" placeholder="Street/Ward" disabled className="gel-input" style={{ fontSize: 12 }} />
            </div>
            <input type="text" placeholder="Village/City" disabled className="gel-input" style={{ fontSize: 12 }} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
              <input type="text" placeholder="State" disabled className="gel-input" style={{ fontSize: 12 }} />
              <input type="text" placeholder="District" disabled className="gel-input" style={{ fontSize: 12 }} />
              <input type="text" placeholder="Pincode" disabled className="gel-input" style={{ fontSize: 12 }} />
            </div>
          </div>
        );

      // ── Input Extras ──
      case 'number2':
        return (
          <input type="number" placeholder="0" disabled className="gel-input" />
        );

      case 'captcha':
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, border: '1px solid #d9d9d9', borderRadius: 6, padding: '6px 10px', background: '#fafafa' }}>
            <div style={{ flex: 1, border: '1px dashed #d9d9d9', borderRadius: 4, padding: '8px 12px', textAlign: 'center' }}>
              <span style={{ fontSize: 12, fontFamily: 'monospace', color: '#595959', letterSpacing: '0.2em', userSelect: 'none' }}>A7x2Rq</span>
            </div>
            <input type="text" placeholder="Enter captcha" disabled className="gel-input" style={{ flex: 1, fontSize: 12 }} />
          </div>
        );

      case 'richtext':
        return (
          <div style={{ border: '1px solid #d9d9d9', borderRadius: 6, overflow: 'hidden' }}>
            <div style={{ display: 'flex', gap: 4, padding: '4px 8px', background: '#f5f5f5', borderBottom: '1px solid #d9d9d9' }}>
              {['B', 'I', 'U', '🔗', '≡'].map(t => (
                <span key={t} style={{ padding: '2px 6px', borderRadius: 4, fontSize: 12, background: '#fff', border: '1px solid #d9d9d9', color: '#595959', cursor: 'default' }}>{t}</span>
              ))}
            </div>
            <div style={{ padding: '8px 12px', minHeight: 60, background: '#fff', fontSize: 12, color: '#8c8c8c', fontStyle: 'italic' }}>Rich text content here...</div>
          </div>
        );

      // ── Date / Time Extras ──
      case 'date-picker':
        return <input type="date" disabled className="gel-input" />;

      case 'time-picker':
        return <input type="time" disabled className="gel-input" />;

      case 'inspection-calendar':
        return (
          <div style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: 12, background: '#fafafa', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center' }}>
            <span style={{ fontSize: 20 }}>🗓️</span>
            <div style={{ fontSize: 12, color: '#8c8c8c' }}>Inspection Calendar</div>
            <div style={{ fontSize: 11, color: '#bfbfbf' }}>Available slots shown here</div>
          </div>
        );

      // ── Display / Label Blocks ──
      case 'title':
        return (
          <div style={{ fontSize: 20, fontWeight: 700, color: '#262626', padding: '4px 0' }}>{field.label || 'Section Title'}</div>
        );

      case 'subtitle':
        return (
          <div style={{ fontSize: 14, color: 'rgba(0,0,0,0.45)', padding: '2px 0' }}>{field.label || 'Subtitle'}</div>
        );

      case 'label-data':
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '4px 0' }}>
            <span style={{ fontSize: 14, fontWeight: 500, color: '#595959', minWidth: 120 }}>{field.label || 'Label'}</span>
            <span style={{ fontSize: 14, color: '#262626', borderBottom: '1px dashed #d9d9d9', flex: 1, paddingBottom: 2 }}>— value —</span>
          </div>
        );

      case 'note-label':
        return (
          <div className="gel-alert gel-alert-info">
            <span style={{ fontSize: 14, lineHeight: 1 }}>ℹ</span>
            <span style={{ fontSize: 13 }}>{field.label || 'Informational note...'}</span>
          </div>
        );

      case 'warning-label':
        return (
          <div className="gel-alert gel-alert-warning">
            <span style={{ fontSize: 14, lineHeight: 1 }}>⚠</span>
            <span style={{ fontSize: 13 }}>{field.label || 'Warning message...'}</span>
          </div>
        );

      case 'error-label':
        return (
          <div className="gel-alert gel-alert-error">
            <span style={{ fontSize: 14, lineHeight: 1 }}>✕</span>
            <span style={{ fontSize: 13 }}>{field.label || 'Error message...'}</span>
          </div>
        );

      case 'success-label':
        return (
          <div className="gel-alert gel-alert-success">
            <span style={{ fontSize: 14, lineHeight: 1 }}>✓</span>
            <span style={{ fontSize: 13 }}>{field.label || 'Success message...'}</span>
          </div>
        );

      case 'form-note':
        return (
          <div style={{ background: '#e6f4ff', borderLeft: '4px solid #1677ff', padding: '8px 12px', borderRadius: '0 6px 6px 0' }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#1677ff', marginBottom: 2 }}>Instructions</div>
            <div style={{ fontSize: 12, color: '#595959' }}>{field.label || 'Form instructions appear here...'}</div>
          </div>
        );

      // ── Composite Blocks ──
      case 'declaration':
        return (
          <div className="gel-declaration-wrap">
            <div className="gel-divider-container" style={{ marginBottom: 8 }}>
              <div className="gel-divider-title">Declaration</div>
              <div className="gel-divider-line" />
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
              <input type="checkbox" disabled style={{ marginTop: 2, width: 14, height: 14, accentColor: '#f5222d' }} />
              <span style={{ fontSize: 13, color: '#595959' }}>{field.label || 'I agree to the terms and conditions...'}</span>
            </div>
          </div>
        );

      case 'auth-person':
        return (
          <div className="gel-info-card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#595959' }}>Authorized Person</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <input type="text" placeholder="Name" disabled className="gel-input" style={{ fontSize: 12 }} />
              <input type="text" placeholder="Designation" disabled className="gel-input" style={{ fontSize: 12 }} />
            </div>
            <input type="text" placeholder="Mobile" disabled className="gel-input" style={{ fontSize: 12 }} />
          </div>
        );

      case 'dept-card':
      case 'citizen-card':
        return (
          <div className="gel-info-card" style={{ padding: 12, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>
              {field.type === 'dept-card' ? '🏛' : '👤'}
            </div>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ height: 12, background: '#e0e0e0', borderRadius: 4, width: '75%' }} />
              <div style={{ height: 10, background: '#f0f0f0', borderRadius: 4, width: '50%' }} />
            </div>
          </div>
        );

      // ── Modals / Overlays ──
      case 'modal':
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button disabled className="gel-btn gel-btn-primary" style={{ fontSize: 12 }}>Open Modal</button>
            <span style={{ fontSize: 12, color: '#8c8c8c', fontStyle: 'italic' }}>→ {field.label || 'Modal title'}</span>
          </div>
        );

      case 'drawer':
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button disabled className="gel-btn gel-btn-default" style={{ fontSize: 12 }}>Open Drawer</button>
            <span style={{ fontSize: 12, color: '#8c8c8c', fontStyle: 'italic' }}>→ {field.label || 'Drawer title'}</span>
          </div>
        );

      // ── Layout / Containers ──
      case 'header-divider':
        return (
          <div className="gel-divider-container">
            <div className="gel-divider-title">{field.label || 'Section Header'}</div>
            <div className="gel-divider-line" />
          </div>
        );

      case 'collapsible-cols':
        return (
          <div style={{ border: '1px dashed #d9d9d9', borderRadius: 6, padding: 8, background: '#fafafa' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div style={{ border: '1px dashed #d9d9d9', borderRadius: 4, padding: 8, textAlign: 'center', fontSize: 12, color: '#8c8c8c' }}>Column 1</div>
              <div style={{ border: '1px dashed #d9d9d9', borderRadius: 4, padding: 8, textAlign: 'center', fontSize: 12, color: '#8c8c8c' }}>Column 2</div>
            </div>
          </div>
        );

      case 'card':
        return (
          <div className="gel-info-card" style={{ overflow: 'hidden' }}>
            <div style={{ background: '#fafafa', padding: '6px 12px', fontSize: 12, fontWeight: 600, color: '#595959', borderBottom: '1px solid #e5e7eb' }}>
              {field.label || 'Card Title'}
            </div>
            <div style={{ padding: '8px 12px', fontSize: 12, color: '#8c8c8c', fontStyle: 'italic' }}>Card content area</div>
          </div>
        );

      case 'collapsible-panel':
        return (
          <div className="gel-collapse-panel">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderBottom: '1px solid #c7d9f0' }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: '#1e3a5f' }}>{field.label || 'Panel Title'}</span>
              <span style={{ color: '#52c41a', fontSize: 12 }}>▾</span>
            </div>
            <div style={{ padding: '8px 12px', fontSize: 12, color: '#8c8c8c', fontStyle: 'italic' }}>Collapsible content</div>
          </div>
        );

      case 'collapsible-section':
        return (
          <div className="gel-collapse-section">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderBottom: '1px solid #dbe8f9' }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: '#1e3a5f' }}>{field.label || 'Section Title'}</span>
              <span style={{ color: '#1677ff', fontSize: 12 }}>▾</span>
            </div>
            <div style={{ padding: '8px 12px', fontSize: 12, color: '#8c8c8c', fontStyle: 'italic' }}>Section content</div>
          </div>
        );

      case 'legend-panel':
        return (
          <div className="gel-legend-panel" style={{ minHeight: 60 }}>
            <div className="gel-legend-panel-title">{field.label || 'Legend'}</div>
            <div style={{ padding: 12, fontSize: 12, color: '#8c8c8c', fontStyle: 'italic' }}>Content area</div>
          </div>
        );

      case 'info-panel':
        return (
          <div className="gel-info-card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {['Field 1', 'Field 2', 'Field 3'].map(f => (
              <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 12, color: '#8c8c8c', width: 80, flexShrink: 0 }}>{f}</span>
                <span style={{ fontSize: 12, color: '#262626', borderBottom: '1px dashed #d9d9d9', flex: 1 }}>—</span>
              </div>
            ))}
          </div>
        );

      case 'bank-input':
        return (
          <div className="gel-info-card" style={{ padding: 12 }}>
            <div className="gel-divider-container" style={{ marginBottom: 8 }}>
              <div className="gel-divider-title">{field.label || 'Bank Details'}</div>
              <div className="gel-divider-line" />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
              <input type="text" placeholder="Bank Name" disabled className="gel-input" style={{ fontSize: 12 }} />
              <input type="text" placeholder="IFSC Code" disabled className="gel-input" style={{ fontSize: 12 }} />
              <input type="text" placeholder="Branch" disabled className="gel-input" style={{ fontSize: 12 }} />
              <input type="text" placeholder="Account No." disabled className="gel-input" style={{ fontSize: 12 }} />
            </div>
            <button disabled className="gel-btn gel-btn-primary" style={{ fontSize: 12 }}>Search Bank</button>
          </div>
        );

      case 'email-otp':
        return (
          <div className="gel-info-card" style={{ padding: 12 }}>
            <div className="gel-divider-container" style={{ marginBottom: 8 }}>
              <div className="gel-divider-title">{field.label || 'Email OTP Verification'}</div>
              <div className="gel-divider-line" />
            </div>
            <div className="gel-addon-wrap" style={{ marginBottom: 8 }}>
              <input type="email" placeholder="Enter email address" disabled className="gel-input" style={{ borderRadius: '6px 0 0 6px' }} />
              <button disabled className="gel-btn gel-btn-primary" style={{ fontSize: 12, borderRadius: '0 6px 6px 0', height: 32 }}>Send OTP</button>
            </div>
            <div className="gel-otp-wrap">
              {Array.from({ length: 6 }).map((_, i) => (
                <input key={i} type="text" maxLength={1} disabled className="gel-otp-box" />
              ))}
            </div>
          </div>
        );

      case 'sms-otp':
        return (
          <div className="gel-info-card" style={{ padding: 12 }}>
            <div className="gel-divider-container" style={{ marginBottom: 8 }}>
              <div className="gel-divider-title">{field.label || 'SMS OTP Verification'}</div>
              <div className="gel-divider-line" />
            </div>
            <div className="gel-addon-wrap" style={{ marginBottom: 8 }}>
              <span className="gel-addon-left">+91</span>
              <input type="tel" placeholder="Mobile number" disabled className="gel-input" style={{ borderRadius: 0 }} />
              <button disabled className="gel-btn gel-btn-primary" style={{ fontSize: 12, borderRadius: '0 6px 6px 0', height: 32 }}>Send OTP</button>
            </div>
            <div className="gel-otp-wrap">
              {Array.from({ length: 6 }).map((_, i) => (
                <input key={i} type="text" maxLength={1} disabled className="gel-otp-box" />
              ))}
            </div>
          </div>
        );

      case 'survey-subdivision':
        return (
          <div className="gel-info-card" style={{ padding: 12 }}>
            <div className="gel-divider-container" style={{ marginBottom: 8 }}>
              <div className="gel-divider-title">Survey Subdivision</div>
              <div className="gel-divider-line" />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {['District', 'Taluka', 'Village', 'Survey No.', 'Subdivision', 'Sub No.'].map(s => (
                <select key={s} disabled className="gel-select" style={{ fontSize: 12 }}>
                  <option>{s}</option>
                </select>
              ))}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={{ ...sortableStyle, gridColumn: `span ${field.colSpan}` }}
      className={`group/field relative cursor-pointer rounded-md transition-all ${
        isSelected
          ? 'ring-2 ring-blue-500 ring-offset-1 bg-blue-50/30'
          : 'hover:ring-1 hover:ring-gray-300 hover:ring-offset-1'
      }`}
      onClick={handleSelect}
    >
      {/* Drag handle */}
      <div
        {...attributes}
        {...listeners}
        className="absolute -left-5 top-1/2 -translate-y-1/2 z-20 opacity-0 group-hover/field:opacity-100 transition-opacity cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600"
        title="Drag to reorder"
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical size={14} />
      </div>

      {renderInsertHandle()}
      {renderToolbar()}

      {/* Self-contained badge — shown for components that have a built-in section header */}
      {SELF_CONTAINED_TYPES.has(field.type) && (
        <div
          className="absolute top-1 left-1 z-10"
          title="This component has a built-in section header — no separate section title needed"
        >
          <span
            className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
            style={{ background: '#e6f4ff', color: '#1677ff', border: '1px solid #91caff' }}
          >
            Self-contained
          </span>
        </div>
      )}

      {/* Label: hidden for self-contained types — they render their own header internally */}
      {!SELF_CONTAINED_TYPES.has(field.type) && renderLabel()}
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

      {/* Options editor for radio/checkbox/select/multiselect/radio-clubbed */}
      {(field.type === 'radio' || field.type === 'radio-clubbed' || field.type === 'checkbox' || field.type === 'select' || field.type === 'multiselect') && renderOptionsEditor()}

      {/* Type-specific config panel */}
      {renderTypeConfig()}

      {renderRequiredToggle()}
    </div>
  );
}

// ─── hasTypeConfig helper ───
const TYPE_CONFIG_TYPES = new Set<FieldType>([
  // Input types
  'text', 'email', 'url', 'phone', 'mobile',
  'textarea',
  // Selection types
  'radio', 'radio-clubbed', 'checkbox', 'multiselect', 'select',
  // Date types
  'date-picker', 'date', 'datetime', 'restricted-date', 'year-picker', 'dob',
  // Other inputs
  'otp', 'masked', 'masked-number', 'number', 'amount', 'unit', 'integer',
  // Layout
  'header-divider', 'collapsible-panel', 'collapsible-section', 'title',
  // Labels
  'note-label', 'warning-label', 'error-label', 'success-label',
  // Composite
  'address', 'file', 'bank-input', 'email-otp', 'sms-otp', 'survey-subdivision',
]);

function hasTypeConfig(type: FieldType): boolean {
  return TYPE_CONFIG_TYPES.has(type);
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
