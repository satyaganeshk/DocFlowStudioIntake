// The entire "backend" for the DocFlow Studio demo. No network calls happen anywhere in this
// app — every src/functions/* file delegates here. Data is seeded once, then persisted to
// localStorage so edits survive a page reload, same as the real backend would give the UI.
import { StateModel } from '../models/StateModel';
import { DocumentTypesModel, UpdateTitles } from '../models/DocumentTypesModel';
import { DocumentVersionModel } from '../models/DocumentVersionModel';
import { VersionPageModel, FieldZone } from '../models/VersionPageModel';
import { UserDetailsModel, RoleEntity, UserDetailsReqModel } from '../models/UserModel';
import { AllUsersModel, InvitedUsers, InviteUser, UserUpdateModel, UpdateUserStatusModel } from '../models/AllUsers';
import { PromptsModel, PromptsResponse } from '../models/promptsModel';
import { PublishSyncTask, GetPublishSyncTasksPayload, TriggerSyncPayload, DeleteSyncTaskModel, PullDataPayload } from '../models/PublishSyncTaskModel';
import { AuditLogModel } from '../models/auditModel';
import { TransactionField, TransactionFieldRequest, TransactionFieldUpdateRequest } from '../models/TransactionFieldModel';
import { EnrichedVersionUpgradeProposalModel, FieldChangeModel } from '../models/VersionUpgradeProposalModel';
import { DocumentMetadata } from '../models/DocumentMetadataModel';
import { MOCK_SAMPLE_PDF_PATH } from './assets';

import { buildStates, buildRolePermissionCatalog, buildDemoAccounts, buildAllUsers, buildInvitedUsers, DemoAccount, buildCatalog, buildPrompts, buildEscalations, buildPublishSyncTasks, buildTrxMappings, buildAuditLogs, buildVersionUpgradeProposals, TASK_CENTER_ROLES, EscalationRecord } from './seedData';
import { genId, randomDateWithin } from './utils';

// Bump this whenever the seeded data's shape changes, so browsers holding an older,
// now-incompatible snapshot in localStorage regenerate fresh data instead of crashing on it.
const STORAGE_KEY = 'docflow_mock_db_v4';

interface MockDbState {
  states: StateModel[];
  roleCatalog: RoleEntity[];
  accounts: DemoAccount[];
  users: AllUsersModel[];
  invitedUsers: InvitedUsers[];
  documentTypes: DocumentTypesModel[];
  versions: DocumentVersionModel[];
  pages: VersionPageModel[];
  prompts: PromptsResponse;
  escalations: EscalationRecord[];
  publishSyncTasks: PublishSyncTask[];
  trxMappings: TransactionField[];
  auditLogs: AuditLogModel[];
  versionUpgradeProposals: EnrichedVersionUpgradeProposalModel[];
}

const buildFreshState = (): MockDbState => {
  const states = buildStates();
  const roleCatalog = buildRolePermissionCatalog();
  const accounts = buildDemoAccounts(roleCatalog, states);
  const users = buildAllUsers(accounts);
  const invitedUsers = buildInvitedUsers(roleCatalog, states, accounts[0].user.name);
  const { documentTypes, versions, pages } = buildCatalog(states, accounts);
  const prompts = buildPrompts(states);
  const escalations = buildEscalations(versions, pages, documentTypes, states, accounts);
  const publishSyncTasks = buildPublishSyncTasks(versions, documentTypes, states, accounts);
  const trxMappings = buildTrxMappings(accounts);
  const auditLogs = buildAuditLogs(documentTypes, versions, pages, states, accounts);
  const versionUpgradeProposals = buildVersionUpgradeProposals(versions, documentTypes, states, accounts);

  return { states, roleCatalog, accounts, users, invitedUsers, documentTypes, versions, pages, prompts, escalations, publishSyncTasks, trxMappings, auditLogs, versionUpgradeProposals };
};

const loadState = (): MockDbState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as MockDbState;
  } catch (error) {
    // A session restored via `demo_session_okta_id` (see AuthProvider.tsx) will stop matching
    // any account once this falls through to a freshly-generated dataset (new random ids) —
    // surface that loudly instead of silently bouncing the user back to the login screen.
    console.warn('[mockDb] Failed to parse persisted demo data, regenerating a fresh dataset. Any existing session will be signed out.', error);
  }
  const fresh = buildFreshState();
  persist(fresh);
  return fresh;
};

function persist(state: MockDbState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn('[mockDb] Failed to persist demo data to localStorage (likely over quota) — edits will not survive a reload.', error);
  }
}

/** Wipes the demo dataset back to a freshly-generated one (used by the "Reset demo data" action). */
export const resetMockData = () => {
  db = buildFreshState();
  persist(db);
};

