/**
 * Component Registry — maps builder field types to GEL components.
 *
 * Each entry describes:
 * - gelComponent: the actual GEL component name used in generated code
 * - importPath: where to import from in the GEL codebase
 * - category: grouping for the builder palette
 * - props: prop schema with types and defaults
 * - typeConfig: field-type-specific configuration keys
 * - presetValidation: built-in validation type (e.g., PAN, AADHAAR)
 */

import type { FieldType, TypeConfig } from '../types/form';

// ─── Prop Schema ───
export interface PropSchema {
  type: 'string' | 'number' | 'boolean' | 'function' | 'array' | 'object' | 'node';
  required?: boolean;
  default?: unknown;
  description?: string;
}

// ─── Registry Entry ───
export interface ComponentRegistryEntry {
  gelComponent: string;
  importPath: string;
  importAlias?: string;        // e.g., "@ui/Custom" → "InputField"
  category: 'input' | 'selection' | 'date' | 'upload' | 'layout' | 'preset' | 'special' | 'display';
  builderLabel: string;
  builderDescription: string;
  builderIcon: string;         // lucide icon name
  props: Record<string, PropSchema>;
  typeConfigKeys?: (keyof TypeConfig)[];
  presetValidation?: string;
  colSpanDefault: number;
  hasOptions?: boolean;
  supportsDataSource?: boolean;
}

