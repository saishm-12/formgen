/**
 * Code Generation Engine — converts form JSON into production-ready
 * React code using actual GEL components.
 *
 * Output is a complete, runnable JSX component that imports from the
 * GEL component library and uses AntD Form for state management.
 */

import type { FormState, Tab, Section, Field, FieldRule } from '../types/form';
import { componentRegistry } from '../registry/componentRegistry';
import { labelToFieldCode } from '../registry/componentRegistry';

// ═══════════════════════════════════════════════════════
// MAIN ENTRY POINT
// ═══════════════════════════════════════════════════════

export function generateReactForm(state: FormState): string {
  const componentName = toPascalCase(state.formName) || 'DynamicForm';
  const allFields = collectAllFields(state.tabs);
  const imports = buildImports(allFields, state.tabs);
  const rules = collectAllRules(state.tabs);
  const apiFields = allFields.filter((f) => f.dataSource?.type === 'api');

  const lines: string[] = [];

  // ─── Imports ───
  lines.push(`import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';`);
  lines.push(`import { Form, Row, Col, message } from 'antd';`);
  for (const imp of imports) {
    lines.push(imp);
  }
  if (rules.length > 0) {
    lines.push(`import { evaluateRules, buildFieldIdToCodeMap } from '../engine/conditionEngine';`);
  }
  lines.push('');

  // ─── Component ───
  lines.push(`const ${componentName} = ({ mode = 'new', onSubmit }) => {`);
  lines.push(`  const [form] = Form.useForm();`);
  lines.push(`  const [formData, setFormData] = useState({});`);

  // OTP section refs
  const otpFields = allFields.filter((f) => f.type === 'email-otp' || f.type === 'sms-otp');
  for (const f of otpFields) {
    const code = getFieldCode(f);
    lines.push(`  const ${code}Ref = useRef(null);`);
  }

  if (state.tabs.length > 1) {
    lines.push(`  const [activeTab, setActiveTab] = useState(0);`);
  }

  // API state
  for (const field of apiFields) {
    const code = getFieldCode(field);
    lines.push(`  const [${code}Options, set${toPascalCase(code)}Options] = useState([]);`);
    lines.push(`  const [${code}Loading, set${toPascalCase(code)}Loading] = useState(false);`);
  }

  lines.push('');

  // ─── Rule evaluation ───
  if (rules.length > 0) {
    lines.push(`  // Dynamic field rules`);
    lines.push(`  const rules = ${JSON.stringify(rules, null, 4).split('\n').map((l, i) => i === 0 ? l : '  ' + l).join('\n')};`);
    lines.push('');
    lines.push(`  const fieldIdToCode = useMemo(() => {`);
    lines.push(`    const map = {};`);
    for (const field of allFields) {
      const code = getFieldCode(field);
      lines.push(`    map['${field.id}'] = '${code}';`);
    }
    lines.push(`    return map;`);
    lines.push(`  }, []);`);
    lines.push('');
    lines.push(`  const ruleOverrides = useMemo(`);
    lines.push(`    () => evaluateRules(rules, formData, fieldIdToCode),`);
    lines.push(`    [formData, fieldIdToCode]`);
    lines.push(`  );`);
    lines.push('');
  }

  // ─── API fetch effects ───
  for (const field of apiFields) {
    const code = getFieldCode(field);
    const ds = field.dataSource!;
    lines.push(`  // Fetch options for ${field.label}`);
    const deps = ds.dependsOn?.length
      ? `[${ds.dependsOn.map((d) => `formData.${d}`).join(', ')}]`
      : '[]';
    lines.push(`  useEffect(() => {`);
    if (ds.dependsOn?.length) {
      const checks = ds.dependsOn.map((d) => `formData.${d}`).join(' && ');
      lines.push(`    if (!(${checks})) { set${toPascalCase(code)}Options([]); return; }`);
    }
    lines.push(`    set${toPascalCase(code)}Loading(true);`);
    lines.push(`    fetch('${ds.url}${ds.dependsOn?.length ? `?${ds.dependsOn.map((d) => `${d}=\${formData.${d}}`).join('&')}` : ''}')`);
    lines.push(`      .then(res => res.json())`);
    lines.push(`      .then(data => {`);
    lines.push(`        const items = Array.isArray(data) ? data : data.data || [];`);
    lines.push(`        set${toPascalCase(code)}Options(items.map(item => ({`);
    lines.push(`          id: item.${ds.valueKey || 'id'},`);
    lines.push(`          name: item.${ds.labelKey || 'name'},`);
    lines.push(`        })));`);
    lines.push(`      })`);
    lines.push(`      .catch(() => message.error('Failed to load ${field.label} options'))`);
    lines.push(`      .finally(() => set${toPascalCase(code)}Loading(false));`);
    lines.push(`  }, ${deps});`);
    lines.push('');
  }

  // ─── handleChange ───
  lines.push(`  const handleChange = useCallback((changedValues, allValues) => {`);
  lines.push(`    setFormData(allValues);`);
  lines.push(`  }, []);`);
  lines.push('');

  // ─── handleSubmit ───
  lines.push(`  const handleSubmit = useCallback(async (values) => {`);
  lines.push(`    if (onSubmit) await onSubmit(values);`);
  lines.push(`  }, [onSubmit]);`);
  lines.push('');

  // ─── isVisible helper ───
  if (rules.length > 0) {
    lines.push(`  const isVisible = (fieldCode) => {`);
    lines.push(`    const override = ruleOverrides[fieldCode];`);
    lines.push(`    return override?.visible !== false;`);
    lines.push(`  };`);
    lines.push('');
    lines.push(`  const isFieldRequired = (fieldCode, defaultReq) => {`);
    lines.push(`    const override = ruleOverrides[fieldCode];`);
    lines.push(`    return override?.required !== undefined ? override.required : defaultReq;`);
    lines.push(`  };`);
    lines.push('');
    lines.push(`  const isFieldDisabled = (fieldCode) => {`);
    lines.push(`    const override = ruleOverrides[fieldCode];`);
    lines.push(`    return override?.disabled === true || override?.readonly === true || mode === 'view';`);
    lines.push(`  };`);
    lines.push('');
  }

  // ─── Return JSX ───
  lines.push('  return (');
  lines.push(`    <Form`);
  lines.push(`      form={form}`);
  lines.push(`      layout="vertical"`);
  lines.push(`      onValuesChange={handleChange}`);
  lines.push(`      onFinish={handleSubmit}`);
  lines.push(`    >`);

  // Tabs
  for (let tabIdx = 0; tabIdx < state.tabs.length; tabIdx++) {
    const tab = state.tabs[tabIdx];
    if (state.tabs.length > 1) {
      lines.push(`      {activeTab === ${tabIdx} && (`);
      lines.push(`        <div>`);
    }

    for (const section of tab.sections) {
      lines.push(...generateSection(section, rules, apiFields, '      '));
    }

    // Actions
    if (tab.actions.length > 0) {
      lines.push(`          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 32 }}>`);
      for (const action of tab.actions) {
        const type = action.variant === 'primary' ? 'primary' : action.variant === 'outline' ? 'default' : 'default';
        if (action.type === 'submit') {
          lines.push(`            <CustomButton type="${type}" htmlType="submit">${action.label}</CustomButton>`);
        } else {
          lines.push(`            <CustomButton type="${type}">${action.label}</CustomButton>`);
        }
      }
      lines.push(`          </div>`);
    }

    if (state.tabs.length > 1) {
      lines.push(`        </div>`);
      lines.push(`      )}`);
    }
  }

  lines.push(`    </Form>`);
  lines.push('  );');
  lines.push('};');
  lines.push('');
  lines.push(`export default ${componentName};`);

  return lines.join('\n');
}

