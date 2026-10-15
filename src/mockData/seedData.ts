// All synthetic demo data generators for DocFlow Studio, in one place: states, demo user
// accounts + role catalog, the document type/version/page catalog, and the supporting
// workflow entities (prompts, escalations, publish/sync tasks, transaction mappings, audit
// logs, version-upgrade proposals). mockDb.ts calls these once to bootstrap its dataset.
import { StateModel } from '../models/StateModel';
import { ALL_STATES } from '../models/statesAndInitials';
import { RoleEntity, UserDetailsModel } from '../models/UserModel';
import { StateList } from '../models/StatesList';
import { AllUsersModel, InvitedUsers } from '../models/AllUsers';
import { PERMISSIONS, buildPermissionCatalog } from '../constants/permissions';
import { DocumentTypesModel, DocumentPriority } from '../models/DocumentTypesModel';
import { DocumentVersionModel } from '../models/DocumentVersionModel';
import { VersionPageModel, ValidationRule } from '../models/VersionPageModel';
import { PromptsModel, PromptsResponse } from '../models/promptsModel';
import { PublishSyncTask, ChangeDetail } from '../models/PublishSyncTaskModel';
import { AuditLogModel } from '../models/auditModel';
import { TransactionField } from '../models/TransactionFieldModel';
import { EnrichedVersionUpgradeProposalModel } from '../models/VersionUpgradeProposalModel';
import { genId, pickMany, pickRandom, randomBool, randomDateWithin, randomInt, futureDate } from './utils';
import { mockPageImagePath } from './assets';

// ===========================================================================
// States
// ===========================================================================

const DEMO_STATE_ABBREVIATIONS = ['CA', 'TX', 'FL', 'NY', 'WA', 'CO', 'AZ', 'GA', 'NC', 'OH', 'ON', 'IL'];

export const buildStates = (): StateModel[] =>
  DEMO_STATE_ABBREVIATIONS.map((abbr) => {
    const info = ALL_STATES.find((s) => s.abbreviation === abbr)!;
    const totalDocument = randomInt(8, 14);
    const completedDocument = randomInt(3, totalDocument - 1);
    const pendingDocument = totalDocument - completedDocument;
    return {
      uId: genId('st'),
      country: info.country,
      stateName: info.name,
      stateInitial: info.abbreviation,
      totalDocument,
      pendingDocument,
      completedDocument,
      uploadedDocument: randomInt(1, 5),
      approvedDocument: completedDocument,
      verifiedDocumentCount: randomInt(1, completedDocument),
      preferredModel: 'gpt-4o',
      versionMismatchDetectionEnabled: Math.random() > 0.3,
      metrics: {
        training: randomInt(0, 6),
        testing: randomInt(0, 5),
        escalated: randomInt(0, 3),
        readyForProduction: randomInt(0, 4),
        publishedToProduction: randomInt(2, 10),
        unresolvedProposalCount: randomInt(0, 3),
      },
    } satisfies StateModel;
  });

// ===========================================================================
// Demo accounts + role permission catalog
// ===========================================================================

export interface DemoAccount {
  username: string;
  password: string;
  user: UserDetailsModel;
}

const makeRole = (roleName: string, roleCode: string, roleShortForm: string, allowedActions: string[]): RoleEntity => ({
  uId: genId('role'),
  roleName,
  roleCode,
  roleShortForm,
  permissions: buildPermissionCatalog(allowedActions.map((action) => ({ action, displayName: action, allowed: true }))),
});

