import { useState, useCallback } from 'react';
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext, verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useFormStore } from '../../store/formStore';
import { TabManager } from '../TabManager/TabManager';
import { SectionContainer } from '../SectionContainer/SectionContainer';
import { ActionsBar } from '../Actions/ActionsBar';
import { AddButton } from '../AddComponent/AddButton';
import { AddComponentModal } from '../AddComponent/AddComponentModal';
import { ApplicantCard } from '../ApplicantCard/ApplicantCard';
import { InfoBanner } from '../InfoBanner/InfoBanner';
import { JsonPreviewPanel } from './JsonPreviewPanel';
import { PropertyPanel } from '../PropertyPanel/PropertyPanel';
import { FormRenderer } from '../../renderer/FormRenderer';
import type { InsertPosition } from '../../types/form';
import { Code2, Eye, UserCircle, Info, FileText, PanelRightOpen, Maximize2, X } from 'lucide-react';

export function FormBuilder() {
  const {
    tabs, activeTabId, formName, setFormName,
    addSection, addAction,
    applicantCard, toggleApplicantCard,
    infoBanner, toggleInfoBanner,
    selectedField, clearSelection,
    reorderSections,
  } = useFormStore();
  const activeTab = tabs.find((t) => t.id === activeTabId);

  const [modalOpen, setModalOpen] = useState(false);
  const [insertPosition, setInsertPosition] = useState<InsertPosition>({
    tabId: activeTabId,
  });
  const [showJsonPanel, setShowJsonPanel] = useState(false);
  const [showFullPreview, setShowFullPreview] = useState(false);

  // DnD sensors — require 5px movement to start drag (avoids accidental drags)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  const handleOpenRootModal = (sectionIndex?: number) => {
    setInsertPosition({ tabId: activeTabId, sectionIndex });
    setModalOpen(true);
  };

  const handleInsert = (type: string, category: 'section' | 'field' | 'action') => {
    if (category === 'section') {
      const repeatable = type === 'repeatable-section';
      addSection(activeTabId, insertPosition.sectionIndex, repeatable);
    } else if (category === 'action') {
      addAction(activeTabId, {
        label: type === 'submit' ? 'Submit' : 'Button',
        type: type as 'button' | 'submit',
        variant: type === 'submit' ? 'primary' : 'outline',
      });
    }
  };

  // Handle section reorder via DnD
  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    // Section reorder
    if (String(active.id).startsWith('section-') && String(over.id).startsWith('section-')) {
      const sections = activeTab?.sections ?? [];
      const fromIndex = sections.findIndex((s) => `section-${s.id}` === active.id);
      const toIndex = sections.findIndex((s) => `section-${s.id}` === over.id);
      if (fromIndex !== -1 && toIndex !== -1) {
        reorderSections(activeTabId, fromIndex, toIndex);
      }
    }
  }, [activeTab, activeTabId, reorderSections]);

  // Close property panel when clicking canvas background
  const handleCanvasClick = useCallback((e: React.MouseEvent) => {
    // Only clear if clicking directly on the canvas, not on a child
    if (e.target === e.currentTarget) {
      clearSelection();
    }
  }, [clearSelection]);

  if (!activeTab) return null;

  const sectionIds = activeTab.sections.map((s) => `section-${s.id}`);

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* ========= TOP HEADER BAR ========= */}
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between shrink-0 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-red-500 to-red-600 rounded-lg flex items-center justify-center shadow-sm">
            <FileText size={16} className="text-white" />
          </div>
          <input
            type="text"
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
            className="text-lg font-semibold text-gray-900 bg-transparent border-none outline-none hover:text-red-600 focus:text-red-600 min-w-[200px]"
            placeholder="Form name"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleInfoBanner}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${infoBanner.enabled
                ? 'bg-amber-50 text-amber-600 border border-amber-200'
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
              }`}
          >
            <Info size={14} />
            Info Banner
          </button>

          <button
            onClick={toggleApplicantCard}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${applicantCard.enabled
                ? 'bg-blue-50 text-blue-600 border border-blue-200'
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
              }`}
          >
            <UserCircle size={14} />
            Applicant Card
          </button>

          <div className="w-px h-6 bg-gray-200 mx-1" />

          {/* Property Panel indicator */}
          {selectedField && (
            <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-blue-50 text-blue-600 border border-blue-200">
              <PanelRightOpen size={14} />
              Properties
            </div>
          )}

          <button
            onClick={() => setShowFullPreview(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium transition-colors bg-gray-100 text-gray-600 hover:bg-gray-200"
          >
            <Maximize2 size={14} />
            Preview
          </button>

          <button
            onClick={() => setShowJsonPanel(!showJsonPanel)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium transition-colors ${showJsonPanel
                ? 'bg-gray-900 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
          >
            {showJsonPanel ? <Eye size={14} /> : <Code2 size={14} />}
            {showJsonPanel ? 'Hide Output' : 'View Output'}
          </button>
        </div>
      </header>

      {/* ========= MAIN CONTENT ========= */}
      <div className="flex-1 flex overflow-hidden">
        {/* Canvas area */}
        <div className="flex-1 overflow-y-auto" onClick={handleCanvasClick}>
          <div className="max-w-6xl mx-auto px-8 py-6 space-y-4">

            {/* GEL Form Title Banner */}
            <div
              className="rounded overflow-hidden"
              style={{ background: 'linear-gradient(108deg, #ff4d4f -1.95%, #e23739 102.59%)' }}
            >
              <div className="px-6 py-3 flex items-center gap-3">
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Enter form title..."
                  className="flex-1 bg-transparent border-none outline-none font-bold text-white placeholder-red-200"
                  style={{ fontSize: 15 }}
                />
                <span className="text-red-200 text-xs opacity-60">click to edit</span>
              </div>
            </div>

            <InfoBanner />
            <ApplicantCard />

            {/* Tab navigation + content */}
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
              <TabManager />

              <div className="bg-amber-50 border-b border-amber-100 px-5 py-2">
                <input
                  type="text"
                  className="text-sm text-amber-700 bg-transparent border-none outline-none w-full"
                  placeholder="Form description or notification text..."
                  defaultValue=""
                />
              </div>

              {/* Tab content with DnD */}
              <div className="px-6 py-6">
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                  {activeTab.sections.length === 0 ? (
                    <AddButton
                      onClick={() => handleOpenRootModal()}
                      label="Add Section or Component"
                      variant="empty"
                    />
                  ) : (
                    <div className="space-y-2">
                      <AddButton
                        onClick={() => handleOpenRootModal(0)}
                        label="Add Section"
                        variant="between"
                      />

                      <SortableContext items={sectionIds} strategy={verticalListSortingStrategy}>
                        <div
                          className="grid gap-x-6 gap-y-6"
                          style={{ gridTemplateColumns: 'repeat(12, 1fr)' }}
                        >
                          {activeTab.sections.map((section) => (
                            <SectionContainer
                              key={section.id}
                              section={section}
                              tabId={activeTabId}
                            />
                          ))}
                        </div>
                      </SortableContext>

                      <AddButton
                        onClick={() => handleOpenRootModal(activeTab.sections.length)}
                        label="Add Section"
                        variant="between"
                      />
                    </div>
                  )}
                </DndContext>

                <ActionsBar tabId={activeTabId} actions={activeTab.actions} />
              </div>
            </div>
          </div>
        </div>

        {/* Property Panel — shows when a field is selected */}
        {selectedField && !showJsonPanel && <PropertyPanel />}

        {/* JSON/React preview panel */}
        {showJsonPanel && <JsonPreviewPanel />}
      </div>

      <AddComponentModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        insertPosition={insertPosition}
        onInsert={handleInsert}
      />

      {/* ── Full-screen Preview Overlay ── */}
      {showFullPreview && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto"
          style={{ background: '#f0f2f5' }}
        >
          {/* Sticky close bar */}
          <div
            className="sticky top-0 z-10 flex items-center justify-between px-6 py-3 shadow-sm"
            style={{ background: '#fff', borderBottom: '1px solid #e5e7eb' }}
          >
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-red-500" />
              <span className="text-sm font-semibold text-gray-700">Form Preview</span>
              <span className="text-xs text-gray-400 ml-2">— This is how the form will look to applicants</span>
            </div>
            <button
              onClick={() => setShowFullPreview(false)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
            >
              <X size={14} />
              Close Preview
            </button>
          </div>

          {/* Form content at realistic page width */}
          <div className="max-w-5xl mx-auto px-6 py-6">
            <FormRenderer
              tabs={tabs}
              formName={formName}
              infoBanner={infoBanner}
              applicantCard={applicantCard}
            />
          </div>
        </div>
      )}
    </div>
  );
}