// ═══════════════════════════════════════════════════════
// SECTION GENERATION
// ═══════════════════════════════════════════════════════

function generateSection(
  section: Section,
  rules: FieldRule[],
  apiFields: Field[],
  indent: string,
): string[] {
  const lines: string[] = [];
  const hasRules = rules.length > 0;

  lines.push(`${indent}{/* ${section.title} */}`);
  lines.push(`${indent}<div style={{ marginBottom: 24 }}>`);

  if (section.title) {
    lines.push(`${indent}  <div style={{ borderBottom: '1px solid #f0f0f0', paddingBottom: 8, marginBottom: 16 }}>`);
    lines.push(`${indent}    <span style={{ fontWeight: 600, fontSize: 15 }}>${section.title}</span>`);
    if (section.description) {
      lines.push(`${indent}    <span style={{ display: 'block', color: '#888', fontSize: 13, marginTop: 2 }}>${section.description}</span>`);
    }
    lines.push(`${indent}  </div>`);
  }

  lines.push(`${indent}  <Row gutter={[16, 0]}>`);

  for (const field of section.fields) {
    if (field.type === 'spacer') continue;
    lines.push(...generateField(field, rules, apiFields, indent + '    ', hasRules));
  }

  lines.push(`${indent}  </Row>`);
  lines.push(`${indent}</div>`);

  return lines;
}

// ═══════════════════════════════════════════════════════
// FIELD GENERATION
// ═══════════════════════════════════════════════════════

