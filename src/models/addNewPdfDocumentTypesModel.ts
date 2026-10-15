export interface AddPdfDocumentModel {
  stateUId: string;
  DocumentName: string;
  versionName: string;
  assignedTo: string;
  assignedToUId: string;
  reviewedBy: string;
  reviewedByUId: string;
  validTo: string;
  validFrom: string;
  classificationUId?: string;
  isDocumentVersionStretched?: boolean;
  isComplianceDocument?: boolean;
  isTransactionDocument?: boolean;
  role?: string;
}