const ROLE_DEFINITIONS: { roleName: string; roleCode: string; roleShortForm: string; allowedActions: string[] }[] = [
  { roleName: 'Admin', roleCode: 'admin', roleShortForm: 'ad', allowedActions: [PERMISSIONS.ADMIN_ACCESS] },
  {
    roleName: 'Developer',
    roleCode: 'dev',
    roleShortForm: 'dev',
    allowedActions: [PERMISSIONS.ACCESS_ALL_STATES, PERMISSIONS.MODIFY_MODEL, PERMISSIONS.CUSTOM_PROMPT, PERMISSIONS.MODIFY_PROMPT, PERMISSIONS.DELETE_VALIDATION_RULE, PERMISSIONS.CAN_CROP_THE_IMAGE, PERMISSIONS.CAN_SEE_TIMER, PERMISSIONS.SYNC_BUTTON, PERMISSIONS.SYNC_DASHBOARD, PERMISSIONS.ALL_ESCALATIONS],
  },
  {
    roleName: 'Compliance Trainer',
    roleCode: 'cca',
    roleShortForm: 'cca',
    allowedActions: [PERMISSIONS.IS_COMPLIANCE_TRAINER, PERMISSIONS.TRAINING_ACCESS, PERMISSIONS.CUSTOM_PROMPT, PERMISSIONS.CAN_CROP_THE_IMAGE, PERMISSIONS.IS_DOCUMENT_TRAINER, PERMISSIONS.CAN_SEE_TIMER],
  },
  {
    roleName: 'Transaction Trainer',
    roleCode: 'tra',
    roleShortForm: 'tra',
    allowedActions: [PERMISSIONS.IS_TRANSACTION_TRAINER, PERMISSIONS.TRANSACTION_FIELDS, PERMISSIONS.VIEW_TRX_FIELD_MAPPING, PERMISSIONS.TRAINING_ACCESS, PERMISSIONS.CAN_CROP_THE_IMAGE],
  },
  {
    roleName: 'Production Support',
    roleCode: 'prod_role',
    roleShortForm: 'ps',
    allowedActions: [PERMISSIONS.PUSH_DOCUMENT_TO_LOWER_ENV, PERMISSIONS.SYNC_DASHBOARD, PERMISSIONS.SYNC_BUTTON, PERMISSIONS.ALL_ESCALATIONS, PERMISSIONS.ACCESS_ALL_STATES],
  },
  {
    roleName: 'Manager',
    roleCode: 'manager',
    roleShortForm: 'ma',
    allowedActions: [PERMISSIONS.USER_MANAGEMENT, PERMISSIONS.STATE_ACCESS_MANAGEMENT, PERMISSIONS.ROLE_MANAGEMENT, PERMISSIONS.ADD_NEW_DOCUMENT_TYPE, PERMISSIONS.CAN_TOGGLE_AUTO_APPROVE, PERMISSIONS.ALL_ESCALATIONS, PERMISSIONS.ACCESS_ALL_STATES],
  },
];

export const buildRolePermissionCatalog = (): RoleEntity[] => ROLE_DEFINITIONS.map((def) => makeRole(def.roleName, def.roleCode, def.roleShortForm, def.allowedActions));

const toStateList = (states: StateModel[]): StateList[] => states.map((s) => ({ stateUId: s.uId, stateName: s.stateName }));

// Every demo account gets every role (so any login can switch between all permission sets via
// the in-app role switcher), but each still *defaults* to its original, respective role —
// roleCodes is ordered with that primary role first, the rest just along for the ride.
const ALL_ROLE_CODES = ['admin', 'dev', 'cca', 'tra', 'prod_role', 'manager'];
const withAllRoles = (primary: string): string[] => [primary, ...ALL_ROLE_CODES.filter((r) => r !== primary)];

const ACCOUNT_DEFS: { username: string; password: string; name: string; roleCodes: string[] }[] = [
  { username: 'admin.demo', password: 'Demo@123', name: 'Avery Nolan', roleCodes: withAllRoles('admin') },
  { username: 'dev.demo', password: 'Demo@123', name: 'Priya Chen', roleCodes: withAllRoles('dev') },
  { username: 'compliance.demo', password: 'Demo@123', name: 'Jordan Blake', roleCodes: withAllRoles('cca') },
  { username: 'compliance2.demo', password: 'Demo@123', name: 'Morgan Reyes', roleCodes: withAllRoles('cca') },
  { username: 'transaction.demo', password: 'Demo@123', name: 'Sasha Lund', roleCodes: withAllRoles('tra') },
  { username: 'transaction2.demo', password: 'Demo@123', name: 'Devon Patel', roleCodes: withAllRoles('tra') },
  { username: 'production.demo', password: 'Demo@123', name: 'Riley Kim', roleCodes: withAllRoles('prod_role') },
  { username: 'manager.demo', password: 'Demo@123', name: 'Taylor Osei', roleCodes: withAllRoles('manager') },
  { username: 'multi.demo', password: 'Demo@123', name: 'Casey Fontaine', roleCodes: withAllRoles('cca') },
  { username: 'multi2.demo', password: 'Demo@123', name: 'Elliot Marsh', roleCodes: withAllRoles('manager') },
];