// ─── The Registry ───
export const componentRegistry: Record<FieldType, ComponentRegistryEntry> = {
  // ═══════════════════════════════════════════════════════
  // INPUT FIELDS
  // ═══════════════════════════════════════════════════════
  text: {
    gelComponent: 'InputField',
    importPath: '@ui/Custom',
    category: 'input',
    builderLabel: 'Text Input',
    builderDescription: 'Single line text input',
    builderIcon: 'Type',
    colSpanDefault: 8,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      tooltiptext: { type: 'string', default: '' },
      rules: { type: 'array', default: [] },
      disabled: { type: 'boolean', default: false },
      maxLength: { type: 'number' },
      placeholder: { type: 'string' },
    },
    typeConfigKeys: ['maxLength', 'textCase'],
  },

  number: {
    gelComponent: 'SpaceCompactField',
    importPath: '@ui/Custom',
    category: 'input',
    builderLabel: 'Number Input',
    builderDescription: 'Numeric value with optional unit addon',
    builderIcon: 'Hash',
    colSpanDefault: 8,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      tooltiptext: { type: 'string', default: '' },
      rules: { type: 'array', default: [] },
      disabled: { type: 'boolean', default: false },
      precision: { type: 'number', default: 0 },
      commaFormat: { type: 'boolean', default: false },
      allowZero: { type: 'boolean', default: false },
      addon: { type: 'string', default: '' },
      addonPosition: { type: 'string', default: 'left' },
    },
    typeConfigKeys: ['precision', 'min', 'max', 'addon', 'addonPosition', 'commaFormat', 'allowZero'],
  },

  textarea: {
    gelComponent: 'TextAreaField',
    importPath: '@ui/Custom',
    category: 'input',
    builderLabel: 'Text Area',
    builderDescription: 'Multi-line text input with character count',
    builderIcon: 'AlignLeft',
    colSpanDefault: 8,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      tooltiptext: { type: 'string', default: '' },
      rules: { type: 'array', default: [] },
      disabled: { type: 'boolean', default: false },
      rows: { type: 'number', default: 3 },
      maxLength: { type: 'number' },
    },
    typeConfigKeys: ['rows', 'maxLength'],
  },

  email: {
    gelComponent: 'InputField',
    importPath: '@ui/Custom',
    category: 'preset',
    builderLabel: 'Email',
    builderDescription: 'Email address with built-in validation',
    builderIcon: 'AtSign',
    colSpanDefault: 8,
    presetValidation: 'EMAIL',
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true, default: 'Email' },
      tooltiptext: { type: 'string', default: '' },
      rules: { type: 'array' },
      disabled: { type: 'boolean', default: false },
      maxLength: { type: 'number', default: 160 },
    },
  },

  phone: {
    gelComponent: 'SpaceCompactField',
    importPath: '@ui/Custom',
    category: 'preset',
    builderLabel: 'Phone Number',
    builderDescription: 'Mobile number with +91 prefix',
    builderIcon: 'Phone',
    colSpanDefault: 8,
    presetValidation: 'MOBILE',
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true, default: 'Mobile Number' },
      addon: { type: 'string', default: '+91' },
      addonPosition: { type: 'string', default: 'left' },
      rules: { type: 'array' },
      disabled: { type: 'boolean', default: false },
    },
  },

  password: {
    gelComponent: 'PasswordField',
    importPath: '@ui/Input/Custom',
    category: 'input',
    builderLabel: 'Password',
    builderDescription: 'Masked password input',
    builderIcon: 'Lock',
    colSpanDefault: 8,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true, default: 'Password' },
      rules: { type: 'array' },
      disabled: { type: 'boolean', default: false },
      maxLength: { type: 'number', default: 25 },
    },
  },

  masked: {
    gelComponent: 'MaskedInputField',
    importPath: '@ui/Input/Custom',
    category: 'input',
    builderLabel: 'Masked Input',
    builderDescription: 'Hidden characters (e.g. DD No., Cheque No.)',
    builderIcon: 'EyeOff',
    colSpanDefault: 8,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      tooltiptext: { type: 'string', default: '' },
      rules: { type: 'array', default: [] },
      disabled: { type: 'boolean', default: false },
      maxLength: { type: 'number' },
      onlyDigits: { type: 'boolean', default: true },
    },
    typeConfigKeys: ['maxLength'],
  },

  'masked-number': {
    gelComponent: 'MaskedNumberInputField',
    importPath: '@ui/Input/Custom',
    category: 'input',
    builderLabel: 'Masked Number',
    builderDescription: 'Hidden numeric value (digits only)',
    builderIcon: 'EyeOff',
    colSpanDefault: 8,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      tooltiptext: { type: 'string', default: '' },
      rules: { type: 'array', default: [] },
      disabled: { type: 'boolean', default: false },
      maxLength: { type: 'number' },
    },
    typeConfigKeys: ['maxLength', 'min', 'max'],
  },

  integer: {
    gelComponent: 'NumberField',
    importPath: '@ui/Input/Custom',
    category: 'input',
    builderLabel: 'Integer',
    builderDescription: 'Whole number input (no decimals)',
    builderIcon: 'Binary',
    colSpanDefault: 8,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      tooltiptext: { type: 'string', default: '' },
      rules: { type: 'array', default: [] },
      disabled: { type: 'boolean', default: false },
    },
    typeConfigKeys: ['min', 'max'],
  },

  url: {
    gelComponent: 'InputField',
    importPath: '@ui/Custom',
    category: 'input',
    builderLabel: 'URL',
    builderDescription: 'Website URL input',
    builderIcon: 'Link',
    colSpanDefault: 8,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true, default: 'Website' },
      rules: { type: 'array' },
      disabled: { type: 'boolean', default: false },
      maxLength: { type: 'number', default: 200 },
    },
  },

  // ═══════════════════════════════════════════════════════
  // SELECTION FIELDS
  // ═══════════════════════════════════════════════════════
  select: {
    gelComponent: 'DropdownField',
    importPath: '@ui/Custom',
    category: 'selection',
    builderLabel: 'Dropdown',
    builderDescription: 'Single selection dropdown',
    builderIcon: 'ChevronDown',
    colSpanDefault: 8,
    hasOptions: true,
    supportsDataSource: true,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      tooltiptext: { type: 'string', default: '' },
      rules: { type: 'array', default: [] },
      options: { type: 'array', default: [] },
      disabled: { type: 'boolean', default: false },
      showSearch: { type: 'boolean', default: true },
      loading: { type: 'boolean', default: false },
      allowClear: { type: 'boolean', default: true },
    },
    typeConfigKeys: ['allowClear'],
  },

  multiselect: {
    gelComponent: 'CheckboxField',
    importPath: '@ui/Custom',
    category: 'selection',
    builderLabel: 'Multi-Select',
    builderDescription: 'Multiple checkbox selections',
    builderIcon: 'ListChecks',
    colSpanDefault: 8,
    hasOptions: true,
    supportsDataSource: true,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      options: { type: 'array', default: [] },
      disabled: { type: 'boolean', default: false },
      vertical: { type: 'boolean', default: false },
    },
    typeConfigKeys: ['vertical'],
  },

  radio: {
    gelComponent: 'RadioField',
    importPath: '@ui/Custom',
    category: 'selection',
    builderLabel: 'Radio Group',
    builderDescription: 'Single choice from visible options',
    builderIcon: 'CircleDot',
    colSpanDefault: 8,
    hasOptions: true,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      tooltiptext: { type: 'string', default: '' },
      rules: { type: 'array', default: [] },
      options: { type: 'array', default: [] },
      disabled: { type: 'boolean', default: false },
      vertical: { type: 'boolean', default: false },
    },
    typeConfigKeys: ['vertical'],
  },

  'radio-clubbed': {
    gelComponent: 'RadioFieldClubbed',
    importPath: '@ui/Custom',
    category: 'selection',
    builderLabel: 'Radio Buttons',
    builderDescription: 'Button-style radio selection',
    builderIcon: 'ToggleRight',
    colSpanDefault: 8,
    hasOptions: true,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      options: { type: 'array', default: [] },
      disabled: { type: 'boolean', default: false },
      buttonStyle: { type: 'string', default: 'solid' },
      vertical: { type: 'boolean', default: false },
    },
    typeConfigKeys: ['vertical'],
  },

  checkbox: {
    gelComponent: 'CheckboxField',
    importPath: '@ui/Custom',
    category: 'selection',
    builderLabel: 'Checkbox',
    builderDescription: 'Multiple toggleable options',
    builderIcon: 'CheckSquare',
    colSpanDefault: 8,
    hasOptions: true,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', default: '' },
      options: { type: 'array', default: [] },
      disabled: { type: 'boolean', default: false },
      vertical: { type: 'boolean', default: false },
    },
    typeConfigKeys: ['vertical'],
  },

  toggle: {
    gelComponent: 'ToggleSwitch',
    importPath: '@ui/Radio/Custom',
    category: 'selection',
    builderLabel: 'Toggle Switch',
    builderDescription: 'Boolean on/off switch',
    builderIcon: 'ToggleRight',
    colSpanDefault: 8,
    props: {
      checkedChildren: { type: 'string', default: 'On' },
      unCheckedChildren: { type: 'string', default: 'Off' },
      disabled: { type: 'boolean', default: false },
    },
  },

  // ═══════════════════════════════════════════════════════
  // DATE & TIME FIELDS
  // ═══════════════════════════════════════════════════════
  date: {
    gelComponent: 'DateField',
    importPath: '@ui/Custom',
    category: 'date',
    builderLabel: 'Date Picker',
    builderDescription: 'Calendar date selection',
    builderIcon: 'Calendar',
    colSpanDefault: 8,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      tooltiptext: { type: 'string', default: '' },
      rules: { type: 'array', default: [] },
      disabled: { type: 'boolean', default: false },
      format: { type: 'string', default: 'DD-MMM-YYYY' },
      disabledDate: { type: 'function' },
    },
    typeConfigKeys: ['displayFormat', 'disablePast', 'disableFuture', 'minDate', 'maxDate'],
  },

  datetime: {
    gelComponent: 'DateField',
    importPath: '@ui/Custom',
    category: 'date',
    builderLabel: 'Date & Time',
    builderDescription: 'Date with time selection',
    builderIcon: 'Calendar',
    colSpanDefault: 8,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      rules: { type: 'array', default: [] },
      disabled: { type: 'boolean', default: false },
      format: { type: 'string', default: 'DD-MMM-YYYY HH:mm' },
      showTime: { type: 'boolean', default: true },
    },
    typeConfigKeys: ['displayFormat', 'disablePast', 'disableFuture'],
  },

  time: {
    gelComponent: 'TimeField',
    importPath: '@ui/Custom',
    category: 'date',
    builderLabel: 'Time Picker',
    builderDescription: 'Time of day selection',
    builderIcon: 'Clock',
    colSpanDefault: 8,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      rules: { type: 'array', default: [] },
      disabled: { type: 'boolean', default: false },
    },
  },

  dob: {
    gelComponent: 'dob',
    importPath: '@ui/DateTime/Custom',
    importAlias: 'DateTime',
    category: 'preset',
    builderLabel: 'Date of Birth',
    builderDescription: 'DOB picker with auto age calculation',
    builderIcon: 'Calendar',
    colSpanDefault: 8,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', default: 'Date of Birth' },
      req: { type: 'boolean', default: true },
      disabled: { type: 'boolean', default: false },
      allowedyears: { type: 'number', default: 18, description: 'Minimum age in years required (default: 18)' },
    },
    typeConfigKeys: ['allowedyears'],
  },

  'year-picker': {
    gelComponent: 'YearPicker',
    importPath: '@ui/DateTime/Custom',
    importAlias: 'DateTime',
    category: 'date',
    builderLabel: 'Year Picker',
    builderDescription: 'Year-only selection',
    builderIcon: 'Calendar',
    colSpanDefault: 8,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      req: { type: 'boolean', default: true },
      disabled: { type: 'boolean', default: false },
    },
  },

  'month-picker': {
    gelComponent: 'MonthPicker',
    importPath: '@ui/DateTime/Custom',
    importAlias: 'DateTime',
    category: 'date',
    builderLabel: 'Month Picker',
    builderDescription: 'Month-only selection',
    builderIcon: 'Calendar',
    colSpanDefault: 8,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      req: { type: 'boolean', default: true },
      disabled: { type: 'boolean', default: false },
    },
  },

  'restricted-date': {
    gelComponent: 'RestrictedDateField',
    importPath: '@ui/DateTime/Custom',
    category: 'date',
    builderLabel: 'Restricted Date',
    builderDescription: 'Date picker that blocks keyboard typing',
    builderIcon: 'CalendarOff',
    colSpanDefault: 8,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      tooltiptext: { type: 'string', default: '' },
      rules: { type: 'array', default: [] },
      disabled: { type: 'boolean', default: false },
      format: { type: 'string', default: 'DD-MMM-YYYY' },
    },
    typeConfigKeys: ['displayFormat', 'disablePast', 'disableFuture', 'minDate', 'maxDate'],
  },

  'range-picker': {
    gelComponent: 'RangePickerField',
    importPath: '@ui/Custom',
    category: 'date',
    builderLabel: 'Date Range',
    builderDescription: 'Start and end date selection',
    builderIcon: 'Calendar',
    colSpanDefault: 8,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      rules: { type: 'array', default: [] },
      disabled: { type: 'boolean', default: false },
    },
  },

  // ═══════════════════════════════════════════════════════
  // UPLOAD
  // ═══════════════════════════════════════════════════════
  file: {
    gelComponent: 'SelectFileUpload',
    importPath: '@ui/Upload',
    category: 'upload',
    builderLabel: 'File Upload',
    builderDescription: 'File attachment with preview & validation',
    builderIcon: 'Upload',
    colSpanDefault: 8,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      tooltiptext: { type: 'string', default: '' },
      mandatory: { type: 'boolean', default: false },
      maxselectcount: { type: 'number' },
      maxsize: { type: 'string' },
      minsize: { type: 'string' },
      extension: { type: 'string' },
      disabled: { type: 'boolean', default: false },
      showFilename: { type: 'boolean', default: false },
      tokenYN: { type: 'boolean', default: false, description: 'Use token-based upload auth' },
      uploadYN: { type: 'boolean', default: false, description: 'Actually upload file vs record only' },
      validateFileName: { type: 'boolean', default: false },
      expectedFileName: { type: 'string', default: '' },
    },
    typeConfigKeys: ['maxSelectCount', 'maxSize', 'minSize', 'allowedExtensions', 'showFilename', 'tokenYN', 'uploadYN', 'validateFileName', 'expectedFileName'],
  },

  photo: {
    gelComponent: 'SelectApplicantPhoto',
    importPath: '@ui/Upload',
    category: 'upload',
    builderLabel: 'Applicant Photo',
    builderDescription: 'JPG/PNG photo upload with preview',
    builderIcon: 'Camera',
    colSpanDefault: 8,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', default: 'Upload Applicant Photo' },
      tooltiptext: { type: 'string', default: '' },
      req: { type: 'boolean', default: false },
      disabled: { type: 'boolean', default: false },
      maxsize: { type: 'string', default: '2.5mb' },
      minsize: { type: 'string', default: '10kb' },
    },
    typeConfigKeys: ['maxSize', 'minSize', 'allowedExtensions'],
  },

  'common-upload': {
    gelComponent: 'SelectCommonUpload',
    importPath: '@ui/Upload',
    category: 'upload',
    builderLabel: 'Common Upload',
    builderDescription: 'Simple file upload (no size validation UI)',
    builderIcon: 'FolderUp',
    colSpanDefault: 8,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      mandatory: { type: 'boolean', default: false },
      disabled: { type: 'boolean', default: false },
      extension: { type: 'string' },
      maxselectcount: { type: 'number' },
    },
    typeConfigKeys: ['maxSelectCount', 'allowedExtensions'],
  },

  // ═══════════════════════════════════════════════════════
  // PRESET / GOVERNMENT-ID FIELDS
  // ═══════════════════════════════════════════════════════
  pan: {
    gelComponent: 'InputField',
    importPath: '@ui/Custom',
    category: 'preset',
    builderLabel: 'PAN Number',
    builderDescription: 'PAN card with ABCDE1234F validation',
    builderIcon: 'CreditCard',
    colSpanDefault: 8,
    presetValidation: 'PAN',
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', default: 'PAN Number' },
      maxLength: { type: 'number', default: 10 },
      disabled: { type: 'boolean', default: false },
    },
  },

  aadhaar: {
    gelComponent: 'InputField',
    importPath: '@ui/Custom',
    category: 'preset',
    builderLabel: 'Aadhaar Number',
    builderDescription: '12-digit Aadhaar with validation',
    builderIcon: 'CreditCard',
    colSpanDefault: 8,
    presetValidation: 'AADHAAR',
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', default: 'Aadhaar Number' },
      maxLength: { type: 'number', default: 12 },
      disabled: { type: 'boolean', default: false },
    },
  },

  pincode: {
    gelComponent: 'InputField',
    importPath: '@ui/Custom',
    category: 'preset',
    builderLabel: 'Pincode',
    builderDescription: '6-digit postal pincode',
    builderIcon: 'MapPin',
    colSpanDefault: 8,
    presetValidation: 'PINCODE',
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', default: 'Pincode' },
      maxLength: { type: 'number', default: 6 },
      disabled: { type: 'boolean', default: false },
    },
  },

  mobile: {
    gelComponent: 'SpaceCompactField',
    importPath: '@ui/Custom',
    category: 'preset',
    builderLabel: 'Mobile (+91)',
    builderDescription: 'Indian mobile with +91 prefix',
    builderIcon: 'Smartphone',
    colSpanDefault: 8,
    presetValidation: 'MOBILE',
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', default: 'Mobile Number' },
      addon: { type: 'string', default: '+91' },
      addonPosition: { type: 'string', default: 'left' },
      disabled: { type: 'boolean', default: false },
    },
  },

  amount: {
    gelComponent: 'SpaceCompactField',
    importPath: '@ui/Custom',
    category: 'preset',
    builderLabel: 'Amount (₹)',
    builderDescription: 'Currency amount with ₹ prefix',
    builderIcon: 'IndianRupee',
    colSpanDefault: 8,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', default: 'Amount' },
      addon: { type: 'string', default: '₹' },
      addonPosition: { type: 'string', default: 'left' },
      commaFormat: { type: 'boolean', default: true },
      precision: { type: 'number', default: 2 },
      allowZero: { type: 'boolean', default: false },
      disabled: { type: 'boolean', default: false },
    },
    typeConfigKeys: ['precision', 'min', 'max', 'commaFormat', 'allowZero'],
  },

  unit: {
    gelComponent: 'SpaceCompactField',
    importPath: '@ui/Custom',
    category: 'preset',
    builderLabel: 'Unit (m²)',
    builderDescription: 'Numeric value with measurement unit',
    builderIcon: 'Ruler',
    colSpanDefault: 8,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', default: 'Measurement' },
      addon: { type: 'string', default: 'm²' },
      addonPosition: { type: 'string', default: 'right' },
      disabled: { type: 'boolean', default: false },
      allowZero: { type: 'boolean', default: false },
    },
    typeConfigKeys: ['addon', 'addonPosition', 'precision', 'min', 'max', 'allowZero'],
  },

  gstn: {
    gelComponent: 'InputField',
    importPath: '@ui/Custom',
    category: 'preset',
    builderLabel: 'GSTN Number',
    builderDescription: '15-char GSTN with validation',
    builderIcon: 'Building2',
    colSpanDefault: 8,
    presetValidation: 'GSTN',
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', default: 'GSTN No.' },
      maxLength: { type: 'number', default: 15 },
      disabled: { type: 'boolean', default: false },
    },
  },

  ifsc: {
    gelComponent: 'InputField',
    importPath: '@ui/Custom',
    category: 'preset',
    builderLabel: 'IFSC Code',
    builderDescription: '11-char bank IFSC code',
    builderIcon: 'Landmark',
    colSpanDefault: 8,
    presetValidation: 'IFSC',
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', default: 'IFSC Code' },
      maxLength: { type: 'number', default: 11 },
      disabled: { type: 'boolean', default: false },
    },
  },

  otp: {
    gelComponent: 'OtpField',
    importPath: '@ui/Input/Custom',
    category: 'preset',
    builderLabel: 'OTP Input',
    builderDescription: '6-digit OTP verification field',
    builderIcon: 'KeyRound',
    colSpanDefault: 8,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', default: 'OTP' },
      maxLength: { type: 'number', default: 6 },
      disabled: { type: 'boolean', default: false },
    },
  },

  // ═══════════════════════════════════════════════════════
  // LAYOUT & SPECIAL
  // ═══════════════════════════════════════════════════════
  heading: {
    gelComponent: 'div',
    importPath: '',
    category: 'layout',
    builderLabel: 'Heading',
    builderDescription: 'Section sub-heading text',
    builderIcon: 'Heading',
    colSpanDefault: 12,
    props: {},
  },

  divider: {
    gelComponent: 'Divider',
    importPath: 'antd',
    category: 'layout',
    builderLabel: 'Divider',
    builderDescription: 'Horizontal separator line',
    builderIcon: 'Minus',
    colSpanDefault: 12,
    props: {},
  },

  spacer: {
    gelComponent: 'div',
    importPath: '',
    category: 'layout',
    builderLabel: 'Spacer',
    builderDescription: 'Empty space / gap in the grid',
    builderIcon: 'Space',
    colSpanDefault: 4,
    props: {},
  },

  button: {
    gelComponent: 'CustomButton',
    importPath: '@ui/Custom',
    category: 'layout',
    builderLabel: 'Button',
    builderDescription: 'Clickable action button',
    builderIcon: 'RectangleHorizontal',
    colSpanDefault: 4,
    props: {
      type: { type: 'string', default: 'primary' },
      children: { type: 'string' },
      onClick: { type: 'function' },
      disabled: { type: 'boolean', default: false },
    },
  },

  computed: {
    gelComponent: 'InputField',
    importPath: '@ui/Custom',
    category: 'special',
    builderLabel: 'Computed Field',
    builderDescription: 'Read-only auto-calculated value',
    builderIcon: 'Calculator',
    colSpanDefault: 8,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      disabled: { type: 'boolean', default: true },
    },
  },

  repeater: {
    gelComponent: 'DynamicRepeater',
    importPath: '@dynamic-forms/components/DynamicRepeater',
    category: 'special',
    builderLabel: 'Repeater',
    builderDescription: 'Dynamic row repeater with columns',
    builderIcon: 'Repeat',
    colSpanDefault: 12,
    props: {
      field: { type: 'object', required: true },
      form: { type: 'object', required: true },
      disabled: { type: 'boolean', default: false },
    },
  },

  address: {
    gelComponent: 'AddressComponent',
    importPath: '@ui/Section',
    category: 'special',
    builderLabel: 'Address Block',
    builderDescription: 'Full Indian address (house, street, district, taluka, pincode)',
    builderIcon: 'MapPin',
    colSpanDefault: 12,
    props: {
      form: { type: 'object', required: true, description: 'AntD form instance (passed automatically)' },
      showHouseNo: { type: 'boolean', default: true },
      showAddress: { type: 'boolean', default: true },
      showDistrict: { type: 'boolean', default: true },
      showState: { type: 'boolean', default: true },
      showTaluka: { type: 'boolean', default: true },
      showVillageCity: { type: 'boolean', default: true },
      showPincode: { type: 'boolean', default: true },
      showCountry: { type: 'boolean', default: false },
      showPreview: { type: 'boolean', default: false },
      disableVal: { type: 'array', default: [] },
    },
    typeConfigKeys: ['showHouseNo', 'showAddress', 'showDistrict', 'showState', 'showTaluka', 'showVillageCity', 'showPincode', 'showCountry', 'showPreview'],
  },

  // ── Input Extras ──
  number2: {
    gelComponent: 'NumberField2',
    importPath: '@ui/Input/Custom',
    category: 'input',
    builderLabel: 'Number (v2)',
    builderDescription: 'Alternate number input variant',
    builderIcon: 'Hash',
    colSpanDefault: 6,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      disabled: { type: 'boolean', default: false },
      rules: { type: 'array', default: [] },
    },
  },

  captcha: {
    gelComponent: 'Captcha',
    importPath: '@ui/Input/captcha',
    category: 'input',
    builderLabel: 'CAPTCHA',
    builderDescription: 'CAPTCHA verification field',
    builderIcon: 'ShieldCheck',
    colSpanDefault: 12,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
    },
  },

  richtext: {
    gelComponent: 'CKeditorComponent',
    importPath: '@ui/Input/ckeditor',
    category: 'input',
    builderLabel: 'Rich Text Editor',
    builderDescription: 'CKEditor WYSIWYG rich text input',
    builderIcon: 'FileText',
    colSpanDefault: 12,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      disabled: { type: 'boolean', default: false },
    },
  },

  // ── Date / Time Extras ──
  'date-picker': {
    gelComponent: 'DatePicker',
    importPath: '@ui/DateTime/DatePicker',
    category: 'date',
    builderLabel: 'Date Picker (AntD)',
    builderDescription: 'Standard AntD DatePicker component',
    builderIcon: 'Calendar',
    colSpanDefault: 6,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      format: { type: 'string', default: 'DD-MMM-YYYY' },
      disabled: { type: 'boolean', default: false },
      rules: { type: 'array', default: [] },
    },
  },

  'time-picker': {
    gelComponent: 'TimePicker',
    importPath: '@ui/DateTime/DatePicker',
    category: 'date',
    builderLabel: 'Time Picker (AntD)',
    builderDescription: 'Standard AntD TimePicker component',
    builderIcon: 'Clock',
    colSpanDefault: 6,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      disabled: { type: 'boolean', default: false },
      rules: { type: 'array', default: [] },
    },
  },

  'inspection-calendar': {
    gelComponent: 'InspectionCalendar',
    importPath: '@ui/DateTime/InspectionCalendar',
    category: 'date',
    builderLabel: 'Inspection Calendar',
    builderDescription: 'Date picker for scheduling inspections',
    builderIcon: 'CalendarDays',
    colSpanDefault: 12,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      disabled: { type: 'boolean', default: false },
    },
  },

  // ── Display / Label Blocks ──
  title: {
    gelComponent: 'TitleLabel',
    importPath: '@ui/Label',
    category: 'display',
    builderLabel: 'Title',
    builderDescription: 'Styled GEL title heading (TitleLabel)',
    builderIcon: 'Heading',
    colSpanDefault: 12,
    props: {
      title: { type: 'string', required: true },
      level: { type: 'number', default: 2 },
      req: { type: 'boolean', default: false },
    },
    typeConfigKeys: ['level'],
  },

  subtitle: {
    gelComponent: 'SubtitleLabel',
    importPath: '@ui/Label',
    category: 'display',
    builderLabel: 'Subtitle',
    builderDescription: 'Styled GEL subtitle text (SubtitleLabel)',
    builderIcon: 'Heading',
    colSpanDefault: 12,
    props: {
      subtitle: { type: 'string', required: true },
    },
  },

  'label-data': {
    gelComponent: 'LabelDataDescription',
    importPath: '@ui/Label',
    category: 'display',
    builderLabel: 'Label + Data',
    builderDescription: 'Key-value read-only data display',
    builderIcon: 'Info',
    colSpanDefault: 6,
    props: {
      items: { type: 'array', required: true, description: '[{label, data, tooltip?, span?}]' },
    },
  },

  'note-label': {
    gelComponent: 'NoteLabel',
    importPath: '@ui/Label',
    category: 'display',
    builderLabel: 'Note',
    builderDescription: 'Informational note block',
    builderIcon: 'Info',
    colSpanDefault: 12,
    props: {
      note: { type: 'string' },
      notes: { type: 'array' },
      useDefault: { type: 'boolean', default: false },
      showIcon: { type: 'boolean', default: true },
      closable: { type: 'boolean', default: false },
      bulletPoints: { type: 'boolean', default: false },
    },
    typeConfigKeys: ['notes', 'useDefault', 'showIcon', 'closable', 'bulletPoints'],
  },

  'warning-label': {
    gelComponent: 'WarningLabel',
    importPath: '@ui/Label',
    category: 'display',
    builderLabel: 'Warning Note',
    builderDescription: 'Warning message block',
    builderIcon: 'AlertTriangle',
    colSpanDefault: 12,
    props: {
      note: { type: 'string' },
      notes: { type: 'array' },
      useDefault: { type: 'boolean', default: false },
      showIcon: { type: 'boolean', default: true },
      closable: { type: 'boolean', default: false },
      bulletPoints: { type: 'boolean', default: false },
    },
    typeConfigKeys: ['notes', 'useDefault', 'showIcon', 'closable', 'bulletPoints'],
  },

  'error-label': {
    gelComponent: 'ErrorLabel',
    importPath: '@ui/Label',
    category: 'display',
    builderLabel: 'Error Note',
    builderDescription: 'Error message display block',
    builderIcon: 'AlertCircle',
    colSpanDefault: 12,
    props: {
      message: { type: 'string', required: true },
      description: { type: 'string' },
      showIcon: { type: 'boolean', default: true },
      closable: { type: 'boolean', default: false },
    },
    typeConfigKeys: ['description', 'showIcon', 'closable'],
  },

  'success-label': {
    gelComponent: 'SuccessLabel',
    importPath: '@ui/Label',
    category: 'display',
    builderLabel: 'Success Note',
    builderDescription: 'Success message display block',
    builderIcon: 'CheckCircle',
    colSpanDefault: 12,
    props: {
      message: { type: 'string', required: true },
      description: { type: 'string' },
      showIcon: { type: 'boolean', default: true },
      closable: { type: 'boolean', default: false },
    },
    typeConfigKeys: ['description', 'showIcon', 'closable'],
  },

  'form-note': {
    gelComponent: 'FormInstructionsNote',
    importPath: '@ui/Label',
    category: 'display',
    builderLabel: 'Form Instructions',
    builderDescription: 'Styled block for form instructions',
    builderIcon: 'BookOpen',
    colSpanDefault: 12,
    props: {
      children: { type: 'string', required: true },
    },
  },

  // ── Composite / Section Blocks ──
  declaration: {
    gelComponent: 'DeclarationCheckbox',
    importPath: '@ui/Checkbox',
    category: 'special',
    builderLabel: 'Declaration',
    builderDescription: 'Terms & conditions declaration checkbox',
    builderIcon: 'CheckSquare',
    colSpanDefault: 12,
    props: {
      name: { type: 'string', required: true },
      label: { type: 'string', required: true },
      rules: { type: 'array', default: [] },
    },
  },

  'auth-person': {
    gelComponent: 'AuthPerson',
    importPath: '@ui/Section',
    category: 'special',
    builderLabel: 'Authorized Person',
    builderDescription: 'Authorized signatory / contact person block',
    builderIcon: 'UserCheck',
    colSpanDefault: 12,
    props: {
      uniqueName: { type: 'string', required: true },
      disabled: { type: 'boolean', default: false },
    },
  },

  'dept-card': {
    gelComponent: 'DepartmentCard',
    importPath: '@ui/Section',
    category: 'special',
    builderLabel: 'Department Card',
    builderDescription: 'Department applicant info card',
    builderIcon: 'Building2',
    colSpanDefault: 12,
    props: {
      uniqueName: { type: 'string', required: true },
      disabled: { type: 'boolean', default: false },
    },
  },

  'citizen-card': {
    gelComponent: 'CitizenCard',
    importPath: '@ui/Section',
    category: 'special',
    builderLabel: 'Citizen Card',
    builderDescription: 'Citizen applicant info card',
    builderIcon: 'UserCircle',
    colSpanDefault: 12,
    props: {
      uniqueName: { type: 'string', required: true },
      disabled: { type: 'boolean', default: false },
    },
  },

  // ── Modals / Overlays ──
  modal: {
    gelComponent: 'CustomModal',
    importPath: '@ui/Custom',
    category: 'special',
    builderLabel: 'Modal',
    builderDescription: 'Modal dialog with trigger button',
    builderIcon: 'Layers',
    colSpanDefault: 6,
    props: {
      title: { type: 'string', required: true },
      children: { type: 'node', required: true },
    },
  },

  drawer: {
    gelComponent: 'CustomDrawer',
    importPath: '@ui/Custom',
    category: 'special',
    builderLabel: 'Drawer',
    builderDescription: 'Side drawer panel with trigger',
    builderIcon: 'PanelRight',
    colSpanDefault: 6,
    props: {
      title: { type: 'string', required: true },
      children: { type: 'node', required: true },
    },
  },

  // ── Layout / Containers ──
  'header-divider': {
    gelComponent: 'HeaderDivider',
    importPath: '@ui/Divider',
    category: 'layout',
    builderLabel: 'Header Divider',
    builderDescription: 'Horizontal divider with section title',
    builderIcon: 'SeparatorHorizontal',
    colSpanDefault: 12,
    props: {
      title: { type: 'string', required: true },
    },
  },

  'collapsible-cols': {
    gelComponent: 'CollapsibleColumns',
    importPath: '@ui/Layout',
    category: 'layout',
    builderLabel: 'Collapsible Columns',
    builderDescription: 'Two-column layout that can collapse',
    builderIcon: 'Columns2',
    colSpanDefault: 12,
    props: {
      children: { type: 'node', required: true },
    },
  },

  card: {
    gelComponent: 'CardWithHeader',
    importPath: '@ui/Panel',
    category: 'layout',
    builderLabel: 'Card',
    builderDescription: 'Card container with visible header',
    builderIcon: 'Square',
    colSpanDefault: 12,
    props: {
      title: { type: 'string', required: true },
      children: { type: 'node', required: true },
    },
  },

  'collapsible-panel': {
    gelComponent: 'CollapsiblePanel',
    importPath: '@ui/Panel',
    category: 'layout',
    builderLabel: 'Collapsible Panel',
    builderDescription: 'Expandable / collapsible panel section',
    builderIcon: 'ChevronDown',
    colSpanDefault: 12,
    props: {
      header: { type: 'string', required: true },
      keyId: { type: 'string' },
      defaultActive: { type: 'boolean', default: true },
      children: { type: 'node', required: true },
    },
    typeConfigKeys: ['defaultActive', 'keyId'],
  },

  'collapsible-section': {
    gelComponent: 'CollapsibleSection',
    importPath: '@ui/Panel',
    category: 'layout',
    builderLabel: 'Collapsible Section',
    builderDescription: 'Collapsible section with border',
    builderIcon: 'ChevronDown',
    colSpanDefault: 12,
    props: {
      header: { type: 'string', required: true },
      keyId: { type: 'string' },
      defaultActive: { type: 'boolean', default: true },
      children: { type: 'node', required: true },
    },
    typeConfigKeys: ['defaultActive', 'keyId'],
  },

  'legend-panel': {
    gelComponent: 'LegendLeftPanel',
    importPath: '@ui/Panel',
    category: 'layout',
    builderLabel: 'Legend Panel',
    builderDescription: 'Panel with left-side legend/title',
    builderIcon: 'SidebarOpen',
    colSpanDefault: 12,
    props: {
      title: { type: 'string', required: true },
      children: { type: 'node', required: true },
    },
  },

  'info-panel': {
    gelComponent: 'InfoPanel',
    importPath: '@ui/Panel',
    category: 'layout',
    builderLabel: 'Info Panel',
    builderDescription: 'Read-only info display panel',
    builderIcon: 'Info',
    colSpanDefault: 12,
    props: {
      fields: { type: 'array', default: [], description: '[{label, value, type?, backcolor?, forecolor?, onClick?, style?}]' },
    },
  },

  // ─── @section components ───
  'bank-input': {
    gelComponent: 'BankComponent',
    importPath: '@section',
    category: 'special',
    builderLabel: 'Bank Details',
    builderDescription: 'Bank account details with IFSC search modal',
    builderIcon: 'Landmark',
    colSpanDefault: 12,
    props: {
      form: { type: 'object', required: true, description: 'AntD form instance' },
      btnName: { type: 'string', default: 'Add Bank Details' },
      label: { type: 'string', default: 'Bank Details' },
      showState: { type: 'boolean', default: false },
      accountNoFieldShow: { type: 'boolean', default: true },
      preventEdit: { type: 'boolean', default: false },
      onSelectionChanges: { type: 'function' },
    },
    typeConfigKeys: ['btnName', 'showState', 'accountNoFieldShow', 'preventEdit'],
  },

  'email-otp': {
    gelComponent: 'EmailOTPVerification',
    importPath: '@common/components/Email/OTPVerification',
    importAlias: 'EmailOTPVerification',
    category: 'special',
    builderLabel: 'Email OTP',
    builderDescription: 'Complete email OTP verification flow',
    builderIcon: 'KeyRound',
    colSpanDefault: 12,
    props: {
      form: { type: 'object', required: true },
      serviceDtlId: { type: 'string', required: true },
      statusKey: { type: 'string', required: true },
      title: { type: 'string', default: '' },
      otpLength: { type: 'number', default: 6 },
      validitySeconds: { type: 'number', default: 600 },
      showEmail: { type: 'boolean', default: false },
      onVerificationSuccess: { type: 'function' },
    },
    typeConfigKeys: ['serviceDtlId', 'statusKey', 'otpLength', 'validitySeconds', 'showEmailPanel'],
  },

  'sms-otp': {
    gelComponent: 'SMSOTPVerification',
    importPath: '@common/components/SMS/OTPVerification',
    importAlias: 'SMSOTPVerification',
    category: 'special',
    builderLabel: 'SMS OTP',
    builderDescription: 'Complete SMS OTP verification flow',
    builderIcon: 'KeyRound',
    colSpanDefault: 12,
    props: {
      form: { type: 'object', required: true },
      serviceDtlId: { type: 'string', required: true },
      statusKey: { type: 'string', required: true },
      title: { type: 'string', default: '' },
      otpLength: { type: 'number', default: 6 },
      validitySeconds: { type: 'number', default: 600 },
      showMobile: { type: 'boolean', default: false },
      onVerificationSuccess: { type: 'function' },
    },
    typeConfigKeys: ['serviceDtlId', 'statusKey', 'otpLength', 'validitySeconds', 'showMobilePanel'],
  },

  'survey-subdivision': {
    gelComponent: 'SurveySubdivision',
    importPath: '@section',
    category: 'special',
    builderLabel: 'Survey Subdivision',
    builderDescription: 'Cascading District > Taluka > Village > Survey > Subdivision dropdowns',
    builderIcon: 'MapPin',
    colSpanDefault: 12,
    props: {
      form: { type: 'object', required: true, description: 'AntD form instance' },
      uniqueName: { type: 'string', default: '' },
      talukaid: { type: 'string', default: '' },
      villageid: { type: 'string', default: '' },
      showDistrict: { type: 'boolean', default: true },
    },
    typeConfigKeys: ['uniqueName', 'talukaid', 'villageid', 'showDistrictSurvey'],
  },
};

