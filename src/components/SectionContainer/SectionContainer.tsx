import { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy } from '@dnd-kit/sortable';
import { useFormStore } from '../../store/formStore';
import type { Section, InsertPosition, FieldType, ColSpan } from '../../types/form';
import { FieldRenderer } from '../FieldRenderer/FieldRenderer';
import { AddButton } from '../AddComponent/AddButton';
import { AddComponentModal } from '../AddComponent/AddComponentModal';
import { RepeaterConfigEditor } from '../PropertyPanel/RepeaterConfigEditor';
import { RepeaterPreviewModal } from '../RepeatableSection/RepeaterPreviewModal';
import {
  Trash2, Repeat, Plus, GripVertical,
  ChevronDown, ChevronRight, FoldVertical, Zap,
} from 'lucide-react';
import { ConditionalLogicEditor } from '../PropertyPanel/ConditionalLogicEditor';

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
  const {
    removeSection, updateSectionTitle, updateSection,
    addField, setSectionColSpan, reorderFields,
  } = useFormStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [repeaterConfigOpen, setRepeaterConfigOpen] = useState(false);
  const [repeaterPreviewOpen, setRepeaterPreviewOpen] = useState(false);
  const [insertPosition, setInsertPosition] = useState<InsertPosition>({
    tabId,
    sectionId: section.id,
  });
  const [collapsed, setCollapsed] = useState(section.defaultCollapsed ?? false);
  const [rulesOpen, setRulesOpen] = useState(false);

  // Section-level sortable (for reordering sections)
  const {
    attributes, listeners, setNodeRef, transform, transition, isDragging,
  } = useSortable({ id: `section-${section.id}` });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    gridColumn: `span ${section.colSpan}`,
    opacity: isDragging ? 0.5 : 1,
  };

  // Field-level DnD
  const fieldSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );
  const handleFieldDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const fields = section.fields;
    const fromIndex = fields.findIndex((f) => `field-${f.id}` === active.id);
    const toIndex = fields.findIndex((f) => `field-${f.id}` === over.id);
    if (fromIndex !== -1 && toIndex !== -1) {
      reorderFields(tabId, section.id, fromIndex, toIndex);
    }
  };

  const handleOpenFieldModal = (fieldIndex?: number) => {
    setInsertPosition({ tabId, sectionId: section.id, fieldIndex });
    setModalOpen(true);
  };

  const handleInsert = (type: string, category: 'section' | 'field' | 'action') => {
    if (category === 'field') {
      addField(tabId, section.id, type as FieldType, insertPosition.fieldIndex);
    }
  };

  const fieldIds = section.fields.map((f) => `field-${f.id}`);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="group/section relative"
    >
      {/* Section header — GEL HeaderDivider style */}
      <div className="flex items-start gap-0 mb-4 group/header">
        {/* Drag handle */}
        <div
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing p-0.5 mr-1 mt-0.5 opacity-0 group-hover/header:opacity-100 transition-opacity text-gray-400 hover:text-gray-600"
          title="Drag to reorder section"
        >
          <GripVertical size={14} />
        </div>

        {/* Collapse toggle (if collapsible) */}
        {section.collapsible && (
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-0.5 mr-1 mt-0.5 text-gray-400 hover:text-gray-600"
          >
            {collapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
          </button>
        )}

        {/* Left-border + title */}
        <div style={{ borderLeft: '4px solid #e11d48', paddingLeft: 8, flex: '0 1 auto', minWidth: 0 }}>
          <input
            type="text"
            value={section.title}
            onChange={(e) => updateSectionTitle(tabId, section.id, e.target.value)}
            placeholder="Section title"
            className="bg-transparent border-none outline-none w-full"
            style={{
              fontSize: 13, fontWeight: 700, textTransform: 'uppercase',
              letterSpacing: '0.08em', color: '#1e3a5f',
              whiteSpace: 'normal', wordBreak: 'break-word',
              cursor: 'text', display: 'block',
            }}
          />
        </div>

        {/* Gradient line */}
        <div
          className="flex-1 ml-3 self-start mt-2"
          style={{ height: 4, borderRadius: 2, background: 'linear-gradient(to right, #e11d48, #fda4af, transparent)' }}
        />

        {/* Add button for repeater — always visible on the header line */}
        {section.repeatable && section.fields.length > 0 && (
          <button
            onClick={() => setRepeaterPreviewOpen(true)}
            className="flex items-center gap-1 px-3 py-1 rounded text-[11px] font-semibold shrink-0 self-start transition-colors"
            style={{
              background: '#fff',
              color: '#f5222d',
              border: '1px solid #f5222d',
            }}
          >
            <Plus size={12} />
            {section.repeaterConfig?.addButtonLabel || `Add ${section.title}`}
          </button>
        )}

        {/* Controls */}
        <div className="flex items-center gap-1 opacity-0 group-hover/header:opacity-100 transition-opacity shrink-0 self-start mt-1">
          {/* Repeater: clickable badge when on, toggle button when off */}
          {section.repeatable ? (
            <button
              onClick={() => setRepeaterConfigOpen(true)}
              className="flex items-center gap-1 px-2 py-0.5 bg-purple-50 hover:bg-purple-100 rounded text-[10px] text-purple-600 font-medium transition-colors"
              title="Configure repeater (grid + modal)"
            >
              <Repeat size={10} /> Repeatable
            </button>
          ) : (
            <button
              onClick={() => updateSection(tabId, section.id, { repeatable: true })}
              className="p-1 rounded text-gray-400 hover:text-purple-600 hover:bg-purple-50 transition-colors"
              title="Convert to repeatable (grid + modal)"
            >
              <Repeat size={12} />
            </button>
          )}

          {/* Collapsible toggle */}
          <button
            onClick={() => updateSection(tabId, section.id, { collapsible: !section.collapsible })}
            className={`p-1 rounded transition-colors ${section.collapsible
                ? 'bg-blue-50 text-blue-500'
                : 'text-gray-400 hover:text-blue-500 hover:bg-blue-50'
              }`}
            title={section.collapsible ? 'Remove collapsible' : 'Make collapsible'}
          >
            <FoldVertical size={12} />
          </button>

          {/* Col span */}
          <div className="flex items-center bg-white border border-gray-200 rounded shadow-sm overflow-hidden">
            {COL_SPAN_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setSectionColSpan(tabId, section.id, opt.value)}
                className={`px-1.5 py-0.5 text-[10px] font-medium transition-colors ${section.colSpan === opt.value
                    ? 'bg-red-500 text-white'
                    : 'text-gray-500 hover:bg-gray-100'
                  }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setRulesOpen((v) => !v)}
            className={`p-1 rounded transition-colors ${rulesOpen
                ? 'bg-purple-100 text-purple-600'
                : 'text-gray-400 hover:text-purple-600 hover:bg-purple-50'
              }`}
            title="Section visibility rules"
          >
            <Zap size={12} />
          </button>

          <button
            onClick={() => removeSection(tabId, section.id)}
            className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
            title="Remove section"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {/* Section rules inline editor */}
      {rulesOpen && (
        <div className="ml-4 mb-3 p-3 border border-purple-200 rounded-lg bg-purple-50/30">
          <ConditionalLogicEditor tabId={tabId} targetType="section" targetId={section.id} />
        </div>
      )}

      {/* Section description */}
      <div className="ml-4 mb-2">
        <input
          type="text"
          value={section.description ?? ''}
          onChange={(e) => updateSection(tabId, section.id, { description: e.target.value || undefined })}
          className="text-xs text-gray-400 bg-transparent border-none outline-none w-full placeholder-gray-300"
          placeholder="Section description (optional)..."
        />
      </div>

      {/* Collapsed state */}
      {section.collapsible && collapsed ? (
        <div className="ml-4 py-3 text-xs text-gray-400 italic border border-dashed border-gray-200 rounded text-center">
          {section.fields.length} field{section.fields.length !== 1 ? 's' : ''} &middot; click ▸ to expand
        </div>
      ) : (
        <>
          {/* Fields grid with DnD */}
          {section.fields.length === 0 ? (
            <div className="ml-4">
              <AddButton onClick={() => handleOpenFieldModal()} label="Add Field" variant="empty" />
            </div>
          ) : (
            <div className="ml-4 space-y-3">
              <DndContext sensors={fieldSensors} collisionDetection={closestCenter} onDragEnd={handleFieldDragEnd}>
                <SortableContext items={fieldIds} strategy={rectSortingStrategy}>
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
                </SortableContext>
              </DndContext>

              <AddButton onClick={() => handleOpenFieldModal()} label="Add Field" variant="between" />
            </div>
          )}

          {/* Repeatable empty state hint */}
          {section.repeatable && section.fields.length > 0 && (
            <div className="ml-4 mt-3 p-3 bg-gray-50 border border-dashed border-gray-200 rounded text-center">
              <p className="text-[11px] text-gray-400">
                {section.repeaterConfig?.emptyTextMsg || `No ${section.title || 'details'} added. Click the "${section.repeaterConfig?.addButtonLabel || `Add ${section.title}`}" button to add.`}
              </p>
            </div>
          )}
        </>
      )}

      <AddComponentModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        insertPosition={insertPosition}
        onInsert={handleInsert}
      />

      <RepeaterConfigEditor
        open={repeaterConfigOpen}
        onClose={() => setRepeaterConfigOpen(false)}
        tabId={tabId}
        section={section}
      />

      {section.repeatable && (
        <RepeaterPreviewModal
          open={repeaterPreviewOpen}
          onClose={() => setRepeaterPreviewOpen(false)}
          section={section}
          config={{
            addButtonLabel: section.repeaterConfig?.addButtonLabel || `Add ${section.title}`,
            modalTitle: section.repeaterConfig?.modalTitle || section.title || 'Details',
            modalWidth: section.repeaterConfig?.modalWidth || '80%',
            allowedActions: section.repeaterConfig?.allowedActions || ['edit', 'delete'],
            excludedColumns: section.repeaterConfig?.excludedColumns || [],
            filterDisable: section.repeaterConfig?.filterDisable ?? true,
            showAddButton: section.repeaterConfig?.showAddButton ?? true,
            controlled: section.repeaterConfig?.controlled ?? true,
            pageSize: section.repeaterConfig?.pageSize ?? 5,
            emptyTextMsg: section.repeaterConfig?.emptyTextMsg,
            showSaveAndClose: section.repeaterConfig?.showSaveAndClose ?? true,
            showSaveAndAddMore: section.repeaterConfig?.showSaveAndAddMore ?? true,
            showClose: section.repeaterConfig?.showClose ?? true,
          }}
          editingRecord={null}
          onSave={() => setRepeaterPreviewOpen(false)}
        />
      )}
    </div>
  );
}
