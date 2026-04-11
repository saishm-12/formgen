/**
 * Code Generation Engine — converts form JSON into production-ready
 * React code using actual GEL components.
 *
 * Output is a complete, runnable JSX component that imports from the
 * GEL component library and uses AntD Form for state management.
 */

import type { FormState, Tab, Section, Field, FieldRule, RepeaterConfig } from '../types/form';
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

  // ─── Imports — GEL namespace style ───
  lines.push(`import * as UI from "@ui";`);
  lines.push(`import * as Util from "@util";`);
  lines.push(`import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';`);
  for (const imp of imports) {
    lines.push(imp);
  }
  if (rules.length > 0) {
    lines.push(`import { evaluateRules, buildFieldIdToCodeMap } from '../engine/conditionEngine';`);
  }
  lines.push('');

  // ─── Component ───
  lines.push(`const ${componentName} = ({ appId, mode = 'new', pageName, onSubmit }) => {`);
  lines.push(`  const [form] = Util.hooks.Form.useForm();`);
  lines.push(`  const { api, loadingMap, errorMap } = Util.useApi();`);
  lines.push(`  const [formData, setFormData] = useState({});`);
  lines.push(`  const serviceId = "${state.serviceId || ''}";`);

  // OTP section refs
  const otpFields = allFields.filter((f) => f.type === 'email-otp' || f.type === 'sms-otp');
  for (const f of otpFields) {
    const code = getFieldCode(f);
    lines.push(`  const ${code}Ref = useRef(null);`);
  }

  if (state.tabs.length > 1) {
    lines.push(`  const [activeTab, setActiveTab] = useState(0);`);
  }

  // Repeater state — one data array per repeatable section
  const repeaterSections = collectRepeaterSections(state.tabs);
  for (const section of repeaterSections) {
    const code = sectionDataVar(section);
    const setter = `set${toPascalCase(code)}`;
    lines.push(`  const [${code}, ${setter}] = useState([]);`);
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
  lines.push(`    <UI.Form.BaseForm`);
  lines.push(`      serviceId={serviceId}`);
  lines.push(`      form={form}`);
  lines.push(`      applnId={appId}`);
  lines.push(`    >`);
  lines.push(`      <UI.Panel.CardWithHeader>`);

  if (state.tabs.length > 1) {
    // Multi-tab form — GEL Tab.Default + Tab.Default.Child
    lines.push(`        <UI.Tab.Default`);
    lines.push(`          activeKey={activeTab}`);
    lines.push(`          setActiveKey={setActiveTab}`);
    lines.push(`          form={form}`);
    lines.push(`          showNext={mode !== 'VIEW'}`);
    lines.push(`          showPrev={mode !== 'VIEW'}`);
    lines.push(`          disableTab={mode !== 'VIEW'}`);
    lines.push(`        >`);
    lines.push(`          {[`);

    for (let tabIdx = 0; tabIdx < state.tabs.length; tabIdx++) {
      const tab = state.tabs[tabIdx];
      lines.push(`            <UI.Tab.Default.Child tabKey="${tabIdx + 1}" title="${tab.name}">`);
      lines.push(`              <UI.Form.VerticalForm form={form} disabled={mode === 'VIEW'} onValuesChange={handleChange}>`);

      for (const section of tab.sections) {
        lines.push(...generateSection(section, rules, apiFields, '                '));
      }

      lines.push(`              </UI.Form.VerticalForm>`);

      // Actions
      if (tab.actions.length > 0) {
        lines.push(`              <UI.Layout.Row>`);
        for (const action of tab.actions) {
          const variant = action.variant === 'primary' ? 'Save' : action.variant === 'outline' ? 'Reset' : 'Default';
          if (action.type === 'submit') {
            lines.push(`                <UI.Button.${variant} btnName="${action.label}" htmlType="submit" />`);
          } else {
            lines.push(`                <UI.Button.${variant} btnName="${action.label}" />`);
          }
        }
        lines.push(`              </UI.Layout.Row>`);
      }

      lines.push(`            </UI.Tab.Default.Child>,`);
    }

    lines.push(`          ].filter(Boolean)}`);
    lines.push(`        </UI.Tab.Default>`);
  } else {
    // Single-tab form — no tab wrapper
    const tab = state.tabs[0];
    lines.push(`        <UI.Form.VerticalForm form={form} disabled={mode === 'VIEW'} onValuesChange={handleChange}>`);

    for (const section of tab.sections) {
      lines.push(...generateSection(section, rules, apiFields, '          '));
    }

    lines.push(`        </UI.Form.VerticalForm>`);

    if (tab.actions.length > 0) {
      lines.push(`        <UI.Layout.Row>`);
      for (const action of tab.actions) {
        const variant = action.variant === 'primary' ? 'Save' : action.variant === 'outline' ? 'Reset' : 'Default';
        if (action.type === 'submit') {
          lines.push(`          <UI.Button.${variant} btnName="${action.label}" htmlType="submit" />`);
        } else {
          lines.push(`          <UI.Button.${variant} btnName="${action.label}" />`);
        }
      }
      lines.push(`        </UI.Layout.Row>`);
    }
  }

  lines.push(`      </UI.Panel.CardWithHeader>`);
  lines.push(`    </UI.Form.BaseForm>`);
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
  // Repeater sections emit <UI.Table.ModalDataTable> instead of a static field grid
  if (section.repeatable) {
    return generateRepeaterSection(section, rules, apiFields, indent);
  }

  const lines: string[] = [];
  const hasRules = rules.length > 0;

  lines.push(`${indent}<UI.Panel.CardWithHeader title="${section.title || ''}">`);

  lines.push(`${indent}  <UI.Layout.Row>`);

  for (const field of section.fields) {
    if (field.type === 'spacer') continue;
    lines.push(...generateField(field, rules, apiFields, indent + '    ', hasRules));
  }

  lines.push(`${indent}  </UI.Layout.Row>`);
  lines.push(`${indent}</UI.Panel.CardWithHeader>`);

  return lines;
}

