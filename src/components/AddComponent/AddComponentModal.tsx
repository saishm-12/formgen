import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  X, LayoutList, Type, Hash, AlignLeft, ChevronDown, Calendar,
  MousePointerClick, Send, Repeat, Space, RectangleHorizontal,
  Clock, CircleDot, CheckSquare, ToggleRight, Upload, AtSign,
  Phone, Lock, Link, Heading, Minus, ListChecks,
  CreditCard, MapPin, Smartphone, IndianRupee, Ruler, Building2,
  Landmark, KeyRound, CalendarDays, EyeOff, Binary, CalendarOff,
  Camera, FolderUp, ShieldCheck, FileText, Info, AlertTriangle,
  AlertCircle, CheckCircle2, BookOpen, UserCheck, UserCircle, Layers,
  PanelRight, SeparatorHorizontal, Columns, LayoutTemplate, MessageSquare,
} from 'lucide-react';
import type { InsertPosition } from '../../types/form';

interface AddComponentModalProps {
  open: boolean;
  onClose: () => void;
  insertPosition: InsertPosition;
  onInsert: (type: string, category: 'section' | 'field' | 'action') => void;
}

const SECTIONS = [
  { type: 'section', label: 'Section', description: 'A container for grouping fields', icon: LayoutList },
  { type: 'repeatable-section', label: 'Repeatable Section', description: 'Dynamic section with add/remove rows', icon: Repeat },
];

const INPUT_FIELDS = [
  { type: 'text', label: 'Text Input', description: 'Single line text', icon: Type },
  { type: 'number', label: 'Number Input', description: 'Numeric value with optional unit', icon: Hash },
  { type: 'email', label: 'Email', description: 'Email address input', icon: AtSign },
  { type: 'phone', label: 'Phone', description: 'Phone number input', icon: Phone },
  { type: 'password', label: 'Password', description: 'Masked password field', icon: Lock },
  { type: 'url', label: 'URL', description: 'Website link input', icon: Link },
  { type: 'textarea', label: 'Text Area', description: 'Multi-line text', icon: AlignLeft },
  { type: 'masked', label: 'Masked Input', description: 'Hidden characters (DD No., Cheque No.)', icon: EyeOff },
  { type: 'masked-number', label: 'Masked Number', description: 'Hidden numeric value (digits only)', icon: EyeOff },
  { type: 'integer', label: 'Integer', description: 'Whole number input (no decimals)', icon: Binary },
];

const SELECTION_FIELDS = [
  { type: 'select', label: 'Dropdown', description: 'Single selection from list', icon: ChevronDown },
  { type: 'multiselect', label: 'Multi-Select', description: 'Multiple selections from list', icon: ListChecks },
  { type: 'radio', label: 'Radio Group', description: 'Single choice from visible options', icon: CircleDot },
  { type: 'radio-clubbed', label: 'Radio Buttons', description: 'Button-style radio selection', icon: ToggleRight },
  { type: 'checkbox', label: 'Checkbox', description: 'Multiple toggleable options', icon: CheckSquare },
  { type: 'toggle', label: 'Toggle Switch', description: 'Boolean on/off switch', icon: ToggleRight },
];

const DATE_FIELDS = [
  { type: 'date', label: 'Date Picker', description: 'Calendar date selection', icon: Calendar },
  { type: 'datetime', label: 'Date & Time', description: 'Date with time selection', icon: CalendarDays },
  { type: 'time', label: 'Time Picker', description: 'Time of day selection', icon: Clock },
  { type: 'dob', label: 'Date of Birth', description: 'DOB with auto age calculation', icon: Calendar },
  { type: 'year-picker', label: 'Year Picker', description: 'Year-only selection', icon: Calendar },
  { type: 'month-picker', label: 'Month Picker', description: 'Month-only selection', icon: Calendar },
  { type: 'range-picker', label: 'Date Range', description: 'Start and end date range', icon: CalendarDays },
  { type: 'restricted-date', label: 'Restricted Date', description: 'Date picker blocking keyboard typing', icon: CalendarOff },
];

