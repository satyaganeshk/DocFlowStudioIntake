// Types for Document Training Status page (data from getAllDocumentVersionsAll API)

export type DocumentType = 'transaction' | 'compliance' | 'both' | 'all';

export type DocumentStatus = 'Training' | 'Testing' | 'Ta-Ready' | 'Ta-Testing' | 'Ready-For-Production' | 'Publish-To-Production' | 'Inactive';

export interface DocumentTrainingItem {
  id: string;
  documentName: string;
  state: string;
  stateUIDs: string[];
  status: DocumentStatus;
  documentType: DocumentType;
  assignedTo: string;
  assignedToName: string;
  versionUId: string;
  classificationName?: string;
  createdByName?: string;
  updatedOn?: string;
  documentScore?: number;
  isDocumentVersionStretched?: boolean;
  uId?: string;
  pdfDocumentUId?: string;
  totalPages?: number;
  pendingPages?: number;
  completedPages?: number;
  reviewedBy?: string;
  reviewedByName?: string;
  isActualDocumentversionPresent?: boolean;
  versionNumber?: number;
  versionName?: string;
  usedinFewShot?: boolean;
  isActive?: boolean;
  validFrom?: string;
  validTo?: string;
  versionDate?: string;
  actualSampleTestedon?: string;
  syncedOn?: string;
  esclationComment?: string;
  esclatedBy?: string;
  esclatedOn?: string;
  formVersionDatePresentOn?: number;
  purpleFieldName?: string;
  JiraApprovalCardLink?: string;
  updatedBy?: string;
  updatedByName?: string;
  JiraEscationCardLink?: string;
  isCopied?: boolean;
  assigneeHistory?: Array<{
    assignedOn: string;
    role: string;
    assignedTo: string;
    assignedToName: string;
  }>;
}
