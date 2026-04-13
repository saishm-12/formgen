import type { FormState, Field, FieldRule } from '../types/form';
import { componentRegistry, labelToFieldCode } from '../registry/componentRegistry';
import { generateReactForm, generateMultiFile } from '../codegen/generateReactForm';
import type { GeneratedFile } from '../codegen/generateReactForm';

// ─── JSON Schema Interfaces ───

export interface FormSchema {
  formName: string;
  serviceId: string;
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
  rules: FieldRule[];
}

interface TabSchema {
  id: string;
  name: string;
  order: number;
  sections: SectionSchema[];
  actions: ActionSchema[];
  rules: FieldRule[];
}

interface SectionSchema {
  id: string;
  title: string;
  description?: string;
  repeatable: boolean;
  collapsible?: boolean;
  colSpan: number;
  widthPercent: string;
  order: number;
  fields: FieldSchema[];
}

interface FieldSchema {
  id: string;
  fieldCode: string;
  type: string;
  gelComponent: string;
  label: string;
  colSpan: number;
  widthPercent: string;
  order: number;
  placeholder?: string;
  unit?: string;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  tooltip?: string;
  helpText?: string;
  options?: { label: string; value: string }[];
  dataSource?: Field['dataSource'];
  typeConfig?: Field['typeConfig'];
  validators?: Field['validators'];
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

// ─── Generate Enhanced JSON Schema ───

export function generateFormJSON(state: FormState): FormSchema {
  return {
    formName: state.formName,
    serviceId: state.serviceId || '',
    version: '2.0.0',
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
        description: section.description,
        repeatable: section.repeatable,
        collapsible: section.collapsible,
        colSpan: section.colSpan,
        widthPercent: COL_SPAN_TO_PERCENT[section.colSpan] ?? `${Math.round((section.colSpan / 12) * 100)}%`,
        order: sectionIndex,
        fields: section.fields
          .filter((f) => f.type !== 'spacer')
          .map((field, fieldIndex) => {
            const entry = componentRegistry[field.type];
            const fieldCode = field.fieldCode || labelToFieldCode(field.label);
            return {
              id: field.id,
              fieldCode,
              type: field.type,
              gelComponent: entry?.gelComponent || 'InputField',
              label: field.label,
              colSpan: field.colSpan,
              widthPercent: COL_SPAN_TO_PERCENT[field.colSpan] ?? `${Math.round((field.colSpan / 12) * 100)}%`,
              order: fieldIndex,
              ...(field.placeholder ? { placeholder: field.placeholder } : {}),
              ...(field.unit ? { unit: field.unit } : {}),
              ...(field.required ? { required: field.required } : {}),
              ...(field.disabled ? { disabled: field.disabled } : {}),
              ...(field.readOnly ? { readOnly: field.readOnly } : {}),
              ...(field.tooltip ? { tooltip: field.tooltip } : {}),
              ...(field.helpText ? { helpText: field.helpText } : {}),
              ...(field.options ? { options: field.options } : {}),
              ...(field.dataSource ? { dataSource: field.dataSource } : {}),
              ...(field.typeConfig ? { typeConfig: field.typeConfig } : {}),
              ...(field.validators?.length ? { validators: field.validators } : {}),
            };
          }),
      })),
      actions: tab.actions.map((action, actionIndex) => ({
        id: action.id,
        label: action.label,
        type: action.type,
        variant: action.variant,
        order: actionIndex,
      })),
      rules: tab.rules || [],
    })),
    rules: state.globalRules || [],
  };
}

// ─── Generate GEL React Code ───

export function generateReactCode(state: FormState): string {
  return generateReactForm(state);
}

export function generateReactFiles(state: FormState): GeneratedFile[] {
  return generateMultiFile(state);
}