let db: MockDbState = loadState();
const save = () => persist(db);

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export const getDemoAccounts = (): DemoAccount[] => db.accounts;

export const findAccountByCredentials = (username: string, password: string): DemoAccount | undefined => db.accounts.find((a) => a.username.toLowerCase() === username.trim().toLowerCase() && a.password === password);

export const findAccountByOktaId = (oktaId: string): DemoAccount | undefined => db.accounts.find((a) => a.user.oktaId === oktaId);

// ---------------------------------------------------------------------------
// States
// ---------------------------------------------------------------------------

export const getAllStates = (): StateModel[] => db.states;

export const getAllStatesByUserId = (uId: string): StateModel[] => {
  const account = db.accounts.find((a) => a.user.uId === uId);
  if (!account) return db.states;
  const allowed = new Set(account.user.stateList.map((s) => s.stateUId));
  return db.states.filter((s) => allowed.has(s.uId));
};

export const getStateById = (uId: string): StateModel | undefined => db.states.find((s) => s.uId === uId);

export const getStateMetrics = () => db.states.map((s) => ({ stateUId: s.uId, metrics: s.metrics! }));

export const getStateMetricsByUserId = (uId: string) => getAllStatesByUserId(uId).map((s) => ({ stateUId: s.uId, metrics: s.metrics! }));

export const deleteState = (uId: string): boolean => {
  db.states = db.states.filter((s) => s.uId !== uId);
  save();
  return true;
};

export const addNewState = (formData: FormData) => {
  const stateName = String(formData.get('stateName') || 'New State');
  const stateInitial = String(formData.get('stateInitial') || 'NS');
  const state: StateModel = { uId: genId('st'), country: String(formData.get('country') || 'US'), stateName, stateInitial, totalDocument: 0, pendingDocument: 0, completedDocument: 0, metrics: { training: 0, testing: 0, escalated: 0, readyForProduction: 0, publishedToProduction: 0, unresolvedProposalCount: 0 } };
  db.states.push(state);
  save();
  return state;
};

export const preferModelForState = (uId: string, model: string) => {
  const state = db.states.find((s) => s.uId === uId);
  if (state) state.preferredModel = model;
  save();
  return state;
};

export const updateVersionMismatchDetectionForState = (uId: string, enabled: boolean) => {
  const state = db.states.find((s) => s.uId === uId);
  if (state) state.versionMismatchDetectionEnabled = enabled;
  save();
  return state;
};

// ---------------------------------------------------------------------------
// Document types
// ---------------------------------------------------------------------------

export const getAllPdfDocumentTypesByStateUId = (reqObj: { Searchquery?: string; status?: string; AutoApprovedOnly?: boolean; filter: { uId: string } }): DocumentTypesModel[] => {
  let list = db.documentTypes.filter((d) => d.stateUId === reqObj.filter.uId);
  if (reqObj.AutoApprovedOnly) list = list.filter((d) => d.isAutoApproval);
  if (reqObj.Searchquery?.trim()) {
    const q = reqObj.Searchquery.trim().toLowerCase();
    list = list.filter((d) => d.documentName.toLowerCase().includes(q));
  }
  return list;
};

export const getPdfDocumentTypeById = (uId: string): DocumentTypesModel | undefined => db.documentTypes.find((d) => d.uId === uId);

export const addDocumentType = (payload: Partial<DocumentTypesModel> & { stateUId: string; documentName: string }): DocumentTypesModel => {
  const docType: DocumentTypesModel = {
    uId: genId('dt'),
    stateUId: payload.stateUId,
    documentName: payload.documentName,
    latestVersion: 0,
    totalVersions: 0,
    subTitle: [],
    title: payload.documentName,
    sla: payload.sla ?? 5,
    critical: payload.critical ?? false,
    priority: payload.priority ?? '',
    possibleTitles: [payload.documentName],
    ready_for_dev: 0,
    ready_for_cca: 0,
    Testing: 0,
    Esclated: 0,
    Ready_For_Production: 0,
    Publish_To_Production: 0,
    Training: 0,
    Inactive: 0,
    complete: 0,
    updatedByName: '',
    isComplianceDocument: payload.isComplianceDocument ?? false,
    isTransactionDocument: payload.isTransactionDocument ?? false,
    role: payload.role ?? '',
    isAutoApproval: false,
    autoApprovalStrings: [],
    transactionTaskAssigneeRole: payload.transactionTaskAssigneeRole ?? '',
    complianceTaskAssigneeRole: payload.complianceTaskAssigneeRole ?? '',
    history: [],
  };
  db.documentTypes.push(docType);
  save();
  return docType;
};

