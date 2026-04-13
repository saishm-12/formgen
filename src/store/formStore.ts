import { create } from 'zustand';
import type {
  Tab, Section, Field, ActionButton, ColSpan, FieldType,
  FormState, ApplicantCard, InfoBanner, FieldRule, FieldValidator,
  DataSource,
} from '../types/form';
import { componentRegistry } from '../registry/componentRegistry';

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

// ─── Selection State ───
export interface FieldSelection {
  tabId: string;
  sectionId: string;
  fieldId: string;
}

const defaultTab: Tab = {
  id: generateId(),
  name: 'General',
  sections: [],
  actions: [
    { id: generateId(), label: 'Save & Proceed', type: 'submit', variant: 'primary' },
  ],
  rules: [],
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
  // ── Selection ──
  selectedField: FieldSelection | null;
  selectField: (tabId: string, sectionId: string, fieldId: string) => void;
  clearSelection: () => void;

  // Tab actions
  addTab: (name?: string) => void;
  removeTab: (tabId: string) => void;
  renameTab: (tabId: string, name: string) => void;
  setActiveTab: (tabId: string) => void;
  reorderTabs: (fromIndex: number, toIndex: number) => void;
  duplicateTab: (tabId: string) => void;

  // Section actions
  addSection: (tabId: string, sectionIndex?: number, repeatable?: boolean) => void;
  removeSection: (tabId: string, sectionId: string) => void;
  updateSectionTitle: (tabId: string, sectionId: string, title: string) => void;
  updateSection: (tabId: string, sectionId: string, updates: Partial<Section>) => void;
  resizeSection: (tabId: string, sectionId: string) => void;
  setSectionColSpan: (tabId: string, sectionId: string, colSpan: ColSpan) => void;
  reorderSections: (tabId: string, fromIndex: number, toIndex: number) => void;

  // Field actions
  addField: (tabId: string, sectionId: string, fieldType: FieldType, fieldIndex?: number) => void;
  removeField: (tabId: string, sectionId: string, fieldId: string) => void;
  updateField: (tabId: string, sectionId: string, fieldId: string, updates: Partial<Field>) => void;
  resizeField: (tabId: string, sectionId: string, fieldId: string) => void;
  setFieldColSpan: (tabId: string, sectionId: string, fieldId: string, colSpan: ColSpan) => void;
  addFieldOption: (tabId: string, sectionId: string, fieldId: string) => void;
  removeFieldOption: (tabId: string, sectionId: string, fieldId: string, optionIndex: number) => void;
  updateFieldOption: (tabId: string, sectionId: string, fieldId: string, optionIndex: number, updates: Partial<{ label: string; value: string }>) => void;
  reorderFields: (tabId: string, sectionId: string, fromIndex: number, toIndex: number) => void;
  moveFieldToSection: (fromTabId: string, fromSectionId: string, fieldId: string, toTabId: string, toSectionId: string, toIndex: number) => void;

  // Button modal actions
  toggleButtonModal: (tabId: string, sectionId: string, fieldId: string) => void;
  addButtonModalField: (tabId: string, sectionId: string, buttonFieldId: string, fieldType: FieldType) => void;
  removeButtonModalField: (tabId: string, sectionId: string, buttonFieldId: string, modalFieldId: string) => void;
  updateButtonModalField: (tabId: string, sectionId: string, buttonFieldId: string, modalFieldId: string, updates: Partial<Field>) => void;
  updateButtonModalTitle: (tabId: string, sectionId: string, buttonFieldId: string, title: string) => void;

  // ── Validation CRUD ──
  addFieldValidator: (tabId: string, sectionId: string, fieldId: string, validator: Omit<FieldValidator, 'id'>) => void;
  updateFieldValidator: (tabId: string, sectionId: string, fieldId: string, validatorId: string, updates: Partial<FieldValidator>) => void;
  removeFieldValidator: (tabId: string, sectionId: string, fieldId: string, validatorId: string) => void;

  // ── Conditional Rules CRUD ──
  addRule: (tabId: string, rule: Omit<FieldRule, 'id'>) => void;
  updateRule: (tabId: string, ruleId: string, updates: Partial<FieldRule>) => void;
  removeRule: (tabId: string, ruleId: string) => void;

  // ── Data Source ──
  updateFieldDataSource: (tabId: string, sectionId: string, fieldId: string, dataSource: DataSource | undefined) => void;

  // Action button actions
  addAction: (tabId: string, action: Omit<ActionButton, 'id'>) => void;
  removeAction: (tabId: string, actionId: string) => void;
  updateAction: (tabId: string, actionId: string, updates: Partial<ActionButton>) => void;

  // Form-level actions
  setFormName: (name: string) => void;
  setServiceId: (id: string) => void;
  toggleApplicantCard: () => void;
  updateApplicantCard: (updates: Partial<ApplicantCard>) => void;
  updateApplicantCardFields: (updates: Partial<ApplicantCard['fields']>) => void;
  toggleInfoBanner: () => void;
  updateInfoBannerLine: (index: number, text: string) => void;
  addInfoBannerLine: () => void;
  removeInfoBannerLine: (index: number) => void;

  getActiveTab: () => Tab | undefined;
  getSelectedField: () => { field: Field; tab: Tab; section: Section } | null;
  getAllFields: () => { field: Field; tabId: string; sectionId: string }[];

  // ── Template / Import ──
  loadFormState: (newState: Partial<FormState>) => void;
}

