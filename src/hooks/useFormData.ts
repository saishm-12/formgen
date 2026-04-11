/**
 * useFormData — manages form field values and change handling.
 *
 * Maintains a flat key-value store (fieldCode → value) and provides
 * a handleChange function that can be passed to rendered fields.
 */

import { useState, useCallback, useMemo } from 'react';
import type { Tab, Field, FieldRule } from '../types/form';
import { evaluateRules, buildFieldIdToCodeMap } from '../engine/conditionEngine';

export function useFormData(tabs: Tab[]) {
  const [formData, setFormData] = useState<Record<string, unknown>>({});

  const handleChange = useCallback((fieldCode: string, value: unknown) => {
    setFormData((prev) => ({ ...prev, [fieldCode]: value }));
  }, []);

  const setFieldValue = useCallback((fieldCode: string, value: unknown) => {
    setFormData((prev) => ({ ...prev, [fieldCode]: value }));
  }, []);

  const setMultipleValues = useCallback((values: Record<string, unknown>) => {
    setFormData((prev) => ({ ...prev, ...values }));
  }, []);

  const resetForm = useCallback(() => {
    setFormData({});
  }, []);

  // Build field ID → code map
  const fieldIdToCode = useMemo(() => buildFieldIdToCodeMap(tabs), [tabs]);

  // Collect all rules from all tabs
  const allRules = useMemo(() => {
    const rules: FieldRule[] = [];
    for (const tab of tabs) {
      if (tab.rules) rules.push(...tab.rules);
    }
    return rules;
  }, [tabs]);

  // Evaluate rules against current form data
  const ruleOverrides = useMemo(
    () => evaluateRules(allRules, formData, fieldIdToCode),
    [allRules, formData, fieldIdToCode]
  );

  return {
    formData,
    handleChange,
    setFieldValue,
    setMultipleValues,
    resetForm,
    ruleOverrides,
    fieldIdToCode,
  };
}

/**
 * Get the effective field code for a field.
 */
export function getFieldCode(field: Field): string {
  if (field.fieldCode) return field.fieldCode;
  return field.label
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim()
    .split(/\s+/)
    .map((w, i) => i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join('');
}
