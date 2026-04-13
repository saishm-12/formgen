/**
 * Code Generation Engine — converts form JSON into production-ready
 * React code using actual GEL components.
 *
 * Produces multiple files matching real service patterns:
 *   OnlineApplication.jsx  — main component with BaseForm + Tab orchestration
 *   Sections/<Name>.jsx    — one per tab, forwardRef with ValidateFields + handleSave
 *   api/ServiceAPI.js      — stub API module
 */

import type { FormState, Tab, Section, Field, FieldRule, RepeaterConfig } from '../types/form';
import { componentRegistry } from '../registry/componentRegistry';
import { labelToFieldCode } from '../registry/componentRegistry';

// ═══════════════════════════════════════════════════════
// PUBLIC TYPES
// ═══════════════════════════════════════════════════════

export interface GeneratedFile {
  filename: string;
  content: string;
}

// ═══════════════════════════════════════════════════════
// MAIN ENTRY POINTS
// ═══════════════════════════════════════════════════════

/** Returns all generated files as an array. */
export function generateMultiFile(state: FormState): GeneratedFile[] {
  const files: GeneratedFile[] = [];
  const serviceId = state.serviceId || 'SVC0001';
  const servicePrefix = serviceId.replace(/\d+/g, '').toUpperCase() || 'SVC';
  const componentName = toPascalCase(state.formName) || 'DynamicForm';
  const rules = collectAllRules(state.tabs);

  // 1. Stub API module
  files.push({
    filename: `api/${servicePrefix}API.js`,
    content: generateApiStub(state, servicePrefix),
  });

  // 2. One section file per tab
  const sectionImports: { varName: string; filename: string }[] = [];
  for (let i = 0; i < state.tabs.length; i++) {
    const tab = state.tabs[i];
    const name = toPascalCase(tab.name) || `Tab${i + 1}`;
    sectionImports.push({ varName: name, filename: `Sections/${name}.jsx` });
    files.push({
      filename: `Sections/${name}.jsx`,
      content: generateSectionFile(tab, name, servicePrefix, rules),
    });
  }

  // 3. Main OnlineApplication.jsx
  files.push({
    filename: 'OnlineApplication.jsx',
    content: generateMainFile(state, componentName, servicePrefix, sectionImports),
  });

  return files;
}

/** Backwards-compatible single-string output (concatenates all files). */
export function generateReactForm(state: FormState): string {
  const files = generateMultiFile(state);
  return files
    .map((f) => `// ═══ ${f.filename} ═══\n\n${f.content}`)
    .join('\n\n');
}

// ═══════════════════════════════════════════════════════
// FILE GENERATORS
// ═══════════════════════════════════════════════════════

