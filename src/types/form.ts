export type FieldType =
  | 'text'
  | 'number'
  | 'textarea'
  | 'select'
  | 'multiselect'
  | 'date'
  | 'time'
  | 'radio'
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
  | 'button';

export type ColSpan = 4 | 6 | 8 | 12;

export interface FieldOption {
  label: string;
  value: string;
}

// A modal that a button can open, containing its own fields
export interface ButtonModal {
  enabled: boolean;
  title: string;
  fields: Field[];
}

export interface Field {
  id: string;
  type: FieldType;
  label: string;
  colSpan: ColSpan;
  placeholder?: string;
  unit?: string;
  required?: boolean;
  options?: FieldOption[];
  buttonVariant?: 'primary' | 'secondary' | 'outline';
  buttonModal?: ButtonModal;
  headingLevel?: 'h3' | 'h4' | 'h5';
}

export interface Section {
  id: string;
  title: string;
  repeatable: boolean;
  colSpan: ColSpan;
  fields: Field[];
}

export interface ActionButton {
  id: string;
  label: string;
  type: 'button' | 'submit';
  variant: 'primary' | 'secondary' | 'outline';
}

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

export interface InfoBanner {
  enabled: boolean;
  lines: string[];
}

export interface Tab {
  id: string;
  name: string;
  sections: Section[];
  actions: ActionButton[];
}

export interface FormState {
  formName: string;
  tabs: Tab[];
  activeTabId: string;
  applicantCard: ApplicantCard;
  infoBanner: InfoBanner;
}

export type ComponentCategory = 'section' | 'field' | 'action';

export interface InsertPosition {
  tabId: string;
  sectionId?: string;
  fieldIndex?: number;
  sectionIndex?: number;
}