export const updateDocumentType = (documentType: DocumentTypesModel): DocumentTypesModel => {
  const idx = db.documentTypes.findIndex((d) => d.uId === documentType.uId);
  if (idx >= 0) db.documentTypes[idx] = { ...db.documentTypes[idx], ...documentType };
  save();
  return documentType;
};

export const updatePdfDocumentTitle = (reqBody: UpdateTitles): UpdateTitles => {
  const docType = db.documentTypes.find((d) => d.uId === reqBody.uId);
  if (docType) {
    docType.title = reqBody.title;
    docType.subTitle = reqBody.subTitle;
    docType.sla = reqBody.sla;
    docType.possibleTitles = reqBody.possibleTitles;
    docType.subtitlePrompt = reqBody.subtitlePrompt;
  }
  save();
  return reqBody;
};

export const deletePdfDocumentTypeById = (uId: string, _stateUId?: string): { uId: string } => {
  void _stateUId;
  db.documentTypes = db.documentTypes.filter((d) => d.uId !== uId);
  db.versions = db.versions.filter((v) => v.pdfDocumentUId !== uId);
  db.pages = db.pages.filter((p) => p.pdfDocumentTypeUid !== uId);
  save();
  return { uId };
};

// ---------------------------------------------------------------------------
// Versions
// ---------------------------------------------------------------------------

export const getAllDocumentVersionsByTypeUId = (uId: string, stateUId: string): DocumentVersionModel[] => db.versions.filter((v) => v.pdfDocumentUId === uId && v.stateUId === stateUId);

export const getAllDocumentVersionsAll = (payload: { stateUIDs?: string[]; DocumentType?: string; status?: string[]; searchQuery?: string }) => {
  let list = db.versions;
  if (payload.stateUIDs?.length) list = list.filter((v) => payload.stateUIDs!.includes(v.stateUId));
  if (payload.status?.length) list = list.filter((v) => payload.status!.includes(v.status));
  if (payload.searchQuery?.trim()) {
    const q = payload.searchQuery.trim().toLowerCase();
    list = list.filter((v) => v.DocumentName.toLowerCase().includes(q));
  }
  return { data: list, totalCount: list.length, page: 1, pageSize: list.length || 1, filters: payload };
};

export const addDocumentVersion = (formData: FormData): DocumentVersionModel => {
  const docTypeUId = String(formData.get('pdfDocumentUId') || formData.get('documentTypeUId') || '');
  const stateUId = String(formData.get('stateUId') || db.states[0].uId);
  const docType = db.documentTypes.find((d) => d.uId === docTypeUId) || db.documentTypes.find((d) => d.stateUId === stateUId);
  const versionNumber = (docType?.totalVersions || 0) + 1;

  const version: DocumentVersionModel = {
    uId: genId('ver'),
    pdfDocumentUId: docType?.uId || docTypeUId,
    stateUId,
    DocumentName: docType?.documentName || 'New Document',
    classificationName: docType?.documentName || 'New Document',
    totalPages: 0,
    pendingPages: 0,
    completedPages: 0,
    status: 'InProgress',
    esclatedBy: '',
    esclatedOn: '',
    esclationComment: '',
    JiraEscationCardLink: '',
    assignedTo: '',
    assignedToName: '',
    reviewedBy: '',
    versionNumber,
    versionName: `v${versionNumber}.0`,
    versionDate: randomDateWithin(0),
    isActive: true,
    isActualDocumentversionPresent: false,
    validFrom: randomDateWithin(0),
    validTo: randomDateWithin(-365),
  };
  db.versions.push(version);
  if (docType) {
    docType.totalVersions += 1;
    docType.latestVersion = versionNumber;
  }
  save();
  return version;
};

export const approvePdfDocumentVersion = (documentUId: string, stateUId: string, _documentUrl?: string, _role?: string) => {
  void _documentUrl;
  void _role;
  const version = db.versions.find((v) => v.uId === documentUId && v.stateUId === stateUId);
  if (version) version.status = 'Ready-For-Production';
  save();
  return version;
};

export const copyPdfDocumentVersion = (documentUId: string, stateUId: string): DocumentVersionModel | undefined => {
  const source = db.versions.find((v) => v.uId === documentUId && v.stateUId === stateUId);
  if (!source) return undefined;
  const copy: DocumentVersionModel = { ...source, uId: genId('ver'), versionNumber: source.versionNumber + 1, versionName: `v${source.versionNumber + 1}.0`, isCopied: true, status: 'InProgress' };
  db.versions.push(copy);
  const docType = db.documentTypes.find((d) => d.uId === source.pdfDocumentUId);
  if (docType) {
    docType.totalVersions += 1;
    docType.latestVersion = copy.versionNumber;
  }
  save();
  return copy;
};