function generateMainFile(
  state: FormState,
  componentName: string,
  _servicePrefix: string,
  sectionImports: { varName: string; filename: string }[],
): string {
  const serviceId = state.serviceId || 'SVC0001';
  const multiTab = state.tabs.length > 1;
  const L: string[] = [];

  // Imports
  L.push(`import * as UI from "@ui";`);
  L.push(`import * as Util from "@util";`);
  L.push(`import React, { useState, useRef } from 'react';`);
  for (const si of sectionImports) {
    L.push(`import ${si.varName} from './${si.filename.replace('.jsx', '')}';`);
  }
  L.push('');

  // Component
  L.push(`const ${componentName} = () => {`);
  L.push(`  const [form] = Util.hooks.Form.useForm();`);
  L.push(`  const { api, loadingMap, errorMap } = Util.useApi();`);
  L.push(`  const { popupState, showPopup, hidePopup, handleYesClick } = Util.useAlertPopup();`);
  L.push(`  const serviceId = '${serviceId}';`);
  L.push('');
  L.push(`  // Mode: 'NEW' | 'EDIT' | 'VIEW' — typically derived from URL params`);
  L.push(`  const searchParams = new URLSearchParams(window.location.search);`);
  L.push(`  const mode = searchParams.get('mode')?.toUpperCase() || 'NEW';`);
  L.push(`  const isViewMode = mode === 'VIEW';`);
  L.push('');

  // Application lifecycle state
  L.push(`  const [applnData, setApplnData] = useState({`);
  L.push(`    appKey: '',`);
  L.push(`    ackNo: '',`);
  L.push(`    inwardid: '',`);
  L.push(`  });`);
  L.push('');

  if (multiTab) {
    const allTabKeys = state.tabs.map((_, i) => `'${i + 1}'`).join(', ');
    L.push(`  const [activeKey, setActiveKey] = useState('1');`);
    L.push(`  const [enabledTabs, setEnabledTabs] = useState(isViewMode ? [${allTabKeys}] : ['1']);`);
    L.push('');
  }

  // Section refs
  for (let i = 0; i < sectionImports.length; i++) {
    const refName = sectionImports[i].varName.charAt(0).toLowerCase() + sectionImports[i].varName.slice(1) + 'Ref';
    L.push(`  const ${refName} = useRef();`);
  }
  L.push('');

  // Response parser
  L.push(`  const parseResponse = (response) => {`);
  L.push(`    if (typeof response === 'string' && response.includes('#')) {`);
  L.push(`      const parts = response.split('#');`);
  L.push(`      const [appKey, ackNo, inwardid] = (parts[0] || '').split('|');`);
  L.push(`      const status = parts[2] || '';`);
  L.push(`      const message = parts[3] || '';`);
  L.push(`      if (appKey) setApplnData({ appKey, ackNo: ackNo || '', inwardid: inwardid || '' });`);
  L.push(`      return { appKey, ackNo, inwardid, status, message };`);
  L.push(`    }`);
  L.push(`    return null;`);
  L.push(`  };`);
  L.push('');

  // Tab navigation handler
  if (multiTab) {
    L.push(`  const handleTabSave = async (tabKey) => {`);
    L.push(`    // In view mode, just navigate without validation/save`);
    L.push(`    if (isViewMode) {`);
    L.push(`      const nextKey = String(parseInt(activeKey) + 1);`);
    L.push(`      setActiveKey(nextKey);`);
    L.push(`      setEnabledTabs((prev) => [...new Set([...prev, nextKey])]);`);
    L.push(`      return;`);
    L.push(`    }`);
    L.push('');
    L.push(`    const refs = [${sectionImports.map((si) => si.varName.charAt(0).toLowerCase() + si.varName.slice(1) + 'Ref').join(', ')}];`);
    L.push(`    const currentIndex = parseInt(activeKey) - 1;`);
    L.push(`    const ref = refs[currentIndex];`);
    L.push('');
    L.push(`    if (!ref?.current) return;`);
    L.push('');
    L.push(`    const isValid = await ref.current.ValidateFields();`);
    L.push(`    if (!isValid) return;`);
    L.push('');
    L.push(`    showPopup(`);
    L.push(`      'Do you want to save and continue?',`);
    L.push(`      'confirmation',`);
    L.push(`      hidePopup,`);
    L.push(`      async () => {`);
    L.push(`        hidePopup();`);
    L.push(`        const res = await ref.current.handleSave();`);
    L.push(`        const parsed = parseResponse(res);`);
    L.push(`        if (parsed?.status?.toLowerCase() === 'success') {`);
    L.push(`          Util.message.success(parsed.message || 'Saved successfully');`);
    L.push(`          const nextKey = String(parseInt(activeKey) + 1);`);
    L.push(`          setActiveKey(nextKey);`);
    L.push(`          setEnabledTabs((prev) => [...new Set([...prev, nextKey])]);`);
    L.push(`        } else if (parsed) {`);
    L.push(`          Util.message.error(parsed.message || 'Save failed');`);
    L.push(`        }`);
    L.push(`      }`);
    L.push(`    );`);
    L.push(`  };`);
    L.push('');
  }

  // Render
  L.push(`  return (`);
  L.push(`    <UI.Form.BaseForm`);
  L.push(`      serviceId={serviceId}`);
  L.push(`      form={form}`);
  L.push(`      applnId={applnData.appKey}`);
  L.push(`    >`);
  L.push(`      <UI.Panel.CardWithHeader>`);

  if (multiTab) {
    L.push(`        <UI.Tab.Default`);
    L.push(`          activeKey={activeKey}`);
    L.push(`          setActiveKey={setActiveKey}`);
    L.push(`          form={form}`);
    L.push(`          showNext={true}`);
    L.push(`          showPrev={true}`);
    L.push(`          disableTab={true}`);
    L.push(`          onNext={() => handleTabSave(activeKey)}`);
    L.push(`        >`);
    L.push(`          {[`);

    for (let i = 0; i < state.tabs.length; i++) {
      const si = sectionImports[i];
      const refName = si.varName.charAt(0).toLowerCase() + si.varName.slice(1) + 'Ref';
      L.push(`            <UI.Tab.Default.Child tabKey="${i + 1}" title="${state.tabs[i].name}" disabled={!enabledTabs.includes('${i + 1}')}>`);
      L.push(`              <${si.varName}`);
      L.push(`                ref={${refName}}`);
      L.push(`                applnData={applnData}`);
      L.push(`                api={api}`);
      L.push(`                loadingMap={loadingMap}`);
      L.push(`                serviceId={serviceId}`);
      L.push(`                mode={mode}`);
      L.push(`              />`);
      L.push(`            </UI.Tab.Default.Child>,`);
    }

    L.push(`          ].filter(Boolean)}`);
    L.push(`        </UI.Tab.Default>`);
  } else {
    const si = sectionImports[0];
    const refName = si.varName.charAt(0).toLowerCase() + si.varName.slice(1) + 'Ref';
    L.push(`        <${si.varName}`);
    L.push(`          ref={${refName}}`);
    L.push(`          applnData={applnData}`);
    L.push(`          api={api}`);
    L.push(`          loadingMap={loadingMap}`);
    L.push(`          serviceId={serviceId}`);
    L.push(`          mode={mode}`);
    L.push(`        />`);
  }

  L.push(`      </UI.Panel.CardWithHeader>`);
  L.push('');
  L.push(`      <UI.Notification.AlertPopup`);
  L.push(`        show={popupState.show}`);
  L.push(`        message={popupState.message}`);
  L.push(`        variant={popupState.variant}`);
  L.push(`        handleClose={hidePopup}`);
  L.push(`        handleYes={handleYesClick}`);
  L.push(`      />`);
  L.push(`    </UI.Form.BaseForm>`);
  L.push(`  );`);
  L.push(`};`);
  L.push('');
  L.push(`export default ${componentName};`);

  return L.join('\n');
}

