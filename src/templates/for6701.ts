/**
 * FOR6701 — Form C: Permission for Felling of Trees
 *
 * Pre-built template matching the structure of the live GEL service at:
 *   src/services/pages/app/FOR/FOR6701
 *
 * Sections and field names are 1-to-1 with the source form.
 */

import type { FormState } from '../types/form';

// ─── Static IDs ───
const T1 = 'for6701-tab1';
const T2 = 'for6701-tab2';

const S_PERM = 'for6701-s-perm';
const S_APPL = 'for6701-s-appl';
const S_PROP = 'for6701-s-prop';
const S_MATL = 'for6701-s-matl';
const S_DISP = 'for6701-s-disp';
const S_TRAN = 'for6701-s-tran';
const S_OTHR = 'for6701-s-othr';

// Tab 1 fields
const F_FORMB = 'for6701-f-FormB';
const F_PERMMODE = 'for6701-f-permission_mode';
const F_APPLNOTE = 'for6701-f-applnote';
const F_PROPNAME = 'for6701-f-propname';
const F_PROPAREA = 'for6701-f-proparea';
const F_PROPDISTRICT = 'for6701-f-propDistrict';
const F_PROPTALUKA = 'for6701-f-propTaluka';
const F_PROPVILLAGE = 'for6701-f-propVillage';
const F_PROPPINCODE = 'for6701-f-propPincode';
const F_SURVEYNO = 'for6701-f-surveyNo';
const F_SUBDIVNO = 'for6701-f-subDivNo';
const F_PROPSRNO = 'for6701-f-propSrNo';
const F_PROPADDRESS = 'for6701-f-propAddress';
const F_BOUNDARYDESC = 'for6701-f-boundarydesc';
const F_JUSTIFICATION = 'for6701-f-justification';

// Tab 2 — material modal fields
const F_SPECIES = 'for6701-f-species';
const F_TREENO = 'for6701-f-treeNo';
const F_CLASS = 'for6701-f-class';
const F_NOOFLOGS = 'for6701-f-noOfLogs';
const F_QUANTITY = 'for6701-f-quantity';
const F_NOOFPOLES = 'for6701-f-noOfPoles';
const F_FIREWOOD = 'for6701-f-firewood';
const F_REMARKS = 'for6701-f-remarks';

// Tab 2 — other fields
const F_DISPOSINGTYPE = 'for6701-f-disposingtype';
const F_TRANSPORTKEY = 'for6701-f-transportkey';
const F_TRANSMITROUTE = 'for6701-f-transmitroute';
const F_STRTREECIRCUM = 'for6701-f-strtreecircum';
const F_REMOVALDATE = 'for6701-f-removaldate';
const F_SUPPORTEDDOC = 'for6701-f-supporteddoc';

// Actions
const A1_T1 = 'for6701-a-t1-proceed';
const A1_T2_PREV = 'for6701-a-t2-prev';
const A1_T2_PROCEED = 'for6701-a-t2-proceed';

// Rules
const R_PERMMODE = 'for6701-r-permmode';
const R_JUSTIFICATION = 'for6701-r-justification';
const R_HIDE_APPL = 'for6701-r-hide-appl';
const R_HIDE_PROP = 'for6701-r-hide-prop';
const R_HIDE_BTN = 'for6701-r-hide-btn';

// Rule condition / action fragment IDs
const RC_PM = 'for6701-rc-pm';
const RA_PM = 'for6701-ra-pm';
const RC_JU = 'for6701-rc-ju';
const RA_JU = 'for6701-ra-ju';
const RC_APPL = 'for6701-rc-appl';
const RA_APPL = 'for6701-ra-appl';
const RC_PROP = 'for6701-rc-prop';
const RA_PROP = 'for6701-ra-prop';
const RC_BTN = 'for6701-rc-btn';
const RA_BTN = 'for6701-ra-btn';

