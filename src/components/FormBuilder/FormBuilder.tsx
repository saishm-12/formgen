import { useState } from 'react';
import { useFormStore } from '../../store/formStore';
import { TabManager } from '../TabManager/TabManager';
import { SectionContainer } from '../SectionContainer/SectionContainer';
import { ActionsBar } from '../Actions/ActionsBar';
import { AddButton } from '../AddComponent/AddButton';
import { AddComponentModal } from '../AddComponent/AddComponentModal';
import { ApplicantCard } from '../ApplicantCard/ApplicantCard';
import { InfoBanner } from '../InfoBanner/InfoBanner';
import { JsonPreviewPanel } from './JsonPreviewPanel';
import type { InsertPosition } from '../../types/form';
import { Code2, Eye, UserCircle, Info, FileText } from 'lucide-react';

export function FormBuilder() {
  const {
    tabs, activeTabId, formName, setFormName,
    addSection, addAction,
    applicantCard, toggleApplicantCard,
    infoBanner, toggleInfoBanner,
  } = useFormStore();
  const activeTab = tabs.find((t) => t.id === activeTabId);

  const [modalOpen, setModalOpen] = useState(false);
  const [insertPosition, setInsertPosition] = useState<InsertPosition>({
    tabId: activeTabId,
  });
  const [showJsonPanel, setShowJsonPanel] = useState(false);

  const handleOpenRootModal = (sectionIndex?: number) => {
    setInsertPosition({
      tabId: activeTabId,
      sectionIndex,
    });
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

  if (!activeTab) return null;

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* ========= TOP HEADER BAR ========= */}
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between shrink-0 shadow-sm">
        <div className="flex items-center gap-3">
          {/* Logo */}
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
          {/* Toggle Info Banner */}
          <button
            onClick={toggleInfoBanner}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
              infoBanner.enabled
                ? 'bg-amber-50 text-amber-600 border border-amber-200'
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
            }`}
          >
            <Info size={14} />
            Info Banner
          </button>

          {/* Toggle Applicant Card */}
          <button
            onClick={toggleApplicantCard}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
              applicantCard.enabled
                ? 'bg-blue-50 text-blue-600 border border-blue-200'
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
            }`}
          >
            <UserCircle size={14} />
            Applicant Card
          </button>

          {/* Divider */}
          <div className="w-px h-6 bg-gray-200 mx-1" />

          {/* View Output toggle */}
          <button
            onClick={() => setShowJsonPanel(!showJsonPanel)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium transition-colors ${
              showJsonPanel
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
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-6xl mx-auto px-8 py-6 space-y-4">

            {/* Info Banner */}
            <InfoBanner />

            {/* Applicant Card */}
            <ApplicantCard />

            {/* Tab navigation */}
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
              <TabManager />

              {/* Notification strip (like the NOC category bar) */}
              <div className="bg-amber-50 border-b border-amber-100 px-5 py-2">
                <input
                  type="text"
                  className="text-sm text-amber-700 bg-transparent border-none outline-none w-full"
                  placeholder="Form description or notification text..."
                  defaultValue=""
                />
              </div>

              {/* Tab content */}
              <div className="px-6 py-6">
                {activeTab.sections.length === 0 ? (
                  <AddButton
                    onClick={() => handleOpenRootModal()}
                    label="Add Section or Component"
                    variant="empty"
                  />
                ) : (
                  <div className="space-y-2">
                    {/* Add before first section */}
                    <AddButton
                      onClick={() => handleOpenRootModal(0)}
                      label="Add Section"
                      variant="between"
                    />

                    {/* Sections rendered in a 12-column grid for side-by-side support */}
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

                    {/* Add after last section */}
                    <AddButton
                      onClick={() => handleOpenRootModal(activeTab.sections.length)}
                      label="Add Section"
                      variant="between"
                    />
                  </div>
                )}

                {/* Actions */}
                <ActionsBar tabId={activeTabId} actions={activeTab.actions} />
              </div>
            </div>
          </div>
        </div>

        {/* JSON/React preview panel */}
        {showJsonPanel && <JsonPreviewPanel />}
      </div>

      {/* Root-level add component modal */}
      <AddComponentModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        insertPosition={insertPosition}
        onInsert={handleInsert}
      />
    </div>
  );
}