// ─── SECTION FILE GENERATOR ───

function generateSectionFile(
  tab: Tab,
  name: string,
  servicePrefix: string,
  rules: FieldRule[],
): string {
  const tabFields = collectTabFields(tab);
  const apiFields = tabFields.filter((f) => f.dataSource?.type === 'api');
  const repeaterSections = tab.sections.filter((s) => s.repeatable);
  const otpFields = tabFields.filter((f) => f.type === 'email-otp' || f.type === 'sms-otp');
  const L: string[] = [];

  // Imports
  L.push(`import * as UI from "@ui";`);
  L.push(`import * as Util from "@util";`);
  L.push(`import React, { useState, useEffect, useRef, forwardRef, useImperativeHandle } from 'react';`);
  L.push(`import { ${servicePrefix}API } from '../api/${servicePrefix}API';`);
  L.push('');

  L.push(`const ${name} = forwardRef(({ applnData, api, loadingMap, serviceId, mode }, ref) => {`);
  L.push(`  const [form] = Util.hooks.Form.useForm();`);
  L.push(`  const hasFetched = useRef(false);`);
  L.push(`  const isViewMode = mode === 'VIEW';`);
  L.push('');

  // OTP refs
  for (const f of otpFields) {
    L.push(`  const ${getFieldCode(f)}Ref = useRef(null);`);
  }

  // Repeater state
  for (const section of repeaterSections) {
    const dv = sectionDataVar(section);
    L.push(`  const [${dv}, set${toPascalCase(dv)}] = useState([]);`);
  }
  L.push('');

  // Dropdown fetching via form.setFieldValue (real pattern)
  if (apiFields.length > 0) {
    L.push(`  useEffect(() => {`);
    L.push(`    if (hasFetched.current) return;`);
    L.push(`    hasFetched.current = true;`);
    L.push(`    fetchDropdownApis();`);
    L.push(`  }, []);`);
    L.push('');
    L.push(`  const fetchDropdownApis = async () => {`);
    for (const field of apiFields) {
      const code = getFieldCode(field);
      const ds = field.dataSource!;
      if (!ds.dependsOn?.length) {
        L.push(`    ${servicePrefix}API.${code}Dropdown(api, '${code}').then((res) => {`);
        L.push(`      form.setFieldValue('${code}', res);`);
        L.push(`    });`);
      }
    }
    L.push(`  };`);
    L.push('');

    // Cascaded onChange handlers
    for (const field of apiFields) {
      const code = getFieldCode(field);
      const ds = field.dataSource!;
      if (ds.dependsOn?.length) {
        const parentCode = ds.dependsOn[0];
        const handlerName = `handle${toPascalCase(parentCode)}Change`;
        const allDependents = apiFields
          .filter((f) => f.dataSource?.dependsOn?.includes(parentCode))
          .map((f) => getFieldCode(f));

        L.push(`  const ${handlerName} = (value) => {`);
        L.push(`    if (value) {`);
        L.push(`      ${servicePrefix}API.${code}Dropdown(api, { key: '${code}', varcondition: value }).then((res) => {`);
        L.push(`        form.setFieldValue('${code}', res);`);
        L.push(`      });`);
        L.push(`    } else {`);
        for (const dep of allDependents) {
          L.push(`      form.setFieldValue('${dep}', []);`);
        }
        L.push(`    }`);
        L.push(`  };`);
        L.push('');
      }
    }
  }

  // Populate existing data (edit mode)
  L.push(`  useEffect(() => {`);
  L.push(`    if (applnData?.appKey) {`);
  L.push(`      ${servicePrefix}API.populate${name}(api, '${name.toLowerCase()}Populate', applnData.appKey).then((res) => {`);
  L.push(`        if (res) form.setFieldsValue(res);`);
  L.push(`      });`);
  L.push(`    }`);
  L.push(`  }, [applnData?.appKey]);`);
  L.push('');

  // Conditional visibility / state via useWatch
  const tabRules = collectTabRules(tab, tabFields);
  if (tabRules.length > 0) {
    // Collect all watched field codes (unique)
    const watchedCodes = new Set<string>();
    for (const rule of tabRules) {
      for (const cond of rule.conditions) {
        const wField = tabFields.find((f) => getFieldCode(f) === cond.leftField || f.id === cond.leftField);
        if (wField) watchedCodes.add(getFieldCode(wField));
      }
    }
    for (const wc of watchedCodes) {
      L.push(`  const watched_${wc} = Util.hooks.Form.useWatch("${wc}", form);`);
    }
    L.push('');

    // Build per-target visibility/required/disabled helpers
    for (const rule of tabRules) {
      const condExpr = buildConditionExpr(rule.conditions, tabFields);

      // Field-targeted rules
      if (rule.targetFieldId) {
        const target = tabFields.find((f) => f.id === rule.targetFieldId);
        if (!target) continue;
        const targetCode = getFieldCode(target);

        for (const action of rule.actions) {
          if (action.actionType === 'SET_VISIBLE') {
            const show = action.actionValue !== false;
            L.push(`  const show_${targetCode} = ${show ? condExpr : `!(${condExpr})`};`);
          } else if (action.actionType === 'SET_REQUIRED') {
            const req = action.actionValue !== false;
            L.push(`  const req_${targetCode} = ${req ? condExpr : `!(${condExpr})`};`);
          } else if (action.actionType === 'SET_DISABLED') {
            const dis = action.actionValue !== false;
            L.push(`  const disabled_${targetCode} = ${dis ? condExpr : `!(${condExpr})`};`);
          }
        }
      }

      // Section-targeted rules (visibility only)
      if (rule.targetSectionId) {
        const sectionVar = sectionVisVar(rule.targetSectionId, tab);
        for (const action of rule.actions) {
          if (action.actionType === 'SET_VISIBLE') {
            const show = action.actionValue !== false;
            L.push(`  const ${sectionVar} = ${show ? condExpr : `!(${condExpr})`};`);
          }
        }
      }

      // Action-targeted rules (visibility only)
      if (rule.targetActionId) {
        for (const action of rule.actions) {
          if (action.actionType === 'SET_VISIBLE') {
            const show = action.actionValue !== false;
            L.push(`  const show_action_${sanitizeVar(rule.targetActionId)} = ${show ? condExpr : `!(${condExpr})`};`);
          }
        }
      }
    }
    L.push('');
  }

  // Expose ValidateFields + handleSave via forwardRef
  L.push(`  useImperativeHandle(ref, () => ({`);
  L.push(`    ValidateFields,`);
  L.push(`    handleSave,`);
  L.push(`  }));`);
  L.push('');

  L.push(`  const ValidateFields = async () => {`);
  L.push(`    if (isViewMode) return true;`);
  L.push(`    try {`);
  L.push(`      await form.validateFields();`);
  L.push(`      return true;`);
  L.push(`    } catch {`);
  L.push(`      return false;`);
  L.push(`    }`);
  L.push(`  };`);
  L.push('');

  L.push(`  const handleSave = async () => {`);
  L.push(`    if (isViewMode) return null;`);
  L.push(`    try {`);
  L.push(`      const values = form.getFieldsValue();`);
  L.push(`      const body = {`);
  L.push(`        p_appkey: applnData?.appKey || '',`);
  L.push(`        p_inwardid: applnData?.inwardid || '',`);
  L.push(`        p_servicedtlid: serviceId,`);
  L.push(`        p_ackno: applnData?.ackNo || '',`);

  // Map form fields to body params
  for (const field of tabFields) {
    if (['spacer', 'divider', 'heading'].includes(field.type)) continue;
    const code = getFieldCode(field);
    L.push(`        p_${code}: values?.${code} ?? '',`);
  }

  L.push(`        key: '${name.toLowerCase()}save',`);
  L.push(`      };`);
  L.push(`      return ${servicePrefix}API.save${name}(api, body);`);
  L.push(`    } catch (err) {`);
  L.push(`      return null;`);
  L.push(`    }`);
  L.push(`  };`);
  L.push('');

  // Render
  L.push(`  return (`);
  L.push(`    <UI.Form.VerticalForm form={form}>`);

  for (const section of tab.sections) {
    L.push(...generateSection(section, tab, rules, apiFields, '      '));
  }

  L.push(`    </UI.Form.VerticalForm>`);
  L.push(`  );`);
  L.push(`});`);
  L.push('');
  L.push(`${name}.displayName = '${name}';`);
  L.push(`export default ${name};`);

  return L.join('\n');
}