export const FOR6701_TEMPLATE: Omit<FormState, 'activeTabId'> & { activeTabId: string } = {
    formName: 'Form C - Permission for Felling of Trees',
    serviceId: 'FOR6701',
    activeTabId: T1,
    applicantCard: {
        enabled: true,
        type: 'individual',
        fields: {
            name: 'Applicant Name',
            badge: 'Individual',
            addressLine1: '123, Sample Address, Panaji',
            addressLine2: 'Goa - 403001',
            phone: '****1234',
            email: 'xx***@xyz.com',
            companyName: '',
            designation: '',
            gstNumber: '',
        },
    },
    infoBanner: {
        enabled: true,
        lines: [
            'This application is for Form C — Permission for Felling of Trees.',
            'Ensure you have Form B (Permission for Tree Felling) acknowledgement number ready, if applicable.',
            'Upload all supporting documents and note your acknowledgement number after submission.',
        ],
    },
    globalRules: [],

    tabs: [
        // ═══════════════════════════════════════
        // TAB 1 — Applicant Details
        // ═══════════════════════════════════════
        {
            id: T1,
            name: 'Applicant Details',
            sections: [
                // ── Section 1: Permission Details ──
                {
                    id: S_PERM,
                    title: 'Permission Details',
                    repeatable: false,
                    colSpan: 12,
                    fields: [
                        {
                            id: F_FORMB,
                            type: 'radio',
                            label: 'Is Permission For Felling of trees (Form B) taken?',
                            fieldCode: 'FormB',
                            colSpan: 6,
                            required: true,
                            options: [
                                { label: 'Yes', value: 'Y' },
                                { label: 'No', value: 'N' },
                            ],
                        },
                        {
                            id: F_PERMMODE,
                            type: 'radio',
                            label: 'Permission issued online?',
                            fieldCode: 'permission_mode',
                            colSpan: 6,
                            required: true,
                            options: [
                                { label: 'Yes', value: 'Y' },
                                { label: 'No', value: 'N' },
                            ],
                        },
                    ],
                },

                // ── Section 2: Applicant Name & Address Details ──
                {
                    id: S_APPL,
                    title: 'Applicant Name & Address Details',
                    repeatable: false,
                    colSpan: 12,
                    fields: [
                        {
                            id: F_APPLNOTE,
                            type: 'note-label',
                            label: 'Applicant profile',
                            fieldCode: 'applicantProfileNote',
                            colSpan: 12,
                            typeConfig: {
                                useDefault: false,
                                notes: [
                                    'Applicant name and address details are pre-filled from your registered profile.',
                                    'Contact information, property address and other personal data are shown here.',
                                ],
                                showIcon: false,
                                closable: false,
                            },
                        },
                    ],
                },

                // ── Section 3: Property Details ──
                {
                    id: S_PROP,
                    title: 'Property Details',
                    repeatable: false,
                    colSpan: 12,
                    fields: [
                        {
                            id: F_PROPNAME,
                            type: 'text',
                            label: 'Name of the Property',
                            fieldCode: 'propname',
                            colSpan: 4,
                            required: true,
                            typeConfig: { maxLength: 150 },
                        },
                        {
                            id: F_PROPAREA,
                            type: 'unit',
                            label: 'Total Area of Property',
                            fieldCode: 'proparea',
                            colSpan: 4,
                            required: true,
                            typeConfig: {
                                addon: 'm²',
                                addonPosition: 'right',
                                min: 1,
                                max: 99999999.999,
                                precision: 3,
                            },
                        },
                        {
                            id: F_PROPDISTRICT,
                            type: 'select',
                            label: 'District',
                            fieldCode: 'propDistrict',
                            colSpan: 4,
                            required: true,
                            dataSource: {
                                type: 'api',
                                url: '/api/district/list',
                                method: 'GET',
                                labelKey: 'name',
                                valueKey: 'id',
                            },
                        },
                        {
                            id: F_PROPTALUKA,
                            type: 'select',
                            label: 'Taluka',
                            fieldCode: 'propTaluka',
                            colSpan: 4,
                            required: true,
                            dataSource: {
                                type: 'api',
                                url: '/api/taluka/list',
                                method: 'GET',
                                labelKey: 'name',
                                valueKey: 'id',
                                dependsOn: ['propDistrict'],
                            },
                        },
                        {
                            id: F_PROPVILLAGE,
                            type: 'select',
                            label: 'Village',
                            fieldCode: 'propVillage',
                            colSpan: 4,
                            required: true,
                            dataSource: {
                                type: 'api',
                                url: '/api/village/list',
                                method: 'GET',
                                labelKey: 'name',
                                valueKey: 'id',
                                dependsOn: ['propTaluka'],
                            },
                        },
                        {
                            id: F_PROPPINCODE,
                            type: 'pincode',
                            label: 'Pincode',
                            fieldCode: 'propPincode',
                            colSpan: 4,
                            required: true,
                        },
                        {
                            id: F_SURVEYNO,
                            type: 'select',
                            label: 'Survey Number',
                            fieldCode: 'surveyNo',
                            colSpan: 4,
                            required: false,
                            dataSource: {
                                type: 'api',
                                url: '/api/survey/list',
                                method: 'GET',
                                labelKey: 'name',
                                valueKey: 'id',
                                dependsOn: ['propVillage'],
                            },
                        },
                        {
                            id: F_SUBDIVNO,
                            type: 'select',
                            label: 'Subdivision Number',
                            fieldCode: 'subDivNo',
                            colSpan: 4,
                            required: false,
                            dataSource: {
                                type: 'api',
                                url: '/api/subdivision/list',
                                method: 'GET',
                                labelKey: 'name',
                                valueKey: 'id',
                                dependsOn: ['surveyNo'],
                            },
                        },
                        {
                            id: F_PROPSRNO,
                            type: 'text',
                            label: 'Serial Number of Property',
                            fieldCode: 'propSrNo',
                            colSpan: 4,
                            required: false,
                            disabled: true,
                        },
                        {
                            id: F_PROPADDRESS,
                            type: 'address',
                            label: 'Property Address',
                            fieldCode: 'propAddress',
                            colSpan: 12,
                            required: true,
                        },
                        {
                            id: F_BOUNDARYDESC,
                            type: 'textarea',
                            label: 'Description of Boundaries',
                            fieldCode: 'boundarydesc',
                            colSpan: 12,
                            required: true,
                            typeConfig: { maxLength: 200 },
                        },
                        {
                            id: F_JUSTIFICATION,
                            type: 'textarea',
                            label: 'Justification for Felling of trees',
                            fieldCode: 'justification',
                            colSpan: 12,
                            required: true,
                            tooltip: 'Describe the way in which the tree posed danger and the reasons why you could not wait to seek permission for cutting it.',
                            typeConfig: { maxLength: 200 },
                        },
                    ],
                },
            ],
            actions: [
                {
                    id: A1_T1,
                    label: 'Save & Proceed',
                    type: 'submit',
                    variant: 'primary',
                },
            ],
            rules: [
                // Hide "Permission issued online?" unless Form B was taken (FormB = Y)
                {
                    id: R_PERMMODE,
                    targetFieldId: F_PERMMODE,
                    name: 'Hide permission_mode when Form B not taken',
                    priority: 10,
                    conditions: [
                        {
                            id: RC_PM,
                            groupNo: 1,
                            leftField: 'FormB',
                            operator: 'NEQ',
                            rightValue: 'Y',
                        },
                    ],
                    actions: [
                        {
                            id: RA_PM,
                            actionType: 'SET_VISIBLE',
                            actionValue: false,
                        },
                    ],
                },
                // Hide "Justification" unless Form B was NOT taken (FormB = N)
                {
                    id: R_JUSTIFICATION,
                    targetFieldId: F_JUSTIFICATION,
                    name: 'Hide justification when Form B was taken',
                    priority: 10,
                    conditions: [
                        {
                            id: RC_JU,
                            groupNo: 1,
                            leftField: 'FormB',
                            operator: 'NEQ',
                            rightValue: 'N',
                        },
                    ],
                    actions: [
                        {
                            id: RA_JU,
                            actionType: 'SET_VISIBLE',
                            actionValue: false,
                        },
                    ],
                },

                // Hide "Applicant Name & Address Details" section until FormB is answered
                {
                    id: R_HIDE_APPL,
                    targetFieldId: '',
                    targetSectionId: S_APPL,
                    name: 'Hide Applicant section until FormB answered',
                    priority: 5,
                    conditions: [
                        {
                            id: RC_APPL,
                            groupNo: 1,
                            leftField: 'FormB',
                            operator: 'IS_EMPTY',
                        },
                    ],
                    actions: [
                        {
                            id: RA_APPL,
                            actionType: 'SET_VISIBLE',
                            actionValue: false,
                        },
                    ],
                },

                // Hide "Property Details" section until FormB is answered
                {
                    id: R_HIDE_PROP,
                    targetFieldId: '',
                    targetSectionId: S_PROP,
                    name: 'Hide Property section until FormB answered',
                    priority: 5,
                    conditions: [
                        {
                            id: RC_PROP,
                            groupNo: 1,
                            leftField: 'FormB',
                            operator: 'IS_EMPTY',
                        },
                    ],
                    actions: [
                        {
                            id: RA_PROP,
                            actionType: 'SET_VISIBLE',
                            actionValue: false,
                        },
                    ],
                },

                // Hide "Save & Proceed" button until FormB is answered
                {
                    id: R_HIDE_BTN,
                    targetFieldId: '',
                    targetActionId: A1_T1,
                    name: 'Hide Save & Proceed until FormB answered',
                    priority: 5,
                    conditions: [
                        {
                            id: RC_BTN,
                            groupNo: 1,
                            leftField: 'FormB',
                            operator: 'IS_EMPTY',
                        },
                    ],
                    actions: [
                        {
                            id: RA_BTN,
                            actionType: 'SET_VISIBLE',
                            actionValue: false,
                        },
                    ],
                },
            ],
        },

        // ═══════════════════════════════════════
        // TAB 2 — Additional Details
        // ═══════════════════════════════════════
        {
            id: T2,
            name: 'Additional Details',
            sections: [
                // ── Section: Material Details (Repeatable / ModalDataTable) ──
                {
                    id: S_MATL,
                    title: 'Details of material obtained from the felled trees',
                    repeatable: true,
                    colSpan: 12,
                    repeaterConfig: {
                        addButtonLabel: 'Add Material Details',
                        modalTitle: 'Material details obtained from the felled trees',
                        allowedActions: ['edit', 'delete', 'view'],
                        excludedColumns: [],
                        columns: [
                            { title: 'Species', dataIndex: 'species' },
                            { title: 'Tree Number', dataIndex: 'treeNo' },
                            { title: 'Class', dataIndex: 'class' },
                            { title: 'Number of Logs', dataIndex: 'noOfLogs' },
                            { title: 'Quantity (m³)', dataIndex: 'quantity' },
                            { title: 'Number of Poles', dataIndex: 'noOfPoles' },
                            { title: 'Firewood (m³)', dataIndex: 'firewood' },
                            { title: 'Remarks', dataIndex: 'remarks' },
                        ],
                        filterDisable: true,
                        showAddButton: true,
                        controlled: true,
                        pageSize: 10,
                        showSaveAndClose: true,
                        showSaveAndAddMore: true,
                        showClose: true,
                        emptyTextMsg: 'No material details added. Click "Add Material Details" to add.',
                    },
                    fields: [
                        {
                            id: F_SPECIES,
                            type: 'select',
                            label: 'Species',
                            fieldCode: 'species',
                            colSpan: 4,
                            required: true,
                            dataSource: {
                                type: 'api',
                                url: '/api/species/list',
                                method: 'GET',
                                labelKey: 'name',
                                valueKey: 'id',
                            },
                        },
                        {
                            id: F_TREENO,
                            type: 'text',
                            label: 'Tree Number',
                            fieldCode: 'treeNo',
                            colSpan: 4,
                            required: true,
                            typeConfig: { maxLength: 25 },
                        },
                        {
                            id: F_CLASS,
                            type: 'text',
                            label: 'Class',
                            fieldCode: 'class',
                            colSpan: 4,
                            required: true,
                            disabled: true,
                        },
                        {
                            id: F_NOOFLOGS,
                            type: 'integer',
                            label: 'Number of Logs',
                            fieldCode: 'noOfLogs',
                            colSpan: 4,
                            required: true,
                        },
                        {
                            id: F_QUANTITY,
                            type: 'unit',
                            label: 'Quantity',
                            fieldCode: 'quantity',
                            colSpan: 4,
                            required: true,
                            typeConfig: {
                                addon: 'm³',
                                addonPosition: 'right',
                                min: 0.01,
                                precision: 2,
                            },
                        },
                        {
                            id: F_NOOFPOLES,
                            type: 'integer',
                            label: 'Number of Poles',
                            fieldCode: 'noOfPoles',
                            colSpan: 4,
                            required: false,
                        },
                        {
                            id: F_FIREWOOD,
                            type: 'unit',
                            label: 'Firewood',
                            fieldCode: 'firewood',
                            colSpan: 4,
                            required: true,
                            typeConfig: {
                                addon: 'm³',
                                addonPosition: 'right',
                                min: 0.01,
                                precision: 2,
                            },
                        },
                        {
                            id: F_REMARKS,
                            type: 'text',
                            label: 'Remarks',
                            fieldCode: 'remarks',
                            colSpan: 12,
                            required: false,
                        },
                    ],
                },

                // ── Section: Disposal Type ──
                {
                    id: S_DISP,
                    title: 'The Manner in which the material is intended to be disposed by Sale, Self-Use or Both',
                    repeatable: false,
                    colSpan: 12,
                    fields: [
                        {
                            id: F_DISPOSINGTYPE,
                            type: 'select',
                            label: 'Material intended for disposal',
                            fieldCode: 'disposingtype',
                            colSpan: 4,
                            required: true,
                            options: [
                                { label: 'Self-Use', value: 'Self-Use' },
                                { label: 'By-Sale', value: 'By-Sale' },
                                { label: 'Both (Self-Use & By-Sale)', value: 'Both(Self-BySale)' },
                            ],
                            tooltip: 'Option will be enabled once material details are added',
                        },
                    ],
                },

                // ── Section: Transport Details ──
                {
                    id: S_TRAN,
                    title: 'The Manner in which material will be removed that is by road, rail or waterways',
                    repeatable: false,
                    colSpan: 12,
                    fields: [
                        {
                            id: F_TRANSPORTKEY,
                            type: 'select',
                            label: 'Mode Of Transport',
                            fieldCode: 'transportkey',
                            colSpan: 4,
                            required: true,
                            dataSource: {
                                type: 'api',
                                url: '/api/transport/list',
                                method: 'GET',
                                labelKey: 'name',
                                valueKey: 'id',
                            },
                        },
                        {
                            id: F_TRANSMITROUTE,
                            type: 'text',
                            label: 'Transit Route',
                            fieldCode: 'transmitroute',
                            colSpan: 8,
                            required: true,
                            typeConfig: { maxLength: 150 },
                        },
                        {
                            id: F_STRTREECIRCUM,
                            type: 'textarea',
                            label: 'Circumstances under which trees were felled',
                            fieldCode: 'strtreecircum',
                            colSpan: 12,
                            required: true,
                            typeConfig: { maxLength: 200 },
                        },
                    ],
                },

                // ── Section: Other Details ──
                {
                    id: S_OTHR,
                    title: 'Other Details',
                    repeatable: false,
                    colSpan: 12,
                    fields: [
                        {
                            id: F_REMOVALDATE,
                            type: 'date-picker',
                            label: 'Removal of material will be completed by',
                            fieldCode: 'removaldate',
                            colSpan: 4,
                            required: true,
                            typeConfig: {
                                displayFormat: 'DD-MMM-YYYY',
                                disablePast: true,
                            },
                        },
                        {
                            id: F_SUPPORTEDDOC,
                            type: 'checkbox',
                            label: 'Supporting Document',
                            fieldCode: 'supporteddoc',
                            colSpan: 12,
                            required: false,
                            options: [
                                { label: 'Do you want to upload any supporting document?', value: 'Y' },
                            ],
                        },
                    ],
                },
            ],
            actions: [
                {
                    id: A1_T2_PREV,
                    label: 'Previous',
                    type: 'button',
                    variant: 'outline',
                },
                {
                    id: A1_T2_PROCEED,
                    label: 'Save & Proceed',
                    type: 'submit',
                    variant: 'primary',
                },
            ],
            rules: [],
        },
    ],
};
