import { create } from 'zustand';
import type {
  Tab, Section, Field, ActionButton, ColSpan, FieldType,
  FormState, ApplicantCard, InfoBanner,
} from '../types/form';

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

const defaultTab: Tab = {
  id: generateId(),
  name: 'General',
  sections: [],
  actions: [
    { id: generateId(), label: 'Save & Proceed', type: 'submit', variant: 'primary' },
  ],
};

const defaultApplicantCard: ApplicantCard = {
  enabled: false,
  type: 'individual',
  fields: {
    name: 'Applicant Name',
    badge: 'Individual',
    addressLine1: '',
    addressLine2: '',
    phone: '****1234',
    email: 'xx***@xyz.com',
    companyName: '',
    designation: '',
    gstNumber: '',
  },
};

const defaultInfoBanner: InfoBanner = {
  enabled: false,
  lines: [
    'Your applicant profile must be created to apply for this service',
    'Fill appropriate form details and upload required documents',
    'Submit the application and note the acknowledgement no. for application tracking.',
  ],
};

interface FormStore extends FormState {
  // Tab actions
  addTab: (name?: string) => void;
  removeTab: (tabId: string) => void;
  renameTab: (tabId: string, name: string) => void;
  setActiveTab: (tabId: string) => void;

  // Section actions
  addSection: (tabId: string, sectionIndex?: number, repeatable?: boolean) => void;
  removeSection: (tabId: string, sectionId: string) => void;
  updateSectionTitle: (tabId: string, sectionId: string, title: string) => void;
  resizeSection: (tabId: string, sectionId: string) => void;
  setSectionColSpan: (tabId: string, sectionId: string, colSpan: ColSpan) => void;

  // Field actions
  addField: (tabId: string, sectionId: string, fieldType: FieldType, fieldIndex?: number) => void;
  removeField: (tabId: string, sectionId: string, fieldId: string) => void;
  updateField: (tabId: string, sectionId: string, fieldId: string, updates: Partial<Field>) => void;
  resizeField: (tabId: string, sectionId: string, fieldId: string) => void;
  setFieldColSpan: (tabId: string, sectionId: string, fieldId: string, colSpan: ColSpan) => void;
  addFieldOption: (tabId: string, sectionId: string, fieldId: string) => void;
  removeFieldOption: (tabId: string, sectionId: string, fieldId: string, optionIndex: number) => void;
  updateFieldOption: (tabId: string, sectionId: string, fieldId: string, optionIndex: number, updates: Partial<{ label: string; value: string }>) => void;

  // Button modal actions
  toggleButtonModal: (tabId: string, sectionId: string, fieldId: string) => void;
  addButtonModalField: (tabId: string, sectionId: string, buttonFieldId: string, fieldType: FieldType) => void;
  removeButtonModalField: (tabId: string, sectionId: string, buttonFieldId: string, modalFieldId: string) => void;
  updateButtonModalField: (tabId: string, sectionId: string, buttonFieldId: string, modalFieldId: string, updates: Partial<Field>) => void;
  updateButtonModalTitle: (tabId: string, sectionId: string, buttonFieldId: string, title: string) => void;

  // Action button actions
  addAction: (tabId: string, action: Omit<ActionButton, 'id'>) => void;
  removeAction: (tabId: string, actionId: string) => void;
  updateAction: (tabId: string, actionId: string, updates: Partial<ActionButton>) => void;

  // Form-level actions
  setFormName: (name: string) => void;
  toggleApplicantCard: () => void;
  updateApplicantCard: (updates: Partial<ApplicantCard>) => void;
  updateApplicantCardFields: (updates: Partial<ApplicantCard['fields']>) => void;
  toggleInfoBanner: () => void;
  updateInfoBannerLine: (index: number, text: string) => void;
  addInfoBannerLine: () => void;
  removeInfoBannerLine: (index: number) => void;

  getActiveTab: () => Tab | undefined;
}

const FIELD_LABELS: Record<FieldType, string> = {
  text: 'Text Input',
  number: 'Number Input',
  textarea: 'Text Area',
  select: 'Dropdown',
  multiselect: 'Multi-Select',
  date: 'Date Picker',
  time: 'Time Picker',
  radio: 'Radio Group',
  checkbox: 'Checkbox',
  toggle: 'Toggle Switch',
  file: 'File Upload',
  email: 'Email Input',
  phone: 'Phone Input',
  password: 'Password',
  url: 'URL Input',
  heading: 'Heading',
  divider: 'Divider',
  spacer: 'Spacer',
  button: 'Button',
};