export const buildDemoAccounts = (roleCatalog: RoleEntity[], states: StateModel[]): DemoAccount[] => {
  const stateList = toStateList(states);
  const assignedStates = stateList.slice(0, 5);

  return ACCOUNT_DEFS.map((def) => {
    // Order roleEntities to match def.roleCodes (primary role first), not the catalog's fixed order.
    const roleEntities = def.roleCodes.map((code) => roleCatalog.find((r) => r.roleCode === code)).filter((r): r is RoleEntity => !!r);
    const currentRole = roleEntities[0]?.roleCode || 'unassigned';
    const oktaId = genId('okta');
    const uId = genId('user');
    const email = `${def.username}@docflowstudio.dev`;

    const user: UserDetailsModel = {
      uId,
      oktaId,
      name: def.name,
      role: roleEntities,
      roles: roleEntities,
      rolesUIds: roleEntities.map((r) => r.uId!),
      currentRole,
      registeredOn: randomDateWithin(400, 60),
      email,
      status: 'Active',
      stateList: def.roleCodes.includes('admin') || def.roleCodes.includes('prod_role') || def.roleCodes.includes('manager') ? stateList : assignedStates,
      roleEntity: roleEntities[0],
      roleEntities,
    };

    return { username: def.username, password: def.password, user };
  });
};

export const buildAllUsers = (accounts: DemoAccount[]): AllUsersModel[] =>
  accounts.map((acc) => ({
    uId: acc.user.uId,
    name: acc.user.name,
    role: acc.user.roleEntities || [],
    roles: acc.user.roleEntities,
    roleEntities: acc.user.roleEntities,
    rolesUIds: acc.user.rolesUIds,
    currentRole: acc.user.currentRole,
    registeredOn: acc.user.registeredOn,
    email: acc.user.email,
    stateList: acc.user.stateList,
    status: 'Active',
  }));

export const buildInvitedUsers = (roleCatalog: RoleEntity[], states: StateModel[], invitedByName: string): InvitedUsers[] => {
  const stateList = toStateList(states);
  const pending = [
    { email: 'newhire.compliance@docflowstudio.dev', roleCode: 'cca' },
    { email: 'newhire.transaction@docflowstudio.dev', roleCode: 'tra' },
    { email: 'newhire.dev@docflowstudio.dev', roleCode: 'dev' },
  ];

  return pending.map(
    (p) =>
      ({
        uId: genId('invite'),
        role: roleCatalog.filter((r) => r.roleCode === p.roleCode),
        roleEntities: roleCatalog.filter((r) => r.roleCode === p.roleCode),
        rolesUIds: roleCatalog.filter((r) => r.roleCode === p.roleCode).map((r) => r.uId!),
        email: p.email,
        status: 'Pending',
        invitedBy: genId('user'),
        invitedByName,
        assignedStates: stateList.slice(0, 2),
      }) satisfies InvitedUsers
  );
};

// ===========================================================================
// Document type / version / page catalog
// ===========================================================================

// Backend's DocumentTypeStatus enum values (CommonCredentials.ts) — pages/versions must use
// these exact strings so status filters/badges in the UI render correctly.
const VERSION_STATUSES = ['InProgress', 'Training', 'Testing', 'Escalated', 'Ready-For-Production', 'Publish-To-Production', 'Inactive'] as const;
type VersionStatus = (typeof VERSION_STATUSES)[number];

const VERSION_STATUS_TO_COUNTER: Record<VersionStatus, keyof DocumentTypesModel> = {
  InProgress: 'ready_for_dev',
  Training: 'Training',
  Testing: 'Testing',
  Escalated: 'Esclated',
  'Ready-For-Production': 'Ready_For_Production',
  'Publish-To-Production': 'Publish_To_Production',
  Inactive: 'Inactive',
};

const PAGE_STATUSES = ['ready-for-cca', 'ready-for-dev', 'requested-changes', 'model_json_extracted', 'fewShot_json_processing', 'json_approved', 'complete'] as const;

