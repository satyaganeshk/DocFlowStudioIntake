export interface ChangeDetail {
  changeType: 'version_activation' | 'version_deactivation' | 'ready_for_production' | 'document_metadata_update' | 'training_approval' | 'sla_change' | string;
  oldValue: string;
  newValue: string;
  changedBy: string;
  changedAt: string;
  comment: string;
}

export type SyncStatus = 'Pending' | 'InProgress' | 'Synced' | 'Failed';

export interface PublishSyncTask {
  uId: string;
  documentName: string;
  documentTypeUId: string;
  versionUId: string;
  versionName: string;
  versionId: string;
  stateUId: string;
  stateName: string;
  changeDetails: ChangeDetail[];
  syncedStatus: SyncStatus;
  syncedOn: string;
  syncedBy: string;
  createdOn: string;
  createdBy: string;
  syncError: string;
}

export interface PublishSyncTasksDataResponse {
  data: PublishSyncTask[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface PullDataPayload {
  stateUId: string;
  documentTypeUId: string;
  env: string;
  sourceEnv: string;
  pdfDocumentVersionUIds?: string[];
}

export interface PublishSyncTasksResponse {
  data: PublishSyncTasksDataResponse;
  success: boolean;
  failCode: number;
  params: Record<string, unknown>;
  message: string;
}

export interface GetPublishSyncTasksPayload {
  stateUId?: string;
  syncedStatus?: SyncStatus;
  page?: number;
  pageSize?: number;
  searchQuery?: string;
  changeType?: string;
}

export interface TriggerSyncPayload {
  uIds: string[];
  stateUId: string;
}

export interface DeleteSyncTaskModel {
  stateUId: string;
  syncUIds: string[];
}

// Change type display mapping
export const changeTypeLabels: Record<string, { label: string; color: string; bgColor: string }> = {
  version_activation: {
    label: 'Version Activated',
    color: '#1E774A',
    bgColor: '#CCF2DB',
  },
  version_deactivation: {
    label: 'Version Deactivated',
    color: '#9A2530',
    bgColor: '#FFE1E1',
  },
  ready_for_production: {
    label: 'Ready for Production',
    color: '#4d9c7c',
    bgColor: '#E8F5E9',
  },
  publish_to_production: {
    label: 'Published to Production',
    color: '#186e4b',
    bgColor: '#D4EDDA',
  },
  document_metadata_update: {
    label: 'Metadata Updated',
    color: '#1B489B',
    bgColor: '#E3F2FD',
  },
  document_type_change: {
    label: 'Document Type Changed',
    color: '#0175DB',
    bgColor: '#D9EAFA',
  },
  training_approval: {
    label: 'Training Approved',
    color: '#895D0B',
    bgColor: '#FFF8E1',
  },
  sla_change: {
    label: 'SLA Changed',
    color: '#6B46C1',
    bgColor: '#EDE9FE',
  },
  version_data_change: {
    label: 'Version Data Changed',
    color: '#000',
    bgColor: '#e5e5e5',
  },
  excluded_states_change: {
    label: 'Excluded States Changed',
    color: '#0B7285',
    bgColor: '#E0F7FA',
  },
};
