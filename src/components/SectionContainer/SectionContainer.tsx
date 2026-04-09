import { useState } from 'react';
import { useFormStore } from '../../store/formStore';
import type { Section, InsertPosition, FieldType, ColSpan } from '../../types/form';
import { FieldRenderer } from '../FieldRenderer/FieldRenderer';
import { AddButton } from '../AddComponent/AddButton';
import { AddComponentModal } from '../AddComponent/AddComponentModal';
import { Trash2, Repeat, Plus } from 'lucide-react';

interface SectionContainerProps {
  section: Section;
  tabId: string;
}

const COL_SPAN_OPTIONS: { value: ColSpan; label: string }[] = [
  { value: 4, label: '33%' },
  { value: 6, label: '50%' },
  { value: 8, label: '66%' },
  { value: 12, label: '100%' },
];

export function SectionContainer({ section, tabId }: SectionContainerProps) {
  const { removeSection, updateSectionTitle, addField, setSectionColSpan } = useFormStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [insertPosition, setInsertPosition] = useState<InsertPosition>({
    tabId,
    sectionId: section.id,
  });

  const handleOpenFieldModal = (fieldIndex?: number) => {
    setInsertPosition({
      tabId,
      sectionId: section.id,
      fieldIndex,
    });
    setModalOpen(true);
  };

  const handleInsert = (type: string, category: 'section' | 'field' | 'action') => {
    if (category === 'field') {
      addField(tabId, section.id, type as FieldType, insertPosition.fieldIndex);
    }
  };

  return (
    <div
      className="group/section relative"
      style={{ gridColumn: `span ${section.colSpan}` }}
    >
      {/* Section header */}
      <div className="flex items-center gap-3 mb-4 group/header">
        <div className="w-1 h-5 bg-red-500 rounded-full shrink-0" />

        <input
          type="text"
          value={section.title}
          onChange={(e) => updateSectionTitle(tabId, section.id, e.target.value)}
          className="text-sm font-bold text-gray-800 uppercase tracking-wider bg-transparent border-none outline-none hover:text-red-600 focus:text-red-600 shrink-0 max-w-[250px]"
          placeholder="Section title"
        />

        <div className="flex-1 h-px bg-gradient-to-r from-red-300 to-transparent" />

        {/* Controls */}
        <div className="flex items-center gap-1 opacity-0 group-hover/header:opacity-100 transition-opacity shrink-0">
          {section.repeatable && (
            <span className="flex items-center gap-1 px-2 py-0.5 bg-purple-50 rounded text-[10px] text-purple-600 font-medium">
              <Repeat size={10} /> Repeatable
            </span>
          )}

          <div className="flex items-center bg-white border border-gray-200 rounded shadow-sm overflow-hidden">
            {COL_SPAN_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setSectionColSpan(tabId, section.id, opt.value)}
                className={`px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                  section.colSpan === opt.value
                    ? 'bg-red-500 text-white'
                    : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => removeSection(tabId, section.id)}
            className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
            title="Remove section"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {/* Fields grid */}
      {section.fields.length === 0 ? (
        <div className="ml-4">
          <AddButton
            onClick={() => handleOpenFieldModal()}
            label="Add Field"
            variant="empty"
          />
        </div>
      ) : (
        <div className="ml-4 space-y-3">
          <div
            className="grid gap-x-4 gap-y-5"
            style={{ gridTemplateColumns: 'repeat(12, 1fr)' }}
          >
            {section.fields.map((field, idx) => (
              <FieldRenderer
                key={field.id}
                field={field}
                tabId={tabId}
                sectionId={section.id}
                index={idx}
                onInsertAt={(insertIdx) => handleOpenFieldModal(insertIdx)}
              />
            ))}
          </div>

          {/* Add at the end */}
          <AddButton
            onClick={() => handleOpenFieldModal()}
            label="Add Field"
            variant="between"
          />
        </div>
      )}

      {/* Repeatable footer */}
      {section.repeatable && section.fields.length > 0 && (
        <div className="ml-4 mt-4 flex items-center gap-4">
          <button className="flex items-center gap-1.5 px-4 py-2 border border-red-300 rounded text-sm text-red-500 font-medium hover:bg-red-50 transition-colors shrink-0">
            <Plus size={14} />
            Add {section.title}
          </button>
          <div className="flex-1 p-4 bg-gray-50 border border-dashed border-gray-200 rounded text-center">
            <p className="text-xs text-gray-400">
              Details not added. Please click 'Add {section.title}' button above to add the details.
            </p>
          </div>
        </div>
      )}

      <AddComponentModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        insertPosition={insertPosition}
        onInsert={handleInsert}
      />
    </div>
  );
}
