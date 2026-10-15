import { HideCondition } from './VersionPageModel';
import { DocumentVersionModel } from './DocumentVersionModel';

export interface FieldChangeModel {
  fieldName: string;
  dataType: string;
  mandatory: boolean;
  comment: string;
  validationRule?: string;
  fieldType?: string;
  pageNumber: number;
  trxFieldName?: string | null;
  trxFieldCode?: string;
  fieldData?: string;
  groupId?: string;
  hideCondition?: HideCondition[];
}

export type PendingVersionStatus = 'AI-Trained-Pending-Approval' | 'BTA-Trainer-Approved' | 'Rejected' | 'Publish-To-Production';

export interface EnrichedVersionUpgradeProposalModel extends DocumentVersionModel {
  pendingVersionUId: string;
  isDocumentVersionStretched: boolean;
  sourceSignalId: number;
  detectionType: string;
  detectedAt: string;
  extractedTitle: string;
  extractedVersionDate: string;
  detectedFromDocumentId: number;
  fieldsAdded: FieldChangeModel[];
  fieldsRemoved: FieldChangeModel[];
  fieldsModified: FieldChangeModel[];
  fieldsMissing: FieldChangeModel[];
  originalFieldsAdded: FieldChangeModel[];
  aiChangeSummary: string;
  diffGenerationFailed: boolean;
  emailSentToBta: boolean;
  emailSentToBtaAlternatives: boolean;
  emailSentToPublisher: boolean;
  emailSentToPublisherAlternatives: boolean;
  ssTransactionId: number;
  documentName: string;
  oldVersionNumber: number;
  newVersionNumber: number;
  pendingVersionStatus: PendingVersionStatus;
  proposedFieldCount: number;
  rejectedBy: string;
  rejectedByName: string;
  rejectedOn: string;
  rejectionComment: string;
  publishedBy: string;
  publishedByName: string;
  publishedOn: string;
  retrainingStatus: '' | 'InProgress' | 'Completed' | 'Failed' | 'Skipped';
  retrainingScore: number;
  retrainingStartedOn: string;
  retrainingCompletedOn: string;
  retrainingError: string;
  documentScore: number;
}