const DOCUMENT_TYPE_NAMES = ['Residential Purchase Agreement', 'Lead-Based Paint Disclosure', 'Listing Agreement Addendum', 'Buyer Representation Agreement', 'Property Condition Disclosure', 'Agency Relationship Disclosure', 'Commission Agreement', 'Short Sale Addendum', 'HOA Disclosure Statement', 'Flood Zone Notice', 'Title Insurance Binder', 'Closing Cost Worksheet', 'Seller Net Sheet', 'Dual Agency Consent Form'];

// dataType is strictly 'string' | 'boolean' in the UI's own ValidationRule model (see
// src/models/VersionPageModel.ts) — the dataType <Select> only ever offers those two options.
const FIELD_NAME_POOL: { name: string; dataType: 'string' | 'boolean'; rule: string }[] = [
  { name: 'Buyer Name', dataType: 'string', rule: 'Required, non-empty free text' },
  { name: 'Seller Name', dataType: 'string', rule: 'Required, non-empty free text' },
  { name: 'Property Address', dataType: 'string', rule: 'Required, must include street + city + state + zip' },
  { name: 'Purchase Price', dataType: 'string', rule: 'Required, numeric, 2 decimal places' },
  { name: 'Closing Date', dataType: 'string', rule: 'Required, format MM/DD/YYYY, must be a future date' },
  { name: 'Earnest Money Amount', dataType: 'string', rule: 'Numeric, must be less than Purchase Price' },
  { name: 'Agent License Number', dataType: 'string', rule: 'Required, alphanumeric, 6-10 characters' },
  { name: 'Signature Date', dataType: 'string', rule: 'Required, format MM/DD/YYYY' },
  { name: 'Broker Name', dataType: 'string', rule: 'Required, non-empty free text' },
  { name: 'Commission Percentage', dataType: 'string', rule: 'Numeric, between 0 and 10' },
  { name: 'Inspection Period (Days)', dataType: 'string', rule: 'Integer, between 1 and 30' },
  { name: 'Financing Contingency', dataType: 'boolean', rule: 'Checkbox present/absent' },
  { name: 'Buyer Signature Present', dataType: 'boolean', rule: 'Signature block must be filled' },
  { name: 'Seller Signature Present', dataType: 'boolean', rule: 'Signature block must be filled' },
];

// fieldType is a display-color tag, not a data type — the table's "validation type" <Select>
// only ever offers these five values (anything else falls back to 'red').
const FIELD_TYPES = ['red', 'blue', 'green', 'purple', 'orange'] as const;

const buildVrJson = (pageUId: string, stateUId: string, trxFieldPool: { fieldName: string; fieldCode?: string }[] = []) => {
  const groupId = randomBool(0.4) ? genId('group') : undefined;
  const fields: ValidationRule[] = pickMany(FIELD_NAME_POOL, randomInt(4, 7)).map((f, idx) => {
    const trxField = randomBool(0.25) ? pickRandom(trxFieldPool) : undefined;
    return {
      fieldName: f.name,
      dataType: f.dataType,
      fieldType: pickRandom(FIELD_TYPES),
      validationRule: f.rule,
      id: genId('rule'),
      groupId: groupId && idx < 2 ? groupId : undefined,
      trxFieldName: trxField?.fieldName,
      trxFieldCode: trxField?.fieldCode,
    };
  });
  return { pageUId, stateUId, fields };
};

export interface Catalog {
  documentTypes: DocumentTypesModel[];
  versions: DocumentVersionModel[];
  pages: VersionPageModel[];
}