function getFieldLabel(fieldType: FieldType): string {
  const entry = componentRegistry[fieldType];
  return entry?.builderLabel ?? fieldType;
}

const OPTION_TYPES = new Set<FieldType>(['select', 'multiselect', 'radio', 'checkbox']);

// ─── Helper: deep-update a field inside the tab tree ───
function updateFieldInTabs(
  tabs: Tab[],
  tabId: string,
  sectionId: string,
  fieldId: string,
  updater: (field: Field) => Field,
): Tab[] {
  return tabs.map((tab) => {
    if (tab.id !== tabId) return tab;
    return {
      ...tab,
      sections: tab.sections.map((sec) => {
        if (sec.id !== sectionId) return sec;
        return { ...sec, fields: sec.fields.map((f) => (f.id === fieldId ? updater(f) : f)) };
      }),
    };
  });
}

export const useFormStore = create<FormStore>((set, get) => ({
  formName: 'Untitled Form',
  serviceId: '',
  tabs: [defaultTab],
  activeTabId: defaultTab.id,
  applicantCard: defaultApplicantCard,
  infoBanner: defaultInfoBanner,
  globalRules: [],

  // ── Selection ──
  selectedField: null,
  selectField: (tabId, sectionId, fieldId) => set({ selectedField: { tabId, sectionId, fieldId } }),
  clearSelection: () => set({ selectedField: null }),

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
      rules: [],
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

  reorderTabs: (fromIndex, toIndex) => {
    set((state) => {
      const tabs = [...state.tabs];
      const [moved] = tabs.splice(fromIndex, 1);
      tabs.splice(toIndex, 0, moved);
      return { tabs };
    });
  },

  duplicateTab: (tabId) => {
    set((state) => {
      const source = state.tabs.find((t) => t.id === tabId);
      if (!source) return state;
      const cloneField = (f: Field): Field => ({ ...f, id: generateId(), options: f.options ? [...f.options] : undefined });
      const newTab: Tab = {
        ...source,
        id: generateId(),
        name: `${source.name} (Copy)`,
        sections: source.sections.map((s) => ({
          ...s,
          id: generateId(),
          fields: s.fields.map(cloneField),
        })),
        actions: source.actions.map((a) => ({ ...a, id: generateId() })),
        rules: source.rules.map((r) => ({ ...r, id: generateId() })),
      };
      const idx = state.tabs.findIndex((t) => t.id === tabId);
      const tabs = [...state.tabs];
      tabs.splice(idx + 1, 0, newTab);
      return { tabs, activeTabId: newTab.id };
    });
  },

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

  updateSection: (tabId, sectionId, updates) => {
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        return {
          ...tab,
          sections: tab.sections.map((s) => (s.id === sectionId ? { ...s, ...updates } : s)),
        };
      }),
    }));
  },

  reorderSections: (tabId, fromIndex, toIndex) => {
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        const sections = [...tab.sections];
        const [moved] = sections.splice(fromIndex, 1);
        sections.splice(toIndex, 0, moved);
        return { ...tab, sections };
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
          : (fieldType === 'address' || fieldType === 'bank-input' || fieldType === 'survey-subdivision'
            || fieldType === 'email-otp' || fieldType === 'sms-otp') ? 12
            : 4;

    const newField: Field = {
      id: generateId(),
      type: fieldType,
      label: isLayoutOnly && fieldType !== 'heading' ? '' : getFieldLabel(fieldType),
      colSpan,
      placeholder: undefined,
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
              fields: section.fields.map((f) => {
                if (f.id !== fieldId) return f;
                const merged = { ...f, ...updates };
                // Deep-merge typeConfig so partial updates don't wipe other keys
                if (updates.typeConfig) {
                  merged.typeConfig = { ...(f.typeConfig || {}), ...updates.typeConfig };
                }
                return merged;
              }),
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

  reorderFields: (tabId, sectionId, fromIndex, toIndex) => {
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        return {
          ...tab,
          sections: tab.sections.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const fields = [...sec.fields];
            const [moved] = fields.splice(fromIndex, 1);
            fields.splice(toIndex, 0, moved);
            return { ...sec, fields };
          }),
        };
      }),
    }));
  },

  moveFieldToSection: (fromTabId, fromSectionId, fieldId, toTabId, toSectionId, toIndex) => {
    set((state) => {
      let movedField: Field | undefined;
      const tabs = state.tabs.map((tab) => {
        if (tab.id !== fromTabId) return tab;
        return {
          ...tab,
          sections: tab.sections.map((sec) => {
            if (sec.id !== fromSectionId) return sec;
            const field = sec.fields.find((f) => f.id === fieldId);
            if (field) movedField = field;
            return { ...sec, fields: sec.fields.filter((f) => f.id !== fieldId) };
          }),
        };
      });
      if (!movedField) return state;
      return {
        tabs: tabs.map((tab) => {
          if (tab.id !== toTabId) return tab;
          return {
            ...tab,
            sections: tab.sections.map((sec) => {
              if (sec.id !== toSectionId) return sec;
              const fields = [...sec.fields];
              fields.splice(toIndex, 0, movedField!);
              return { ...sec, fields };
            }),
          };
        }),
      };
    });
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
      label: getFieldLabel(fieldType),
      colSpan: 4,
      placeholder: undefined,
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
  setServiceId: (id) => set({ serviceId: id }),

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

  // ── Validation CRUD ──
  addFieldValidator: (tabId, sectionId, fieldId, validator) => {
    set((state) => ({
      tabs: updateFieldInTabs(state.tabs, tabId, sectionId, fieldId, (f) => ({
        ...f,
        validators: [...(f.validators || []), { ...validator, id: generateId() }],
      })),
    }));
  },

  updateFieldValidator: (tabId, sectionId, fieldId, validatorId, updates) => {
    set((state) => ({
      tabs: updateFieldInTabs(state.tabs, tabId, sectionId, fieldId, (f) => ({
        ...f,
        validators: f.validators?.map((v) => (v.id === validatorId ? { ...v, ...updates } : v)),
      })),
    }));
  },

  removeFieldValidator: (tabId, sectionId, fieldId, validatorId) => {
    set((state) => ({
      tabs: updateFieldInTabs(state.tabs, tabId, sectionId, fieldId, (f) => ({
        ...f,
        validators: f.validators?.filter((v) => v.id !== validatorId),
      })),
    }));
  },

  // ── Conditional Rules CRUD ──
  addRule: (tabId, rule) => {
    const newRule: FieldRule = { ...rule, id: generateId() };
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        return { ...tab, rules: [...tab.rules, newRule] };
      }),
    }));
  },

  updateRule: (tabId, ruleId, updates) => {
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        return {
          ...tab,
          rules: tab.rules.map((r) => (r.id === ruleId ? { ...r, ...updates } : r)),
        };
      }),
    }));
  },

  removeRule: (tabId, ruleId) => {
    set((state) => ({
      tabs: state.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        return { ...tab, rules: tab.rules.filter((r) => r.id !== ruleId) };
      }),
    }));
  },

  // ── Data Source ──
  updateFieldDataSource: (tabId, sectionId, fieldId, dataSource) => {
    set((state) => ({
      tabs: updateFieldInTabs(state.tabs, tabId, sectionId, fieldId, (f) => ({
        ...f,
        dataSource,
      })),
    }));
  },

  getActiveTab: () => {
    const state = get();
    return state.tabs.find((t) => t.id === state.activeTabId);
  },

  getSelectedField: () => {
    const state = get();
    if (!state.selectedField) return null;
    const { tabId, sectionId, fieldId } = state.selectedField;
    const tab = state.tabs.find((t) => t.id === tabId);
    if (!tab) return null;
    const section = tab.sections.find((s) => s.id === sectionId);
    if (!section) return null;
    const field = section.fields.find((f) => f.id === fieldId);
    if (!field) return null;
    return { field, tab, section };
  },

  getAllFields: () => {
    const state = get();
    const result: { field: Field; tabId: string; sectionId: string }[] = [];
    for (const tab of state.tabs) {
      for (const section of tab.sections) {
        for (const field of section.fields) {
          result.push({ field, tabId: tab.id, sectionId: section.id });
        }
      }
    }
    return result;
  },

  // ── Template / Import ──
  loadFormState: (newState: Partial<FormState>) => {
    set((state) => ({
      ...state,
      ...newState,
      activeTabId: newState.tabs?.[0]?.id ?? state.activeTabId,
      selectedField: null,
    }));
  },
}));
