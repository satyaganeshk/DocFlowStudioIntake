export interface AuditLogModel {
  uId: string;
  stateUId: string;
  logAddedBy: string;
  action: string;
  pdfDocumentTypeUId: string;
  pdfDocumentVersionUId: string;
  pageUId: string;
  old: any;
  new: any;
  role: string;
  timestamp: string;
  type: string;
}