export const buildCatalog = (states: StateModel[], accounts: DemoAccount[]): Catalog => {
  const documentTypes: DocumentTypesModel[] = [];
  const versions: DocumentVersionModel[] = [];
  const pages: VersionPageModel[] = [];
  const trainerAccounts = accounts.filter((a) => a.user.currentRole === 'cca' || a.user.currentRole === 'tra');

  states.forEach((state) => {
    const namesForState = pickMany(DOCUMENT_TYPE_NAMES, 6);

    namesForState.forEach((documentName) => {
      const typeUId = genId('dt');
      const isTransaction = randomBool(0.35);
      const isCompliance = !isTransaction && randomBool(0.7);
      const priority: DocumentPriority = randomBool(0.3) ? pickRandom(['High', 'Medium', 'Low'] as const) : '';
      const critical = priority === '' ? randomBool(0.1) : false;

      const counters: Record<string, number> = { ready_for_dev: 0, ready_for_cca: 0, Testing: 0, Esclated: 0, Ready_For_Production: 0, Publish_To_Production: 0, Training: 0, Inactive: 0, complete: 0 };

      const versionCount = randomInt(1, 3);
      for (let v = 1; v <= versionCount; v++) {
        const versionUId = genId('ver');
        const status: VersionStatus = pickRandom(VERSION_STATUSES);
        counters[VERSION_STATUS_TO_COUNTER[status] as string] += 1;

        const pageCount = randomInt(2, 4);
        const trainer = trainerAccounts.length ? pickRandom(trainerAccounts) : accounts[0];
        const reviewer = pickRandom(accounts);

        let completedPages = 0;
        for (let p = 1; p <= pageCount; p++) {
          const pageUId = genId('page');
          const pageStatus = pickRandom(PAGE_STATUSES);
          if (pageStatus === 'complete') completedPages += 1;
          const seed = randomInt(0, 1000);
          const vrJson = buildVrJson(pageUId, state.uId, isTransaction ? TRX_FIELD_NAMES.map((name, i) => ({ fieldName: name, fieldCode: `TRX_${i.toString().padStart(3, '0')}` })) : []);

          pages.push({
            uId: pageUId,
            stateUId: state.uId,
            pdfDocumentUId: versionUId,
            documentName,
            comment: randomBool(0.2) ? 'Please double-check the closing date format.' : '',
            customPrompt: '',
            pdfDocumentTypeUid: typeUId,
            pageNumber: p,
            status: pageStatus,
            blankdocumentImagePath: mockPageImagePath(seed),
            actualdocumentImagePath: mockPageImagePath(seed + 1),
            actualJsonBody: JSON.stringify({ fields: vrJson.fields.map((f) => ({ fieldName: f.fieldName, value: '' })) }),
            isValidated: pageStatus === 'complete' || pageStatus === 'json_approved',
            jsonBody: JSON.stringify(vrJson),
            vRJson: JSON.stringify(vrJson),
            updatedOn: randomDateWithin(90),
            validationResult: '',
            modifiedValidationResult: { validationResults: [], accuracy_score: '' },
            // No page has cropped regions or a pre-selected crop/split mode in the demo data.
            coordinatesJson: undefined,
            extractionMode: undefined,
          });
        }

        versions.push({
          uId: versionUId,
          pdfDocumentUId: typeUId,
          stateUId: state.uId,
          DocumentName: documentName,
          classificationName: documentName,
          totalPages: pageCount,
          pendingPages: pageCount - completedPages,
          completedPages,
          status,
          esclatedBy: status === 'Escalated' ? trainer.user.name : '',
          esclatedOn: status === 'Escalated' ? randomDateWithin(30) : '',
          esclationComment: status === 'Escalated' ? 'Field extraction accuracy below threshold on page 2.' : '',
          JiraEscationCardLink: status === 'Escalated' ? 'https://example.atlassian.net/browse/DEMO-1234' : '',
          JiraApprovalCardLink: '',
          assignedTo: trainer.user.uId,
          assignedToName: trainer.user.name,
          reviewedBy: reviewer.user.uId,
          reviewedByName: reviewer.user.name,
          versionNumber: v,
          versionName: `v${v}.0`,
          versionDate: randomDateWithin(200),
          isActive: v === versionCount,
          isActualDocumentversionPresent: randomBool(0.6),
          validFrom: randomDateWithin(180, 30),
          validTo: futureDate(365, 90),
          isDocumentVersionStretched: randomBool(0.1),
          usedinFewShot: randomBool(0.4),
          documentScore: randomInt(70, 99),
          isCopied: false,
          assigneeHistory: [{ assignedTo: trainer.user.uId, assignedToName: trainer.user.name, assignedOn: randomDateWithin(120), role: trainer.user.currentRole }],
        });
      }

      documentTypes.push({
        uId: typeUId,
        stateUId: state.uId,
        documentName,
        latestVersion: versionCount,
        totalVersions: versionCount,
        subTitle: [documentName.split(' ')[0]],
        title: documentName,
        sla: randomInt(2, 10),
        critical,
        priority,
        possibleTitles: [documentName, `${documentName} (Rev.)`],
        ready_for_dev: counters.ready_for_dev,
        ready_for_cca: counters.ready_for_cca,
        Testing: counters.Testing,
        Esclated: counters.Esclated,
        Ready_For_Production: counters.Ready_For_Production,
        Publish_To_Production: counters.Publish_To_Production,
        Training: counters.Training,
        Inactive: counters.Inactive,
        complete: counters.complete,
        subtitlePrompt: '',
        isDocumentVersionStretched: false,
        updatedByName: pickRandom(accounts).user.name,
        updatedOn: randomDateWithin(60),
        isComplianceDocument: isCompliance,
        isTransactionDocument: isTransaction,
        role: isTransaction ? 'tra' : isCompliance ? 'cca' : 'dev',
        isAutoApproval: randomBool(0.25),
        autoApprovalStrings: randomBool(0.25) ? ['Purchase Agreement', 'Addendum'] : [],
        transactionTaskAssigneeRole: isTransaction ? 'tra' : '',
        complianceTaskAssigneeRole: isCompliance ? 'cca' : '',
        history: [],
        autoApprovalToggledBy: '',
        excludedStates: [],
        autoApprovalStateExclusions: [],
        existenceOnly: false,
      });
    });
  });

  return { documentTypes, versions, pages };
};

