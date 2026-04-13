/**
 * Condition Engine — evaluates field rules against form values.
 *
 * Ported from the GEL dynamic-forms ruleEvaluator with TypeScript typing.
 * Rules use AND within the same groupNo, OR between groups.
 */

import type { FieldRule, RuleCondition, RuleAction, ConditionOperator } from '../types/form';

export interface FieldOverrides {
  visible?: boolean;
  required?: boolean;
  readonly?: boolean;
  disabled?: boolean;
  value?: unknown;
  clearValue?: boolean;
}

/**
 * Evaluate all rules and return per-fieldId overrides.
 */
export function evaluateRules(
  rules: FieldRule[],
  formValues: Record<string, unknown>,
  fieldIdToCode: Record<string, string>,
): Record<string, FieldOverrides> {
  const result: Record<string, FieldOverrides> = {};

  // Sort by priority (lower = higher priority, applied first; higher = applied later = wins)
  const sorted = [...rules].sort((a, b) => (a.priority || 100) - (b.priority || 100));

  for (const rule of sorted) {
    const conditions = rule.conditions || [];
    const actions = rule.actions || [];

    // Determine target key — field code, or prefixed section/action id
    const targetCode = rule.targetSectionId
      ? `section:${rule.targetSectionId}`
      : rule.targetActionId
        ? `action:${rule.targetActionId}`
        : (rule.targetFieldId ? (fieldIdToCode[rule.targetFieldId] ?? rule.targetFieldId) : undefined);

    if (!targetCode) continue;

    // Group conditions by groupNo
    const groups: Record<number, RuleCondition[]> = {};
    for (const cond of conditions) {
      const g = cond.groupNo || 1;
      if (!groups[g]) groups[g] = [];
      groups[g].push(cond);
    }

    // AND within group, OR between groups
    const conditionsMet = Object.values(groups).some((group) =>
      group.every((cond) => evaluateCondition(cond, formValues))
    );

    if (!conditionsMet) continue;

    if (!result[targetCode]) result[targetCode] = {};
    for (const action of actions) {
      applyAction(action, result[targetCode]);
    }
  }

  return result;
}

function evaluateCondition(
  cond: RuleCondition,
  values: Record<string, unknown>,
): boolean {
  const leftValue = values[cond.leftField];
  const rightValue = cond.rightField
    ? values[cond.rightField]
    : cond.rightValue;

  switch (cond.operator) {
    case 'EQ':
      return looseCmp(leftValue, rightValue);
    case 'NEQ':
      return !looseCmp(leftValue, rightValue);
    case 'GT':
      return Number(leftValue) > Number(rightValue);
    case 'GTE':
      return Number(leftValue) >= Number(rightValue);
    case 'LT':
      return Number(leftValue) < Number(rightValue);
    case 'LTE':
      return Number(leftValue) <= Number(rightValue);
    case 'IN':
      return Array.isArray(rightValue)
        ? rightValue.some((v) => looseCmp(leftValue, v))
        : false;
    case 'NOT_IN':
      return Array.isArray(rightValue)
        ? !rightValue.some((v) => looseCmp(leftValue, v))
        : true;
    case 'CONTAINS':
      return String(leftValue || '').includes(String(rightValue || ''));
    case 'IS_EMPTY':
      return (
        leftValue === undefined ||
        leftValue === null ||
        leftValue === '' ||
        (Array.isArray(leftValue) && leftValue.length === 0)
      );
    case 'IS_NOT_EMPTY':
      return (
        leftValue !== undefined &&
        leftValue !== null &&
        leftValue !== '' &&
        !(Array.isArray(leftValue) && leftValue.length === 0)
      );
    default:
      return false;
  }
}

function looseCmp(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a == null || b == null) return a == b;
  return String(a) === String(b);
}

function applyAction(action: RuleAction, fieldResult: FieldOverrides): void {
  switch (action.actionType) {
    case 'SET_VISIBLE':
      fieldResult.visible = action.actionValue as boolean;
      break;
    case 'SET_REQUIRED':
      fieldResult.required = action.actionValue as boolean;
      break;
    case 'SET_READONLY':
      fieldResult.readonly = action.actionValue as boolean;
      break;
    case 'SET_DISABLED':
      fieldResult.disabled = action.actionValue as boolean;
      break;
    case 'SET_VALUE':
      fieldResult.value = action.actionValue;
      break;
    case 'CLEAR_VALUE':
      fieldResult.clearValue = true;
      break;
  }
}

// ─── Helpers ───

/** Build fieldId → fieldCode lookup from tabs */
export function buildFieldIdToCodeMap(
  tabs: { sections: { fields: { id: string; fieldCode?: string; label: string }[] }[] }[]
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const tab of tabs) {
    for (const section of tab.sections || []) {
      for (const field of section.fields || []) {
        map[field.id] = field.fieldCode || labelToFieldCode(field.label);
      }
    }
  }
  return map;
}

function labelToFieldCode(label: string): string {
  return label
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim()
    .split(/\s+/)
    .map((w, i) => i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join('');
}

/** Get all operators for condition builder UI */
export const CONDITION_OPERATORS: { value: ConditionOperator; label: string }[] = [
  { value: 'EQ', label: 'Equals' },
  { value: 'NEQ', label: 'Not Equals' },
  { value: 'GT', label: 'Greater Than' },
  { value: 'GTE', label: 'Greater Than or Equal' },
  { value: 'LT', label: 'Less Than' },
  { value: 'LTE', label: 'Less Than or Equal' },
  { value: 'IN', label: 'Is One Of' },
  { value: 'NOT_IN', label: 'Is Not One Of' },
  { value: 'CONTAINS', label: 'Contains' },
  { value: 'IS_EMPTY', label: 'Is Empty' },
  { value: 'IS_NOT_EMPTY', label: 'Is Not Empty' },
];