const GEL_PRESET_FIELDS = [
  { type: 'pan', label: 'PAN Number', description: 'PAN card with ABCDE1234F validation', icon: CreditCard },
  { type: 'aadhaar', label: 'Aadhaar Number', description: '12-digit Aadhaar with validation', icon: CreditCard },
  { type: 'mobile', label: 'Mobile (+91)', description: 'Indian mobile with +91 prefix', icon: Smartphone },
  { type: 'pincode', label: 'Pincode', description: '6-digit postal pincode', icon: MapPin },
  { type: 'amount', label: 'Amount (₹)', description: 'Currency with ₹ prefix and commas', icon: IndianRupee },
  { type: 'unit', label: 'Unit (m²)', description: 'Value with measurement unit addon', icon: Ruler },
  { type: 'gstn', label: 'GSTN Number', description: '15-char GSTN with validation', icon: Building2 },
  { type: 'ifsc', label: 'IFSC Code', description: '11-char bank IFSC code', icon: Landmark },
  { type: 'otp', label: 'OTP Input', description: '6-digit OTP verification field', icon: KeyRound },
];

const OTHER_FIELDS = [
  { type: 'file', label: 'File Upload', description: 'File attachment field', icon: Upload },
  { type: 'photo', label: 'Applicant Photo', description: 'JPG/PNG photo upload with preview', icon: Camera },
  { type: 'common-upload', label: 'Common Upload', description: 'Simple reusable file upload', icon: FolderUp },
  { type: 'address', label: 'Address Block', description: 'Full Indian address with cascading dropdowns', icon: MapPin },
  { type: 'button', label: 'Button', description: 'Clickable action button (supports modal)', icon: RectangleHorizontal },
  { type: 'heading', label: 'Heading', description: 'Section sub-heading text', icon: Heading },
  { type: 'divider', label: 'Divider', description: 'Horizontal separator line', icon: Minus },
  { type: 'spacer', label: 'Spacer', description: 'Empty space / gap in the grid', icon: Space },
];

const INPUT_EXTRAS = [
  { type: 'number2', label: 'Number v2', description: 'Alternate number input variant', icon: Hash },
  { type: 'captcha', label: 'CAPTCHA', description: 'CAPTCHA verification challenge', icon: ShieldCheck },
  { type: 'richtext', label: 'Rich Text', description: 'CKEditor WYSIWYG rich text editor', icon: FileText },
];

const DATE_EXTRAS = [
  { type: 'date-picker', label: 'Date Picker (AntD)', description: 'Standard AntD DatePicker', icon: Calendar },
  { type: 'time-picker', label: 'Time Picker (AntD)', description: 'Standard AntD TimePicker', icon: Clock },
  { type: 'inspection-calendar', label: 'Inspection Calendar', description: 'Inspection scheduling calendar', icon: CalendarDays },
];

const DISPLAY_LABELS = [
  { type: 'title', label: 'Title', description: 'Styled GEL section title', icon: Heading },
  { type: 'subtitle', label: 'Subtitle', description: 'Styled GEL subtitle text', icon: Heading },
  { type: 'label-data', label: 'Label + Data', description: 'Key-value read-only display', icon: Info },
  { type: 'note-label', label: 'Note', description: 'Informational note block', icon: Info },
  { type: 'warning-label', label: 'Warning', description: 'Warning message block', icon: AlertTriangle },
  { type: 'error-label', label: 'Error Note', description: 'Error message block', icon: AlertCircle },
  { type: 'success-label', label: 'Success Note', description: 'Success message block', icon: CheckCircle2 },
  { type: 'form-note', label: 'Form Instructions', description: 'Instructions / guidance block', icon: BookOpen },
];

const COMPOSITE_BLOCKS = [
  { type: 'declaration', label: 'Declaration', description: 'Terms & conditions checkbox block', icon: CheckSquare },
  { type: 'auth-person', label: 'Auth. Person', description: 'Authorized signatory block', icon: UserCheck },
  { type: 'dept-card', label: 'Dept. Card', description: 'Department applicant info card', icon: Building2 },
  { type: 'citizen-card', label: 'Citizen Card', description: 'Citizen applicant info card', icon: UserCircle },
  { type: 'bank-input', label: 'Bank Details', description: 'Bank account with IFSC search modal', icon: Landmark },
  { type: 'survey-subdivision', label: 'Survey Subdivision', description: 'District > Taluka > Village > Survey cascade', icon: MapPin },
];