export const deleteDocumentVersionById = (uId: string, stateUId: string): { uId: string } => {
  db.versions = db.versions.filter((v) => !(v.uId === uId && v.stateUId === stateUId));
  db.pages = db.pages.filter((p) => p.pdfDocumentUId !== uId);
  save();
  return { uId };
};

export const getDocumentMetaDataByDocumentUId = (uId: string, stateUId: string): DocumentMetadata => {
  const version = db.versions.find((v) => v.uId === uId && v.stateUId === stateUId);
  const pages = db.pages.filter((p) => p.pdfDocumentUId === uId);
  return {
    metaDataStatus: 'Completed',
    status: version?.status,
    totalPage: pages.length,
    documentName: version?.DocumentName || '',
    documentScore: version?.documentScore ?? 90,
    classification: version?.classificationName || '',
    fileUrl: MOCK_SAMPLE_PDF_PATH,
    actualSampleTestedOn: version?.actualSampleTestedon,
    ActualVersionDetails: { checks: [{ fieldName: 'classification', value: version?.classificationName || '', result: 'pass', expectedValue: version?.classificationName || '', message: 'Matches expected classification' }], message: 'All checks passed', metadataStatus: 'completed' },
    metadata: pages.map(() => ({ validationFieldsStatus: 'pass', validationFields: [], requiredFieldStatus: 'pass', requiredFields: [], extractedFields: [] })),
  };
};

export const markVersionFewShotStatus = (documentUId: string, stateUId: string, isfewShot: boolean) => {
  const version = db.versions.find((v) => v.uId === documentUId && v.stateUId === stateUId);
  if (version) version.usedinFewShot = isfewShot;
  save();
  return version;
};

export const splitPdfDocumentVersion = (payload: { uId?: string; [key: string]: unknown }) => {
  const version = db.versions.find((v) => v.uId === payload.uId);
  save();
  return { success: true, data: version };
};

export const testActualPdfDocumentVersion = (pdfDocumentVersionUId: string, stateUId: string, _assignedToName?: string, _transactionalData?: unknown, _role?: string) => {
  void _assignedToName;
  void _transactionalData;
  void _role;
  const version = db.versions.find((v) => v.uId === pdfDocumentVersionUId && v.stateUId === stateUId);
  if (version) version.actualSampleTestedon = randomDateWithin(0);
  save();
  return getDocumentMetaDataByDocumentUId(pdfDocumentVersionUId, stateUId);
};

export const updateDocumentVersionActivation = (uId: string, stateUId: string, isActive?: boolean, isDocumentVersionStretched?: boolean) => {
  const version = db.versions.find((v) => v.uId === uId && v.stateUId === stateUId);
  if (version) {
    if (isActive !== undefined) version.isActive = isActive;
    if (isDocumentVersionStretched !== undefined) version.isDocumentVersionStretched = isDocumentVersionStretched;
  }
  save();
  return version;
};

export const updateDocumentVersionDetails = (stateUId: string, uId: string, versionName: string, validFrom: string, validTo: string, assignedTo: string, _role: string) => {
  void _role;
  const version = db.versions.find((v) => v.uId === uId && v.stateUId === stateUId);
  if (version) {
    version.versionName = versionName;
    version.validFrom = String(validFrom);
    version.validTo = String(validTo);
    version.assignedTo = assignedTo;
  }
  save();
  return version;
};

export const addActualSample = (formData: FormData) => {
  const uId = String(formData.get('uId') || formData.get('pdfDocumentVersionUId') || '');
  const version = db.versions.find((v) => v.uId === uId);
  if (version) version.isActualDocumentversionPresent = true;
  save();
  return { success: true, uId };
};

export const deleteActualSample = (uId: string) => {
  const version = db.versions.find((v) => v.uId === uId);
  if (version) version.isActualDocumentversionPresent = false;
  save();
  return { success: true };
};

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------

export const getPages = (uId: string, stateUId: string, pageNumber?: number): VersionPageModel[] => {
  let list = db.pages.filter((p) => p.pdfDocumentUId === uId && p.stateUId === stateUId);
  if (pageNumber) list = list.filter((p) => p.pageNumber === pageNumber);
  return list;
};

export const requestChange = (uId: string, vRJson: string, comment: string, stateUId: string) => {
  const page = db.pages.find((p) => p.uId === uId && p.stateUId === stateUId);
  if (page) {
    page.vRJson = vRJson;
    page.comment = comment;
    page.status = 'requested-changes';
    page.updatedOn = randomDateWithin(0);
  }
  save();
  return page;
};

export const submitPageForReview = (uId: string, vRJson: string, stateUId: string) => {
  const page = db.pages.find((p) => p.uId === uId && p.stateUId === stateUId);
  if (page) {
    page.vRJson = vRJson;
    page.status = 'ready-for-cca';
    page.updatedOn = randomDateWithin(0);
  }
  save();
  return page;
};