// ===========================================================================
// Supporting workflow entities: prompts, escalations, publish/sync, trx
// mappings, audit logs, version-upgrade proposals, task center roles
// ===========================================================================

export interface EscalationRecord {
  uId: string;
  stateUId: string;
  stateName: string;
  documentTypeUId: string;
  documentName: string;
  versionUId: string;
  pageUId: string;
  escalatedBy: string;
  escalatedOn: string;
  escalationComment: string;
  resolvedBy: string;
  resolvedOn: string;
  status: 'Escalated' | 'InProgress' | 'Resolved';
  jiraCardUrl: string;
  assignedTo: string;
  assignedOn: string;
}

const PROMPT_TEXTS: { type: PromptsModel['type']; text: string }[] = [
  { type: 'vrjson', text: 'Extract every form field visible on this page and return it as a validation-rule JSON object with fieldName, dataType, fieldType and validationRule.' },
  { type: 'vrjson', text: 'Identify all checkbox and signature fields on this page and flag whether each one is present and filled.' },
  { type: 'emptyjson', text: 'Return an empty field template matching the page layout, with every discovered field name set to a blank value.' },
  { type: 'filljson', text: 'Fill in the extracted values for each field defined in the validation-rule JSON using the OCR text from this page.' },
  { type: 'validatejson', text: 'Validate the filled JSON against the validation rules and report pass/fail per field with a reason for any failure.' },
  { type: 'imageextraction', text: 'Crop the region of the page image that contains the signature block and return its bounding box in pixel coordinates.' },
];

export const buildPrompts = (states: StateModel[]): PromptsResponse => {
  const genericPrompts: PromptsModel[] = [];
  const extractionPrompts: PromptsModel[] = [];

  states.slice(0, 6).forEach((state) => {
    PROMPT_TEXTS.forEach((p) => {
      const prompt: PromptsModel = {
        uId: genId('prompt'),
        aiModelPrompt: p.text,
        type: p.type,
        stateUId: state.uId,
        state: state.stateInitial,
        isSynced: randomBool(0.6),
      };
      if (p.type === 'imageextraction' || p.type === 'vrjson') extractionPrompts.push(prompt);
      else genericPrompts.push(prompt);
    });
  });

  return { genericPrompts, extractionPrompts };
};