const OVERLAY_COMPONENTS = [
  { type: 'modal', label: 'Modal', description: 'Modal dialog with trigger button', icon: Layers },
  { type: 'drawer', label: 'Drawer', description: 'Side drawer/panel with trigger', icon: PanelRight },
  { type: 'email-otp', label: 'Email OTP', description: 'Complete email OTP verification flow', icon: KeyRound },
  { type: 'sms-otp', label: 'SMS OTP', description: 'Complete SMS OTP verification flow', icon: MessageSquare },
];

const LAYOUT_CONTAINERS = [
  { type: 'header-divider', label: 'Header Divider', description: 'Horizontal divider with title', icon: SeparatorHorizontal },
  { type: 'collapsible-cols', label: 'Collapsible Cols', description: 'Two-column collapsible layout', icon: Columns },
  { type: 'card', label: 'Card', description: 'Card container with header', icon: RectangleHorizontal },
  { type: 'collapsible-panel', label: 'Collapsible Panel', description: 'Expandable / collapsible panel', icon: ChevronDown },
  { type: 'collapsible-section', label: 'Collapsible Section', description: 'Section with collapse toggle', icon: ChevronDown },
  { type: 'legend-panel', label: 'Legend Panel', description: 'Panel with left-side legend title', icon: LayoutTemplate },
  { type: 'info-panel', label: 'Info Panel', description: 'Read-only field data display', icon: Info },
];

const FOOTER_ACTIONS = [
  { type: 'button', label: 'Button', description: 'Standard action button (footer)', icon: MousePointerClick },
  { type: 'submit', label: 'Submit Button', description: 'Form submission button (footer)', icon: Send },
];