// ═══════════════════════════════════════════════════════
// REPEATER SECTION — emits <UI.Table.ModalDataTable>
// ═══════════════════════════════════════════════════════

function generateRepeaterSection(
  section: Section,
  rules: FieldRule[],
  apiFields: Field[],
  indent: string,
): string[] {
  const cfg = resolveRepeaterConfig(section);
  const dataVar = sectionDataVar(section);
  const setter = `set${toPascalCase(dataVar)}`;
  const hasRules = rules.length > 0;

  // Auto-derive columns from fields unless explicit override was provided
  const columns =
    cfg.columns && cfg.columns.length > 0
      ? cfg.columns
      : section.fields
          .filter((f) => f.type !== 'spacer' && f.type !== 'divider' && f.type !== 'heading')
          .map((f) => ({ title: f.label, dataIndex: getFieldCode(f) }))
          .filter((c) => !cfg.excludedColumns.includes(c.dataIndex));

  const lines: string[] = [];

  lines.push(`${indent}{/* Repeater: ${section.title} */}`);
  lines.push(`${indent}<CardWithHeader>`);
  lines.push(`${indent}  <ModalDataTable`);
  lines.push(`${indent}    title=${js(section.title || cfg.modalTitle)}`);
  lines.push(`${indent}    addButtonLabel=${js(cfg.addButtonLabel)}`);
  lines.push(`${indent}    modalTitle=${js(cfg.modalTitle)}`);
  if (cfg.modalWidth) lines.push(`${indent}    modalWidth=${js(cfg.modalWidth)}`);
  lines.push(`${indent}    dataSource={${dataVar}}`);
  lines.push(`${indent}    onDataChange={${setter}}`);
  lines.push(`${indent}    allowedActions={${JSON.stringify(cfg.allowedActions)}}`);
  lines.push(`${indent}    showAddButton={${cfg.showAddButton}}`);
  lines.push(`${indent}    controlled={${cfg.controlled}}`);
  lines.push(`${indent}    onAdd={(record) => ${setter}((prev) => [...prev, { ...record, id: record.id ?? Date.now() }])}`);
  lines.push(`${indent}    onEdit={(record) => ${setter}((prev) => prev.map((r) => (r.id === record.id ? record : r)))}`);
  lines.push(`${indent}    onDelete={(record) => ${setter}((prev) => prev.filter((r) => r.id !== record.id))}`);
  lines.push(`${indent}    tableProps={{`);
  lines.push(`${indent}      FilterDisable: ${cfg.filterDisable},`);
  lines.push(`${indent}      pagination: ${dataVar}.length > ${cfg.pageSize} ? true : false,`);
  lines.push(`${indent}      pageSize: ${cfg.pageSize},`);
  lines.push(`${indent}      excludedColumns: ${JSON.stringify(['id', ...cfg.excludedColumns])},`);
  lines.push(`${indent}      columns: ${JSON.stringify(columns)},`);
  if (cfg.emptyTextMsg) lines.push(`${indent}      emptyTextMsg: ${js(cfg.emptyTextMsg)},`);
  lines.push(`${indent}    }}`);
  lines.push(`${indent}    renderForm={({ form: modalForm, record, mode }) => (`);
  lines.push(`${indent}      <Row gutter={[16, 0]}>`);
  for (const field of section.fields) {
    if (field.type === 'spacer' || field.type === 'divider') continue;
    lines.push(...generateField(field, rules, apiFields, indent + '        ', hasRules));
  }
  lines.push(`${indent}      </Row>`);
  lines.push(`${indent}    )}`);
  lines.push(`${indent}  />`);
  lines.push(`${indent}</CardWithHeader>`);

  return lines;
}