export const approvePage = (uId: string, stateUId: string) => {
  const page = db.pages.find((p) => p.uId === uId && p.stateUId === stateUId);
  if (page) {
    page.status = 'complete';
    page.isValidated = true;
  }
  save();
  return page;
};

export const saveJson = (uId: string, stateUId: string, pdfDocumentUId: string, jsonBody?: string, vRJson?: string, actualJsonBody?: string, coordinatesJson?: FieldZone[], extractionMode?: string | null) => {
  const page = db.pages.find((p) => p.uId === uId && p.stateUId === stateUId && p.pdfDocumentUId === pdfDocumentUId) || db.pages.find((p) => p.uId === uId && p.stateUId === stateUId);
  if (page) {
    if (jsonBody !== undefined) page.jsonBody = jsonBody;
    if (vRJson !== undefined) page.vRJson = vRJson;
    if (actualJsonBody !== undefined) page.actualJsonBody = actualJsonBody;
    if (coordinatesJson !== undefined) page.coordinatesJson = coordinatesJson;
    page.extractionMode = (extractionMode ?? undefined) as VersionPageModel['extractionMode'];
    page.updatedOn = randomDateWithin(0);
  }
  save();
  return page;
};

export const regenerateJsonBodyfromOpenAi = (uId: string) => {
  const page = db.pages.find((p) => p.uId === uId);
  save();
  return page;
};

export const refreshExtractedJson = (uId: string) => {
  const page = db.pages.find((p) => p.uId === uId);
  save();
  return page;
};

export const testAgainstSkyslopeResponse = (reqBody: Record<string, unknown>) => {
  void reqBody;
  return {
    validationResults: [
      { fieldName: 'Buyer Name', value: 'Jordan Rivera', expected: 'Jordan Rivera', validationReason: 'Exact match', status: 'pass' },
      { fieldName: 'Purchase Price', value: '425000.00', expected: '425000.00', validationReason: 'Exact match', status: 'pass' },
      { fieldName: 'Closing Date', value: '04/18/2026', expected: '04/15/2026', validationReason: 'Date mismatch within tolerance', status: 'fail' },
    ],
    accuracy_score: '92%',
  };
};

export const getUniversalJSONById = (uId: string) => {
  if (uId === 'validationRules') {
    return { data: [{ uId: genId('uj'), data: ['Required, non-empty free text', 'Required, numeric', 'Required, format MM/DD/YYYY', 'Checkbox present/absent', 'Alphanumeric, 6-10 characters'] }] };
  }
  return { data: [{ uId, data: [] as string[] }] };
};

export const updateUniversalJSON = (uId: string, data: string[]) => ({ uId, data, success: true });

export const updateFormVersionPresentOn = (uId: string, formVersionDatePresentOn: number) => {
  const version = db.versions.find((v) => v.uId === uId);
  if (version) version.formVersionDatePresentOn = formVersionDatePresentOn;
  save();
  return version;
};

// ---------------------------------------------------------------------------
// Prompts
// ---------------------------------------------------------------------------

export const getAllPrompts = (): PromptsResponse => db.prompts;

export const addPrompt = (_uId: string, aiModelPrompt: string, type: string, stateUId: string, state: string) => {
  const prompt = { uId: genId('prompt'), aiModelPrompt, type: type as PromptsModel['type'], stateUId, state, isSynced: false };
  if (type === 'vrjson' || type === 'imageextraction') db.prompts.extractionPrompts.push(prompt);
  else db.prompts.genericPrompts.push(prompt);
  save();
  return prompt;
};

export const addCustomPrompt = (uId: string, customPrompt: string, stateUId: string) => {
  const page = db.pages.find((p) => p.uId === uId && p.stateUId === stateUId);
  if (page) page.customPrompt = customPrompt;
  save();
  return page;
};

export const updatePrompt = (uId: string, aiModelPrompt: string) => {
  const prompt = [...db.prompts.genericPrompts, ...db.prompts.extractionPrompts].find((p) => p.uId === uId);
  if (prompt) prompt.aiModelPrompt = aiModelPrompt;
  save();
  return prompt;
};

export const syncPrompt = (promptUIds: string[]) => {
  [...db.prompts.genericPrompts, ...db.prompts.extractionPrompts].forEach((p) => {
    if (promptUIds.includes(p.uId)) p.isSynced = true;
  });
  save();
  return { success: true, syncedCount: promptUIds.length };
};

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

export const getUserByOktaId = (reqBody: UserDetailsReqModel): UserDetailsModel | undefined => {
  const account = findAccountByOktaId(reqBody.oktaId);
  return account?.user;
};

