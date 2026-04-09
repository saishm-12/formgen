import { useFormStore } from '../../store/formStore';
import { User, Building2, MapPin, Phone, Mail, Eye, Settings, X, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import type { ApplicantType } from '../../types/form';

export function ApplicantCard() {
  const { applicantCard, updateApplicantCard, updateApplicantCardFields, toggleApplicantCard } = useFormStore();
  const [editing, setEditing] = useState(false);

  if (!applicantCard.enabled) return null;

  const isCompany = applicantCard.type === 'company';
  const AvatarIcon = isCompany ? Building2 : User;

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden group/card relative">
      {/* Top right badge */}
      <div className="absolute top-3 right-3 flex items-center gap-2">
        <span className="px-3 py-1 bg-red-500 text-white text-[10px] font-bold uppercase tracking-wider rounded">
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
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors ${
                  !isCompany ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                <User size={12} /> Individual
              </button>
              <button
                onClick={() => updateApplicantCard({ type: 'company' as ApplicantType })}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors ${
                  isCompany ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Building2 size={12} /> Company
              </button>
            </div>
          </div>
        )}

        <div className="flex items-start gap-4">
          {/* Avatar */}
          <div className={`w-14 h-14 rounded-full flex items-center justify-center shrink-0 border-2 ${
            isCompany ? 'bg-blue-50 border-blue-200' : 'bg-gray-100 border-gray-200'
          }`}>
            <AvatarIcon size={28} className={isCompany ? 'text-blue-400' : 'text-gray-400'} />
          </div>

          <div className="flex-1 min-w-0">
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

            {/* Badge */}
            <div className="mt-0.5 mb-3 flex items-center gap-2">
              <span className={`inline-block px-2 py-0.5 border text-[11px] font-medium rounded ${
                isCompany
                  ? 'border-blue-300 text-blue-600 bg-blue-50'
                  : 'border-green-300 text-green-600 bg-green-50'
              }`}>
                {isCompany ? 'Company' : 'Individual'}
              </span>
            </div>

            {/* Company-specific fields */}
            {isCompany && (
              <div className="mb-3 space-y-2 border-b border-gray-100 pb-3">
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
                <div className="flex items-center gap-4 ml-5 text-sm text-gray-500">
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
          </div>
        </div>

        {/* Collapse indicator */}
        <div className="flex justify-center mt-2">
          <ChevronDown size={16} className="text-gray-300" />
        </div>
      </div>
    </div>
  );
}
