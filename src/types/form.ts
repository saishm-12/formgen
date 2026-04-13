// ─── Builder Field Types ───
export type FieldType =
  | 'text'
  | 'number'
  | 'textarea'
  | 'select'
  | 'multiselect'
  | 'date'
  | 'datetime'
  | 'time'
  | 'radio'
  | 'radio-clubbed'
  | 'checkbox'
  | 'toggle'
  | 'file'
  | 'email'
  | 'phone'
  | 'password'
  | 'url'
  | 'heading'
  | 'divider'
  | 'spacer'
  | 'button'
  // GEL preset types
  | 'pan'
  | 'aadhaar'
  | 'pincode'
  | 'mobile'
  | 'amount'
  | 'unit'
  | 'dob'
  | 'year-picker'
  | 'month-picker'
  | 'range-picker'
  | 'otp'
  | 'gstn'
  | 'ifsc'
  | 'computed'
  | 'repeater'
  // Additional GEL components
  | 'masked'
  | 'masked-number'
  | 'integer'
  | 'restricted-date'
  | 'photo'
  | 'common-upload'
  | 'address'
  // Input extras
  | 'number2'
  | 'captcha'
  | 'richtext'
  // Date/Time extras
  | 'date-picker'
  | 'time-picker'
  | 'inspection-calendar'
  // Display / Label blocks
  | 'title'
  | 'subtitle'
  | 'label-data'
  | 'note-label'
  | 'warning-label'
  | 'error-label'
  | 'success-label'
  | 'form-note'
  // Composite section blocks
  | 'declaration'
  | 'auth-person'
  | 'dept-card'
  | 'citizen-card'
  // Modals / Overlays
  | 'modal'
  | 'drawer'
  // Layout / Containers
  | 'header-divider'
  | 'collapsible-cols'
  | 'card'
  | 'collapsible-panel'
  | 'collapsible-section'
  | 'legend-panel'
  | 'info-panel'
  // @section components
  | 'bank-input'
  | 'email-otp'
  | 'sms-otp'
  | 'survey-subdivision';

export type ColSpan = 4 | 6 | 8 | 12;

export interface FieldOption {
  label: string;
  value: string;
}

// ─── Conditional Logic ───
export type ConditionOperator =
  | 'EQ' | 'NEQ'
  | 'GT' | 'GTE' | 'LT' | 'LTE'
  | 'IN' | 'NOT_IN'
  | 'CONTAINS'
  | 'IS_EMPTY' | 'IS_NOT_EMPTY';

export interface RuleCondition {
  id: string;
  groupNo: number;        // AND within group, OR between groups
  leftField: string;      // fieldCode to watch
  operator: ConditionOperator;
  rightValue?: string | number | boolean | string[];
  rightField?: string;    // compare against another field value
}

export type RuleActionType =
  | 'SET_VISIBLE' | 'SET_REQUIRED' | 'SET_READONLY' | 'SET_DISABLED' | 'SET_VALUE' | 'CLEAR_VALUE';

export interface RuleAction {
  id: string;
  actionType: RuleActionType;
  actionValue?: unknown;
}

export interface FieldRule {
  id: string;
  targetFieldId?: string;      // when set, rule controls a field's state
  targetSectionId?: string;    // when set, rule controls a section's visibility
  targetActionId?: string;     // when set, rule controls an action button's visibility
  name: string;
  priority: number;
  conditions: RuleCondition[];
  actions: RuleAction[];
}

// ─── Validation ───
export type ValidatorType =
  | 'REQUIRED' | 'MIN_LENGTH' | 'MAX_LENGTH' | 'REGEX'
  | 'MIN_VALUE' | 'MAX_VALUE' | 'EMAIL' | 'MOBILE'
  | 'PAN' | 'AADHAAR' | 'PINCODE' | 'DATE_MIN' | 'DATE_MAX' | 'CUSTOM';

export interface FieldValidator {
  id: string;
  type: ValidatorType;
  value?: { value?: number; pattern?: string; fn?: string };
  message: string;
}

// ─── API Data Source ───
export type DataSourceType = 'static' | 'api' | 'lookup';