export const getAllUsers = (): AllUsersModel[] => db.users;

export const getAllInvitedUsers = (): InvitedUsers[] => db.invitedUsers;

export const inviteUsers = (users: InviteUser[]): InvitedUsers[] => {
  const invited = users.map((u) => {
    const roleEntities = db.roleCatalog.filter((r) => u.rolesUIds.includes(r.uId || ''));
    return { uId: genId('invite'), role: roleEntities, roleEntities, rolesUIds: u.rolesUIds, email: u.email, status: 'Pending', invitedBy: '', invitedByName: 'You', assignedStates: u.assignedStates || [] } satisfies InvitedUsers;
  });
  db.invitedUsers.push(...invited);
  save();
  return invited;
};

export const updateInvitedUser = (user: InviteUser) => {
  const invited = db.invitedUsers.find((u) => u.email === user.email);
  if (invited) invited.rolesUIds = user.rolesUIds;
  save();
  return invited;
};

export const deleteInvitedUserById = (uId: string): { uId: string } => {
  db.invitedUsers = db.invitedUsers.filter((u) => u.uId !== uId);
  save();
  return { uId };
};

export const deleteUserById = (uId: string): { uId: string } => {
  db.users = db.users.filter((u) => u.uId !== uId);
  db.accounts = db.accounts.filter((a) => a.user.uId !== uId);
  save();
  return { uId };
};

export const assignUserStateAndRole = (reqBody: UserUpdateModel) => {
  const account = db.accounts.find((a) => a.user.uId === reqBody.uId);
  if (account) {
    account.user.stateList = reqBody.stateList;
    account.user.rolesUIds = reqBody.rolesUIds;
  }
  const user = db.users.find((u) => u.uId === reqBody.uId);
  if (user) user.stateList = reqBody.stateList;
  save();
  return user;
};

export const updateUserStatus = (data: UpdateUserStatusModel): string => {
  const user = db.users.find((u) => u.uId === data.uId);
  if (user) user.status = data.status;
  const account = db.accounts.find((a) => a.user.uId === data.uId);
  if (account) account.user.status = data.status;
  save();
  return 'User status updated successfully';
};

export const getAllTaskCenterRoles = () => TASK_CENTER_ROLES;

// ---------------------------------------------------------------------------
// Role management
// ---------------------------------------------------------------------------

export const getAllRolePermissions = (): RoleEntity[] => db.roleCatalog;

export const addRolePermission = (roleData: { roleName: string; roleShortForm: string; permissions: RoleEntity['permissions'] }): RoleEntity => {
  const role: RoleEntity = { uId: genId('role'), roleName: roleData.roleName, roleShortForm: roleData.roleShortForm, roleCode: roleData.roleShortForm, permissions: roleData.permissions };
  db.roleCatalog.push(role);
  save();
  return role;
};

export const updateRolePermission = (roleData: RoleEntity): RoleEntity => {
  const idx = db.roleCatalog.findIndex((r) => r.uId === roleData.uId);
  if (idx >= 0) db.roleCatalog[idx] = roleData;
  save();
  return roleData;
};

export const deleteRolePermission = (uId: string): string => {
  db.roleCatalog = db.roleCatalog.filter((r) => r.uId !== uId);
  save();
  return 'Role permission deleted successfully';
};

// ---------------------------------------------------------------------------
// Escalations
// ---------------------------------------------------------------------------

export const getAllEscalations = (_role: string, page = 1, pageSize = 10, status?: EscalationRecord['status'], searchQuery?: string) => {
  let list = db.escalations;
  if (status) list = list.filter((e) => e.status === status);
  if (searchQuery?.trim()) {
    const q = searchQuery.trim().toLowerCase();
    list = list.filter((e) => e.documentName.toLowerCase().includes(q));
  }
  const start = (page - 1) * pageSize;
  const pageData = list.slice(start, start + pageSize);
  return { success: true, data: { data: pageData, totalCount: list.length, page, pageSize } };
};

export const getEscalationByVersionUId = (versionUId: string, stateUId: string): EscalationRecord[] => db.escalations.filter((e) => e.versionUId === versionUId && e.stateUId === stateUId);

export const assignEscalationToMe = (uId: string, stateUId: string) => {
  const escalation = db.escalations.find((e) => e.uId === uId && e.stateUId === stateUId);
  if (escalation) {
    escalation.status = 'InProgress';
    escalation.assignedOn = randomDateWithin(0);
  }
  save();
  return escalation;
};

export const resolveEscalation = (uId: string, stateUId: string) => {
  const escalation = db.escalations.find((e) => e.uId === uId && e.stateUId === stateUId);
  if (escalation) {
    escalation.status = 'Resolved';
    escalation.resolvedOn = randomDateWithin(0);
  }
  save();
  return escalation;
};

