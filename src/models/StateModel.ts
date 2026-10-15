export interface StateMetrics {
  training: number;
  testing: number;
  escalated: number;
  readyForProduction: number;
  publishedToProduction: number;
  unresolvedProposalCount: number;
}

export interface StateModel {
  uId: string;
  country: string;
  stateName: string;
  stateInitial: string;
  totalDocument: number;
  pendingDocument?: number;
  completedDocument?: number;
  uploadedDocument?: number;
  approvedDocument?: number;
  verifiedDocumentCount?: number;
  preferredModel?: string;
  versionMismatchDetectionEnabled?: boolean;
  metrics?: StateMetrics;
}