// ─── Lookup helpers ───

/** Get registry entry for a field type */
export function getRegistryEntry(fieldType: FieldType): ComponentRegistryEntry | undefined {
  return componentRegistry[fieldType];
}

/** Get all entries for a given category */
export function getByCategory(category: ComponentRegistryEntry['category']): [FieldType, ComponentRegistryEntry][] {
  return (Object.entries(componentRegistry) as [FieldType, ComponentRegistryEntry][])
    .filter(([, entry]) => entry.category === category);
}

/** Get all field types that support data sources (API-driven) */
export function getApiCapableTypes(): FieldType[] {
  return (Object.entries(componentRegistry) as [FieldType, ComponentRegistryEntry][])
    .filter(([, entry]) => entry.supportsDataSource)
    .map(([type]) => type);
}

/** Map a builder field type to its GEL component import name */
export function resolveGelComponent(fieldType: FieldType): { component: string; importPath: string } {
  const entry = componentRegistry[fieldType];
  if (!entry) return { component: 'InputField', importPath: '@ui/Custom' };
  return { component: entry.gelComponent, importPath: entry.importPath };
}

/** Generate a unique fieldCode from a label */
export function labelToFieldCode(label: string): string {
  return label
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim()
    .split(/\s+/)
    .map((w, i) => i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join('');
}