export const buildEscalations = (versions: DocumentVersionModel[], pages: VersionPageModel[], documentTypes: DocumentTypesModel[], states: StateModel[], accounts: DemoAccount[]): EscalationRecord[] => {
  const escalatedVersions = versions.filter((v) => v.status === 'Escalated');
  const pool = escalatedVersions.length ? escalatedVersions : versions.slice(0, 20);

  return pool.slice(0, 24).map((version) => {
    const docType = documentTypes.find((d) => d.uId === version.pdfDocumentUId);
    const state = states.find((s) => s.uId === version.stateUId);
    const page = pages.find((p) => p.pdfDocumentUId === version.uId);
    const status = pickRandom(['Escalated', 'InProgress', 'Resolved'] as const);
    const trainer = pickRandom(accounts);
    const resolver = pickRandom(accounts);

    return {
      uId: genId('esc'),
      stateUId: version.stateUId,
      stateName: state?.stateName || 'Unknown State',
      documentTypeUId: version.pdfDocumentUId,
      documentName: docType?.documentName || version.DocumentName,
      versionUId: version.uId,
      pageUId: page?.uId || '',
      escalatedBy: trainer.user.email,
      escalatedOn: randomDateWithin(45),
      escalationComment: 'Extraction accuracy below the approval threshold — please re-check field mapping before resubmitting.',
      resolvedBy: status === 'Resolved' ? resolver.user.email : '',
      resolvedOn: status === 'Resolved' ? randomDateWithin(10) : '',
      status,
      jiraCardUrl: randomBool(0.5) ? 'https://example.atlassian.net/browse/DEMO-1234' : '',
      assignedTo: status !== 'Escalated' ? resolver.user.uId : '',
      assignedOn: status !== 'Escalated' ? randomDateWithin(20) : '',
    } satisfies EscalationRecord;
  });
};

const CHANGE_TYPES: ChangeDetail['changeType'][] = ['version_activation', 'version_deactivation', 'ready_for_production', 'publish_to_production', 'document_metadata_update', 'training_approval', 'sla_change'];

export const buildPublishSyncTasks = (versions: DocumentVersionModel[], documentTypes: DocumentTypesModel[], states: StateModel[], accounts: DemoAccount[]): PublishSyncTask[] =>
  versions.slice(0, 26).map((version) => {
    const docType = documentTypes.find((d) => d.uId === version.pdfDocumentUId);
    const state = states.find((s) => s.uId === version.stateUId);
    const status = pickRandom(['Pending', 'InProgress', 'Synced', 'Failed'] as const);
    const actor = pickRandom(accounts);
    const changeDetails: ChangeDetail[] = Array.from({ length: randomInt(1, 3) }, () => ({
      changeType: pickRandom(CHANGE_TYPES),
      oldValue: 'InProgress',
      newValue: 'Ready-For-Production',
      changedBy: actor.user.name,
      changedAt: randomDateWithin(30),
      comment: '',
    }));

    return {
      uId: genId('sync'),
      documentName: docType?.documentName || version.DocumentName,
      documentTypeUId: version.pdfDocumentUId,
      versionUId: version.uId,
      versionName: version.versionName,
      versionId: String(version.versionNumber),
      stateUId: version.stateUId,
      stateName: state?.stateName || '',
      changeDetails,
      syncedStatus: status,
      syncedOn: status === 'Synced' ? randomDateWithin(15) : '',
      syncedBy: status === 'Synced' ? actor.user.name : '',
      createdOn: randomDateWithin(40),
      createdBy: actor.user.name,
      syncError: status === 'Failed' ? 'Target environment returned HTTP 502 while applying schema update.' : '',
    } satisfies PublishSyncTask;
  });

const TRX_FIELD_NAMES = ['Buyer Full Name', 'Seller Full Name', 'Purchase Price', 'Earnest Money', 'Closing Date', 'Listing Side Commission', 'Buyer Side Commission', 'Referral Fee Percentage', 'Transaction Coordinator Email', 'Escrow Company Name', 'Loan Type', 'Property Type', 'MLS Number', 'Contract Execution Date'];

export const buildTrxMappings = (accounts: DemoAccount[]): TransactionField[] =>
  TRX_FIELD_NAMES.map((name, i) => ({
    uId: genId('trx'),
    fieldCode: `TRX_${i.toString().padStart(3, '0')}`,
    fieldName: name,
    description: `Maps to the "${name}" field in the downstream transaction system.`,
    dataType: pickRandom(['string', 'number', 'boolean', 'date', 'enum'] as const),
    fieldType: pickRandom(['bonus', 'concessions', 'referrals', 'normal'] as const),
    createdBy: pickRandom(accounts).user.name,
    updatedBy: pickRandom(accounts).user.name,
    updatedOn: randomDateWithin(60),
    groupName: i % 2 === 0 ? 'Core Transaction Fields' : 'Commission Fields',
    isArchive: false,
    syncStatus: pickRandom(['Pending', 'InProgress', 'Completed', 'Failed'] as const),
    lastSyncedAt: randomDateWithin(20),
    useEncryption: randomBool(0.1),
  }));

