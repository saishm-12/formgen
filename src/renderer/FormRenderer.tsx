/**
 * FormRenderer — converts form JSON into a live, interactive React preview.
 *
 * Uses the component registry to render appropriate field components,
 * the condition engine for dynamic show/hide, and the API layer for
 * data-driven dropdowns.
 */

import { useState, useMemo } from 'react';
import type { Tab, Section, RepeaterConfig } from '../types/form';
import type { ApplicantCard, InfoBanner } from '../types/form';
import { useFormData, getFieldCode } from '../hooks/useFormData';
import type { FieldOverrides } from '../engine/conditionEngine';
import { RenderedField } from './RenderedField';
import { RepeaterPreviewModal } from '../components/RepeatableSection/RepeaterPreviewModal';
import { User, Building2, Phone, Mail, Eye, MapPin, Plus, Pencil, Trash2 } from 'lucide-react';

interface FormRendererProps {
  tabs: Tab[];
  formName: string;
  infoBanner?: InfoBanner;
  applicantCard?: ApplicantCard;
}

export function FormRenderer({ tabs, formName, infoBanner, applicantCard }: FormRendererProps) {
  const [activeTab, setActiveTab] = useState(0);
  const { formData, handleChange, ruleOverrides } = useFormData(tabs);

  const isCompany = applicantCard?.type === 'company';
  const AvatarIcon = isCompany ? Building2 : User;

  return (
    <div className="space-y-3">
      {/* ── GEL Form Title Banner ── */}
      {formName && (
        <div
          className="rounded px-6 py-3"
          style={{ background: 'linear-gradient(108deg, #ff4d4f -1.95%, #e23739 102.59%)' }}
        >
          <h2 className="text-white font-bold" style={{ fontSize: 15 }}>{formName}</h2>
        </div>
      )}

      {/* ── GEL Info Banner ── */}
      {infoBanner?.enabled && (
        <div className="rounded" style={{ background: '#fff1f0', border: '1px solid #ffa39e', padding: '12px 20px' }}>
          <ul className="space-y-1.5">
            {infoBanner.lines.map((line, i) => (
              <li key={i} className="flex items-start gap-2 text-sm" style={{ color: '#595959' }}>
                <span style={{ color: '#f5222d', fontSize: 14, marginTop: 1, flexShrink: 0, lineHeight: 1 }}>✦</span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* ── GEL Applicant Card ── */}
      {applicantCard?.enabled && (
        <div className="bg-white rounded relative" style={{ border: '1px solid #e5e7eb', padding: '16px 20px' }}>
          {/* Orange APPLICANT badge — top right */}
          <div className="absolute top-3 right-3">
            <span
              className="text-white text-[10px] font-bold uppercase tracking-wider rounded px-3 py-0.5"
              style={{ background: '#fa8c16' }}
            >
              {isCompany ? 'Organization' : 'Applicant'}
            </span>
          </div>

          <div className="flex items-start gap-4 pr-24">
            {/* Solid blue avatar */}
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center shrink-0"
              style={{ background: '#1677ff' }}
            >
              <AvatarIcon size={24} className="text-white" />
            </div>

            <div className="flex-1">
              <div className="text-base font-semibold" style={{ color: '#262626' }}>
                {applicantCard.fields.name || 'Applicant Name'}
              </div>
              {/* Badge row */}
              <div className="mt-1 flex items-center gap-2 flex-wrap">
                <span
                  className="inline-block px-2.5 py-0.5 text-[11px] font-medium rounded border"
                  style={{ background: '#e6f4ff', borderColor: '#91caff', color: '#1677ff' }}
                >
                  {isCompany ? 'Company' : 'Individual'}
                </span>
              </div>
            </div>
          </div>

          {/* Separator + contact row */}
          <div className="border-t mt-4 pt-3" style={{ borderColor: '#f0f0f0' }}>
            <div className="flex items-start gap-2 text-sm text-gray-600 mb-2">
              <MapPin size={14} style={{ color: '#8c8c8c', marginTop: 2, flexShrink: 0 }} />
              <span>{applicantCard.fields.addressLine1 || 'Address'}{applicantCard.fields.addressLine2 ? `, ${applicantCard.fields.addressLine2}` : ''}</span>
            </div>
            <div className="flex items-center gap-6 text-sm text-gray-600">
              <div className="flex items-center gap-2">
                <Phone size={14} style={{ color: '#8c8c8c' }} />
                <span>{applicantCard.fields.phone || '****0000'}</span>
                <Eye size={12} style={{ color: '#d9d9d9' }} />
              </div>
              <div className="flex items-center gap-2">
                <Mail size={14} style={{ color: '#8c8c8c' }} />
                <span>{applicantCard.fields.email || 'xx***@xyz.com'}</span>
                <Eye size={12} style={{ color: '#d9d9d9' }} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Main Form Card ── */}
      <div className="bg-white rounded overflow-hidden" style={{ border: '1px solid #e5e7eb' }}>

        {/* Tab navigation — GEL style */}
        {tabs.length > 1 && (
          <div className="flex bg-white" style={{ borderBottom: '1px solid #e5e7eb' }}>
            {tabs.map((tab, i) => (
              <div key={tab.id} className="flex items-center">
                {i > 0 && <span style={{ color: '#d9d9d9', padding: '0 2px', fontSize: 14 }}>|</span>}
                <button
                  onClick={() => setActiveTab(i)}
                  className="relative px-5 py-3 text-sm font-medium transition-colors"
                  style={activeTab === i ? { color: '#f5222d' } : { color: '#8c8c8c' }}
                >
                  {tab.name}
                  {activeTab === i && (
                    <div
                      className="absolute bottom-0 left-3 right-3"
                      style={{ height: 2, background: '#f5222d', borderRadius: '2px 2px 0 0' }}
                    />
                  )}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Active tab content */}
        {tabs[activeTab] && (
          <div className="p-6">
            {tabs[activeTab].sections.map((section) => {
              const sectionOverride = ruleOverrides[`section:${section.id}`];
              if (sectionOverride?.visible === false) return null;
              return (
                <SectionRenderer
                  key={section.id}
                  section={section}
                  formData={formData}
                  onChange={handleChange}
                  ruleOverrides={ruleOverrides}
                />
              );
            })}

            {/* Actions */}
            {tabs[activeTab].actions.length > 0 && (
              <div className="flex justify-end gap-3 mt-8 pt-6" style={{ borderTop: '1px solid #f0f0f0' }}>
                {tabs[activeTab].actions.map((action) => {
                  const actionOverride = ruleOverrides[`action:${action.id}`];
                  if (actionOverride?.visible === false) return null;
                  const btnStyle: React.CSSProperties = action.variant === 'primary'
                    ? { background: 'linear-gradient(108deg, #ff4d4f -1.95%, #e23739 102.59%)', color: '#fff', border: 'none', borderRadius: 30, padding: '7px 28px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }
                    : action.variant === 'outline'
                      ? { background: '#fff', color: '#f5222d', border: '1px solid #f5222d', borderRadius: 30, padding: '7px 28px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }
                      : { background: '#595959', color: '#fff', border: 'none', borderRadius: 30, padding: '7px 28px', fontSize: 13, fontWeight: 600, cursor: 'pointer' };
                  return (
                    <button key={action.id} type={action.type} style={btnStyle}>
                      {action.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Section Renderer ───
interface SectionRendererProps {
  section: Section;
  formData: Record<string, unknown>;
  onChange: (fieldCode: string, value: unknown) => void;
  ruleOverrides: Record<string, FieldOverrides>;
  formName?: string;
}

function SectionRenderer({ section, formData, onChange, ruleOverrides }: SectionRendererProps) {
  const hasVisibleFields = section.fields.some((field) => {
    const code = getFieldCode(field);
    const overrides = ruleOverrides[code];
    return overrides?.visible !== false;
  });

  if (!hasVisibleFields) return null;

  if (section.repeatable) {
    return (
      <RepeaterSectionRenderer
        section={section}
        formData={formData}
        onChange={onChange}
        ruleOverrides={ruleOverrides}
      />
    );
  }

  return (
    <div className="mb-6">
      {/* Section header — GEL HeaderDivider exact match */}
      {section.title && (
        <div className="flex items-start gap-0 mb-4">
          <h3
            style={{
              fontSize: 13, fontWeight: 700, textTransform: 'uppercase',
              letterSpacing: '0.08em', color: '#1e3a5f',
              whiteSpace: 'normal', wordBreak: 'break-word',
              borderLeft: '4px solid #e11d48', paddingLeft: 8, margin: 0,
              flexShrink: 0,
            }}
          >
            {section.title}
          </h3>
          <div
            className="flex-1 ml-3 self-center"
            style={{ height: 4, borderRadius: 2, background: 'linear-gradient(to right, #e11d48, #fda4af, transparent)' }}
          />
        </div>
      )}

      {section.description && (
        <p className="text-xs text-gray-500 mb-3">{section.description}</p>
      )}

      {/* Fields grid — 24-column system matching GEL/AntD */}
      <div
        className="grid gap-x-4 gap-y-4"
        style={{ gridTemplateColumns: 'repeat(24, 1fr)' }}
      >
        {section.fields
          .filter((f) => f.type !== 'spacer')
          .map((field) => {
            const code = getFieldCode(field);
            const overrides = ruleOverrides[code] || {};
            const isVisible = overrides.visible !== false;

            if (!isVisible) return null;

            const gridSpan = field.colSpan * 2;

            return (
              <div key={field.id} style={{ gridColumn: `span ${gridSpan}` }}>
                <RenderedField
                  field={field}
                  value={formData[code]}
                  onChange={(val) => onChange(code, val)}
                  overrides={overrides}
                  formData={formData}
                />
              </div>
            );
          })}
      </div>
    </div>
  );
}

// ─── Repeater Section — Grid + Add button + Modal ───

function RepeaterSectionRenderer({ section, formData: _formData, onChange: _onChange, ruleOverrides: _ruleOverrides }: SectionRendererProps) {
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const cfg = useMemo<RepeaterConfig>(() => ({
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
  }), [section.repeaterConfig, section.title]);

  // Visible fields that become grid columns
  const visibleFields = section.fields.filter(
    (f) => f.type !== 'spacer' && f.type !== 'divider' && f.type !== 'heading',
  );
  const gridColumns = visibleFields.filter(
    (f) => !cfg.excludedColumns.includes(f.fieldCode || getFieldCode(f)),
  );

  const handleAdd = () => {
    setEditingIndex(null);
    setModalOpen(true);
  };

  const handleEdit = (idx: number) => {
    setEditingIndex(idx);
    setModalOpen(true);
  };

  const handleDelete = (idx: number) => {
    setRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = (record: Record<string, unknown>, keepOpen: boolean) => {
    if (editingIndex !== null) {
      setRows((prev) => prev.map((r, i) => (i === editingIndex ? record : r)));
    } else {
      setRows((prev) => [...prev, record]);
    }
    if (!keepOpen) {
      setModalOpen(false);
    }
    setEditingIndex(null);
  };

  return (
    <div className="mb-6">
      {/* Section header with Add button on the right */}
      {section.title && (
        <div className="flex items-start gap-0 mb-4">
          <h3
            style={{
              fontSize: 13, fontWeight: 700, textTransform: 'uppercase',
              letterSpacing: '0.08em', color: '#1e3a5f',
              whiteSpace: 'normal', wordBreak: 'break-word',
              borderLeft: '4px solid #e11d48', paddingLeft: 8, margin: 0,
              flexShrink: 0,
            }}
          >
            {section.title}
          </h3>
          <div
            className="flex-1 ml-3 self-center"
            style={{ height: 4, borderRadius: 2, background: 'linear-gradient(to right, #e11d48, #fda4af, transparent)' }}
          />
          {cfg.showAddButton && (
            <button
              onClick={handleAdd}
              className="flex items-center gap-1 shrink-0 self-start transition-colors"
              style={{
                background: '#fff',
                color: '#f5222d',
                border: '1px solid #f5222d',
                borderRadius: 4,
                padding: '4px 14px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Plus size={13} />
              {cfg.addButtonLabel}
            </button>
          )}
        </div>
      )}

      {section.description && (
        <p className="text-xs text-gray-500 mb-3">{section.description}</p>
      )}

      {/* Data grid */}
      {rows.length === 0 ? (
        <div
          className="text-center py-6 rounded"
          style={{ background: '#fafafa', border: '1px dashed #d9d9d9' }}
        >
          <p className="text-xs" style={{ color: '#8c8c8c' }}>
            {cfg.emptyTextMsg || `No ${section.title || 'details'} have been added. Click "${cfg.addButtonLabel}" to add.`}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded" style={{ border: '1px solid #e5e7eb' }}>
          <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#fafafa' }}>
                <th
                  className="text-left text-[11px] font-semibold uppercase tracking-wide px-3 py-2"
                  style={{ color: '#595959', borderBottom: '1px solid #e5e7eb', width: 40 }}
                >
                  #
                </th>
                {gridColumns.map((f) => (
                  <th
                    key={f.id}
                    className="text-left text-[11px] font-semibold uppercase tracking-wide px-3 py-2"
                    style={{ color: '#595959', borderBottom: '1px solid #e5e7eb' }}
                  >
                    {f.label}
                  </th>
                ))}
                {cfg.allowedActions.length > 0 && (
                  <th
                    className="text-center text-[11px] font-semibold uppercase tracking-wide px-3 py-2"
                    style={{ color: '#595959', borderBottom: '1px solid #e5e7eb', width: 80 }}
                  >
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIdx) => (
                <tr key={rowIdx} className="hover:bg-gray-50 transition-colors">
                  <td className="px-3 py-2 text-xs" style={{ color: '#8c8c8c', borderBottom: '1px solid #f0f0f0' }}>
                    {rowIdx + 1}
                  </td>
                  {gridColumns.map((f) => {
                    const code = f.fieldCode || getFieldCode(f);
                    const val = row[code];
                    return (
                      <td
                        key={f.id}
                        className="px-3 py-2 text-xs"
                        style={{ color: '#262626', borderBottom: '1px solid #f0f0f0' }}
                      >
                        {val !== undefined && val !== null ? String(val) : '-'}
                      </td>
                    );
                  })}
                  {cfg.allowedActions.length > 0 && (
                    <td
                      className="px-3 py-2 text-center"
                      style={{ borderBottom: '1px solid #f0f0f0' }}
                    >
                      <div className="flex items-center justify-center gap-2">
                        {cfg.allowedActions.includes('edit') && (
                          <button
                            onClick={() => handleEdit(rowIdx)}
                            className="p-1 rounded hover:bg-blue-50 text-gray-400 hover:text-blue-600 transition-colors"
                            title="Edit"
                          >
                            <Pencil size={13} />
                          </button>
                        )}
                        {cfg.allowedActions.includes('delete') && (
                          <button
                            onClick={() => handleDelete(rowIdx)}
                            className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Preview modal */}
      <RepeaterPreviewModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditingIndex(null); }}
        section={section}
        config={cfg}
        editingRecord={editingIndex !== null ? rows[editingIndex] : null}
        onSave={handleSave}
      />
    </div>
  );
}