export const escalatePdfDocumentVersion = (documentUId: string, stateUId: string, status: string, reason: string, _location?: string) => {
  void _location;
  const version = db.versions.find((v) => v.uId === documentUId && v.stateUId === stateUId);
  if (version) {
    version.status = status;
    version.esclationComment = reason;
    version.esclatedOn = randomDateWithin(0);
  }
  const docType = db.documentTypes.find((d) => d.uId === version?.pdfDocumentUId);
  const state = db.states.find((s) => s.uId === stateUId);
  const escalation: EscalationRecord = {
    uId: genId('esc'),
    stateUId,
    stateName: state?.stateName || '',
    documentTypeUId: version?.pdfDocumentUId || '',
    documentName: docType?.documentName || version?.DocumentName || '',
    versionUId: documentUId,
    pageUId: '',
    escalatedBy: '',
    escalatedOn: randomDateWithin(0),
    escalationComment: reason,
    resolvedBy: '',
    resolvedOn: '',
    status: (status as EscalationRecord['status']) || 'Escalated',
    jiraCardUrl: '',
    assignedTo: '',
    assignedOn: '',
  };
  db.escalations.push(escalation);
  save();
  return escalation;
};

// ---------------------------------------------------------------------------
// Publish / sync
// ---------------------------------------------------------------------------

export const getAllPublishSyncTasks = (params: GetPublishSyncTasksPayload) => {
  let list = db.publishSyncTasks;
  if (params.stateUId) list = list.filter((t) => t.stateUId === params.stateUId);
  if (params.syncedStatus) list = list.filter((t) => t.syncedStatus === params.syncedStatus);
  if (params.changeType) list = list.filter((t) => t.changeDetails.some((c) => c.changeType === params.changeType));
  if (params.searchQuery?.trim()) {
    const q = params.searchQuery.trim().toLowerCase();
    list = list.filter((t) => t.documentName.toLowerCase().includes(q));
  }
  const page = params.page || 1;
  const pageSize = params.pageSize || 50;
  const start = (page - 1) * pageSize;
  const pageData = list.slice(start, start + pageSize);
  return { data: { data: pageData, totalCount: list.length, page, pageSize }, success: true, failCode: 0, params: {}, message: '' };
};

export const triggerSync = (payload: TriggerSyncPayload): PublishSyncTask[] => {
  const updated: PublishSyncTask[] = [];
  db.publishSyncTasks.forEach((t) => {
    if (payload.uIds.includes(t.uId)) {
      t.syncedStatus = 'Synced';
      t.syncedOn = randomDateWithin(0);
      updated.push(t);
    }
  });
  save();
  return updated;
};

export const deleteSyncTasks = (payload: DeleteSyncTaskModel) => {
  const deleted: string[] = [];
  const notFound: string[] = [];
  payload.syncUIds.forEach((uId) => {
    if (db.publishSyncTasks.some((t) => t.uId === uId)) deleted.push(uId);
    else notFound.push(uId);
  });
  db.publishSyncTasks = db.publishSyncTasks.filter((t) => !deleted.includes(t.uId));
  save();
  return { success: true, data: { deleted, notFound } };
};

export const syncData = (payload: { stateUId: string; documentTypeUId: string[] }) => ({ success: true, syncedTypes: payload.documentTypeUId.length, startedAt: randomDateWithin(0) });

export const getProductionData = () => db.states.map((s) => ({ stateUId: s.uId, stateName: s.stateName, documentTypes: db.documentTypes.filter((d) => d.stateUId === s.uId).length }));

export const pullDocumentFromProduction = (payload: PullDataPayload) => ({ success: true, stateUId: payload.stateUId, documentTypeUId: payload.documentTypeUId, pulledAt: randomDateWithin(0) });

// ---------------------------------------------------------------------------
// Transaction field mapping
// ---------------------------------------------------------------------------

export const getAllTrxMappings = () => ({ data: db.trxMappings, success: true, failCode: 0, params: {}, message: '' });

export const addTrxMapping = (fields: TransactionFieldRequest[]) => {
  const created = fields.map((f) => ({ ...f, uId: genId('trx'), updatedBy: '', updatedOn: randomDateWithin(0), isArchive: false, syncStatus: 'Pending' as const }));
  db.trxMappings.push(...created);
  save();
  return { data: created, success: true, failCode: 0, params: {}, message: '' };
};

export const updateTrxMapping = (field: TransactionFieldUpdateRequest) => {
  const idx = db.trxMappings.findIndex((f) => f.uId === field.uId);
  if (idx >= 0) db.trxMappings[idx] = { ...db.trxMappings[idx], ...field };
  save();
  return { data: db.trxMappings[idx], success: true, failCode: 0, params: {}, message: '' };
};

