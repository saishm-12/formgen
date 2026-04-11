/**
 * RenderedField — renders a single field using GEL-faithful visual styles.
 *
 * Visual appearance is matched to the actual GEL component library:
 * Montserrat font, #f5222d brand red, Ant Design token-matching borders/focus.
 */

import { useState, useEffect, useMemo } from 'react';
import type { Field, FieldOption } from '../types/form';
import { componentRegistry } from '../registry/componentRegistry';
import { buildValidationRules } from '../engine/validationEngine';
import { useApiData } from '../hooks/useApiData';

import type { FieldOverrides } from '../engine/conditionEngine';

interface RenderedFieldProps {
  field: Field;
  value: unknown;
  onChange: (value: unknown) => void;
  overrides: FieldOverrides;
  formData: Record<string, unknown>;
}

export function RenderedField({ field, value, onChange, overrides, formData }: RenderedFieldProps) {
  const entry = componentRegistry[field.type];
  const [validationError, setValidationError] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(!(field.typeConfig?.defaultActive !== false));

  const isDisabled = overrides.disabled === true || field.disabled === true;
  const isReadOnly = overrides.readonly === true || field.readOnly === true;
  const isRequired = overrides.required !== undefined ? overrides.required : field.required;

  const dependsValues = useMemo(() => {
    if (!field.dataSource?.dependsOn) return undefined;
    const vals: Record<string, unknown> = {};
    for (const dep of field.dataSource.dependsOn) {
      vals[dep] = formData[dep];
    }
    return vals;
  }, [field.dataSource, formData]);

  const { options: apiOptions, loading: apiLoading, error: apiError } = useApiData(
    field.dataSource,
    dependsValues,
  );

  const resolvedOptions = useMemo((): FieldOption[] => {
    if (field.dataSource?.type === 'api' && apiOptions.length > 0) return apiOptions;
    if (field.dataSource?.options) return field.dataSource.options;
    if (field.options) return field.options;
    return [];
  }, [field, apiOptions]);

  useEffect(() => {
    if (overrides.value !== undefined && overrides.value !== value) onChange(overrides.value);
    if (overrides.clearValue) onChange(undefined);
  }, [overrides.value, overrides.clearValue]);

  const handleBlur = () => {
    const rules = buildValidationRules(field, isRequired ?? null);
    for (const rule of rules) {
      if (rule.required && (value === undefined || value === null || value === '')) {
        setValidationError(rule.message || 'This field is required');
        return;
      }
      if (rule.pattern && value && !rule.pattern.test(String(value))) {
        setValidationError(rule.message || 'Invalid format');
        return;
      }
    }
    setValidationError(null);
  };

  // ─── Shared label (GEL style: Montserrat, 14px semibold, red asterisk via .astrikspan) ───
  const Label = () => (
    <label className="gel-label">
      {isRequired && <span className="astrikspan">*</span>}
      {field.label}
      {field.tooltip && (
        <span style={{ marginLeft: 4, color: '#1677ff', cursor: 'help', fontSize: 13 }} title={field.tooltip}>
          ⓘ
        </span>
      )}
    </label>
  );

  const Err = () => validationError ? <div className="gel-error-msg">{validationError}</div> : null;
  const Help = () => field.helpText ? <div className="gel-help-text">{field.helpText}</div> : null;

  const inputCls = `gel-input${validationError ? ' error' : ''}${isDisabled || isReadOnly ? ' disabled' : ''}`;
  const selectCls = `gel-select${validationError ? ' error' : ''}`;

  switch (field.type) {

    // ── Text inputs (InputField in GEL) ───────────────────────────────
    case 'text':
    case 'email':
    case 'url':
    case 'pan':
    case 'aadhaar':
    case 'pincode':
    case 'gstn':
    case 'ifsc':
      return (
        <div className="gel-form-item">
          <Label />
          <input
            type={field.type === 'email' ? 'email' : field.type === 'url' ? 'url' : 'text'}
            value={String(value ?? '')}
            onChange={(e) => {
              let v = e.target.value;
              if (field.type === 'pan' || field.type === 'gstn' || field.type === 'ifsc') v = v.toUpperCase();
              else if (field.typeConfig?.textCase === 'uppercase') v = v.toUpperCase();
              else if (field.typeConfig?.textCase === 'lowercase') v = v.toLowerCase();
              onChange(v); setValidationError(null);
            }}
            onBlur={handleBlur}
            placeholder={field.placeholder || `Enter ${field.label}`}
            disabled={isDisabled || isReadOnly}
            maxLength={field.typeConfig?.maxLength || (entry?.props.maxLength?.default as number)}
            className={inputCls}
            style={{ fontFamily: 'inherit' }}
          />
          <Help />
          <Err />
        </div>
      );

    // ── Password (PasswordField) ───────────────────────────────────────
    case 'password':
      return (
        <div className="gel-form-item">
          <Label />
          <input
            type="password"
            value={String(value ?? '')}
            onChange={(e) => { onChange(e.target.value); setValidationError(null); }}
            onBlur={handleBlur}
            placeholder={field.placeholder || `Enter ${field.label}`}
            disabled={isDisabled || isReadOnly}
            className={inputCls}
          />
          <Err />
        </div>
      );

    // ── Number / Amount / Unit / Mobile / Phone (SpaceCompactField/NumberField) ──
    case 'number':
    case 'amount':
    case 'unit':
    case 'mobile':
    case 'phone':
    case 'integer': {
      const tc = field.typeConfig || {};
      let addonLeft = '';
      let addonRight = '';
      if (field.type === 'amount') addonLeft = '₹';
      else if (field.type === 'mobile') addonLeft = '+91';
      else if (tc.addonPosition === 'left') addonLeft = tc.addon || field.unit || '';
      else addonRight = tc.addon || field.unit || '';
      return (
        <div className="gel-form-item">
          <Label />
          <div className="gel-addon-wrap">
            {addonLeft && <span className="gel-addon-left">{addonLeft}</span>}
            <input
              type="text"
              inputMode={field.type === 'integer' ? 'numeric' : 'decimal'}
              value={String(value ?? '')}
              onChange={(e) => { onChange(e.target.value); setValidationError(null); }}
              onBlur={handleBlur}
              placeholder={field.placeholder || '0'}
              disabled={isDisabled || isReadOnly}
              style={{
                borderRadius: addonLeft && addonRight ? '0' :
                  addonLeft ? '0 6px 6px 0' :
                    addonRight ? '6px 0 0 6px' : '6px',
                flex: 1, minWidth: 0,
              }}
              className={inputCls}
            />
            {addonRight && <span className="gel-addon">{addonRight}</span>}
          </div>
          <Err />
        </div>
      );
    }

    // ── Textarea (TextAreaField) ──────────────────────────────────────
    case 'textarea':
      return (
        <div className="gel-form-item">
          <Label />
          <textarea
            value={String(value ?? '')}
            onChange={(e) => { onChange(e.target.value); setValidationError(null); }}
            onBlur={handleBlur}
            placeholder={field.placeholder || `Enter ${field.label}`}
            disabled={isDisabled || isReadOnly}
            rows={field.typeConfig?.rows || 3}
            maxLength={field.typeConfig?.maxLength}
            className="gel-textarea"
          />
          {field.typeConfig?.maxLength && (
            <div style={{ fontSize: 12, color: '#999', textAlign: 'right', marginTop: 2 }}>
              {String(value ?? '').length} / {field.typeConfig.maxLength}
            </div>
          )}
          <Err />
        </div>
      );

    // ── Select (DropdownField) ────────────────────────────────────────
    case 'select':
      return (
        <div className="gel-form-item">
          <Label />
          <select
            value={String(value ?? '')}
            onChange={(e) => { onChange(e.target.value); setValidationError(null); }}
            onBlur={handleBlur}
            disabled={isDisabled || isReadOnly || apiLoading}
            className={selectCls}
          >
            <option value="">{apiLoading ? 'Loading…' : field.placeholder || `Select ${field.label}`}</option>
            {resolvedOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          {apiError && <div className="gel-help-text" style={{ color: '#faad14' }}>Failed to load options</div>}
          <Err />
        </div>
      );

    // ── Multiselect ───────────────────────────────────────────────────
    case 'multiselect':
      return (
        <div className="gel-form-item">
          <Label />
          <div style={{ border: '1px solid var(--gel-border)', borderRadius: 6, padding: '4px 8px', background: '#fff', maxHeight: 140, overflowY: 'auto' }}>
            {resolvedOptions.map((opt) => {
              const checked = Array.isArray(value) && (value as string[]).includes(opt.value);
              return (
                <label key={opt.value} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '2px 0', fontSize: 14, cursor: 'pointer', color: 'var(--gel-text)' }}>
                  <input type="checkbox" checked={checked} disabled={isDisabled}
                    style={{ accentColor: 'var(--gel-primary)', width: 14, height: 14 }}
                    onChange={(e) => {
                      const cur = Array.isArray(value) ? [...(value as string[])] : [];
                      onChange(e.target.checked ? [...cur, opt.value] : cur.filter((v) => v !== opt.value));
                    }}
                  />
                  {opt.label}
                </label>
              );
            })}
          </div>
          <Err />
        </div>
      );

    // ── Radio (RadioField) ───────────────────────────────────────────
    case 'radio':
      return (
        <div className="gel-form-item">
          <Label />
          <div style={{ display: 'flex', flexDirection: field.typeConfig?.vertical ? 'column' : 'row', flexWrap: 'wrap', gap: field.typeConfig?.vertical ? 6 : '6px 16px' }}>
            {resolvedOptions.map((opt) => (
              <label key={opt.value} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, cursor: isDisabled ? 'not-allowed' : 'pointer', color: 'var(--gel-text)' }}>
                <input type="radio" name={field.id} value={opt.value} checked={value === opt.value}
                  disabled={isDisabled}
                  style={{ accentColor: 'var(--gel-primary)', width: 14, height: 14 }}
                  onChange={() => { onChange(opt.value); setValidationError(null); }}
                />
                {opt.label}
              </label>
            ))}
          </div>
          <Err />
        </div>
      );

    // ── RadioFieldClubbed (button-style segmented) ───────────────────
    case 'radio-clubbed':
      return (
        <div className="gel-form-item">
          <Label />
          <div className="gel-radio-btn-group">
            {resolvedOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                disabled={isDisabled}
                className={`gel-radio-btn${value === opt.value ? ' active' : ''}`}
                onClick={() => { onChange(opt.value); setValidationError(null); }}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <Err />
        </div>
      );

    // ── Checkbox (CheckboxField) ─────────────────────────────────────
    case 'checkbox':
      return (
        <div className="gel-form-item">
          <Label />
          <div style={{ display: 'flex', flexDirection: field.typeConfig?.vertical ? 'column' : 'row', flexWrap: 'wrap', gap: field.typeConfig?.vertical ? 6 : '6px 16px' }}>
            {resolvedOptions.length > 0 ? (
              resolvedOptions.map((opt) => {
                const checked = Array.isArray(value) && (value as string[]).includes(opt.value);
                return (
                  <label key={opt.value} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, cursor: isDisabled ? 'not-allowed' : 'pointer' }}>
                    <input type="checkbox" checked={checked} disabled={isDisabled}
                      style={{ accentColor: 'var(--gel-primary)', width: 14, height: 14, borderRadius: 3 }}
                      onChange={(e) => {
                        const cur = Array.isArray(value) ? [...(value as string[])] : [];
                        onChange(e.target.checked ? [...cur, opt.value] : cur.filter((v) => v !== opt.value));
                      }}
                    />
                    {opt.label}
                  </label>
                );
              })
            ) : (
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, lineHeight: 1.4, cursor: isDisabled ? 'not-allowed' : 'pointer' }}>
                <input type="checkbox" checked={!!value} disabled={isDisabled}
                  style={{ accentColor: 'var(--gel-primary)', width: 14, height: 14, marginTop: 2 }}
                  onChange={(e) => onChange(e.target.checked)}
                />
                <span style={{ fontSize: 14, color: 'var(--gel-text)', whiteSpace: 'normal', marginLeft: 8 }}>{field.label}</span>
              </label>
            )}
          </div>
          <Err />
        </div>
      );

    // ── Toggle Switch ────────────────────────────────────────────────
    case 'toggle':
      return (
        <div className="gel-form-item">
          <Label />
          <button
            type="button"
            className={`gel-switch${value ? ' on' : ''}`}
            onClick={() => !isDisabled && onChange(!value)}
            disabled={isDisabled}
          >
            <div className="gel-switch-thumb" />
          </button>
        </div>
      );

    // ── Date / Datetime / DOB ────────────────────────────────────────
    case 'date':
    case 'datetime':
    case 'dob':
    case 'restricted-date':
    case 'date-picker':
    case 'inspection-calendar':
      return (
        <div className="gel-form-item">
          <Label />
          {field.type === 'dob' ? (
            <div className="gel-addon-wrap">
              <input type="date" value={String(value ?? '')} onBlur={handleBlur}
                onChange={(e) => { onChange(e.target.value); setValidationError(null); }}
                disabled={isDisabled || isReadOnly}
                className={inputCls}
                style={{ borderRadius: '6px 0 0 6px', flex: 1 }}
              />
              <span className="gel-addon">Age</span>
            </div>
          ) : (
            <input
              type={field.type === 'datetime' ? 'datetime-local' : 'date'}
              value={String(value ?? '')}
              onChange={(e) => { onChange(e.target.value); setValidationError(null); }}
              onBlur={handleBlur}
              disabled={isDisabled || isReadOnly}
              className={inputCls}
            />
          )}
          <Err />
        </div>
      );

    case 'year-picker':
      return (
        <div className="gel-form-item">
          <Label />
          <input type="number" value={String(value ?? '')} placeholder="YYYY"
            min={field.typeConfig?.fromYear || 1900}
            max={field.typeConfig?.toYear || new Date().getFullYear()}
            onChange={(e) => { onChange(e.target.value); setValidationError(null); }}
            disabled={isDisabled} className={inputCls}
          />
          <Err />
        </div>
      );

    case 'month-picker':
      return (
        <div className="gel-form-item">
          <Label />
          <input type="month" value={String(value ?? '')}
            onChange={(e) => { onChange(e.target.value); setValidationError(null); }}
            disabled={isDisabled} className={inputCls}
          />
          <Err />
        </div>
      );

    case 'time':
    case 'time-picker':
      return (
        <div className="gel-form-item">
          <Label />
          <input type="time" value={String(value ?? '')}
            onChange={(e) => onChange(e.target.value)}
            disabled={isDisabled} className={inputCls}
          />
        </div>
      );

    case 'range-picker':
      return (
        <div className="gel-form-item">
          <Label />
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input type="date" disabled={isDisabled} className={inputCls} style={{ flex: 1 }} />
            <span style={{ color: '#999', fontSize: 14 }}>~</span>
            <input type="date" disabled={isDisabled} className={inputCls} style={{ flex: 1 }} />
          </div>
        </div>
      );

    // ── OTP (OtpField) ───────────────────────────────────────────────
    case 'otp': {
      const len = field.typeConfig?.length || 6;
      const otpVal = String(value ?? '').padEnd(len, '');
      return (
        <div className="gel-form-item">
          <Label />
          <div className="gel-otp-wrap">
            {Array.from({ length: len }).map((_, i) => (
              <input
                key={i}
                type="text"
                maxLength={1}
                value={otpVal[i] || ''}
                disabled={isDisabled}
                className="gel-otp-box"
                onChange={(e) => {
                  const chars = String(value ?? '').split('');
                  chars[i] = e.target.value.slice(-1);
                  onChange(chars.join('').slice(0, len));
                }}
              />
            ))}
          </div>
          <Err />
        </div>
      );
    }

    // ── Masked Input ─────────────────────────────────────────────────
    case 'masked':
    case 'masked-number':
      return (
        <div className="gel-form-item">
          <Label />
          <input
            type="password"
            value={String(value ?? '')}
            onChange={(e) => {
              let v = e.target.value;
              if (field.type === 'masked' && field.typeConfig?.onlyDigits !== false) v = v.replace(/\D/g, '');
              onChange(v);
            }}
            placeholder={field.placeholder ?? ''}
            disabled={isDisabled}
            maxLength={field.typeConfig?.maxLength}
            autoComplete="off"
            style={{ WebkitTextSecurity: 'disc' } as React.CSSProperties}
            className={inputCls}
          />
          <Err />
        </div>
      );

    // ── File Upload (SelectFileUpload) ───────────────────────────────
    case 'file':
      return (
        <div className="gel-form-item">
          <Label />
          <div className="gel-upload-area">
            <div className="gel-upload-btn-wrap">
              <button type="button" className="gel-btn gel-btn-primary" style={{ height: 30 }}>
                ⬆ {field.typeConfig?.buttonText || 'Upload File'}
              </button>
            </div>
            {(field.typeConfig?.allowedExtensions || field.typeConfig?.maxSize) && (
              <div style={{ fontSize: 12, color: '#999', marginTop: 6 }}>
                {field.typeConfig.allowedExtensions && `Accepted: ${field.typeConfig.allowedExtensions}`}
                {field.typeConfig.maxSize && ` · Max: ${field.typeConfig.maxSize}`}
              </div>
            )}
            {field.typeConfig?.note && (
              <div style={{ fontSize: 12, color: '#faad14', marginTop: 4 }}>{field.typeConfig.note}</div>
            )}
          </div>
          <Err />
        </div>
      );

    // ── Photo Upload (SelectApplicantPhoto) ──────────────────────────
    case 'photo':
      return (
        <div className="gel-form-item">
          <Label />
          <div className="gel-upload-area" style={{ padding: '24px 16px' }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>📷</div>
            <div style={{ fontSize: 14, color: '#555' }}>Click to upload applicant photo</div>
            <div style={{ fontSize: 12, color: '#999', marginTop: 4 }}>JPG / PNG — max 2 MB</div>
          </div>
        </div>
      );

    // ── Common Upload (SelectCommonUpload) ───────────────────────────
    case 'common-upload':
      return (
        <div className="gel-form-item">
          <Label />
          <div className="gel-upload-area" style={{ display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left', padding: '10px 16px' }}>
            <span style={{ fontSize: 20 }}>📁</span>
            <span style={{ fontSize: 14, color: '#555' }}>Click to choose file</span>
          </div>
        </div>
      );

    // ── Address Block (AddressComponent) ────────────────────────────
    case 'address': {
      const tc = field.typeConfig || {};
      return (
        <div className="gel-form-item">
          <div style={{ border: '1px solid var(--gel-border)', borderRadius: 6, padding: 12, background: '#fafafa' }}>
            <div style={{ fontWeight: 600, fontSize: 14, color: '#1f2937', marginBottom: 10 }}>Address</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
              {tc.showHouseNo !== false && <input type="text" placeholder="House / Flat No." disabled={isDisabled} className="gel-input" />}
              {tc.showAddress !== false && <input type="text" placeholder="Street / Ward" disabled={isDisabled} className="gel-input" />}
            </div>
            {tc.showVillageCity !== false && <input type="text" placeholder="Village / City" disabled={isDisabled} className="gel-input" style={{ marginBottom: 8 }} />}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
              {tc.showState !== false && <select disabled={isDisabled} className="gel-select"><option>State</option></select>}
              {tc.showDistrict !== false && <select disabled={isDisabled} className="gel-select"><option>District</option></select>}
              {tc.showTaluka !== false && <select disabled={isDisabled} className="gel-select"><option>Taluka</option></select>}
            </div>
            {tc.showPincode !== false && <input type="text" placeholder="Pincode" disabled={isDisabled} className="gel-input" style={{ marginTop: 8, width: 140 }} />}
          </div>
        </div>
      );
    }

    // ── Number2 ──────────────────────────────────────────────────────
    case 'number2':
      return (
        <div className="gel-form-item">
          <Label />
          <input type="number" value={String(value ?? '')}
            onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
            placeholder={field.placeholder ?? '0'}
            disabled={isDisabled} className={inputCls}
          />
          <Err />
        </div>
      );

    case 'captcha':
      return (
        <div className="gel-form-item">
          <Label />
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ flex: 1, border: '1px dashed var(--gel-border)', borderRadius: 6, padding: '10px 16px', textAlign: 'center', background: '#f5f5f5', userSelect: 'none' }}>
              <span style={{ fontFamily: 'monospace', fontSize: 18, letterSpacing: 6, color: '#555', textDecoration: 'line-through' }}>A7x2Rq</span>
            </div>
            <input type="text" value={String(value ?? '')} onChange={(e) => onChange(e.target.value)}
              placeholder="Enter captcha" disabled={isDisabled} className={inputCls} style={{ flex: 1 }}
            />
          </div>
        </div>
      );

    case 'richtext':
      return (
        <div className="gel-form-item">
          <Label />
          <div style={{ border: '1px solid var(--gel-border)', borderRadius: 6, overflow: 'hidden' }}>
            <div style={{ display: 'flex', gap: 4, padding: '4px 8px', background: '#f5f5f5', borderBottom: '1px solid var(--gel-border)' }}>
              {['B', 'I', 'U', '🔗', '≡'].map((t) => (
                <button key={t} type="button" style={{ padding: '2px 6px', borderRadius: 4, fontSize: 12, background: '#fff', border: '1px solid var(--gel-border)', color: '#555', cursor: 'default' }}>{t}</button>
              ))}
            </div>
            <textarea rows={4} value={String(value ?? '')} onChange={(e) => onChange(e.target.value)}
              placeholder="Enter rich text content…" disabled={isDisabled}
              style={{ width: '100%', padding: '8px 12px', fontSize: 14, background: '#fff', border: 'none', outline: 'none', resize: 'vertical', fontFamily: 'inherit', boxSizing: 'border-box' }}
            />
          </div>
        </div>
      );

    // ── HEADING ───────────────────────────────────────────────────────
    case 'heading': {
      const sz = { h3: '1.17em', h4: '1em', h5: '0.83em' }[field.headingLevel || 'h4'] || '1em';
      return <div style={{ fontWeight: 600, fontSize: sz, color: 'var(--gel-text)', margin: '8px 0 4px' }}>{field.label}</div>;
    }

    case 'divider':
      return <hr style={{ border: 'none', borderTop: '1px solid var(--gel-border)', margin: '8px 0' }} />;

    case 'spacer':
      return <div />;

    case 'computed':
      return (
        <div className="gel-form-item">
          <Label />
          <input type="text" value={String(value ?? '')} disabled className="gel-input"
            style={{ background: '#f5f5f5', color: 'rgba(0,0,0,0.4)', fontStyle: 'italic' }}
          />
        </div>
      );

    // ── Button ───────────────────────────────────────────────────────
    case 'button': {
      const v = field.buttonVariant ?? 'outline';
      return (
        <button
          type="button"
          disabled={isDisabled}
          className={`gel-btn ${v === 'primary' ? 'gel-btn-primary' : 'gel-btn-default'}`}
        >
          {field.label}
        </button>
      );
    }

    case 'repeater':
      return (
        <div style={{ border: '1px dashed var(--gel-border)', borderRadius: 6, padding: 16, background: '#fafafa' }}>
          <span style={{ fontSize: 14, color: '#999' }}>Repeater: {field.label}</span>
        </div>
      );

    // ── DISPLAY / LABEL BLOCKS ─────────────────────────────────────────

    case 'title': {
      const lvl = field.typeConfig?.level || 2;
      const sizes = ['2em', '1.5em', '1.17em', '1em', '0.83em'];
      return (
        <div style={{ fontSize: sizes[Math.min(lvl - 1, 4)] ?? '1.5em', fontWeight: 700, color: 'var(--gel-text)', margin: '4px 0' }}>
          {field.label}
        </div>
      );
    }

    case 'subtitle':
      return (
        <div style={{ fontSize: 14, color: 'rgba(0,0,0,0.45)', margin: '2px 0' }}>
          {field.label}
        </div>
      );

    case 'label-data':
      return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '4px 0' }}>
          <span style={{ fontSize: 14, fontWeight: 500, color: 'rgba(0,0,0,0.85)', minWidth: 120 }}>{field.label}</span>
          <span style={{ fontSize: 14, color: 'rgba(0,0,0,0.65)', flex: 1, borderBottom: '1px dashed var(--gel-border)', paddingBottom: 2 }}>—</span>
        </div>
      );

    case 'note-label':
      return (
        <div className="gel-alert gel-alert-info">
          <span className="gel-alert-icon">ℹ️</span>
          <span>{field.label || 'Note'}</span>
        </div>
      );

    case 'warning-label':
      return (
        <div className="gel-alert gel-alert-warning">
          <span className="gel-alert-icon">⚠️</span>
          <span>{field.label || 'Warning'}</span>
        </div>
      );

    case 'error-label':
      return (
        <div className="gel-alert gel-alert-error">
          <span className="gel-alert-icon">🚫</span>
          <div>
            <div>{field.label || 'Error'}</div>
            {field.typeConfig?.description && <div style={{ fontSize: 12, marginTop: 2 }}>{field.typeConfig.description}</div>}
          </div>
        </div>
      );

    case 'success-label':
      return (
        <div className="gel-alert gel-alert-success">
          <span className="gel-alert-icon">✅</span>
          <div>
            <div>{field.label || 'Success'}</div>
            {field.typeConfig?.description && <div style={{ fontSize: 12, marginTop: 2 }}>{field.typeConfig.description}</div>}
          </div>
        </div>
      );

    case 'form-note':
      return (
        <div style={{ background: '#e6f4ff', borderLeft: '4px solid #1677ff', padding: '8px 12px', borderRadius: '0 6px 6px 0', fontSize: 14, color: '#003eb3', margin: '8px 0' }}>
          <div style={{ fontWeight: 600, marginBottom: 2, color: '#0050b3' }}>Instructions</div>
          <div>{field.label}</div>
        </div>
      );

    // ── COMPOSITE BLOCKS ───────────────────────────────────────────────

    case 'declaration':
      return (
        <div className="gel-declaration-wrap">
          {/* PanelHeader style */}
          <div className="gel-divider-container" style={{ marginBottom: 8 }}>
            <div className="gel-divider-left"><span className="gel-divider-title">Declaration</span></div>
            <div className="gel-divider-line" />
          </div>
          <label className="gel-declaration-cb">
            <input type="checkbox" checked={!!value} disabled={isDisabled}
              style={{ marginTop: 3, width: 16, height: 16, accentColor: 'var(--gel-primary)', flexShrink: 0 }}
              onChange={(e) => onChange(e.target.checked)}
            />
            <span className="gel-declaration-text">{field.label || 'I agree to the terms and conditions.'}</span>
          </label>
        </div>
      );

    case 'auth-person':
      return (
        <div className="gel-form-item">
          <Label />
          <div style={{ border: '1px solid var(--gel-border)', borderRadius: 6, padding: 12, background: '#fafafa' }}>
            <div style={{ fontWeight: 600, fontSize: 13, color: '#555', marginBottom: 8 }}>Authorized Person</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
              <input type="text" placeholder="Name" disabled={isDisabled} className="gel-input" />
              <input type="text" placeholder="Designation" disabled={isDisabled} className="gel-input" />
            </div>
            <input type="text" placeholder="Mobile" disabled={isDisabled} className="gel-input" />
          </div>
        </div>
      );

    case 'dept-card':
    case 'citizen-card':
      return (
        <div className="gel-form-item">
          <Label />
          <div style={{ border: '1px solid var(--gel-border)', borderRadius: 8, padding: 16, background: '#fff', display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, flexShrink: 0 }}>
              {field.type === 'dept-card' ? '🏛' : '👤'}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ height: 14, background: '#e8e8e8', borderRadius: 4, width: '75%', marginBottom: 8 }} />
              <div style={{ height: 12, background: '#f0f0f0', borderRadius: 4, width: '50%', marginBottom: 6 }} />
              <div style={{ height: 12, background: '#f0f0f0', borderRadius: 4, width: '65%' }} />
            </div>
          </div>
        </div>
      );

    case 'modal':
      return (
        <button type="button" disabled={isDisabled} className="gel-btn gel-btn-primary">
          {field.label || 'Open Modal'}
        </button>
      );

    case 'drawer':
      return (
        <button type="button" disabled={isDisabled} className="gel-btn gel-btn-default">
          {field.label || 'Open Drawer'}
        </button>
      );

    // ── LAYOUT / CONTAINERS ─────────────────────────────────────────────

    case 'header-divider':
      return (
        <div className="gel-divider-container">
          <div className="gel-divider-left">
            <span className="gel-divider-title">{field.label || 'Section Header'}</span>
          </div>
          <div className="gel-divider-line" />
          {field.typeConfig?.BtnName && (
            <button type="button" className="gel-btn gel-btn-default" style={{ height: 28, padding: '0 12px', fontSize: 13 }}>
              {field.typeConfig.BtnName}
            </button>
          )}
        </div>
      );

    case 'collapsible-cols':
      return (
        <div style={{ border: '1px dashed var(--gel-border)', borderRadius: 6, padding: 12, background: '#fafafa' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div style={{ border: '1px dashed #e0e0e0', borderRadius: 4, padding: 12, textAlign: 'center', color: '#999', fontSize: 13 }}>Column 1</div>
            <div style={{ border: '1px dashed #e0e0e0', borderRadius: 4, padding: 12, textAlign: 'center', color: '#999', fontSize: 13 }}>Column 2</div>
          </div>
        </div>
      );

    case 'card':
      return (
        <div style={{ border: '1px solid var(--gel-border)', borderRadius: 8, overflow: 'hidden', background: '#fff' }}>
          <div style={{ borderBottom: '1px solid var(--gel-border)', padding: '8px 16px' }}>
            <span style={{ fontWeight: 600, fontSize: 14, color: '#1f2937' }}>{field.label || 'Card Title'}</span>
          </div>
          <div style={{ padding: '10px 16px', fontSize: 13, color: '#999', fontStyle: 'italic' }}>Card content area</div>
        </div>
      );

    case 'collapsible-panel': {
      const isOpen = !collapsed;
      return (
        <div className="gel-collapse-panel">
          <div className="gel-collapse-panel-header" onClick={() => setCollapsed(!collapsed)}>
            <span>{field.label || 'Panel Title'}</span>
            <span style={{ color: isOpen ? 'green' : 'blue', fontSize: 12, transition: 'transform 0.2s', display: 'inline-block', transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)' }}>▶</span>
          </div>
          {isOpen && (
            <div className="gel-collapse-panel-body">
              <span style={{ fontSize: 13, color: '#999', fontStyle: 'italic' }}>Collapsible panel content</span>
            </div>
          )}
        </div>
      );
    }

    case 'collapsible-section': {
      const isOpen = !collapsed;
      return (
        <div className="gel-collapse-section">
          <div className="gel-collapse-section-header" onClick={() => setCollapsed(!collapsed)}>
            <span className="gel-collapse-section-title" style={{ color: '#1677ff', fontSize: 14, transition: 'transform 0.2s', display: 'inline-block', transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)', marginRight: 8 }}>▶</span>
            <span className="gel-collapse-section-title">{field.label || 'Section Title'}</span>
          </div>
          {isOpen && (
            <div className="gel-collapse-section-body">
              <span style={{ fontSize: 13, color: '#999', fontStyle: 'italic' }}>Collapsible section content</span>
            </div>
          )}
        </div>
      );
    }

    case 'legend-panel':
      return (
        <div className="gel-legend-panel">
          <span className="gel-legend-panel-title">{field.label || 'Legend'}</span>
          <div style={{ fontSize: 13, color: '#999', fontStyle: 'italic' }}>Content area</div>
        </div>
      );

    case 'info-panel':
      return (
        <div className="gel-info-card">
          {['Field 1', 'Field 2', 'Field 3'].map((f) => (
            <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
              <span style={{ fontSize: 14, color: '#888', width: 96, flexShrink: 0 }}>{f}</span>
              <strong style={{ fontSize: 14, color: 'var(--gel-text)', flex: 1, borderBottom: '1px dashed var(--gel-border)', paddingBottom: 2 }}>—</strong>
            </div>
          ))}
        </div>
      );

    // ── @section COMPONENTS ─────────────────────────────────────────────

    case 'bank-input':
      return (
        <div style={{ border: '1px solid var(--gel-border)', borderRadius: 8, padding: 16, background: '#fff' }}>
          <div className="gel-divider-container" style={{ marginBottom: 12 }}>
            <div className="gel-divider-left"><span className="gel-divider-title">{field.label || 'Bank Details'}</span></div>
            <div className="gel-divider-line" />
          </div>
          <button type="button" className="gel-btn gel-btn-primary">
            {field.typeConfig?.btnName || 'Add Bank Details'}
          </button>
          <div style={{ fontSize: 12, color: '#999', marginTop: 8 }}>
            IFSC · Bank Name · Branch · MICR
            {field.typeConfig?.accountNoFieldShow !== false && ' · Account No.'}
          </div>
        </div>
      );

    case 'email-otp':
      return (
        <div style={{ border: '1px solid var(--gel-border)', borderRadius: 8, padding: 16, background: '#fff' }}>
          <div className="gel-divider-container" style={{ marginBottom: 12 }}>
            <div className="gel-divider-left"><span className="gel-divider-title">{field.label || 'Email Verification'}</span></div>
            <div className="gel-divider-line" />
          </div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            <input type="email" placeholder="Enter email address" disabled className="gel-input" style={{ flex: 1 }} />
            <button type="button" className="gel-btn gel-btn-primary" style={{ flexShrink: 0 }}>Send OTP</button>
          </div>
          <div className="gel-otp-wrap" style={{ marginBottom: 8 }}>
            {Array.from({ length: field.typeConfig?.otpLength || 6 }).map((_, i) => (
              <input key={i} type="text" maxLength={1} disabled className="gel-otp-box" />
            ))}
          </div>
          {field.typeConfig?.serviceDtlId && (
            <div style={{ fontSize: 11, color: '#999' }}>serviceDtlId: {field.typeConfig.serviceDtlId}</div>
          )}
        </div>
      );

    case 'sms-otp':
      return (
        <div style={{ border: '1px solid var(--gel-border)', borderRadius: 8, padding: 16, background: '#fff' }}>
          <div className="gel-divider-container" style={{ marginBottom: 12 }}>
            <div className="gel-divider-left"><span className="gel-divider-title">{field.label || 'Mobile Verification'}</span></div>
            <div className="gel-divider-line" />
          </div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            <div className="gel-addon-wrap" style={{ flex: 1 }}>
              <span className="gel-addon-left">+91</span>
              <input type="tel" placeholder="Mobile number" disabled className="gel-input" style={{ borderRadius: '0 6px 6px 0' }} />
            </div>
            <button type="button" className="gel-btn gel-btn-primary" style={{ flexShrink: 0 }}>Send OTP</button>
          </div>
          <div className="gel-otp-wrap">
            {Array.from({ length: field.typeConfig?.otpLength || 6 }).map((_, i) => (
              <input key={i} type="text" maxLength={1} disabled className="gel-otp-box" />
            ))}
          </div>
        </div>
      );

    case 'survey-subdivision':
      return (
        <div style={{ border: '1px solid var(--gel-border)', borderRadius: 8, padding: 16, background: '#fff' }}>
          <div className="gel-divider-container" style={{ marginBottom: 12 }}>
            <div className="gel-divider-left"><span className="gel-divider-title">Survey Subdivision</span></div>
            <div className="gel-divider-line" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {(field.typeConfig?.showDistrictSurvey !== false ? ['District', 'Taluka', 'Village', 'Survey No.', 'Subdivision No.'] : ['Taluka', 'Village', 'Survey No.', 'Subdivision No.']).map((lbl) => (
              <div key={lbl}>
                <label className="gel-label">{lbl}</label>
                <select disabled className="gel-select"><option>Select {lbl}</option></select>
              </div>
            ))}
          </div>
        </div>
      );

    default:
      return (
        <div className="gel-form-item">
          <Label />
          <input type="text" value={String(value ?? '')}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder}
            disabled={isDisabled} className={inputCls}
          />
        </div>
      );
  }
}