// JSX prop serializer — quotes strings safely
function js(value: string): string {
  return JSON.stringify(value);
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
  const isApiField = apiFields.some((f) => f.id === field.id);

  // Map our 12-col builder span to GEL Layout col components
  const colTag = gelColTag(field.colSpan);
  const colClose = gelColCloseTag(field.colSpan);

  // Visibility wrapper
  if (hasRules) {
    lines.push(`${indent}{isVisible('${code}') && (`);
  }

  if (colTag) lines.push(`${indent}${colTag}`);

  // Helper for common req/disabled props
  const reqProp = hasRules
    ? `req={isFieldRequired('${code}', ${field.required || false})}`
    : (field.required ? 'req={true}' : '');
  const disabledProp = hasRules
    ? `disabled={isFieldDisabled('${code}')}`
    : (field.disabled ? 'disabled={true}' : '');
  const fi = colTag ? indent + '  ' : indent; // field indent

  switch (field.type) {
    // ── GEL preset input components: UI.Input.Default, .PAN, .MobileNo, .EmailId, .Pincode, .GSTN etc.
    case 'text':
      lines.push(`${fi}<UI.Input.Default`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (field.tooltip) lines.push(`${fi}  tooltiptext="${field.tooltip}"`);
      if (field.placeholder) lines.push(`${fi}  placeholder="${field.placeholder}"`);
      if (field.typeConfig?.maxLength) lines.push(`${fi}  maxLength={${field.typeConfig.maxLength}}`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      if (field.validators?.length) lines.push(`${fi}  rules={${generateValidationRules(field)}}`);
      lines.push(`${fi}/>`);
      break;

    case 'email':
      lines.push(`${fi}<UI.Input.EmailId name="${code}" label="${field.label}"${reqProp ? ` ${reqProp}` : ''}${disabledProp ? ` ${disabledProp}` : ''} />`);
      break;

    case 'pan':
      lines.push(`${fi}<UI.Input.PAN name="${code}"${reqProp ? ` ${reqProp}` : ''}${disabledProp ? ` ${disabledProp}` : ''} />`);
      break;

    case 'aadhaar':
      lines.push(`${fi}<UI.Input.Default`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="Aadhaar Number"`);
      lines.push(`${fi}  maxLength={12}`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}  rules={${generateValidationRules(field)}}`);
      lines.push(`${fi}/>`);
      break;

    case 'pincode':
      lines.push(`${fi}<UI.Input.Pincode name="${code}" label="${field.label}"${reqProp ? ` ${reqProp}` : ''}${disabledProp ? ` ${disabledProp}` : ''} />`);
      break;

    case 'gstn':
      lines.push(`${fi}<UI.Input.GSTN name="${code}"${reqProp ? ` ${reqProp}` : ''}${disabledProp ? ` ${disabledProp}` : ''} />`);
      break;

    case 'ifsc':
      lines.push(`${fi}<UI.Input.Default`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      lines.push(`${fi}  maxLength={11}`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}  rules={${generateValidationRules(field)}}`);
      lines.push(`${fi}/>`);
      break;

    case 'url':
      lines.push(`${fi}<UI.Input.Default`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (field.typeConfig?.maxLength) lines.push(`${fi}  maxLength={${field.typeConfig.maxLength}}`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}  rules={${generateValidationRules(field)}}`);
      lines.push(`${fi}/>`);
      break;

    // ── Number variants: UI.Input.Number, .Unit, .Amount ──
    case 'number':
    case 'integer': {
      const tc = field.typeConfig || {};
      lines.push(`${fi}<UI.Input.Number`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (field.tooltip) lines.push(`${fi}  tooltiptext="${field.tooltip}"`);
      lines.push(`${fi}  precision={${field.type === 'integer' ? 0 : tc.precision ?? 0}}`);
      if (tc.min !== undefined) lines.push(`${fi}  min={${tc.min}}`);
      if (tc.max !== undefined) lines.push(`${fi}  max={${tc.max}}`);
      if (tc.allowZero) lines.push(`${fi}  allowZero`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;
    }

    case 'unit': {
      const tc = field.typeConfig || {};
      lines.push(`${fi}<UI.Input.Unit`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (field.tooltip) lines.push(`${fi}  tooltiptext="${field.tooltip}"`);
      lines.push(`${fi}  precision={${tc.precision ?? 2}}`);
      if (tc.addon || field.unit) lines.push(`${fi}  addonText="${tc.addon || field.unit || ''}"`);
      if (tc.minValue !== undefined) lines.push(`${fi}  minValue={${tc.minValue}}`);
      if (tc.maxValue !== undefined) lines.push(`${fi}  maxValue={${tc.maxValue}}`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;
    }

    case 'amount': {
      const tc = field.typeConfig || {};
      lines.push(`${fi}<UI.Input.Amount`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (tc.precision !== undefined) lines.push(`${fi}  precision={${tc.precision}}`);
      if (tc.commaFormat) lines.push(`${fi}  commaFormat`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;
    }

    case 'mobile':
    case 'phone':
      lines.push(`${fi}<UI.Input.MobileNo`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;

    // ── Textarea: UI.Input.TextArea ──
    case 'textarea':
      lines.push(`${fi}<UI.Input.TextArea`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (field.tooltip) lines.push(`${fi}  tooltiptext="${field.tooltip}"`);
      lines.push(`${fi}  rows={${field.typeConfig?.rows || 3}}`);
      if (field.typeConfig?.maxLength) lines.push(`${fi}  maxLength={${field.typeConfig.maxLength}}`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;

    // ── Dropdown: UI.Dropdown.Default ──
    case 'select':
      lines.push(`${fi}<UI.Dropdown.Default`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (field.tooltip) lines.push(`${fi}  tooltiptext="${field.tooltip}"`);
      if (isApiField) {
        lines.push(`${fi}  options={${code}Options}`);
        lines.push(`${fi}  loading={${code}Loading}`);
      } else if (field.options) {
        lines.push(`${fi}  options={${JSON.stringify(field.options.map((o) => ({ id: o.value, name: o.label })))}}`);
      }
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;

    // ── Radio: UI.Radio.Default / UI.Radio.DefaultClubbed ──
    case 'radio':
      lines.push(`${fi}<UI.Radio.Default`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (field.tooltip) lines.push(`${fi}  tooltiptext="${field.tooltip}"`);
      if (field.options) {
        lines.push(`${fi}  options={${JSON.stringify(field.options.map((o) => ({ value: o.value, label: o.label })))}}`);
      }
      if (field.typeConfig?.vertical) lines.push(`${fi}  vertical`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;

    case 'radio-clubbed':
      lines.push(`${fi}<UI.Radio.DefaultClubbed`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (field.options) {
        lines.push(`${fi}  options={${JSON.stringify(field.options.map((o) => ({ value: o.value, label: o.label })))}}`);
      }
      lines.push(`${fi}  buttonStyle="solid"`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;

    // ── Checkbox: UI.CheckBox.Default ──
    case 'checkbox':
    case 'multiselect':
      lines.push(`${fi}<UI.CheckBox.Default`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (field.options) {
        lines.push(`${fi}  options={${JSON.stringify(field.options.map((o) => ({ id: o.value, name: o.label })))}}`);
      }
      if (field.typeConfig?.vertical) lines.push(`${fi}  vertical`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;

    // ── Date/Time: UI.DateTime.DatePicker / .dob / .YearPicker / .MonthPicker ──
    case 'date':
    case 'datetime':
    case 'date-picker': {
      const tcd = field.typeConfig || {};
      lines.push(`${fi}<UI.DateTime.DatePicker`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (field.tooltip) lines.push(`${fi}  tooltiptext="${field.tooltip}"`);
      if (tcd.minDate) lines.push(`${fi}  minDate={${tcd.minDate}}`);
      if (tcd.maxDate) lines.push(`${fi}  maxDate={${tcd.maxDate}}`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;
    }

    case 'dob':
      lines.push(`${fi}<UI.DateTime.dob`);
      lines.push(`${fi}  name="${code}"`);
      if (field.tooltip) lines.push(`${fi}  tooltiptext="${field.tooltip}"`);
      if (field.typeConfig?.allowedyears) lines.push(`${fi}  allowedyears={${field.typeConfig.allowedyears}}`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;

    case 'year-picker':
      lines.push(`${fi}<UI.DateTime.YearPicker`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (field.typeConfig?.fromYear) lines.push(`${fi}  fromYear={${field.typeConfig.fromYear}}`);
      if (field.typeConfig?.toYear) lines.push(`${fi}  toYear={${field.typeConfig.toYear}}`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;

    case 'month-picker':
      lines.push(`${fi}<UI.DateTime.MonthPicker`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (field.tooltip) lines.push(`${fi}  tooltiptext="${field.tooltip}"`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;

    case 'time':
    case 'time-picker':
      lines.push(`${fi}<UI.DateTime.TimePicker`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;

    case 'range-picker':
      lines.push(`${fi}<UI.DateTime.RangePicker`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (field.typeConfig?.displayFormat) lines.push(`${fi}  format="${field.typeConfig.displayFormat}"`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;

    case 'restricted-date':
      lines.push(`${fi}<UI.DateTime.RestrictedDateField`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (field.typeConfig?.displayFormat) lines.push(`${fi}  format="${field.typeConfig.displayFormat}"`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;

    // ── Upload: UI.Upload.SelectFileUpload / .SelectApplicantPhoto ──
    case 'file':
      lines.push(`${fi}<UI.Upload.SelectFileUpload`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (field.required) lines.push(`${fi}  mandatory`);
      if (field.typeConfig?.maxSelectCount) lines.push(`${fi}  maxselectcount={${field.typeConfig.maxSelectCount}}`);
      if (field.typeConfig?.maxSize) lines.push(`${fi}  maxsize="${field.typeConfig.maxSize}"`);
      if (field.typeConfig?.allowedExtensions) lines.push(`${fi}  extension="${field.typeConfig.allowedExtensions}"`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;

    case 'photo':
      lines.push(`${fi}<UI.Upload.SelectApplicantPhoto`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (field.required) lines.push(`${fi}  req={true}`);
      if (field.typeConfig?.maxSize) lines.push(`${fi}  maxsize="${field.typeConfig.maxSize}"`);
      if (field.typeConfig?.minSize) lines.push(`${fi}  minsize="${field.typeConfig.minSize}"`);
      if (field.typeConfig?.allowedExtensions) lines.push(`${fi}  extension={${JSON.stringify(field.typeConfig.allowedExtensions.split(',').map((s: string) => s.trim()))}}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;

    case 'common-upload':
      lines.push(`${fi}<UI.Upload.SelectCommonUpload`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (field.required) lines.push(`${fi}  mandatory`);
      if (field.typeConfig?.maxSize) lines.push(`${fi}  maxsize="${field.typeConfig.maxSize}"`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;

    // ── Display / heading / divider ──
    case 'heading':
      lines.push(`${fi}<UI.Panel.PanelHeader title="${field.label}" />`);
      break;

    case 'divider':
      lines.push(`${fi}<br />`);
      break;

    case 'computed':
      lines.push(`${fi}<UI.Input.Default name="${code}" label="${field.label}" disabled={true} />`);
      break;

    case 'password':
      lines.push(`${fi}<UI.Input.Default`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      lines.push(`${fi}  type="password"`);
      if (field.typeConfig?.maxLength) lines.push(`${fi}  maxLength={${field.typeConfig.maxLength}}`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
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
      lines.push(`${fi}<UI.Input.Default name="${code}" label="${field.label}" />`);
  }

  if (colTag) lines.push(`${indent}${colClose}`);

  if (hasRules) {
    lines.push(`${indent})}`);
  }

  return lines;
}

// ═══════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════

// Maps our 12-col builder span to GEL Layout col component tags.
// Builder 4→Col8, 6→Col12, 8→Col16, 12→Col24 (full-width)
function gelColTag(colSpan: number): string {
  const map: Record<number, string> = { 4: 'UI.Layout.Col8', 6: 'UI.Layout.Col12', 8: 'UI.Layout.Col16', 12: 'UI.Layout.Col24' };
  const tag = map[colSpan];
  return tag ? `<${tag}>` : '<UI.Layout.Col8>';
}

function gelColCloseTag(colSpan: number): string {
  const map: Record<number, string> = { 4: 'UI.Layout.Col8', 6: 'UI.Layout.Col12', 8: 'UI.Layout.Col16', 12: 'UI.Layout.Col24' };
  const tag = map[colSpan];
  return tag ? `</${tag}>` : '</UI.Layout.Col8>';
}

function buildImports(fields: Field[], tabs: Tab[]): string[] {
  const customImports = new Set<string>();
  const labelImports = new Set<string>();
  const otherImports = new Map<string, Set<string>>();
  const defaultImports: { alias: string; path: string }[] = [];
  // DateTime namespace: { dob, YearPicker, MonthPicker, RestrictedDateField }
  const dateTimeCustom = new Set<string>();
  // @section named exports
  const sectionImports = new Set<string>();

  // Repeater sections need ModalDataTable + CardWithHeader
  const hasRepeater = tabs.some((t) => t.sections.some((s) => s.repeatable));
  if (hasRepeater) {
    if (!otherImports.has('@ui/Table')) otherImports.set('@ui/Table', new Set());
    otherImports.get('@ui/Table')!.add('ModalDataTable');
    if (!otherImports.has('@ui/Panel')) otherImports.set('@ui/Panel', new Set());
    otherImports.get('@ui/Panel')!.add('CardWithHeader');
  }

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

function collectRepeaterSections(tabs: Tab[]): Section[] {
  const out: Section[] = [];
  for (const tab of tabs) {
    for (const section of tab.sections) {
      if (section.repeatable) out.push(section);
    }
  }
  return out;
}

// State variable name for a repeater's row array — e.g. "educationDetailsData"
function sectionDataVar(section: Section): string {
  const base = labelToFieldCode(section.title || 'items') || 'items';
  return `${base}Data`;
}

// Build a RepeaterConfig with defaults applied for any missing keys.
function resolveRepeaterConfig(section: Section): RepeaterConfig {
  const cfg = section.repeaterConfig ?? ({} as Partial<RepeaterConfig>);
  return {
    addButtonLabel: cfg.addButtonLabel || `Add ${section.title || 'Row'}`,
    modalTitle: cfg.modalTitle || section.title || 'Details',
    modalWidth: cfg.modalWidth || '80%',
    allowedActions: cfg.allowedActions && cfg.allowedActions.length ? cfg.allowedActions : ['edit', 'delete'],
    excludedColumns: cfg.excludedColumns ?? [],
    columns: cfg.columns,
    filterDisable: cfg.filterDisable ?? true,
    showAddButton: cfg.showAddButton ?? true,
    controlled: cfg.controlled ?? true,
    pageSize: cfg.pageSize ?? 5,
    apiKeys: cfg.apiKeys,
    emptyTextMsg: cfg.emptyTextMsg,
    showSaveAndClose: cfg.showSaveAndClose ?? true,
    showSaveAndAddMore: cfg.showSaveAndAddMore ?? true,
    showClose: cfg.showClose ?? true,
  };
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