export const deleteTrxMapping = (uId: string): boolean => {
  db.trxMappings = db.trxMappings.filter((f) => f.uId !== uId);
  save();
  return true;
};

export const triggerTrxMappingSync = (trxMappingUIds: string[]) => {
  db.trxMappings.forEach((f) => {
    if (trxMappingUIds.includes(f.uId || '')) f.syncStatus = 'Completed';
  });
  save();
  return { synced: trxMappingUIds.length };
};

// ---------------------------------------------------------------------------
// Version-mismatch / upgrade proposals
// ---------------------------------------------------------------------------

export const getAllVersionUpgradeProposalsByState = (stateUId: string): EnrichedVersionUpgradeProposalModel[] => db.versionUpgradeProposals.filter((p) => p.stateUId === stateUId);

export const approveVersionUpgradeProposal = (pdfDocumentVersionUId: string, _stateUId: string, versionName?: string, validFrom?: string): boolean => {
  const proposal = db.versionUpgradeProposals.find((p) => p.uId === pdfDocumentVersionUId);
  if (proposal) {
    proposal.pendingVersionStatus = 'BTA-Trainer-Approved';
    if (versionName) proposal.versionName = versionName;
    if (validFrom) proposal.validFrom = validFrom;
  }
  save();
  return true;
};

export const rejectVersionUpgradeProposal = (pdfDocumentVersionUId: string, _stateUId: string, comment?: string): boolean => {
  const proposal = db.versionUpgradeProposals.find((p) => p.uId === pdfDocumentVersionUId);
  if (proposal) {
    proposal.pendingVersionStatus = 'Rejected';
    proposal.rejectionComment = comment || '';
    proposal.rejectedOn = randomDateWithin(0);
  }
  save();
  return true;
};

export const publishVersionUpgradeProposal = (pdfDocumentVersionUId: string, _stateUId: string, versionName?: string, validFrom?: string, validTo?: string, isDocumentVersionStretched?: boolean): boolean => {
  const proposal = db.versionUpgradeProposals.find((p) => p.uId === pdfDocumentVersionUId);
  if (proposal) {
    proposal.pendingVersionStatus = 'Publish-To-Production';
    proposal.publishedOn = randomDateWithin(0);
    if (versionName) proposal.versionName = versionName;
    if (validFrom) proposal.validFrom = validFrom;
    if (validTo) proposal.validTo = validTo;
    if (isDocumentVersionStretched !== undefined) proposal.isDocumentVersionStretched = isDocumentVersionStretched;
  }
  save();
  return true;
};

export const retryVersionUpgradeProposal = (pdfDocumentVersionUId: string, _stateUId: string): boolean => {
  void _stateUId;
  const proposal = db.versionUpgradeProposals.find((p) => p.uId === pdfDocumentVersionUId);
  if (proposal) proposal.pendingVersionStatus = 'AI-Trained-Pending-Approval';
  save();
  return true;
};

export const retryBatchRetraining = (pdfDocumentVersionUId: string, _stateUId: string): boolean => {
  void _stateUId;
  const proposal = db.versionUpgradeProposals.find((p) => p.uId === pdfDocumentVersionUId);
  if (proposal) proposal.retrainingStatus = 'InProgress';
  save();
  return true;
};

export const applyVersionUpgradeProposalFieldEdits = (pdfDocumentVersionUId: string, _stateUId: string, fieldsAdded: FieldChangeModel[], fieldsModified: FieldChangeModel[], fieldsRemoved: FieldChangeModel[], fieldsMissing: FieldChangeModel[]): boolean => {
  const proposal = db.versionUpgradeProposals.find((p) => p.uId === pdfDocumentVersionUId);
  if (proposal) {
    proposal.fieldsAdded = fieldsAdded;
    proposal.fieldsModified = fieldsModified;
    proposal.fieldsRemoved = fieldsRemoved;
    proposal.fieldsMissing = fieldsMissing;
  }
  save();
  return true;
};

export const rerunActualDocumentValidation = (pdfDocumentVersionUId: string, stateUId: string, _fieldsAdded: FieldChangeModel[], _fieldsModified: FieldChangeModel[], _fieldsRemoved: FieldChangeModel[]): DocumentMetadata => {
  void _fieldsAdded;
  void _fieldsModified;
  void _fieldsRemoved;
  return getDocumentMetaDataByDocumentUId(pdfDocumentVersionUId, stateUId);
};

// ---------------------------------------------------------------------------
// Audit logs
// ---------------------------------------------------------------------------

export const getAuditLogs = (): AuditLogModel[] => db.auditLogs;
