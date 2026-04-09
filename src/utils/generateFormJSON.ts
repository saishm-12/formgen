import type { FormState } from '../types/form';

export interface FormSchema {
  formName: string;
  version: string;
  generatedAt: string;
  applicantCard: {
    enabled: boolean;
    type: string;
  };
  infoBanner: {
    enabled: boolean;
    lines: string[];
  };
  tabs: TabSchema[];
}

interface TabSchema {
  id: string;
  name: string;
  order: number;
  sections: SectionSchema[];
  actions: ActionSchema[];
}

interface SectionSchema {
  id: string;
  title: string;
  repeatable: boolean;
  colSpan: number;
  widthPercent: string;
  order: number;
  fields: FieldSchema[];
}

interface FieldSchema {
  id: string;
  type: string;
  label: string;
  colSpan: number;
  widthPercent: string;
  order: number;
  placeholder?: string;
  unit?: string;
  required?: boolean;
  options?: { label: string; value: string }[];
}

interface ActionSchema {
  id: string;
  label: string;
  type: string;
  variant: string;
  order: number;
}

const COL_SPAN_TO_PERCENT: Record<number, string> = {
  4: '33%',
  6: '50%',
  8: '66%',
  12: '100%',
};

export function generateFormJSON(state: FormState): FormSchema {
  return {
    formName: state.formName,
    version: '1.0.0',
    generatedAt: new Date().toISOString(),
    applicantCard: {
      enabled: state.applicantCard.enabled,
      type: state.applicantCard.type,
    },
    infoBanner: {
      enabled: state.infoBanner.enabled,
      lines: state.infoBanner.lines,
    },
    tabs: state.tabs.map((tab, tabIndex) => ({
      id: tab.id,
      name: tab.name,
      order: tabIndex,
      sections: tab.sections.map((section, sectionIndex) => ({
        id: section.id,
        title: section.title,
        repeatable: section.repeatable,
        colSpan: section.colSpan,
        widthPercent: COL_SPAN_TO_PERCENT[section.colSpan] ?? `${Math.round((section.colSpan / 12) * 100)}%`,
        order: sectionIndex,
        fields: section.fields
          .filter((f) => f.type !== 'spacer') // exclude spacers from output
          .map((field, fieldIndex) => ({
            id: field.id,
            type: field.type,
            label: field.label,
            colSpan: field.colSpan,
            widthPercent: COL_SPAN_TO_PERCENT[field.colSpan] ?? `${Math.round((field.colSpan / 12) * 100)}%`,
            order: fieldIndex,
            ...(field.placeholder ? { placeholder: field.placeholder } : {}),
            ...(field.unit ? { unit: field.unit } : {}),
            ...(field.required ? { required: field.required } : {}),
            ...(field.options ? { options: field.options } : {}),
          })),
      })),
      actions: tab.actions.map((action, actionIndex) => ({
        id: action.id,
        label: action.label,
        type: action.type,
        variant: action.variant,
        order: actionIndex,
      })),
    })),
  };
}

