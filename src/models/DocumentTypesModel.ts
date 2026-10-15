export type DocumentPriority = '' | 'High' | 'Medium' | 'Low';
export const DOCUMENT_PRIORITIES: Exclude<DocumentPriority, ''>[] = ['High', 'Medium', 'Low'];

export interface DocumentTypesModel {
  uId: string;
  stateUId: string;
  documentName: string;
  latestVersion: number;
  totalVersions: number;
  subTitle: string[];
  title: string;
  sla: number;
  /** Critical flag for Task Center. Mutually exclusive with `priority` — if true, priority must be ''. */
  critical?: boolean;
  /** Priority level for Task Center. Mutually exclusive with `critical` — if set, critical must be false. */
  priority?: DocumentPriority;
  possibleTitles: string[];
  ready_for_dev: number;
  ready_for_cca: number;
  Testing: number;
  Esclated: number;
  Ready_For_Production: number;
  Publish_To_Production: number;
  Training: number;
  Inactive: number;
  complete: number;
  subtitlePrompt?: string;
  isDocumentVersionStretched?: boolean;
  updatedByName: string;
  updatedOn?: string;
  isComplianceDocument?: boolean;
  isTransactionDocument?: boolean;
  role: string;
  /** Enable Auto-Approval toggle. Mutually exclusive with `isTransactionDocument`. */
  isAutoApproval?: boolean;
  /** Checklist Slot Match values — at least one required when `isAutoApproval` is true, cleared to `[]` when it's false. */
  autoApprovalStrings?: string[];
  /** @deprecated Legacy single-value shape. Kept for documents the API hasn't migrated yet — use `autoApprovalStrings`. */
  autoApprovalString?: string;
  transactionTaskAssigneeRole?: string;
  complianceTaskAssigneeRole?: string;
  history?: string[];
  autoApprovalToggledBy?: string;
  pendingVersionUId?: string;
  excludedStates?: string[];
  /** State/province abbreviations excluded from auto-approval — cleared to `[]` when `isAutoApproval` is false. */
  autoApprovalStateExclusions?: string[];
  /** Pass-through document — auto-approval requires only correct classification + slot, skipping signature/score checks. Cleared to `false` when `isAutoApproval` is false. */
  existenceOnly?: boolean;
}

export interface UpdateTitles {
  uId: string; // DocumentTypeUId
  stateUId: string;
  subTitle: string[];
  title: string;
  sla: number;
  possibleTitles: string[];
  subtitlePrompt?: string;
}