const OPTION_TYPES = new Set<FieldType>(['select', 'multiselect', 'radio', 'checkbox']);

export const useFormStore = create<FormStore>((set, get) => ({
  formName: 'Untitled Form',
  tabs: [defaultTab],
  activeTabId: defaultTab.id,
  applicantCard: defaultApplicantCard,
  infoBanner: defaultInfoBanner,

  // Tab actions
  addTab: (name) => {
    const newTab: Tab = {
      id: generateId(),
      name: name ?? `Tab ${get().tabs.length + 1}`,
      sections: [],
      actions: [
        { id: generateId(), label: 'Previous', type: 'button', variant: 'outline' },
        { id: generateId(), label: 'Save & Proceed', type: 'submit', variant: 'primary' },
      ],
    };
    set((state) => ({
      tabs: [...state.tabs, newTab],
      activeTabId: newTab.id,
    }));
  },

  removeTab: (tabId) => {
    set((state) => {
      if (state.tabs.length <= 1) return state;
      const filtered = state.tabs.filter((t) => t.id !== tabId);
      const activeTabId = state.activeTabId === tabId ? filtered[0].id : state.activeTabId;
      return { tabs: filtered, activeTabId };
    });
  },

  renameTab: (tabId, name) => {
    set((state) => ({
      tabs: state.tabs.map((t) => (t.id === tabId ? { ...t, name } : t)),
    }));
  },

  setActiveTab: (tabId) => set({ activeTabId: tabId }),

  // Section actions
  addSection: (tabId, sectionIndex, repeatable = false) => {
    const newSection: Section = {
      id: generateId(),
      title: repeatable ? 'Repeatable Section' : 'New Section',
      repeatable,
      colSpan: 12,
      fields: [],
    };
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        const sections = [...tab.sections];
        if (sectionIndex !== undefined) {
          sections.splice(sectionIndex, 0, newSection);
        } else {
          sections.push(newSection);
        }
        return { ...tab, sections };
      }),
    }));
  },

  removeSection: (tabId, sectionId) => {
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        return { ...tab, sections: tab.sections.filter((s) => s.id !== sectionId) };
      }),
    }));
  },

  updateSectionTitle: (tabId, sectionId, title) => {
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        return {
          ...tab,
          sections: tab.sections.map((s) => (s.id === sectionId ? { ...s, title } : s)),
        };
      }),
    }));
  },

  resizeSection: (tabId, sectionId) => {
    const cycle: Record<ColSpan, ColSpan> = { 4: 6, 6: 8, 8: 12, 12: 4 };
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        return {
          ...tab,
          sections: tab.sections.map((s) =>
            s.id === sectionId ? { ...s, colSpan: cycle[s.colSpan] } : s
          ),
        };
      }),
    }));
  },

  setSectionColSpan: (tabId, sectionId, colSpan) => {
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        return {
          ...tab,
          sections: tab.sections.map((s) =>
            s.id === sectionId ? { ...s, colSpan } : s
          ),
        };
      }),
    }));
  },

  // Field actions
  addField: (tabId, sectionId, fieldType, fieldIndex) => {
    const isLayoutOnly = fieldType === 'spacer' || fieldType === 'divider' || fieldType === 'heading';
    const isButton = fieldType === 'button';
    const hasOptions = OPTION_TYPES.has(fieldType);
    const defaultOptions = hasOptions
      ? [{ label: 'Option 1', value: 'option1' }, { label: 'Option 2', value: 'option2' }, { label: 'Option 3', value: 'option3' }]
      : undefined;

    const colSpan: ColSpan = (fieldType === 'divider' || fieldType === 'heading') ? 12
      : fieldType === 'textarea' ? 8
      : fieldType === 'file' ? 6
      : 4;

    const newField: Field = {
      id: generateId(),
      type: fieldType,
      label: isLayoutOnly && fieldType !== 'heading' ? '' : FIELD_LABELS[fieldType],
      colSpan,
      placeholder: (isLayoutOnly || isButton) ? undefined : `Enter ${FIELD_LABELS[fieldType].toLowerCase()}...`,
      options: defaultOptions,
      buttonVariant: isButton ? 'outline' : undefined,
      buttonModal: isButton ? { enabled: false, title: 'Details', fields: [] } : undefined,
      headingLevel: fieldType === 'heading' ? 'h4' : undefined,
    };
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        return {
          ...tab,
          sections: tab.sections.map((section) => {
            if (section.id !== sectionId) return section;
            const fields = [...section.fields];
            if (fieldIndex !== undefined) {
              fields.splice(fieldIndex, 0, newField);
            } else {
              fields.push(newField);
            }
            return { ...section, fields };
          }),
        };
      }),
    }));
  },

  removeField: (tabId, sectionId, fieldId) => {
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        return {
          ...tab,
          sections: tab.sections.map((section) => {
            if (section.id !== sectionId) return section;
            return { ...section, fields: section.fields.filter((f) => f.id !== fieldId) };
          }),
        };
      }),
    }));
  },

  updateField: (tabId, sectionId, fieldId, updates) => {
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        return {
          ...tab,
          sections: tab.sections.map((section) => {
            if (section.id !== sectionId) return section;
            return {
              ...section,
              fields: section.fields.map((f) => (f.id === fieldId ? { ...f, ...updates } : f)),
            };
          }),
        };
      }),
    }));
  },

  resizeField: (tabId, sectionId, fieldId) => {
    const cycle: Record<ColSpan, ColSpan> = { 4: 6, 6: 8, 8: 12, 12: 4 };
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        return {
          ...tab,
          sections: tab.sections.map((section) => {
            if (section.id !== sectionId) return section;
            return {
              ...section,
              fields: section.fields.map((f) =>
                f.id === fieldId ? { ...f, colSpan: cycle[f.colSpan] } : f
              ),
            };
          }),
        };
      }),
    }));
  },

  setFieldColSpan: (tabId, sectionId, fieldId, colSpan) => {
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        return {
          ...tab,
          sections: tab.sections.map((section) => {
            if (section.id !== sectionId) return section;
            return {
              ...section,
              fields: section.fields.map((f) =>
                f.id === fieldId ? { ...f, colSpan } : f
              ),
            };
          }),
        };
      }),
    }));
  },

  // Field option actions (for radio, checkbox, select, multiselect)
  addFieldOption: (tabId, sectionId, fieldId) => {
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        return {
          ...tab,
          sections: tab.sections.map((section) => {
            if (section.id !== sectionId) return section;
            return {
              ...section,
              fields: section.fields.map((f) => {
                if (f.id !== fieldId) return f;
                const opts = f.options ?? [];
                return { ...f, options: [...opts, { label: `Option ${opts.length + 1}`, value: `option${opts.length + 1}` }] };
              }),
            };
          }),
        };
      }),
    }));
  },

  removeFieldOption: (tabId, sectionId, fieldId, optionIndex) => {
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        return {
          ...tab,
          sections: tab.sections.map((section) => {
            if (section.id !== sectionId) return section;
            return {
              ...section,
              fields: section.fields.map((f) => {
                if (f.id !== fieldId) return f;
                return { ...f, options: f.options?.filter((_, i) => i !== optionIndex) };
              }),
            };
          }),
        };
      }),
    }));
  },

  updateFieldOption: (tabId, sectionId, fieldId, optionIndex, updates) => {
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        return {
          ...tab,
          sections: tab.sections.map((section) => {
            if (section.id !== sectionId) return section;
            return {
              ...section,
              fields: section.fields.map((f) => {
                if (f.id !== fieldId) return f;
                return {
                  ...f,
                  options: f.options?.map((opt, i) => i === optionIndex ? { ...opt, ...updates } : opt),
                };
              }),
            };
          }),
        };
      }),
    }));
  },

  // Button modal actions
  toggleButtonModal: (tabId, sectionId, fieldId) => {
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        return {
          ...tab,
          sections: tab.sections.map((section) => {
            if (section.id !== sectionId) return section;
            return {
              ...section,
              fields: section.fields.map((f) => {
                if (f.id !== fieldId || !f.buttonModal) return f;
                return { ...f, buttonModal: { ...f.buttonModal, enabled: !f.buttonModal.enabled } };
              }),
            };
          }),
        };
      }),
    }));
  },

  addButtonModalField: (tabId, sectionId, buttonFieldId, fieldType) => {
    const newField: Field = {
      id: generateId(),
      type: fieldType,
      label: FIELD_LABELS[fieldType] ?? fieldType,
      colSpan: 4,
      placeholder: `Enter ${(FIELD_LABELS[fieldType] ?? fieldType).toLowerCase()}...`,
      options: OPTION_TYPES.has(fieldType)
        ? [{ label: 'Option 1', value: 'option1' }, { label: 'Option 2', value: 'option2' }]
        : undefined,
    };
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        return {
          ...tab,
          sections: tab.sections.map((section) => {
            if (section.id !== sectionId) return section;
            return {
              ...section,
              fields: section.fields.map((f) => {
                if (f.id !== buttonFieldId || !f.buttonModal) return f;
                return { ...f, buttonModal: { ...f.buttonModal, fields: [...f.buttonModal.fields, newField] } };
              }),
            };
          }),
        };
      }),
    }));
  },

  removeButtonModalField: (tabId, sectionId, buttonFieldId, modalFieldId) => {
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        return {
          ...tab,
          sections: tab.sections.map((section) => {
            if (section.id !== sectionId) return section;
            return {
              ...section,
              fields: section.fields.map((f) => {
                if (f.id !== buttonFieldId || !f.buttonModal) return f;
                return { ...f, buttonModal: { ...f.buttonModal, fields: f.buttonModal.fields.filter((mf) => mf.id !== modalFieldId) } };
              }),
            };
          }),
        };
      }),
    }));
  },

  updateButtonModalField: (tabId, sectionId, buttonFieldId, modalFieldId, updates) => {
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        return {
          ...tab,
          sections: tab.sections.map((section) => {
            if (section.id !== sectionId) return section;
            return {
              ...section,
              fields: section.fields.map((f) => {
                if (f.id !== buttonFieldId || !f.buttonModal) return f;
                return {
                  ...f,
                  buttonModal: {
                    ...f.buttonModal,
                    fields: f.buttonModal.fields.map((mf) => mf.id === modalFieldId ? { ...mf, ...updates } : mf),
                  },
                };
              }),
            };
          }),
        };
      }),
    }));
  },

  updateButtonModalTitle: (tabId, sectionId, buttonFieldId, title) => {
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        return {
          ...tab,
          sections: tab.sections.map((section) => {
            if (section.id !== sectionId) return section;
            return {
              ...section,
              fields: section.fields.map((f) => {
                if (f.id !== buttonFieldId || !f.buttonModal) return f;
                return { ...f, buttonModal: { ...f.buttonModal, title } };
              }),
            };
          }),
        };
      }),
    }));
  },

  // Action button actions
  addAction: (tabId, action) => {
    const newAction: ActionButton = { ...action, id: generateId() };
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        return { ...tab, actions: [...tab.actions, newAction] };
      }),
    }));
  },

  removeAction: (tabId, actionId) => {
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        return { ...tab, actions: tab.actions.filter((a) => a.id !== actionId) };
      }),
    }));
  },

  updateAction: (tabId, actionId, updates) => {
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        return {
          ...tab,
          actions: tab.actions.map((a) => (a.id === actionId ? { ...a, ...updates } : a)),
        };
      }),
    }));
  },

  // Form-level actions
  setFormName: (name) => set({ formName: name }),

  toggleApplicantCard: () => {
    set((state) => ({
      applicantCard: { ...state.applicantCard, enabled: !state.applicantCard.enabled },
    }));
  },

  updateApplicantCard: (updates) => {
    set((state) => ({
      applicantCard: { ...state.applicantCard, ...updates },
    }));
  },

  updateApplicantCardFields: (updates) => {
    set((state) => ({
      applicantCard: {
        ...state.applicantCard,
        fields: { ...state.applicantCard.fields, ...updates },
      },
    }));
  },

  toggleInfoBanner: () => {
    set((state) => ({
      infoBanner: { ...state.infoBanner, enabled: !state.infoBanner.enabled },
    }));
  },

  updateInfoBannerLine: (index, text) => {
    set((state) => {
      const lines = [...state.infoBanner.lines];
      lines[index] = text;
      return { infoBanner: { ...state.infoBanner, lines } };
    });
  },

  addInfoBannerLine: () => {
    set((state) => ({
      infoBanner: { ...state.infoBanner, lines: [...state.infoBanner.lines, 'New instruction line'] },
    }));
  },

  removeInfoBannerLine: (index) => {
    set((state) => ({
      infoBanner: { ...state.infoBanner, lines: state.infoBanner.lines.filter((_, i) => i !== index) },
    }));
  },

  getActiveTab: () => {
    const state = get();
    return state.tabs.find((t) => t.id === state.activeTabId);
  },
}));
