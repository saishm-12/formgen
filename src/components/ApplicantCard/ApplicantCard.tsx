import { useFormStore } from '../../store/formStore';
import { User, Building2, MapPin, Phone, Mail, Eye, Settings, X, ChevronDown, ChevronUp, Pencil } from 'lucide-react';
import { useState } from 'react';
import type { ApplicantType } from '../../types/form';

export function ApplicantCard() {
  const { applicantCard, updateApplicantCard, updateApplicantCardFields, toggleApplicantCard } = useFormStore();
  const [editing, setEditing] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  if (!applicantCard.enabled) return null;

  const isCompany = applicantCard.type === 'company';
  const AvatarIcon = isCompany ? Building2 : User;

  return (
    <div className="bg-white rounded overflow-hidden group/card relative" style={{ border: '1px solid #e5e7eb' }}>
      {/* Top-right badges & builder controls */}
      <div className="absolute top-3 right-3 flex items-center gap-2 z-10">
        {/* GEL APPLICANT badge — orange */}
        <span
          className="px-3 py-0.5 text-white text-[10px] font-bold uppercase tracking-wider rounded"
          style={{ background: '#fa8c16' }}
        >
          {isCompany ? 'Organization' : 'Applicant'}
        </span>
        <button
          onClick={() => setEditing(!editing)}
          className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600 opacity-0 group-hover/card:opacity-100 transition-opacity"
        >
          <Settings size={12} />
        </button>
        <button
          onClick={toggleApplicantCard}
          className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-red-500 opacity-0 group-hover/card:opacity-100 transition-opacity"
          title="Hide applicant card"
        >
          <X size={12} />
        </button>
      </div>

      <div className="p-5">
        {/* Type switcher (when editing) */}
        {editing && (
          <div className="mb-4 flex items-center gap-2">
            <span className="text-xs text-gray-500 font-medium">Card Type:</span>
            <div className="flex rounded-lg overflow-hidden border border-gray-200">
              <button
                onClick={() => updateApplicantCard({ type: 'individual' as ApplicantType })}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors ${!isCompany ? 'text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
                  }`}
                style={!isCompany ? { background: '#1677ff' } : {}}
              >
                <User size={12} /> Individual
              </button>
              <button
                onClick={() => updateApplicantCard({ type: 'company' as ApplicantType })}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors ${isCompany ? 'text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
                  }`}
                style={isCompany ? { background: '#1677ff' } : {}}
              >
                <Building2 size={12} /> Company
              </button>
            </div>
          </div>
        )}

        {/* ── Header row: avatar + name + badge + change link ── */}
        <div className="flex items-start gap-4">
          {/* Avatar — solid blue circle matching GEL */}
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center shrink-0"
            style={{ background: '#1677ff' }}
          >
            <AvatarIcon size={26} className="text-white" />
          </div>

          <div className="flex-1 min-w-0 pr-24">
            {/* Name */}
            {editing ? (
              <input
                value={applicantCard.fields.name}
                onChange={(e) => updateApplicantCardFields({ name: e.target.value })}
                className="text-base font-semibold text-gray-900 bg-transparent border-b border-dashed border-gray-300 outline-none w-full mb-1"
                placeholder={isCompany ? 'Authorized Person Name' : 'Applicant Name'}
              />
            ) : (
              <div className="text-base font-semibold text-gray-900">
                {applicantCard.fields.name || (isCompany ? 'Authorized Person Name' : 'Applicant Name')}
              </div>
            )}

            {/* Badge row + Change Applicant link */}
            <div className="mt-1 flex items-center gap-3 flex-wrap">
              {/* Type badge — blue for Individual, blue for Company (matches GEL) */}
              <span
                className="inline-block px-2.5 py-0.5 text-[11px] font-medium rounded border"
                style={{ background: '#e6f4ff', borderColor: '#91caff', color: '#1677ff' }}
              >
                {isCompany ? 'Company' : 'Individual'}
              </span>
              {/* Change Applicant link */}
              <button
                className="flex items-center gap-1 text-xs font-medium"
                style={{ color: '#f5222d' }}
              >
                <Pencil size={11} />
                Change Applicant
              </button>
            </div>
          </div>

          {/* Collapse toggle — right side */}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1 rounded hover:bg-gray-100 text-gray-400 self-center"
          >
            {collapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          </button>
        </div>

        {/* ── Contact/address section (collapsible) ── */}
        {!collapsed && (
          <>
            {/* Separator */}
            <div className="border-t mt-4 mb-3" style={{ borderColor: '#e5e7eb' }} />

            {/* Company-specific fields */}
            {isCompany && (
              <div className="mb-3 pb-3 border-b" style={{ borderColor: '#f0f0f0' }}>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Building2 size={14} className="text-gray-400 shrink-0" />
                  {editing ? (
                    <input
                      value={applicantCard.fields.companyName}
                      onChange={(e) => updateApplicantCardFields({ companyName: e.target.value })}
                      className="bg-transparent border-b border-dashed border-gray-300 outline-none text-sm flex-1"
                      placeholder="Company / Organization Name"
                    />
                  ) : (
                    <span>{applicantCard.fields.companyName || 'Company / Organization Name'}</span>
                  )}
                </div>
                <div className="flex items-center gap-4 ml-5 mt-1 text-sm text-gray-500">
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-gray-400">Designation:</span>
                    {editing ? (
                      <input
                        value={applicantCard.fields.designation}
                        onChange={(e) => updateApplicantCardFields({ designation: e.target.value })}
                        className="bg-transparent border-b border-dashed border-gray-300 outline-none text-xs w-32"
                        placeholder="e.g. Director"
                      />
                    ) : (
                      <span className="text-xs">{applicantCard.fields.designation || '—'}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-gray-400">GST:</span>
                    {editing ? (
                      <input
                        value={applicantCard.fields.gstNumber}
                        onChange={(e) => updateApplicantCardFields({ gstNumber: e.target.value })}
                        className="bg-transparent border-b border-dashed border-gray-300 outline-none text-xs w-36"
                        placeholder="GST Number"
                      />
                    ) : (
                      <span className="text-xs">{applicantCard.fields.gstNumber || '—'}</span>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {/* Address */}
              <div className="flex items-start gap-2 text-sm text-gray-600">
                <MapPin size={14} className="text-gray-400 shrink-0 mt-0.5" />
                {editing ? (
                  <div className="flex-1 space-y-1">
                    <input
                      value={applicantCard.fields.addressLine1}
                      onChange={(e) => updateApplicantCardFields({ addressLine1: e.target.value })}
                      className="bg-transparent border-b border-dashed border-gray-300 outline-none w-full text-sm"
                      placeholder="Address line 1"
                    />
                    <input
                      value={applicantCard.fields.addressLine2}
                      onChange={(e) => updateApplicantCardFields({ addressLine2: e.target.value })}
                      className="bg-transparent border-b border-dashed border-gray-300 outline-none w-full text-sm"
                      placeholder="City, State, Country - Pincode"
                    />
                  </div>
                ) : (
                  <span>
                    {applicantCard.fields.addressLine1 || 'Address'}
                    {applicantCard.fields.addressLine2 && <>, {applicantCard.fields.addressLine2}</>}
                  </span>
                )}
              </div>

              {/* Phone & Email */}
              <div className="flex items-center gap-6 text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <Phone size={14} className="text-gray-400" />
                  {editing ? (
                    <input
                      value={applicantCard.fields.phone}
                      onChange={(e) => updateApplicantCardFields({ phone: e.target.value })}
                      className="bg-transparent border-b border-dashed border-gray-300 outline-none text-sm w-32"
                      placeholder="Phone"
                    />
                  ) : (
                    <span>{applicantCard.fields.phone || '****0000'}</span>
                  )}
                  <Eye size={12} className="text-gray-300" />
                </div>
                <div className="flex items-center gap-2">
                  <Mail size={14} className="text-gray-400" />
                  {editing ? (
                    <input
                      value={applicantCard.fields.email}
                      onChange={(e) => updateApplicantCardFields({ email: e.target.value })}
                      className="bg-transparent border-b border-dashed border-gray-300 outline-none text-sm w-44"
                      placeholder="Email"
                    />
                  ) : (
                    <span>{applicantCard.fields.email || 'xx***@xyz.com'}</span>
                  )}
                  <Eye size={12} className="text-gray-300" />
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