const AUDIT_ACTIONS = ['create', 'update', 'delete'];
const AUDIT_TYPES = ['pdfdocumenttype', 'pdfdocumentversion', 'page', 'state', 'user', 'sync', 'prompt'];

export const buildAuditLogs = (documentTypes: DocumentTypesModel[], versions: DocumentVersionModel[], pages: VersionPageModel[], _states: StateModel[], accounts: DemoAccount[]): AuditLogModel[] =>
  Array.from({ length: 40 }, () => {
    const docType = pickRandom(documentTypes);
    const version = pickRandom(versions);
    const page = pickRandom(pages);
    const actor = pickRandom(accounts);
    return {
      uId: genId('audit'),
      stateUId: docType.stateUId,
      logAddedBy: actor.user.name,
      action: pickRandom(AUDIT_ACTIONS),
      pdfDocumentTypeUId: docType.uId,
      pdfDocumentVersionUId: version.uId,
      pageUId: page.uId,
      old: { status: 'InProgress' },
      new: { status: 'Testing' },
      role: actor.user.currentRole,
      timestamp: randomDateWithin(90),
      type: pickRandom(AUDIT_TYPES),
    } satisfies AuditLogModel;
  });

export const buildVersionUpgradeProposals = (versions: DocumentVersionModel[], documentTypes: DocumentTypesModel[], _states: StateModel[], accounts: DemoAccount[]): EnrichedVersionUpgradeProposalModel[] =>
  versions.slice(0, 8).map((version) => {
    const docType = documentTypes.find((d) => d.uId === version.pdfDocumentUId);
    const status = pickRandom(['AI-Trained-Pending-Approval', 'BTA-Trainer-Approved', 'Rejected', 'Publish-To-Production'] as const);
    const actor = pickRandom(accounts);

    return {
      ...version,
      pendingVersionUId: genId('pending'),
      isDocumentVersionStretched: false,
      sourceSignalId: randomInt(1000, 9999),
      detectionType: 'title_and_version_date_change',
      detectedAt: randomDateWithin(20),
      extractedTitle: docType?.documentName || version.DocumentName,
      extractedVersionDate: randomDateWithin(60),
      detectedFromDocumentId: randomInt(100000, 999999),
      fieldsAdded: [],
      fieldsRemoved: [],
      fieldsModified: [],
      fieldsMissing: [],
      originalFieldsAdded: [],
      aiChangeSummary: 'Detected a newer revision date on the standard form footer; title and 3 field labels changed.',
      diffGenerationFailed: false,
      emailSentToBta: true,
      emailSentToBtaAlternatives: false,
      emailSentToPublisher: status === 'Publish-To-Production',
      emailSentToPublisherAlternatives: false,
      ssTransactionId: randomInt(100000000, 999999999),
      documentName: docType?.documentName || version.DocumentName,
      oldVersionNumber: version.versionNumber,
      newVersionNumber: version.versionNumber + 1,
      pendingVersionStatus: status,
      proposedFieldCount: randomInt(1, 5),
      rejectedBy: status === 'Rejected' ? actor.user.name : '',
      rejectedByName: status === 'Rejected' ? actor.user.name : '',
      rejectedOn: status === 'Rejected' ? randomDateWithin(10) : '',
      rejectionComment: status === 'Rejected' ? 'Detected change was a false positive — footer revision date only.' : '',
      publishedBy: status === 'Publish-To-Production' ? actor.user.name : '',
      publishedByName: status === 'Publish-To-Production' ? actor.user.name : '',
      publishedOn: status === 'Publish-To-Production' ? randomDateWithin(5) : '',
      retrainingStatus: pickRandom(['', 'InProgress', 'Completed', 'Failed', 'Skipped'] as const),
      retrainingScore: randomInt(70, 99),
      retrainingStartedOn: randomDateWithin(5),
      retrainingCompletedOn: randomDateWithin(2),
      retrainingError: '',
      documentScore: randomInt(70, 99),
    } satisfies EnrichedVersionUpgradeProposalModel;
  });

export const TASK_CENTER_ROLES = [
  { name: 'Listing Agent', readOnlyName: 'listing_agent' },
  { name: 'Buyer Agent', readOnlyName: 'buyer_agent' },
  { name: 'Transaction Coordinator', readOnlyName: 'transaction_coordinator' },
  { name: 'Compliance Officer', readOnlyName: 'compliance_officer' },
];
