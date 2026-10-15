import { DocumentStatus } from '../store/useStore';

export interface DocumentVersionModel {
  uId: string;
  pdfDocumentUId: string;
  stateUId: string;
  DocumentName: string;
  classificationName: string;
  totalPages: number;
  pendingPages: number;
  completedPages: number;
  status: DocumentStatus;
  esclatedBy: string;
  esclatedOn: string;
  esclationComment: string;
  JiraEscationCardLink: string;
  JiraApprovalCardLink?: string;
  assignedTo: string;
  assignedToName: string;
  reviewedBy: string;
  reviewedByName?: string;
  versionNumber: number;
  versionName: string;
  versionDate: string;
  isActive: Boolean;
  isActualDocumentversionPresent: boolean;
  validFrom: string;
  validTo: string;
  isDocumentVersionStretched?: boolean;
  usedinFewShot?: boolean;
  formVersionDatePresentOn?: number;
  updatedByName?: string;
  updatedOn?: string;
  updatedBy?: string;
  syncedOn?: string;
  assigneeHistory?: any[];
  isAiTrainedVersion?: boolean;
  isCopied?: boolean;
  actualSampleTestedon?: string;
  purpleFieldName?: string;
  documentScore?: number;

  // AI Trained Doc Fields (approve/reject/publish lifecycle)
  rejectedBy?: string;
  rejectedByName?: string;
  rejectedOn?: string;
  rejectionComment?: string;
  publishedBy?: string;
  publishedByName?: string;
  publishedOn?: string;
  retrainingStatus?: '' | 'InProgress' | 'Completed' | 'Failed' | 'Skipped';
  retrainingStartedOn?: string;
  retrainingCompletedOn?: string;
  retrainingScore?: number;
  retrainingError?: string;

  // AI Version-Mismatch Detection Fields (centralized off the former VersionMismatchEvent entity)
  sourceSignalId?: number;
  detectionType?: string;
  detectedAt?: string;
  extractedTitle?: string;
  extractedVersionDate?: string;
  detectedFromDocumentId?: number;
  diffGenerationFailed?: boolean;
  aiChangeSummary?: string;
  emailSentToBta?: boolean;
  emailSentToBtaAlternatives?: boolean;
  emailSentToPublisher?: boolean;
  emailSentToPublisherAlternatives?: boolean;
  ssTransactionId?: number;
}