// ─── STUB API MODULE GENERATOR ───

function generateApiStub(state: FormState, servicePrefix: string): string {
  const L: string[] = [];
  L.push(`// Auto-generated API stub for ${servicePrefix}`);
  L.push(`// Replace endpoint URLs and body mappings with actual backend endpoints.`);
  L.push('');
  L.push(`export const ${servicePrefix}API = {`);

  for (let i = 0; i < state.tabs.length; i++) {
    const tab = state.tabs[i];
    const name = toPascalCase(tab.name) || `Tab${i + 1}`;
    const tabFields = collectTabFields(tab);
    const apiFields = tabFields.filter((f) => f.dataSource?.type === 'api');

    L.push('');
    L.push(`  // ─── ${tab.name} ───`);
    L.push('');

    // Dropdown endpoints
    for (const field of apiFields) {
      const code = getFieldCode(field);
      const ds = field.dataSource!;
      L.push(`  ${code}Dropdown: (api, params) => {`);
      L.push(`    const body = {`);
      L.push(`      mode: 'FORDROPDWN',`);
      L.push(`      varswitch: '${toPascalCase(code)}',`);
      L.push(`      ...(typeof params === 'string' ? { key: params } : params),`);
      L.push(`    };`);
      L.push(`    return api.UserFillDrp(body).then((res) => res || []);`);
      if (ds.url) L.push(`    // Original URL hint: ${ds.url}`);
      L.push(`  },`);
      L.push('');
    }

    // Save endpoint
    L.push(`  save${name}: (api, body) => {`);
    L.push(`    return api.UserSave(body).then((res) => res || '');`);
    L.push(`  },`);
    L.push('');

    // Populate endpoint
    L.push(`  populate${name}: (api, key, appKey) => {`);
    L.push(`    return api.UserPopulate({ key, p_appkey: appKey }).then((res) => res || null);`);
    L.push(`  },`);
  }

  L.push(`};`);

  return L.join('\n');
}