function OptionGroup({
  title,
  items,
  onSelect,
  disabled,
  hoverColor = 'blue',
}: {
  title: string;
  items: typeof INPUT_FIELDS;
  onSelect: (type: string) => void;
  disabled?: boolean;
  hoverColor?: 'red' | 'blue' | 'green';
}) {
  const colors = {
    red: { bg: 'hover:bg-red-50', icon: 'group-hover:bg-red-100', iconText: 'group-hover:text-red-500', text: 'group-hover:text-red-600', sub: 'group-hover:text-red-400' },
    blue: { bg: 'hover:bg-blue-50', icon: 'group-hover:bg-blue-100', iconText: 'group-hover:text-blue-500', text: 'group-hover:text-blue-600', sub: 'group-hover:text-blue-400' },
    green: { bg: 'hover:bg-green-50', icon: 'group-hover:bg-green-100', iconText: 'group-hover:text-green-600', text: 'group-hover:text-green-700', sub: 'group-hover:text-green-500' },
  };
  const c = colors[hoverColor];

  return (
    <div>
      <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 px-1">{title}</h3>
      <div className="grid grid-cols-2 gap-1">
        {items.map((opt) => {
          const Icon = opt.icon;
          return (
            <button
              key={opt.type}
              className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg transition-colors text-left group ${disabled ? 'opacity-40 cursor-not-allowed' : c.bg
                }`}
              onClick={() => !disabled && onSelect(opt.type)}
              disabled={disabled}
            >
              <div className={`p-1.5 rounded-md bg-gray-100 ${c.icon} transition-colors shrink-0`}>
                <Icon size={14} className={`text-gray-500 ${c.iconText}`} />
              </div>
              <div className="min-w-0">
                <div className={`text-[13px] font-medium text-gray-800 ${c.text} leading-tight`}>{opt.label}</div>
                <div className={`text-[10px] text-gray-400 ${c.sub} leading-tight`}>{opt.description}</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function AddComponentModal({ open, onClose, insertPosition, onInsert }: AddComponentModalProps) {
  const isInsideSection = !!insertPosition.sectionId;
  const [search, setSearch] = useState('');

  const handleField = (type: string) => {
    onInsert(type, 'field');
    setSearch('');
    onClose();
  };

  const handleSection = (type: string) => {
    onInsert(type, 'section');
    setSearch('');
    onClose();
  };

  const handleAction = (type: string) => {
    onInsert(type, 'action');
    setSearch('');
    onClose();
  };

  const filterItems = (items: typeof INPUT_FIELDS) => {
    if (!search.trim()) return items;
    const q = search.toLowerCase();
    return items.filter((item) =>
      item.label.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.type.toLowerCase().includes(q)
    );
  };

  return (
    <Dialog.Root open={open} onOpenChange={(v) => { if (!v) { setSearch(''); onClose(); } }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100 bg-gray-50/50">
            <Dialog.Title className="text-base font-semibold text-gray-900">
              Add Component
            </Dialog.Title>
            <Dialog.Close asChild>
              <button className="p-1 rounded-lg hover:bg-gray-200 text-gray-400 hover:text-gray-600 transition-colors">
                <X size={16} />
              </button>
            </Dialog.Close>
          </div>

          {/* Search bar */}
          <div className="px-4 pt-3 pb-1">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search components... (e.g. dropdown, date, PAN, address)"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 placeholder-gray-400"
              autoFocus
            />
          </div>

          <div className="px-4 py-3 max-h-[60vh] overflow-y-auto space-y-4">
            {!isInsideSection && filterItems(SECTIONS).length > 0 && (
              <OptionGroup title="Sections" items={filterItems(SECTIONS)} onSelect={handleSection} hoverColor="red" />
            )}

            {!isInsideSection && !search && (
              <div className="text-[11px] text-amber-600 bg-amber-50 px-3 py-1.5 rounded-lg">
                Fields must be placed inside a section. Add a section first.
              </div>
            )}

            {filterItems(INPUT_FIELDS).length > 0 && <OptionGroup title="Input Fields" items={filterItems(INPUT_FIELDS)} onSelect={handleField} disabled={!isInsideSection} />}
            {filterItems(SELECTION_FIELDS).length > 0 && <OptionGroup title="Selection & Choice" items={filterItems(SELECTION_FIELDS)} onSelect={handleField} disabled={!isInsideSection} />}
            {filterItems(DATE_FIELDS).length > 0 && <OptionGroup title="Date & Time" items={filterItems(DATE_FIELDS)} onSelect={handleField} disabled={!isInsideSection} />}
            {filterItems(GEL_PRESET_FIELDS).length > 0 && <OptionGroup title="GEL Presets (Gov/ID)" items={filterItems(GEL_PRESET_FIELDS)} onSelect={handleField} disabled={!isInsideSection} hoverColor="green" />}
            {filterItems(INPUT_EXTRAS).length > 0 && <OptionGroup title="Input Extras" items={filterItems(INPUT_EXTRAS)} onSelect={handleField} disabled={!isInsideSection} />}
            {filterItems(DATE_EXTRAS).length > 0 && <OptionGroup title="Date / Time Extras" items={filterItems(DATE_EXTRAS)} onSelect={handleField} disabled={!isInsideSection} />}
            {filterItems(DISPLAY_LABELS).length > 0 && <OptionGroup title="Display & Labels" items={filterItems(DISPLAY_LABELS)} onSelect={handleField} disabled={!isInsideSection} />}
            {filterItems(COMPOSITE_BLOCKS).length > 0 && <OptionGroup title="Composite Blocks" items={filterItems(COMPOSITE_BLOCKS)} onSelect={handleField} disabled={!isInsideSection} hoverColor="green" />}
            {filterItems(OVERLAY_COMPONENTS).length > 0 && <OptionGroup title="Modals & Overlays" items={filterItems(OVERLAY_COMPONENTS)} onSelect={handleField} disabled={!isInsideSection} />}
            {filterItems(LAYOUT_CONTAINERS).length > 0 && <OptionGroup title="Layout Containers" items={filterItems(LAYOUT_CONTAINERS)} onSelect={handleField} disabled={!isInsideSection} />}
            {filterItems(OTHER_FIELDS).length > 0 && <OptionGroup title="Uploads & Misc" items={filterItems(OTHER_FIELDS)} onSelect={handleField} disabled={!isInsideSection} />}

            {!isInsideSection && filterItems(FOOTER_ACTIONS).length > 0 && (
              <OptionGroup title="Footer Actions" items={filterItems(FOOTER_ACTIONS)} onSelect={handleAction} hoverColor="green" />
            )}
          </div>

          <div className="px-5 py-2.5 border-t border-gray-100 bg-gray-50/50">
            <p className="text-[11px] text-gray-400 text-center">
              {isInsideSection ? 'Select a field or component to insert into this section' : 'Select a component to add to the form'}
            </p>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
