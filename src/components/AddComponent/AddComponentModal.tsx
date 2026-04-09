import * as Dialog from '@radix-ui/react-dialog';
import {
  X, LayoutList, Type, Hash, AlignLeft, ChevronDown, Calendar,
  MousePointerClick, Send, Repeat, Space, RectangleHorizontal,
  Clock, CircleDot, CheckSquare, ToggleRight, Upload, AtSign,
  Phone, Lock, Link, Heading, Minus, ListChecks,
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
];

const SELECTION_FIELDS = [
  { type: 'select', label: 'Dropdown', description: 'Single selection from list', icon: ChevronDown },
  { type: 'multiselect', label: 'Multi-Select', description: 'Multiple selections from list', icon: ListChecks },
  { type: 'radio', label: 'Radio Group', description: 'Single choice from visible options', icon: CircleDot },
  { type: 'checkbox', label: 'Checkbox', description: 'Multiple toggleable options', icon: CheckSquare },
  { type: 'toggle', label: 'Toggle Switch', description: 'Boolean on/off switch', icon: ToggleRight },
];

const DATE_FIELDS = [
  { type: 'date', label: 'Date Picker', description: 'Calendar date selection', icon: Calendar },
  { type: 'time', label: 'Time Picker', description: 'Time of day selection', icon: Clock },
];

const OTHER_FIELDS = [
  { type: 'file', label: 'File Upload', description: 'File attachment field', icon: Upload },
  { type: 'button', label: 'Button', description: 'Clickable action button (supports modal)', icon: RectangleHorizontal },
  { type: 'heading', label: 'Heading', description: 'Section sub-heading text', icon: Heading },
  { type: 'divider', label: 'Divider', description: 'Horizontal separator line', icon: Minus },
  { type: 'spacer', label: 'Spacer', description: 'Empty space / gap in the grid', icon: Space },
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
              className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg transition-colors text-left group ${
                disabled ? 'opacity-40 cursor-not-allowed' : c.bg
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

  const handleField = (type: string) => {
    onInsert(type, 'field');
    onClose();
  };

  const handleSection = (type: string) => {
    onInsert(type, 'section');
    onClose();
  };

  const handleAction = (type: string) => {
    onInsert(type, 'action');
    onClose();
  };

  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && onClose()}>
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

          <div className="px-4 py-3 max-h-[65vh] overflow-y-auto space-y-4">
            {!isInsideSection && (
              <OptionGroup title="Sections" items={SECTIONS} onSelect={handleSection} hoverColor="red" />
            )}

            {!isInsideSection && (
              <div className="text-[11px] text-amber-600 bg-amber-50 px-3 py-1.5 rounded-lg">
                Fields must be placed inside a section. Add a section first.
              </div>
            )}

            <OptionGroup title="Input Fields" items={INPUT_FIELDS} onSelect={handleField} disabled={!isInsideSection} />
            <OptionGroup title="Selection & Choice" items={SELECTION_FIELDS} onSelect={handleField} disabled={!isInsideSection} />
            <OptionGroup title="Date & Time" items={DATE_FIELDS} onSelect={handleField} disabled={!isInsideSection} />
            <OptionGroup title="Layout & Actions" items={OTHER_FIELDS} onSelect={handleField} disabled={!isInsideSection} />

            {!isInsideSection && (
              <OptionGroup title="Footer Actions" items={FOOTER_ACTIONS} onSelect={handleAction} hoverColor="green" />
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