function generateField(
  field: Field,
  _rules: FieldRule[],
  apiFields: Field[],
  indent: string,
  hasRules: boolean,
): string[] {
  const lines: string[] = [];
  const entry = componentRegistry[field.type];
  if (!entry) return lines;

  const code = getFieldCode(field);
  const colSpan = field.colSpan * 2; // Convert 12-col to 24-col for AntD
  const isApiField = apiFields.some((f) => f.id === field.id);

  // Visibility wrapper
  if (hasRules) {
    lines.push(`${indent}{isVisible('${code}') && (`);
  }

  lines.push(`${indent}<Col xs={24} sm={24} md={${colSpan}} lg={${colSpan}} xl={${colSpan}}>`);

  // Generate the actual GEL component JSX
  switch (field.type) {
    case 'text':
    case 'email':
    case 'url':
    case 'pan':
    case 'aadhaar':
    case 'pincode':
    case 'gstn':
    case 'ifsc':
      lines.push(`${indent}  <InputField`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.tooltip) lines.push(`${indent}    tooltiptext="${field.tooltip}"`);
      if (field.placeholder) lines.push(`${indent}    placeholder="${field.placeholder}"`);
      if (field.typeConfig?.maxLength || entry.props.maxLength?.default) {
        lines.push(`${indent}    maxLength={${field.typeConfig?.maxLength || entry.props.maxLength?.default}}`);
      }
      if (hasRules) {
        lines.push(`${indent}    disabled={isFieldDisabled('${code}')}`);
        lines.push(`${indent}    req={isFieldRequired('${code}', ${field.required || false})}`);
      } else {
        if (field.disabled) lines.push(`${indent}    disabled`);
        if (field.required) lines.push(`${indent}    req`);
      }
      lines.push(`${indent}    rules={${generateValidationRules(field)}}`);
      if (field.type === 'pan') {
        lines.push(`${indent}    onInput={(e) => { e.target.value = e.target.value.toUpperCase(); }}`);
      }
      lines.push(`${indent}  />`);
      break;

    case 'number':
    case 'amount':
    case 'unit':
    case 'mobile':
    case 'phone': {
      const tc = field.typeConfig || {};
      lines.push(`${indent}  <SpaceCompactField`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.tooltip) lines.push(`${indent}    tooltiptext="${field.tooltip}"`);
      lines.push(`${indent}    precision={${tc.precision ?? 0}}`);
      if (tc.addon || field.unit) lines.push(`${indent}    addon="${tc.addon || field.unit || ''}"`);
      if (tc.addonPosition) lines.push(`${indent}    addonPosition="${tc.addonPosition}"`);
      if (tc.commaFormat) lines.push(`${indent}    commaFormat`);
      if (tc.minValue !== undefined) lines.push(`${indent}    minValue={${tc.minValue}}`);
      if (tc.maxValue !== undefined) lines.push(`${indent}    maxValue={${tc.maxValue}}`);
      if (hasRules) {
        lines.push(`${indent}    disabled={isFieldDisabled('${code}')}`);
      } else if (field.disabled) {
        lines.push(`${indent}    disabled`);
      }
      lines.push(`${indent}    rules={${generateValidationRules(field)}}`);
      lines.push(`${indent}  />`);
      break;
    }

    case 'textarea':
      lines.push(`${indent}  <TextAreaField`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.tooltip) lines.push(`${indent}    tooltiptext="${field.tooltip}"`);
      lines.push(`${indent}    rows={${field.typeConfig?.rows || 3}}`);
      if (field.typeConfig?.maxLength) lines.push(`${indent}    maxLength={${field.typeConfig.maxLength}}`);
      if (hasRules) {
        lines.push(`${indent}    disabled={isFieldDisabled('${code}')}`);
      } else if (field.disabled) {
        lines.push(`${indent}    disabled`);
      }
      lines.push(`${indent}    rules={${generateValidationRules(field)}}`);
      lines.push(`${indent}  />`);
      break;

    case 'select':
      lines.push(`${indent}  <DropdownField`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.tooltip) lines.push(`${indent}    tooltiptext="${field.tooltip}"`);
      if (isApiField) {
        lines.push(`${indent}    options={${code}Options}`);
        lines.push(`${indent}    loading={${code}Loading}`);
      } else if (field.options) {
        lines.push(`${indent}    options={${JSON.stringify(field.options.map((o) => ({ id: o.value, name: o.label })))}}`);
      }
      if (hasRules) {
        lines.push(`${indent}    disabled={isFieldDisabled('${code}')}`);
      } else if (field.disabled) {
        lines.push(`${indent}    disabled`);
      }
      lines.push(`${indent}    rules={${generateValidationRules(field)}}`);
      lines.push(`${indent}  />`);
      break;

    case 'radio':
      lines.push(`${indent}  <RadioField`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.tooltip) lines.push(`${indent}    tooltiptext="${field.tooltip}"`);
      if (field.options) {
        lines.push(`${indent}    options={${JSON.stringify(field.options.map((o) => ({ value: o.value, label: o.label })))}}`);
      }
      if (field.typeConfig?.vertical) lines.push(`${indent}    vertical`);
      if (field.required) lines.push(`${indent}    req`);
      if (hasRules) {
        lines.push(`${indent}    disabled={isFieldDisabled('${code}')}`);
      } else if (field.disabled) {
        lines.push(`${indent}    disabled`);
      }
      lines.push(`${indent}    rules={${generateValidationRules(field)}}`);
      lines.push(`${indent}  />`);
      break;

    case 'radio-clubbed':
      lines.push(`${indent}  <RadioFieldClubbed`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.tooltip) lines.push(`${indent}    tooltiptext="${field.tooltip}"`);
      if (field.options) {
        lines.push(`${indent}    options={${JSON.stringify(field.options.map((o) => ({ value: o.value, label: o.label })))}}`);
      }
      lines.push(`${indent}    buttonStyle="solid"`);
      if (field.required) lines.push(`${indent}    req`);
      if (hasRules) {
        lines.push(`${indent}    disabled={isFieldDisabled('${code}')}`);
      } else if (field.disabled) {
        lines.push(`${indent}    disabled`);
      }
      lines.push(`${indent}    rules={${generateValidationRules(field)}}`);
      lines.push(`${indent}  />`);
      break;

    case 'checkbox':
    case 'multiselect':
      lines.push(`${indent}  <CheckboxField`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.options) {
        lines.push(`${indent}    options={${JSON.stringify(field.options.map((o) => ({ id: o.value, name: o.label })))}}`);
      }
      if (field.typeConfig?.vertical) lines.push(`${indent}    vertical`);
      if (field.disabled) lines.push(`${indent}    disabled`);
      lines.push(`${indent}    rules={${generateValidationRules(field)}}`);
      lines.push(`${indent}  />`);
      break;

    case 'date':
    case 'datetime':
      lines.push(`${indent}  <DateField`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.tooltip) lines.push(`${indent}    tooltiptext="${field.tooltip}"`);
      lines.push(`${indent}    format="${field.typeConfig?.displayFormat || 'DD-MMM-YYYY'}"`);
      if (hasRules) {
        lines.push(`${indent}    disabled={isFieldDisabled('${code}')}`);
      } else if (field.disabled) {
        lines.push(`${indent}    disabled`);
      }
      lines.push(`${indent}    rules={${generateValidationRules(field)}}`);
      lines.push(`${indent}  />`);
      break;

    case 'time':
      lines.push(`${indent}  <TimeField`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.disabled) lines.push(`${indent}    disabled`);
      lines.push(`${indent}    rules={${generateValidationRules(field)}}`);
      lines.push(`${indent}  />`);
      break;

    case 'file':
      lines.push(`${indent}  <SelectFileUpload`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.required) lines.push(`${indent}    mandatory`);
      if (field.typeConfig?.maxSelectCount) lines.push(`${indent}    maxselectcount={${field.typeConfig.maxSelectCount}}`);
      if (field.typeConfig?.maxSize) lines.push(`${indent}    maxsize="${field.typeConfig.maxSize}"`);
      if (field.typeConfig?.allowedExtensions) lines.push(`${indent}    extension="${field.typeConfig.allowedExtensions}"`);
      if (field.disabled) lines.push(`${indent}    disabled`);
      lines.push(`${indent}  />`);
      break;

    case 'heading':
      lines.push(`${indent}  <h${field.headingLevel?.charAt(1) || '4'} style={{ fontWeight: 600 }}>${field.label}</h${field.headingLevel?.charAt(1) || '4'}>`);
      break;

    case 'divider':
      lines.push(`${indent}  <div style={{ borderBottom: '1px solid #d9d9d9', margin: '8px 0' }} />`);
      break;

    case 'computed':
      lines.push(`${indent}  <InputField name="${code}" label="${field.label}" disabled rules={[]} />`);
      break;

    case 'password':
      lines.push(`${indent}  <PasswordField`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.tooltip) lines.push(`${indent}    tooltiptext="${field.tooltip}"`);
      if (hasRules) {
        lines.push(`${indent}    disabled={isFieldDisabled('${code}')}`);
        lines.push(`${indent}    req={isFieldRequired('${code}', ${field.required || false})}`);
      } else {
        if (field.disabled) lines.push(`${indent}    disabled`);
        if (field.required) lines.push(`${indent}    req`);
      }
      lines.push(`${indent}    rules={${generateValidationRules(field)}}`);
      lines.push(`${indent}  />`);
      break;

    case 'otp':
      lines.push(`${indent}  <OtpField`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      lines.push(`${indent}    length={${field.typeConfig?.length || 6}}`);
      if (hasRules) {
        lines.push(`${indent}    disabled={isFieldDisabled('${code}')}`);
      } else if (field.disabled) {
        lines.push(`${indent}    disabled`);
      }
      lines.push(`${indent}    rules={${generateValidationRules(field)}}`);
      lines.push(`${indent}  />`);
      break;

    case 'toggle':
      lines.push(`${indent}  <ToggleSwitch`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (hasRules) {
        lines.push(`${indent}    disabled={isFieldDisabled('${code}')}`);
      } else if (field.disabled) {
        lines.push(`${indent}    disabled`);
      }
      lines.push(`${indent}    rules={${generateValidationRules(field)}}`);
      lines.push(`${indent}  />`);
      break;

    case 'dob':
      lines.push(`${indent}  <DateTime.dob`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.tooltip) lines.push(`${indent}    tooltiptext="${field.tooltip}"`);
      if (hasRules) {
        lines.push(`${indent}    disabled={isFieldDisabled('${code}')}`);
        lines.push(`${indent}    req={isFieldRequired('${code}', ${field.required !== false})}`);
      } else {
        if (field.disabled) lines.push(`${indent}    disabled`);
        lines.push(`${indent}    req`);
      }
      lines.push(`${indent}  />`);
      break;

    case 'year-picker':
      lines.push(`${indent}  <DateTime.YearPicker`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.typeConfig?.fromYear) lines.push(`${indent}    fromYear={${field.typeConfig.fromYear}}`);
      if (field.typeConfig?.toYear) lines.push(`${indent}    toYear={${field.typeConfig.toYear}}`);
      if (hasRules) {
        lines.push(`${indent}    disabled={isFieldDisabled('${code}')}`);
      } else if (field.disabled) {
        lines.push(`${indent}    disabled`);
      }
      lines.push(`${indent}    rules={${generateValidationRules(field)}}`);
      lines.push(`${indent}  />`);
      break;

    case 'month-picker':
      lines.push(`${indent}  <DateTime.MonthPicker`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.tooltip) lines.push(`${indent}    tooltiptext="${field.tooltip}"`);
      if (hasRules) {
        lines.push(`${indent}    disabled={isFieldDisabled('${code}')}`);
      } else if (field.disabled) {
        lines.push(`${indent}    disabled`);
      }
      lines.push(`${indent}    rules={${generateValidationRules(field)}}`);
      lines.push(`${indent}  />`);
      break;

    case 'range-picker':
      lines.push(`${indent}  <RangePickerField`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.tooltip) lines.push(`${indent}    tooltiptext="${field.tooltip}"`);
      lines.push(`${indent}    format="${field.typeConfig?.displayFormat || 'DD-MMM-YYYY'}"`);
      if (hasRules) {
        lines.push(`${indent}    disabled={isFieldDisabled('${code}')}`);
      } else if (field.disabled) {
        lines.push(`${indent}    disabled`);
      }
      lines.push(`${indent}    rules={${generateValidationRules(field)}}`);
      lines.push(`${indent}  />`);
      break;

    case 'masked':
      lines.push(`${indent}  <MaskedInputField`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.tooltip) lines.push(`${indent}    tooltiptext="${field.tooltip}"`);
      if (field.placeholder) lines.push(`${indent}    placeholder="${field.placeholder}"`);
      if (field.typeConfig?.onlyDigits === false) lines.push(`${indent}    onlyDigits={false}`);
      if (field.typeConfig?.allowCopy) lines.push(`${indent}    allowCopy`);
      if (field.typeConfig?.allowPaste) lines.push(`${indent}    allowPaste`);
      if (hasRules) {
        lines.push(`${indent}    disabled={isFieldDisabled('${code}')}`);
        lines.push(`${indent}    req={isFieldRequired('${code}', ${field.required || false})}`);
      } else {
        if (field.disabled) lines.push(`${indent}    disabled`);
        if (field.required) lines.push(`${indent}    req`);
      }
      lines.push(`${indent}    rules={${generateValidationRules(field)}}`);
      lines.push(`${indent}  />`);
      break;

    case 'masked-number':
      lines.push(`${indent}  <MaskedNumberInputField`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.tooltip) lines.push(`${indent}    tooltiptext="${field.tooltip}"`);
      if (field.placeholder) lines.push(`${indent}    placeholder="${field.placeholder}"`);
      if (hasRules) {
        lines.push(`${indent}    disabled={isFieldDisabled('${code}')}`);
        lines.push(`${indent}    req={isFieldRequired('${code}', ${field.required || false})}`);
      } else {
        if (field.disabled) lines.push(`${indent}    disabled`);
        if (field.required) lines.push(`${indent}    req`);
      }
      lines.push(`${indent}    rules={${generateValidationRules(field)}}`);
      lines.push(`${indent}  />`);
      break;

    case 'integer': {
      lines.push(`${indent}  <SpaceCompactField`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.tooltip) lines.push(`${indent}    tooltiptext="${field.tooltip}"`);
      lines.push(`${indent}    precision={0}`);
      if (hasRules) {
        lines.push(`${indent}    disabled={isFieldDisabled('${code}')}`);
      } else if (field.disabled) {
        lines.push(`${indent}    disabled`);
      }
      lines.push(`${indent}    rules={${generateValidationRules(field)}}`);
      lines.push(`${indent}  />`);
      break;
    }

    case 'restricted-date':
      lines.push(`${indent}  <DateTime.RestrictedDateField`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.tooltip) lines.push(`${indent}    tooltiptext="${field.tooltip}"`);
      lines.push(`${indent}    format="${field.typeConfig?.displayFormat || 'DD-MMM-YYYY'}"`);
      if (hasRules) {
        lines.push(`${indent}    disabled={isFieldDisabled('${code}')}`);
      } else if (field.disabled) {
        lines.push(`${indent}    disabled`);
      }
      lines.push(`${indent}    rules={${generateValidationRules(field)}}`);
      lines.push(`${indent}  />`);
      break;

    case 'photo':
      lines.push(`${indent}  <SelectApplicantPhoto`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.required) lines.push(`${indent}    mandatory`);
      if (field.disabled) lines.push(`${indent}    disabled`);
      lines.push(`${indent}  />`);
      break;

    case 'common-upload':
      lines.push(`${indent}  <SelectCommonUpload`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.required) lines.push(`${indent}    mandatory`);
      if (field.typeConfig?.maxSelectCount) lines.push(`${indent}    maxselectcount={${field.typeConfig.maxSelectCount}}`);
      if (field.typeConfig?.maxSize) lines.push(`${indent}    maxsize="${field.typeConfig.maxSize}"`);
      if (field.typeConfig?.allowedExtensions) lines.push(`${indent}    extension="${field.typeConfig.allowedExtensions}"`);
      if (field.disabled) lines.push(`${indent}    disabled`);
      lines.push(`${indent}  />`);
      break;

    case 'address': {
      const tc = field.typeConfig || {};
      lines.push(`${indent}  <AddressComponent`);
      lines.push(`${indent}    form={form}`);
      if (tc.showHouseNo !== false) lines.push(`${indent}    showHouseNo`);
      if (tc.showAddress !== false) lines.push(`${indent}    showAddress`);
      if (tc.showDistrict !== false) lines.push(`${indent}    showDistrict`);
      if (tc.showState !== false) lines.push(`${indent}    showState`);
      if (tc.showTaluka !== false) lines.push(`${indent}    showTaluka`);
      if (tc.showVillageCity !== false) lines.push(`${indent}    showVillageCity`);
      if (tc.showPincode !== false) lines.push(`${indent}    showPincode`);
      if (tc.showCountry) lines.push(`${indent}    showCountry`);
      if (tc.showPreview) lines.push(`${indent}    showPreview`);
      lines.push(`${indent}  />`);
      break;
    }

    // INPUT EXTRAS
    case 'number2': {
      lines.push(`${indent}  <NumberField2`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.tooltip) lines.push(`${indent}    tooltiptext="${field.tooltip}"`);
      if (hasRules) {
        lines.push(`${indent}    disabled={isFieldDisabled('${code}')}`);
      } else if (field.disabled) {
        lines.push(`${indent}    disabled`);
      }
      lines.push(`${indent}    rules={${generateValidationRules(field)}}`);
      lines.push(`${indent}  />`);
      break;
    }

    case 'captcha':
      lines.push(`${indent}  <Captcha`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.disabled) lines.push(`${indent}    disabled`);
      lines.push(`${indent}  />`);
      break;

    case 'richtext':
      lines.push(`${indent}  <CKeditorComponent`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.tooltip) lines.push(`${indent}    tooltiptext="${field.tooltip}"`);
      if (hasRules) {
        lines.push(`${indent}    disabled={isFieldDisabled('${code}')}`);
      } else if (field.disabled) {
        lines.push(`${indent}    disabled`);
      }
      lines.push(`${indent}  />`);
      break;

    // DATE / TIME EXTRAS
    case 'date-picker': {
      const tcdp = field.typeConfig || {};
      lines.push(`${indent}  <DatePicker`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.tooltip) lines.push(`${indent}    tooltiptext="${field.tooltip}"`);
      lines.push(`${indent}    format="${tcdp.displayFormat || 'DD-MMM-YYYY'}"`);
      if (tcdp.minDate) lines.push(`${indent}    minDate="${tcdp.minDate}"`);
      if (tcdp.maxDate) lines.push(`${indent}    maxDate="${tcdp.maxDate}"`);
      if (hasRules) {
        lines.push(`${indent}    disabled={isFieldDisabled('${code}')}`);
      } else if (field.disabled) {
        lines.push(`${indent}    disabled`);
      }
      lines.push(`${indent}    rules={${generateValidationRules(field)}}`);
      lines.push(`${indent}  />`);
      break;
    }

    case 'time-picker':
      lines.push(`${indent}  <TimePicker`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (hasRules) {
        lines.push(`${indent}    disabled={isFieldDisabled('${code}')}`);
      } else if (field.disabled) {
        lines.push(`${indent}    disabled`);
      }
      lines.push(`${indent}    rules={${generateValidationRules(field)}}`);
      lines.push(`${indent}  />`);
      break;

    case 'inspection-calendar':
      lines.push(`${indent}  <InspectionCalendar`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (field.disabled) lines.push(`${indent}    disabled`);
      lines.push(`${indent}  />`);
      break;

    // DISPLAY / LABEL BLOCKS
    case 'title': {
      const lvl = field.typeConfig?.level || 2;
      lines.push(`${indent}  <TitleLabel title="${field.label}" level={${lvl}}${field.required ? ' req' : ''} />`);
      break;
    }

    case 'subtitle':
      lines.push(`${indent}  <SubtitleLabel subtitle="${field.label}" />`);
      break;

    case 'label-data':
      lines.push(`${indent}  <LabelDataDescription items={[{ label: "${field.label}", data: form.getFieldValue('${code}') ?? '' }]} />`);
      break;

    case 'note-label': {
      const tcn = field.typeConfig || {};
      lines.push(`${indent}  <NoteLabel`);
      lines.push(`${indent}    note="${field.label}"`);
      if (tcn.showIcon === false) lines.push(`${indent}    showIcon={false}`);
      if (tcn.closable) lines.push(`${indent}    closable`);
      if (tcn.bulletPoints) lines.push(`${indent}    bulletPoints`);
      lines.push(`${indent}  />`);
      break;
    }

    case 'warning-label': {
      const tcw = field.typeConfig || {};
      lines.push(`${indent}  <WarningLabel`);
      lines.push(`${indent}    note="${field.label}"`);
      if (tcw.showIcon === false) lines.push(`${indent}    showIcon={false}`);
      if (tcw.closable) lines.push(`${indent}    closable`);
      if (tcw.bulletPoints) lines.push(`${indent}    bulletPoints`);
      lines.push(`${indent}  />`);
      break;
    }

    case 'error-label': {
      const tce = field.typeConfig || {};
      lines.push(`${indent}  <ErrorLabel`);
      lines.push(`${indent}    message="${field.label}"`);
      if (tce.description) lines.push(`${indent}    description="${tce.description}"`);
      if (tce.closable) lines.push(`${indent}    closable`);
      lines.push(`${indent}  />`);
      break;
    }

    case 'success-label': {
      const tcs = field.typeConfig || {};
      lines.push(`${indent}  <SuccessLabel`);
      lines.push(`${indent}    message="${field.label}"`);
      if (tcs.description) lines.push(`${indent}    description="${tcs.description}"`);
      if (tcs.closable) lines.push(`${indent}    closable`);
      lines.push(`${indent}  />`);
      break;
    }

    case 'form-note':
      lines.push(`${indent}  <FormInstructionsNote>${field.label}</FormInstructionsNote>`);
      break;

    // COMPOSITE BLOCKS
    case 'declaration':
      lines.push(`${indent}  <DeclarationCheckbox`);
      lines.push(`${indent}    name="${code}"`);
      lines.push(`${indent}    label="${field.label}"`);
      if (hasRules) {
        lines.push(`${indent}    disabled={isFieldDisabled('${code}')}`);
      } else if (field.disabled) {
        lines.push(`${indent}    disabled`);
      }
      lines.push(`${indent}    rules={${generateValidationRules(field)}}`);
      lines.push(`${indent}  />`);
      break;

    case 'auth-person':
      lines.push(`${indent}  <AuthPerson uniqueName="${code}" />`);
      break;

    case 'dept-card':
      lines.push(`${indent}  <DepartmentCard uniqueName="${code}" />`);
      break;

    case 'citizen-card':
      lines.push(`${indent}  <CitizenCard uniqueName="${code}" />`);
      break;

    // MODALS / OVERLAYS
    case 'modal':
      lines.push(`${indent}  <CustomModal title="${field.label}">`);
      lines.push(`${indent}    {/* modal content */}`);
      lines.push(`${indent}  </CustomModal>`);
      break;

    case 'drawer':
      lines.push(`${indent}  <CustomDrawer title="${field.label}">`);
      lines.push(`${indent}    {/* drawer content */}`);
      lines.push(`${indent}  </CustomDrawer>`);
      break;

    // LAYOUT / CONTAINERS
    case 'header-divider': {
      const tch = field.typeConfig || {};
      lines.push(`${indent}  <HeaderDivider title="${field.label}"`);
      if (tch.BtnName) lines.push(`${indent}    BtnName="${tch.BtnName}"`);
      if (tch.compact) lines.push(`${indent}    compact`);
      lines.push(`${indent}  />`);
      break;
    }

    case 'collapsible-cols':
      lines.push(`${indent}  <CollapsibleColumns>`);
      lines.push(`${indent}    {/* columns content */}`);
      lines.push(`${indent}  </CollapsibleColumns>`);
      break;

    case 'card':
      lines.push(`${indent}  <CardWithHeader title="${field.label}">`);
      lines.push(`${indent}    {/* card content */}`);
      lines.push(`${indent}  </CardWithHeader>`);
      break;

    case 'collapsible-panel': {
      const tcp = field.typeConfig || {};
      lines.push(`${indent}  <CollapsiblePanel`);
      lines.push(`${indent}    header="${field.label}"`);
      if (tcp.keyId || code) lines.push(`${indent}    keyId="${tcp.keyId || code}"`);
      if (tcp.defaultActive === false) lines.push(`${indent}    defaultActive={false}`);
      lines.push(`${indent}  >`);
      lines.push(`${indent}    {/* panel content */}`);
      lines.push(`${indent}  </CollapsiblePanel>`);
      break;
    }

    case 'collapsible-section': {
      const tcss = field.typeConfig || {};
      lines.push(`${indent}  <CollapsibleSection`);
      lines.push(`${indent}    header="${field.label}"`);
      if (tcss.keyId || code) lines.push(`${indent}    keyId="${tcss.keyId || code}"`);
      if (tcss.defaultActive === false) lines.push(`${indent}    defaultActive={false}`);
      lines.push(`${indent}  >`);
      lines.push(`${indent}    {/* section content */}`);
      lines.push(`${indent}  </CollapsibleSection>`);
      break;
    }

    case 'legend-panel':
      lines.push(`${indent}  <LegendLeftPanel title="${field.label}">`);
      lines.push(`${indent}    {/* content */}`);
      lines.push(`${indent}  </LegendLeftPanel>`);
      break;

    case 'info-panel':
      lines.push(`${indent}  <InfoPanel fields={[]} />`);
      break;

    // @section COMPONENTS
    case 'bank-input': {
      const tcbi = field.typeConfig || {};
      lines.push(`${indent}  <BankComponent`);
      lines.push(`${indent}    form={form}`);
      if (tcbi.btnName) lines.push(`${indent}    btnName="${tcbi.btnName}"`);
      if (field.label) lines.push(`${indent}    label="${field.label}"`);
      if (tcbi.showState) lines.push(`${indent}    showState`);
      if (tcbi.accountNoFieldShow === false) lines.push(`${indent}    accountNoFieldShow={false}`);
      if (tcbi.preventEdit) lines.push(`${indent}    preventEdit`);
      lines.push(`${indent}    onSelectionChanges={(bankData) => { /* handle bank selection */ }}`);
      lines.push(`${indent}  />`);
      break;
    }

    case 'email-otp': {
      const tceo = field.typeConfig || {};
      lines.push(`${indent}  <EmailOTPVerification`);
      lines.push(`${indent}    ref={${code}Ref}`);
      lines.push(`${indent}    form={form}`);
      if (field.label) lines.push(`${indent}    title="${field.label}"`);
      lines.push(`${indent}    serviceDtlId="${tceo.serviceDtlId || ''}"`);
      lines.push(`${indent}    statusKey="${tceo.statusKey || ''}"`);
      if (tceo.otpLength && tceo.otpLength !== 6) lines.push(`${indent}    otpLength={${tceo.otpLength}}`);
      if (tceo.validitySeconds && tceo.validitySeconds !== 600) lines.push(`${indent}    validitySeconds={${tceo.validitySeconds}}`);
      if (tceo.showEmailPanel) lines.push(`${indent}    showEmail`);
      lines.push(`${indent}    onVerificationSuccess={(data) => { /* handle verification */ }}`);
      lines.push(`${indent}  />`);
      break;
    }

    case 'sms-otp': {
      const tcso = field.typeConfig || {};
      lines.push(`${indent}  <SMSOTPVerification`);
      lines.push(`${indent}    ref={${code}Ref}`);
      lines.push(`${indent}    form={form}`);
      if (field.label) lines.push(`${indent}    title="${field.label}"`);
      lines.push(`${indent}    serviceDtlId="${tcso.serviceDtlId || ''}"`);
      lines.push(`${indent}    statusKey="${tcso.statusKey || ''}"`);
      if (tcso.otpLength && tcso.otpLength !== 6) lines.push(`${indent}    otpLength={${tcso.otpLength}}`);
      if (tcso.validitySeconds && tcso.validitySeconds !== 600) lines.push(`${indent}    validitySeconds={${tcso.validitySeconds}}`);
      if (tcso.showMobilePanel) lines.push(`${indent}    showMobile`);
      lines.push(`${indent}    onVerificationSuccess={(data) => { /* handle verification */ }}`);
      lines.push(`${indent}  />`);
      break;
    }

    case 'survey-subdivision': {
      const tcsv = field.typeConfig || {};
      lines.push(`${indent}  <SurveySubdivision`);
      lines.push(`${indent}    form={form}`);
      if (tcsv.uniqueName) lines.push(`${indent}    uniqueName="${tcsv.uniqueName}"`);
      if (tcsv.talukaid) lines.push(`${indent}    talukaid="${tcsv.talukaid}"`);
      if (tcsv.villageid) lines.push(`${indent}    villageid="${tcsv.villageid}"`);
      if (tcsv.showDistrictSurvey === false) lines.push(`${indent}    showDistrict={false}`);
      lines.push(`${indent}  />`);
      break;
    }

    default:
      lines.push(`${indent}  <InputField name="${code}" label="${field.label}" rules={[]} />`);
  }

  lines.push(`${indent}</Col>`);

  if (hasRules) {
    lines.push(`${indent})}`);
  }

  return lines;
}

// ═══════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════

function buildImports(fields: Field[], tabs: Tab[]): string[] {
  const customImports = new Set<string>();
  const labelImports = new Set<string>();
  const otherImports = new Map<string, Set<string>>();
  const defaultImports: { alias: string; path: string }[] = [];
  // DateTime namespace: { dob, YearPicker, MonthPicker, RestrictedDateField }
  const dateTimeCustom = new Set<string>();
  // @section named exports
  const sectionImports = new Set<string>();

  // Fields that come from @ui/DateTime/Custom via namespace
  const DATE_TIME_CUSTOM_TYPES = new Set(['dob', 'year-picker', 'month-picker', 'restricted-date']);

  for (const field of fields) {
    const entry = componentRegistry[field.type];
    if (!entry || !entry.importPath) continue;

    if (DATE_TIME_CUSTOM_TYPES.has(field.type)) {
      // These come from: import * as DateTime from '@ui/DateTime/Custom';
      dateTimeCustom.add(field.type);
      continue;
    }

    if (entry.importPath === '@ui/Custom') {
      customImports.add(entry.gelComponent);
    } else if (entry.importPath === '@ui/Label') {
      labelImports.add(entry.gelComponent);
    } else if (entry.importPath === '@section') {
      sectionImports.add(entry.gelComponent);
    } else if (entry.importAlias && (
      entry.importPath.startsWith('@common/') ||
      entry.importPath.startsWith('@section') ||
      entry.importPath.startsWith('@ui/Input/captcha') ||
      entry.importPath.startsWith('@ui/Input/ckeditor')
    )) {
      // Default imports
      defaultImports.push({ alias: entry.importAlias, path: entry.importPath });
    } else {
      if (!otherImports.has(entry.importPath)) {
        otherImports.set(entry.importPath, new Set());
      }
      otherImports.get(entry.importPath)!.add(entry.gelComponent);
    }
  }

  // Always add CustomButton if there are actions
  if (tabs.some((t) => t.actions.length > 0)) {
    customImports.add('CustomButton');
  }

  const lines: string[] = [];
  if (customImports.size > 0) {
    lines.push(`import { ${[...customImports].sort().join(', ')} } from '@ui/Custom';`);
  }
  if (labelImports.size > 0) {
    lines.push(`import { ${[...labelImports].sort().join(', ')} } from '@ui/Label';`);
  }
  if (sectionImports.size > 0) {
    lines.push(`import { ${[...sectionImports].sort().join(', ')} } from '@section';`);
  }
  if (dateTimeCustom.size > 0) {
    lines.push(`import * as DateTime from '@ui/DateTime/Custom';`);
  }
  for (const [path, components] of otherImports) {
    lines.push(`import { ${[...components].sort().join(', ')} } from '${path}';`);
  }
  for (const di of defaultImports) {
    lines.push(`import ${di.alias} from '${di.path}';`);
  }

  return lines;
}

function collectAllFields(tabs: Tab[]): Field[] {
  const fields: Field[] = [];
  for (const tab of tabs) {
    for (const section of tab.sections) {
      for (const field of section.fields) {
        if (field.type !== 'spacer' && field.type !== 'divider') {
          fields.push(field);
        }
      }
    }
  }
  return fields;
}

function collectAllRules(tabs: Tab[]): FieldRule[] {
  const rules: FieldRule[] = [];
  for (const tab of tabs) {
    if (tab.rules) rules.push(...tab.rules);
  }
  return rules;
}

function getFieldCode(field: Field): string {
  return field.fieldCode || labelToFieldCode(field.label);
}

function generateValidationRules(field: Field): string {
  const parts: string[] = [];

  if (field.required) {
    parts.push(`{ required: true, message: 'Please enter ${field.label}' }`);
  }

  const entry = componentRegistry[field.type];
  if (entry?.presetValidation) {
    const presetMap: Record<string, string> = {
      PAN: `{ pattern: /^[A-Z]{5}[0-9]{4}[A-Z]$/, message: 'Invalid PAN format' }`,
      AADHAAR: `{ pattern: /^\\d{12}$/, message: 'Aadhaar must be 12 digits' }`,
      MOBILE: `{ pattern: /^[6-9]\\d{9}$/, message: 'Invalid mobile number' }`,
      EMAIL: `{ type: 'email', message: 'Invalid email address' }`,
      PINCODE: `{ pattern: /^\\d{6}$/, message: 'Pincode must be 6 digits' }`,
    };
    if (presetMap[entry.presetValidation]) {
      parts.push(presetMap[entry.presetValidation]);
    }
  }

  if (parts.length === 0) return '[]';
  return `[${parts.join(', ')}]`;
}

function toPascalCase(str: string): string {
  return str
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join('');
}
