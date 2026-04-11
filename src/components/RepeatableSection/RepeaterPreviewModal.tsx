/**
 * RepeaterPreviewModal — live preview modal for a repeatable section.
 *
 * Shared between the builder canvas (SectionContainer) and the runtime
 * preview (FormRenderer). Renders the section's fields inside a modal
 * with the GEL-standard footer buttons (Save & Close / Save & Add More /
 * Close) driven by RepeaterConfig.
 */

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import type { Section, RepeaterConfig } from '../../types/form';
import { RenderedField } from '../../renderer/RenderedField';
import { getFieldCode } from '../../hooks/useFormData';

interface Props {
  open: boolean;
  onClose: () => void;
  section: Section;
  config: RepeaterConfig;
  // Row being edited, or null when adding a new row
  editingRecord: Record<string, unknown> | null;
  // Called with the row data when user clicks Save & Close or Save & Add More
  onSave: (record: Record<string, unknown>, keepOpen: boolean) => void;
}

export function RepeaterPreviewModal({
  open,
  onClose,
  section,
  config,
  editingRecord,
  onSave,
}: Props) {
  const [rowData, setRowData] = useState<Record<string, unknown>>({});

  // Reset or seed the form when the modal opens
  useEffect(() => {
    if (open) {
      setRowData(editingRecord ? { ...editingRecord } : {});
    }
  }, [open, editingRecord]);

  if (!open) return null;

  const isEdit = editingRecord !== null;

  const handleFieldChange = (code: string, value: unknown) => {
    setRowData((prev) => ({ ...prev, [code]: value }));
  };

  const handleSaveAndClose = () => {
    onSave(rowData, false);
  };

  const handleSaveAndAddMore = () => {
    onSave(rowData, true);
    setRowData({});
  };

  // Parse modal width (e.g. "80%", "600px", "80")
  const width = config.modalWidth || '80%';
  const widthValue = /^\d+$/.test(width) ? `${width}%` : width;

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg shadow-2xl flex flex-col max-h-[90vh]"
        style={{ width: widthValue, maxWidth: '95vw' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between bg-gray-50 rounded-t-lg">
          <div className="text-sm font-semibold" style={{ color: '#1e3a5f' }}>
            {isEdit ? `Edit ${config.modalTitle}` : `Add / Edit ${config.modalTitle}`}
          </div>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded"
          >
            <X size={14} />
          </button>
        </div>

        {/* Body — render the section's fields as a 24-col grid */}
        <div className="flex-1 overflow-y-auto p-5">
          {section.fields.filter((f) => f.type !== 'spacer' && f.type !== 'divider').length === 0 ? (
            <div className="text-xs text-gray-400 italic text-center py-8">
              No fields configured in this repeater. Add fields to the section to see them here.
            </div>
          ) : (
            <div
              className="grid gap-x-4 gap-y-4"
              style={{ gridTemplateColumns: 'repeat(24, 1fr)' }}
            >
              {section.fields
                .filter((f) => f.type !== 'spacer' && f.type !== 'divider')
                .map((field) => {
                  const code = getFieldCode(field);
                  const gridSpan = field.colSpan * 2;
                  return (
                    <div key={field.id} style={{ gridColumn: `span ${gridSpan}` }}>
                      <RenderedField
                        field={field}
                        value={rowData[code]}
                        onChange={(val) => handleFieldChange(code, val)}
                        overrides={{}}
                        formData={rowData}
                      />
                    </div>
                  );
                })}
            </div>
          )}
        </div>

        {/* Footer — GEL button styling */}
        <div className="px-5 py-3 border-t border-gray-200 bg-gray-50 rounded-b-lg flex justify-end gap-2">
          {config.showClose && (
            <button
              onClick={onClose}
              style={{
                background: '#595959',
                color: '#fff',
                border: 'none',
                borderRadius: 30,
                padding: '6px 22px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Close
            </button>
          )}
          {config.showSaveAndAddMore && !isEdit && (
            <button
              onClick={handleSaveAndAddMore}
              style={{
                background: '#fff',
                color: '#f5222d',
                border: '1px solid #f5222d',
                borderRadius: 30,
                padding: '6px 22px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Save &amp; Add More
            </button>
          )}
          {config.showSaveAndClose && (
            <button
              onClick={handleSaveAndClose}
              style={{
                background: 'linear-gradient(108deg, #ff4d4f -1.95%, #e23739 102.59%)',
                color: '#fff',
                border: 'none',
                borderRadius: 30,
                padding: '6px 22px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Save &amp; Close
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