export function generateReactCode(state: FormState): string {
  const lines: string[] = [];
  const formComponentName = toPascalCase(state.formName) || 'FormComponent';

  lines.push(`import React, { useState } from 'react';`);
  lines.push('');
  lines.push(`export function ${formComponentName}() {`);
  lines.push(`  const [activeTab, setActiveTab] = useState(0);`);
  lines.push('');

  // Repeatable section state
  state.tabs.forEach((tab) => {
    tab.sections.filter(s => s.repeatable).forEach((section) => {
      const name = toCamelCase(section.title);
      lines.push(`  const [${name}Rows, set${toPascalCase(section.title)}Rows] = useState([{}]);`);
    });
  });

  lines.push('');
  lines.push('  return (');
  lines.push('    <div className="max-w-4xl mx-auto p-6">');

  // Tabs
  if (state.tabs.length > 1) {
    lines.push('      <nav className="flex gap-4 border-b mb-6">');
    state.tabs.forEach((tab, i) => {
      lines.push(`        <button`);
      lines.push(`          onClick={() => setActiveTab(${i})}`);
      lines.push(`          className={\`pb-2 text-sm font-medium \${activeTab === ${i} ? 'text-red-600 border-b-2 border-red-500' : 'text-gray-500'}\`}`);
      lines.push(`        >`);
      lines.push(`          ${tab.name}`);
      lines.push(`        </button>`);
    });
    lines.push('      </nav>');
  }

  state.tabs.forEach((tab, tabIndex) => {
    lines.push(`      {activeTab === ${tabIndex} && (`);
    lines.push('        <div>');

    // Sections in grid
    lines.push(`          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '24px' }}>`);
    tab.sections.forEach((section) => {
      lines.push(`            <div style={{ gridColumn: 'span ${section.colSpan}' }}>`);
      lines.push(`              <div className="flex items-center gap-3 mb-4">`);
      lines.push(`                <div className="w-1 h-5 bg-red-500 rounded-full" />`);
      lines.push(`                <h3 className="text-sm font-bold uppercase tracking-wider">${section.title}</h3>`);
      lines.push(`                <div className="flex-1 h-px bg-red-200" />`);
      lines.push(`              </div>`);
      lines.push(`              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '16px', marginLeft: '16px' }}>`);

      section.fields.filter(f => f.type !== 'spacer').forEach((field) => {
        lines.push(`                <div style={{ gridColumn: 'span ${field.colSpan}' }}>`);
        lines.push(`                  <label className="text-sm font-medium text-gray-700 mb-1 block">`);
        if (field.required) {
          lines.push(`                    <span className="text-red-500">*</span> ${field.label}`);
        } else {
          lines.push(`                    ${field.label}`);
        }
        lines.push(`                  </label>`);

        switch (field.type) {
          case 'text':
            lines.push(`                  <input type="text" placeholder="${field.placeholder ?? ''}" className="w-full px-3 py-2 border border-gray-300 rounded text-sm" />`);
            break;
          case 'number':
            lines.push(`                  <div className="flex">`);
            lines.push(`                    <input type="number" placeholder="${field.placeholder ?? ''}" className="flex-1 px-3 py-2 border border-gray-300 rounded-l text-sm" />`);
            if (field.unit) {
              lines.push(`                    <span className="px-3 py-2 bg-gray-100 border border-l-0 border-gray-300 rounded-r text-xs">${field.unit}</span>`);
            }
            lines.push(`                  </div>`);
            break;
          case 'textarea':
            lines.push(`                  <textarea placeholder="${field.placeholder ?? ''}" rows={3} className="w-full px-3 py-2 border border-gray-300 rounded text-sm" />`);
            break;
          case 'select':
            lines.push(`                  <select className="w-full px-3 py-2 border border-gray-300 rounded text-sm">`);
            lines.push(`                    <option value="">Select...</option>`);
            field.options?.forEach((opt) => {
              lines.push(`                    <option value="${opt.value}">${opt.label}</option>`);
            });
            lines.push(`                  </select>`);
            break;
          case 'date':
            lines.push(`                  <input type="date" className="w-full px-3 py-2 border border-gray-300 rounded text-sm" />`);
            break;
        }

        lines.push(`                </div>`);
      });

      lines.push(`              </div>`);
      lines.push(`            </div>`);
    });
    lines.push(`          </div>`);

    // Actions
    if (tab.actions.length > 0) {
      lines.push('          <div className="flex justify-center gap-3 mt-8">');
      tab.actions.forEach((action) => {
        const style = action.variant === 'primary'
          ? 'bg-red-500 text-white hover:bg-red-600'
          : action.variant === 'outline'
          ? 'border border-red-400 text-red-500 hover:bg-red-50'
          : 'bg-gray-700 text-white hover:bg-gray-800';
        lines.push(`            <button type="${action.type}" className="px-6 py-2.5 rounded text-sm font-medium ${style}">${action.label}</button>`);
      });
      lines.push('          </div>');
    }

    lines.push('        </div>');
    lines.push('      )}');
  });

  lines.push('    </div>');
  lines.push('  );');
  lines.push('}');

  return lines.join('\n');
}

function toPascalCase(str: string): string {
  return str
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join('');
}

function toCamelCase(str: string): string {
  const pascal = toPascalCase(str);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}
