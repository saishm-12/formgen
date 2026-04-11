/**
 * Validation Engine — builds validation rules from field definitions.
 *
 * Supports:
 * - Required validation
 * - Preset validations (PAN, Aadhaar, Mobile, Email, Pincode)
 * - Custom validators from field.validators[]
 * - Min/Max length, Min/Max value, Regex patterns
 */

import type { Field, FieldValidator } from '../types/form';
import { componentRegistry } from '../registry/componentRegistry';

export interface ValidationRule {
  required?: boolean;
  message?: string;
  min?: number;
  max?: number;
  pattern?: RegExp;
  validator?: (rule: unknown, value: unknown) => Promise<void>;
}

// ─── Preset Validation Patterns ───
const PRESET_PATTERNS: Record<string, { pattern: RegExp; message: string }> = {
  PAN: {
    pattern: /^[A-Z]{5}[0-9]{4}[A-Z]$/,
    message: 'Please enter a valid PAN number (e.g., ABCDE1234F)',
  },
  AADHAAR: {
    pattern: /^\d{12}$/,
    message: 'Aadhaar number must be exactly 12 digits',
  },
  MOBILE: {
    pattern: /^[6-9]\d{9}$/,
    message: 'Please enter a valid 10-digit mobile number',
  },
  EMAIL: {
    pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    message: 'Please enter a valid email address',
  },
  PINCODE: {
    pattern: /^\d{6}$/,
    message: 'Pincode must be exactly 6 digits',
  },
  GSTN: {
    pattern: /^\d{2}[A-Z]{5}\d{4}[A-Z]\d[Z][A-Z\d]$/,
    message: 'Please enter a valid GSTN number',
  },
  IFSC: {
    pattern: /^[A-Z]{4}0[A-Z0-9]{6}$/,
    message: 'Please enter a valid IFSC code',
  },
};

/**
 * Build validation rules for a field based on its definition and overrides.
 */
export function buildValidationRules(
  field: Field,
  overrideRequired?: boolean | null,
): ValidationRule[] {
  const rules: ValidationRule[] = [];
  const isRequired = overrideRequired !== null && overrideRequired !== undefined
    ? overrideRequired
    : field.required === true;

  // Required rule
  if (isRequired) {
    rules.push({
      required: true,
      message: `Please enter ${field.label || 'this field'}`,
    });
  }

  // Preset validation from registry
  const registryEntry = componentRegistry[field.type];
  if (registryEntry?.presetValidation) {
    const preset = PRESET_PATTERNS[registryEntry.presetValidation];
    if (preset) {
      rules.push({
        pattern: preset.pattern,
        message: preset.message,
      });
    }
  }

  // TypeConfig-driven rules
  const tc = field.typeConfig;
  if (tc?.maxLength) {
    rules.push({ max: tc.maxLength, message: `Maximum ${tc.maxLength} characters allowed` });
  }
  if (tc?.min !== undefined) {
    rules.push({
      validator: (_: unknown, value: unknown) => {
        if (value === undefined || value === null || value === '') return Promise.resolve();
        if (Number(value) < tc.min!) return Promise.reject(`Minimum value is ${tc.min}`);
        return Promise.resolve();
      },
    });
  }
  if (tc?.max !== undefined) {
    rules.push({
      validator: (_: unknown, value: unknown) => {
        if (value === undefined || value === null || value === '') return Promise.resolve();
        if (Number(value) > tc.max!) return Promise.reject(`Maximum value is ${tc.max}`);
        return Promise.resolve();
      },
    });
  }

  // Custom validators from field.validators[]
  if (field.validators) {
    for (const v of field.validators) {
      const rule = buildCustomValidator(v, field.label);
      if (rule) rules.push(rule);
    }
  }

  return rules;
}

function buildCustomValidator(v: FieldValidator, _label: string): ValidationRule | null {
  switch (v.type) {
    case 'MIN_LENGTH':
      return { min: v.value?.value, message: v.message };
    case 'MAX_LENGTH':
      return { max: v.value?.value, message: v.message };
    case 'REGEX':
      return v.value?.pattern
        ? { pattern: new RegExp(v.value.pattern), message: v.message }
        : null;
    case 'MIN_VALUE':
      return {
        validator: (_: unknown, value: unknown) => {
          if (value === undefined || value === null || value === '') return Promise.resolve();
          if (Number(value) < (v.value?.value ?? 0)) return Promise.reject(v.message);
          return Promise.resolve();
        },
      };
    case 'MAX_VALUE':
      return {
        validator: (_: unknown, value: unknown) => {
          if (value === undefined || value === null || value === '') return Promise.resolve();
          if (Number(value) > (v.value?.value ?? Infinity)) return Promise.reject(v.message);
          return Promise.resolve();
        },
      };
    case 'EMAIL':
      return { pattern: PRESET_PATTERNS.EMAIL.pattern, message: v.message || PRESET_PATTERNS.EMAIL.message };
    case 'MOBILE':
      return { pattern: PRESET_PATTERNS.MOBILE.pattern, message: v.message || PRESET_PATTERNS.MOBILE.message };
    case 'PAN':
      return { pattern: PRESET_PATTERNS.PAN.pattern, message: v.message || PRESET_PATTERNS.PAN.message };
    case 'AADHAAR':
      return { pattern: PRESET_PATTERNS.AADHAAR.pattern, message: v.message || PRESET_PATTERNS.AADHAAR.message };
    case 'PINCODE':
      return { pattern: PRESET_PATTERNS.PINCODE.pattern, message: v.message || PRESET_PATTERNS.PINCODE.message };
    default:
      return null;
  }
}

/**
 * Convert our ValidationRule[] to a format suitable for generated code output.
 * Returns a string representation for code generation.
 */
export function validationRulesToCodeString(field: Field): string {
  const registryEntry = componentRegistry[field.type];
  const parts: string[] = [];

  if (field.required) {
    parts.push(`{ required: true, message: 'Please enter ${field.label}' }`);
  }

  if (registryEntry?.presetValidation) {
    const preset = PRESET_PATTERNS[registryEntry.presetValidation];
    if (preset) {
      parts.push(`{ pattern: ${preset.pattern}, message: '${preset.message}' }`);
    }
  }

  if (parts.length === 0) return '[]';
  return `[${parts.join(', ')}]`;
}
