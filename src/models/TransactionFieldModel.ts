export type TrxFieldSyncStatus = 'Pending' | 'InProgress' | 'Completed' | 'Failed' | '';

export type TransactionFieldDataType = 'string' | 'number' | 'boolean' | 'date' | 'enum' | 'encryption';

export interface TransactionField {
  uId?: string;
  fieldCode?: string;
  fieldName: string;
  description: string;
  dataType: TransactionFieldDataType;
  fieldType: 'bonus' | 'concessions' | 'referrals' | 'normal';
  format?: string | string[] | Record<string, string>;
  createdBy?: string;
  updatedBy: string;
  updatedOn?: string;
  stateUId?: string;
  groupName?: string;
  isArchive?: boolean;
  syncStatus?: TrxFieldSyncStatus;
  lastSyncedAt?: string;
  /** When omitted from API, treat as false in the UI. */
  useEncryption?: boolean;
}

export interface TransactionFieldRequest {
  fieldName: string;
  description: string;
  dataType: TransactionFieldDataType;
  fieldType: 'bonus' | 'concessions' | 'referrals' | 'normal';
  format?: string | string[];
  groupName?: string;
  useEncryption?: boolean;
}

export interface TransactionFieldUpdateRequest extends TransactionFieldRequest {
  uId: string;
  isArchive?: boolean;
}

export interface TransactionFieldDeleteRequest {
  uId: string;
}

export interface TransactionFieldResponse {
  data: TransactionField[];
  success: boolean;
  failCode: number;
  params: Record<string, unknown>;
  message: string;
}

export interface TransactionFieldSingleResponse {
  data: TransactionField;
  success: boolean;
  failCode: number;
  params: Record<string, unknown>;
  message: string;
}