export interface DataSource {
  type: DataSourceType;
  // Static options
  options?: FieldOption[];
  // API configuration
  url?: string;
  method?: 'GET' | 'POST';
  labelKey?: string;
  valueKey?: string;
  // Depends-on (cascading dropdowns)
  dependsOn?: string[];    // field codes
  // Headers & params
  headers?: Record<string, string>;
  params?: Record<string, string>;
}

// ─── Type Config (field-type-specific settings) ───
export interface TypeConfig {
  // Number / Amount / Unit / SpaceCompactField
  precision?: number;
  min?: number;
  max?: number;
  minValue?: number;
  maxValue?: number;
  addon?: string;
  addonPosition?: 'left' | 'right';
  commaFormat?: boolean;
  numbersOnly?: boolean;
  // TextArea / Input
  rows?: number;
  maxLength?: number;
  prefix?: string;
  // Date
  displayFormat?: string;
  disablePast?: boolean;
  disableFuture?: boolean;
  minDate?: string;   // supports "today", "today+5d", "today-1y", "today+3m"
  maxDate?: string;   // same string syntax
  // Year Picker
  fromYear?: number;
  toYear?: number;
  // OTP
  length?: number;
  // Radio/Checkbox
  vertical?: boolean;
  // Upload / SelectFileUpload
  maxSelectCount?: number;
  maxSize?: string;
  minSize?: string;
  allowedExtensions?: string;
  note?: string;          // note text below upload
  previewyn?: boolean;    // show file preview after upload
  buttonText?: string;    // custom upload button label
  tokenYN?: boolean;      // whether upload uses token-based auth
  uploadYN?: boolean;     // whether file is actually uploaded or just recorded
  // DOB
  showAge?: boolean;
  // Masked Input
  onlyDigits?: boolean;   // restrict to digits only (default true)
  allowCopy?: boolean;    // allow copy of masked text (default false)
  allowPaste?: boolean;   // allow paste into masked field (default false)
  // HeaderDivider
  BtnName?: string;       // label for the right-side action button
  compact?: boolean;      // compact mode (smaller height)
  // Collapsible containers
  defaultActive?: boolean; // expanded by default
  keyId?: string;          // unique collapse key
  // Label display types
  level?: number;          // heading level (1-5) for TitleLabel
  notes?: string[];        // array of note strings
  useDefault?: boolean;    // use default content
  showIcon?: boolean;      // show icon in label
  closable?: boolean;      // allow dismissing the label
  bulletPoints?: boolean;  // render notes as bullet list
  description?: string;    // additional description text
  // Address block (AddressComponent)
  showHouseNo?: boolean;
  showAddress?: boolean;
  showDistrict?: boolean;
  showState?: boolean;
  showTaluka?: boolean;
  showVillageCity?: boolean;
  showPincode?: boolean;
  showCountry?: boolean;
  showPreview?: boolean;
  // BankComponent
  btnName?: string;
  accountNoFieldShow?: boolean;
  preventEdit?: boolean;
  // SurveySubdivision
  uniqueName?: string;
  talukaid?: string;
  villageid?: string;
  showDistrictSurvey?: boolean;
  // OTP sections
  serviceDtlId?: string;
  statusKey?: string;
  otpLength?: number;
  validitySeconds?: number;
  resendInterval?: number;
  maxAttempts?: number;
  showEmailPanel?: boolean;
  showMobilePanel?: boolean;
  // Input text case transform
  textCase?: 'uppercase' | 'lowercase' | null;
  // Number: allow zero as a valid value
  allowZero?: boolean;
  // DOB: minimum age restriction (years)
  allowedyears?: number;
  // Upload extras
  showFilename?: boolean;
  validateFileName?: boolean;
  expectedFileName?: string;
  // Dropdown / Select
  allowClear?: boolean;
}

// ─── Button Modal ───
export interface ButtonModal {
  enabled: boolean;
  title: string;
  fields: Field[];
}

// ─── Field Definition ───
export interface Field {
  id: string;
  type: FieldType;
  label: string;
  fieldCode?: string;      // unique code for state management (auto-generated from label)
  colSpan: ColSpan;
  placeholder?: string;
  unit?: string;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  tooltip?: string;
  helpText?: string;
  defaultValue?: unknown;