// ─── HELPER: collect fields from a single tab ───

function collectTabFields(tab: Tab): Field[] {
  const fields: Field[] = [];
  for (const section of tab.sections) {
    for (const field of section.fields) {
      if (field.type !== 'spacer' && field.type !== 'divider') {
        fields.push(field);
      }
    }
  }
  return fields;
}

// ═══════════════════════════════════════════════════════
// SECTION GENERATION
// ═══════════════════════════════════════════════════════

function generateSection(
  section: Section,
  tab: Tab,
  rules: FieldRule[],
  apiFields: Field[],
  indent: string,
): string[] {
  // Repeater sections emit <UI.Table.ModalDataTable> instead of a static field grid
  if (section.repeatable) {
    return generateRepeaterSection(section, rules, apiFields, indent);
  }

  const lines: string[] = [];

  // Check if this section has a visibility rule
  const sectionRule = (tab.rules || []).find(
    (r) => r.targetSectionId === section.id &&
      r.actions.some((a) => a.actionType === 'SET_VISIBLE'),
  );
  const visVar = sectionRule ? sectionVisVar(section.id, tab) : null;

  if (visVar) {
    lines.push(`${indent}{${visVar} && (`);
  }

  lines.push(`${indent}<UI.Panel.CardWithHeader title="${section.title || ''}">`);

  lines.push(`${indent}  <UI.Layout.Row>`);

  for (const field of section.fields) {
    if (field.type === 'spacer') continue;
    lines.push(...generateField(field, rules, apiFields, indent + '    ', fieldRuleActions(field, rules)));
  }

  lines.push(`${indent}  </UI.Layout.Row>`);
  lines.push(`${indent}</UI.Panel.CardWithHeader>`);

  if (visVar) {
    lines.push(`${indent})}`);
  }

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
  lines.push(`${indent}<UI.Panel.CardWithHeader>`);
  lines.push(`${indent}  <UI.Table.ModalDataTable`);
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
  lines.push(`${indent}      <UI.Layout.Row gutter={[16, 0]}>`);
  for (const field of section.fields) {
    if (field.type === 'spacer' || field.type === 'divider') continue;
    lines.push(...generateField(field, rules, apiFields, indent + '        ', fieldRuleActions(field, rules)));
  }
  lines.push(`${indent}      </UI.Layout.Row>`);
  lines.push(`${indent}    )}`);
  lines.push(`${indent}  />`);
  lines.push(`${indent}</UI.Panel.CardWithHeader>`);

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
  ruleActions: { hasShow: boolean; hasReq: boolean; hasDisabled: boolean },
): string[] {
  const lines: string[] = [];
  const entry = componentRegistry[field.type];
  if (!entry) return lines;

  const code = getFieldCode(field);
  const isApiField = apiFields.some((f) => f.id === field.id);

  // Map our 12-col builder span to GEL Layout col components
  const colTag = gelColTag(field.colSpan);
  const colClose = gelColCloseTag(field.colSpan);

  // Visibility wrapper — uses computed show_<code> variable from useWatch rules
  if (ruleActions.hasShow) {
    lines.push(`${indent}{show_${code} && (`);
  }

  if (colTag) lines.push(`${indent}${colTag}`);

  // req/disabled props: use rule variable if rule exists, else static value
  // In VIEW mode all fields are disabled via isViewMode
  const reqProp = ruleActions.hasReq
    ? `req={req_${code}}`
    : (field.required ? 'req={true}' : '');
  const disabledProp = ruleActions.hasDisabled
    ? `disabled={isViewMode || disabled_${code}}`
    : field.disabled
      ? 'disabled={true}'
      : 'disabled={isViewMode}';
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
      lines.push(`${fi}<UI.Input.OTP`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      lines.push(`${fi}  length={${field.typeConfig?.length || 6}}`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;

    case 'toggle':
      lines.push(`${fi}<UI.Radio.SwitchControl`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;

    case 'masked': {
      const tc = field.typeConfig || {};
      lines.push(`${fi}<UI.Input.MaskedInput`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (field.placeholder) lines.push(`${fi}  placeholder="${field.placeholder}"`);
      if (tc.onlyDigits === false) lines.push(`${fi}  onlyDigits={false}`);
      if (tc.allowCopy) lines.push(`${fi}  allowCopy`);
      if (tc.allowPaste) lines.push(`${fi}  allowPaste`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;
    }

    case 'masked-number':
      lines.push(`${fi}<UI.Input.MaskedNumberInput`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (field.placeholder) lines.push(`${fi}  placeholder="${field.placeholder}"`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;

    case 'address': {
      const tc = field.typeConfig || {};
      lines.push(`${fi}<UI.Section.AddressComponent`);
      lines.push(`${fi}  form={form}`);
      if (tc.showHouseNo !== false) lines.push(`${fi}  showHouseNo`);
      if (tc.showAddress !== false) lines.push(`${fi}  showAddress`);
      if (tc.showDistrict !== false) lines.push(`${fi}  showDistrict`);
      if (tc.showState !== false) lines.push(`${fi}  showState`);
      if (tc.showTaluka !== false) lines.push(`${fi}  showTaluka`);
      if (tc.showVillageCity !== false) lines.push(`${fi}  showVillageCity`);
      if (tc.showPincode !== false) lines.push(`${fi}  showPincode`);
      if (tc.showCountry) lines.push(`${fi}  showCountry`);
      if (tc.showPreview) lines.push(`${fi}  showPreview`);
      lines.push(`${fi}/>`);
      break;
    }

    case 'number2':
      lines.push(`${fi}<UI.Input.Number2`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;

    case 'captcha':
      lines.push(`${fi}<UI.Captcha.Default name="${code}" label="${field.label}"${disabledProp ? ` ${disabledProp}` : ''} />`);
      break;

    case 'richtext':
      lines.push(`${fi}<UI.Input.RichText`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;

    case 'inspection-calendar':
      lines.push(`${fi}<UI.DateTime.InspectionCalendar name="${code}" label="${field.label}"${disabledProp ? ` ${disabledProp}` : ''} />`);
      break;

    // ── DISPLAY / LABEL BLOCKS ──
    case 'title': {
      const lvl = field.typeConfig?.level || 2;
      lines.push(`${fi}<UI.Label.Title title="${field.label}" level={${lvl}}${field.required ? ' req' : ''} />`);
      break;
    }

    case 'subtitle':
      lines.push(`${fi}<UI.Label.Subtitle subtitle="${field.label}" />`);
      break;

    case 'label-data':
      lines.push(`${fi}<UI.Label.DataDescription items={[{ label: "${field.label}", data: form.getFieldValue('${code}') ?? '' }]} />`);
      break;

    case 'note-label': {
      const tc = field.typeConfig || {};
      lines.push(`${fi}<UI.Label.Note`);
      lines.push(`${fi}  note="${field.label}"`);
      if (tc.showIcon === false) lines.push(`${fi}  showIcon={false}`);
      if (tc.closable) lines.push(`${fi}  closable`);
      if (tc.bulletPoints) lines.push(`${fi}  bulletPoints`);
      lines.push(`${fi}/>`);
      break;
    }

    case 'warning-label': {
      const tc = field.typeConfig || {};
      lines.push(`${fi}<UI.Label.Warning`);
      lines.push(`${fi}  note="${field.label}"`);
      if (tc.showIcon === false) lines.push(`${fi}  showIcon={false}`);
      if (tc.closable) lines.push(`${fi}  closable`);
      if (tc.bulletPoints) lines.push(`${fi}  bulletPoints`);
      lines.push(`${fi}/>`);
      break;
    }

    case 'error-label': {
      const tc = field.typeConfig || {};
      lines.push(`${fi}<UI.Label.Error`);
      lines.push(`${fi}  message="${field.label}"`);
      if (tc.description) lines.push(`${fi}  description="${tc.description}"`);
      if (tc.closable) lines.push(`${fi}  closable`);
      lines.push(`${fi}/>`);
      break;
    }

    case 'success-label': {
      const tc = field.typeConfig || {};
      lines.push(`${fi}<UI.Label.Success`);
      lines.push(`${fi}  message="${field.label}"`);
      if (tc.description) lines.push(`${fi}  description="${tc.description}"`);
      if (tc.closable) lines.push(`${fi}  closable`);
      lines.push(`${fi}/>`);
      break;
    }

    case 'form-note':
      lines.push(`${fi}<UI.Label.FormNote>${field.label}</UI.Label.FormNote>`);
      break;

    // ── COMPOSITE BLOCKS ──
    case 'declaration':
      lines.push(`${fi}<UI.CheckBox.DeclarationCheckbox`);
      lines.push(`${fi}  name="${code}"`);
      lines.push(`${fi}  label="${field.label}"`);
      if (reqProp) lines.push(`${fi}  ${reqProp}`);
      if (disabledProp) lines.push(`${fi}  ${disabledProp}`);
      lines.push(`${fi}/>`);
      break;

    case 'auth-person':
      lines.push(`${fi}<UI.Section.AuthPerson uniqueName="${code}" />`);
      break;

    case 'dept-card':
      lines.push(`${fi}<UI.Section.DepartmentCard uniqueName="${code}" />`);
      break;

    case 'citizen-card':
      lines.push(`${fi}<UI.Section.CitizenCard uniqueName="${code}" />`);
      break;

    // ── MODALS / OVERLAYS ──
    case 'modal':
      lines.push(`${fi}<UI.Modal.CustomModal title="${field.label}">`);
      lines.push(`${fi}  {/* modal content */}`);
      lines.push(`${fi}</UI.Modal.CustomModal>`);
      break;

    case 'drawer':
      lines.push(`${fi}<UI.Drawer.CustomDrawer title="${field.label}">`);
      lines.push(`${fi}  {/* drawer content */}`);
      lines.push(`${fi}</UI.Drawer.CustomDrawer>`);
      break;

    // ── LAYOUT / CONTAINERS ──
    case 'header-divider': {
      const tc = field.typeConfig || {};
      lines.push(`${fi}<UI.Panel.HeaderDivider title="${field.label}"`);
      if (tc.BtnName) lines.push(`${fi}  BtnName="${tc.BtnName}"`);
      if (tc.compact) lines.push(`${fi}  compact`);
      lines.push(`${fi}/>`);
      break;
    }

    case 'collapsible-cols':
      lines.push(`${fi}<UI.Layout.CollapsibleColumns>`);
      lines.push(`${fi}  {/* columns content */}`);
      lines.push(`${fi}</UI.Layout.CollapsibleColumns>`);
      break;

    case 'card':
      lines.push(`${fi}<UI.Panel.CardWithHeader title="${field.label}">`);
      lines.push(`${fi}  {/* card content */}`);
      lines.push(`${fi}</UI.Panel.CardWithHeader>`);
      break;

    case 'collapsible-panel': {
      const tc = field.typeConfig || {};
      lines.push(`${fi}<UI.Panel.CollapsiblePanel`);
      lines.push(`${fi}  header="${field.label}"`);
      lines.push(`${fi}  keyId="${tc.keyId || code}"`);
      if (tc.defaultActive === false) lines.push(`${fi}  defaultActive={false}`);
      lines.push(`${fi}>`);
      lines.push(`${fi}  {/* panel content */}`);
      lines.push(`${fi}</UI.Panel.CollapsiblePanel>`);
      break;
    }

    case 'collapsible-section': {
      const tc = field.typeConfig || {};
      lines.push(`${fi}<UI.Panel.CollapsibleSection`);
      lines.push(`${fi}  header="${field.label}"`);
      lines.push(`${fi}  keyId="${tc.keyId || code}"`);
      if (tc.defaultActive === false) lines.push(`${fi}  defaultActive={false}`);
      lines.push(`${fi}>`);
      lines.push(`${fi}  {/* section content */}`);
      lines.push(`${fi}</UI.Panel.CollapsibleSection>`);
      break;
    }

    case 'legend-panel':
      lines.push(`${fi}<UI.Panel.LegendLeftPanel title="${field.label}">`);
      lines.push(`${fi}  {/* content */}`);
      lines.push(`${fi}</UI.Panel.LegendLeftPanel>`);
      break;

    case 'info-panel':
      lines.push(`${fi}<UI.Panel.InfoPanel fields={[]} />`);
      break;

    // ── @section COMPONENTS ──
    case 'bank-input': {
      const tc = field.typeConfig || {};
      lines.push(`${fi}<UI.Section.BankComponent`);
      lines.push(`${fi}  form={form}`);
      if (tc.btnName) lines.push(`${fi}  btnName="${tc.btnName}"`);
      if (field.label) lines.push(`${fi}  label="${field.label}"`);
      if (tc.showState) lines.push(`${fi}  showState`);
      if (tc.accountNoFieldShow === false) lines.push(`${fi}  accountNoFieldShow={false}`);
      if (tc.preventEdit) lines.push(`${fi}  preventEdit`);
      lines.push(`${fi}  onSelectionChanges={(bankData) => { /* handle bank selection */ }}`);
      lines.push(`${fi}/>`);
      break;
    }

    case 'email-otp': {
      const tc = field.typeConfig || {};
      lines.push(`${fi}<UI.Section.EmailOTPVerification`);
      lines.push(`${fi}  ref={${code}Ref}`);
      lines.push(`${fi}  form={form}`);
      if (field.label) lines.push(`${fi}  title="${field.label}"`);
      lines.push(`${fi}  serviceDtlId="${tc.serviceDtlId || ''}"`);
      lines.push(`${fi}  statusKey="${tc.statusKey || ''}"`);
      if (tc.otpLength && tc.otpLength !== 6) lines.push(`${fi}  otpLength={${tc.otpLength}}`);
      if (tc.validitySeconds && tc.validitySeconds !== 600) lines.push(`${fi}  validitySeconds={${tc.validitySeconds}}`);
      if (tc.showEmailPanel) lines.push(`${fi}  showEmail`);
      lines.push(`${fi}  onVerificationSuccess={(data) => { /* handle verification */ }}`);
      lines.push(`${fi}/>`);
      break;
    }

    case 'sms-otp': {
      const tc = field.typeConfig || {};
      lines.push(`${fi}<UI.Section.SMSOTPVerification`);
      lines.push(`${fi}  ref={${code}Ref}`);
      lines.push(`${fi}  form={form}`);
      if (field.label) lines.push(`${fi}  title="${field.label}"`);
      lines.push(`${fi}  serviceDtlId="${tc.serviceDtlId || ''}"`);
      lines.push(`${fi}  statusKey="${tc.statusKey || ''}"`);
      if (tc.otpLength && tc.otpLength !== 6) lines.push(`${fi}  otpLength={${tc.otpLength}}`);
      if (tc.validitySeconds && tc.validitySeconds !== 600) lines.push(`${fi}  validitySeconds={${tc.validitySeconds}}`);
      if (tc.showMobilePanel) lines.push(`${fi}  showMobile`);
      lines.push(`${fi}  onVerificationSuccess={(data) => { /* handle verification */ }}`);
      lines.push(`${fi}/>`);
      break;
    }

    case 'survey-subdivision': {
      const tc = field.typeConfig || {};
      lines.push(`${fi}<UI.Section.SurveySubdivision`);
      lines.push(`${fi}  form={form}`);
      if (tc.uniqueName) lines.push(`${fi}  uniqueName="${tc.uniqueName}"`);
      if (tc.talukaid) lines.push(`${fi}  talukaid="${tc.talukaid}"`);
      if (tc.villageid) lines.push(`${fi}  villageid="${tc.villageid}"`);
      if (tc.showDistrictSurvey === false) lines.push(`${fi}  showDistrict={false}`);
      lines.push(`${fi}/>`);
      break;
    }

    default:
      lines.push(`${fi}<UI.Input.Default name="${code}" label="${field.label}" />`);
  }

  if (colTag) lines.push(`${indent}${colClose}`);

  if (ruleActions.hasShow) {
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

// Variable name for a section visibility rule — e.g. "show_section_permissionDetails"
function sectionVisVar(sectionId: string, tab: Tab): string {
  const section = tab.sections.find((s) => s.id === sectionId);
  const base = section ? labelToFieldCode(section.title || 'section') : sanitizeVar(sectionId);
  return `show_section_${base}`;
}

// Sanitize an ID into a safe JS variable name fragment
function sanitizeVar(id: string): string {
  return id.replace(/[^a-zA-Z0-9]/g, '_');
}

// Determine which rule-driven variables exist for a given field
function fieldRuleActions(field: Field, rules: FieldRule[]): { hasShow: boolean; hasReq: boolean; hasDisabled: boolean } {
  const result = { hasShow: false, hasReq: false, hasDisabled: false };
  for (const rule of rules) {
    if (rule.targetFieldId !== field.id) continue;
    for (const action of rule.actions) {
      if (action.actionType === 'SET_VISIBLE') result.hasShow = true;
      if (action.actionType === 'SET_REQUIRED') result.hasReq = true;
      if (action.actionType === 'SET_DISABLED' || action.actionType === 'SET_READONLY') result.hasDisabled = true;
    }
  }
  return result;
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

// Collect rules whose target field, section, or action belongs to this tab
function collectTabRules(tab: Tab, tabFields: Field[]): FieldRule[] {
  const fieldIds = new Set(tabFields.map((f) => f.id));
  const sectionIds = new Set(tab.sections.map((s) => s.id));
  const actionIds = new Set(tab.actions.map((a) => a.id));
  return (tab.rules || []).filter((r) =>
    (r.targetFieldId && fieldIds.has(r.targetFieldId)) ||
    (r.targetSectionId && sectionIds.has(r.targetSectionId)) ||
    (r.targetActionId && actionIds.has(r.targetActionId))
  );
}

// Build a JS expression from rule conditions.
// AND within same groupNo, OR between groups.
function buildConditionExpr(conditions: import('../types/form').RuleCondition[], fields: Field[]): string {
  if (conditions.length === 0) return 'true';

  const groups = new Map<number, string[]>();
  for (const cond of conditions) {
    const wField = fields.find((f) => getFieldCode(f) === cond.leftField || f.id === cond.leftField);
    if (!wField) continue;
    const wCode = `watched_${getFieldCode(wField)}`;
    const expr = conditionToJs(wCode, cond.operator, cond.rightValue);
    if (!groups.has(cond.groupNo)) groups.set(cond.groupNo, []);
    groups.get(cond.groupNo)!.push(expr);
  }

  const groupExprs = [...groups.values()].map((exprs) =>
    exprs.length === 1 ? exprs[0] : `(${exprs.join(' && ')})`,
  );

  return groupExprs.length === 1 ? groupExprs[0] : `(${groupExprs.join(' || ')})`;
}

function conditionToJs(
  varName: string,
  op: string,
  value: string | number | boolean | string[] | undefined,
): string {
  const v = typeof value === 'string' ? `'${value}'` : JSON.stringify(value);
  switch (op) {
    case 'EQ': return `${varName} === ${v}`;
    case 'NEQ': return `${varName} !== ${v}`;
    case 'GT': return `${varName} > ${v}`;
    case 'GTE': return `${varName} >= ${v}`;
    case 'LT': return `${varName} < ${v}`;
    case 'LTE': return `${varName} <= ${v}`;
    case 'IN': return `${v}?.includes(${varName})`;
    case 'NOT_IN': return `!${v}?.includes(${varName})`;
    case 'CONTAINS': return `String(${varName} ?? '').includes(${v})`;
    case 'IS_EMPTY': return `!${varName}`;
    case 'IS_NOT_EMPTY': return `!!${varName}`;
    default: return 'true';
  }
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