  // Options for select, radio, checkbox
  options?: FieldOption[];
  dataSource?: DataSource;

  // Type-specific config
  typeConfig?: TypeConfig;

  // Validators
  validators?: FieldValidator[];

  // Button specific
  buttonVariant?: 'primary' | 'secondary' | 'outline';
  buttonModal?: ButtonModal;

  // Heading specific
  headingLevel?: 'h3' | 'h4' | 'h5';
}

// ─── Repeater (Grid + Modal pattern) ───
// Emits GEL's <UI.Table.ModalDataTable> — the canonical child-entity collection
// pattern used across every dept in the reference codebase.
export type RepeaterAction = 'edit' | 'delete' | 'view';

export interface RepeaterColumn {
  title: string;        // grid header label
  dataIndex: string;    // matches fieldCode of a field in section.fields
  align?: 'left' | 'right' | 'center';
}

export interface RepeaterConfig {
  // Labels shown in the grid header, add button, and modal
  addButtonLabel: string;      // e.g. "Add Education Details"
  modalTitle: string;          // e.g. "Education Details"
  modalWidth?: string;         // e.g. "80%"  (default)

  // Actions available on each row. rowActionRules can narrow per-row.
  allowedActions: RepeaterAction[];

  // Which section.fields to HIDE from the grid (still editable in modal).
  // Values are fieldCodes. Empty = show all fields as columns.
  excludedColumns: string[];

  // Explicit column override. If non-empty, used instead of auto-derivation
  // from section.fields. Each dataIndex should match a fieldCode.
  columns?: RepeaterColumn[];

  // Grid options (pass-through to Table)
  filterDisable: boolean;      // default true — matches reference pattern
  showAddButton: boolean;      // default true
  controlled: boolean;         // default true
  pageSize?: number;           // default 5

  // API integration — keys used with loadingMap/errorMap in emitted code.
  // Optional; when omitted the repeater works in pure-client mode.
  apiKeys?: {
    populate?: string;         // fetch existing rows
    save?: string;             // insert/update row
    delete?: string;           // delete row
  };

  // Empty-state message below the grid
  emptyTextMsg?: string;

  // Modal footer button visibility — matches GEL's Save & Add More / Save & Close pattern.
  // "Save & Add More" is hidden in edit mode automatically (reference behavior).
  showSaveAndClose: boolean;     // default true
  showSaveAndAddMore: boolean;   // default true
  showClose: boolean;            // default true  (Cancel button)
}

// ─── Section ───
export interface Section {
  id: string;
  title: string;
  description?: string;
  repeatable: boolean;
  // When repeatable=true, this drives the <UI.Table.ModalDataTable> emission.
  // Absent config on a repeatable section = defaults applied at codegen time.
  repeaterConfig?: RepeaterConfig;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  colSpan: ColSpan;
  fields: Field[];
}

// ─── Action Button ───
export interface ActionButton {
  id: string;
  label: string;
  type: 'button' | 'submit';
  variant: 'primary' | 'secondary' | 'outline';
}

// ─── Applicant ───
export type ApplicantType = 'individual' | 'company';

export interface ApplicantCard {
  enabled: boolean;
  type: ApplicantType;
  fields: {
    name: string;
    addressLine1: string;
    addressLine2: string;
    phone: string;
    email: string;
    badge: string;
    companyName: string;
    designation: string;
    gstNumber: string;
  };
}

// ─── Info Banner ───
export interface InfoBanner {
  enabled: boolean;
  lines: string[];
}

// ─── Tab / Page ───
export interface Tab {
  id: string;
  name: string;
  sections: Section[];
  actions: ActionButton[];
  rules: FieldRule[];       // rules scoped to this tab
}

// ─── Form State ───
export interface FormState {
  formName: string;
  serviceId: string;
  tabs: Tab[];
  activeTabId: string;
  applicantCard: ApplicantCard;
  infoBanner: InfoBanner;
  globalRules: FieldRule[];  // rules that span across tabs
}

// ─── Insert Position ───
export type ComponentCategory = 'section' | 'field' | 'action';

export interface InsertPosition {
  tabId: string;
  sectionId?: string;
  fieldIndex?: number;
  sectionIndex?: number;
}
