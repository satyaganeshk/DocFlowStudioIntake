import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';
import { DocumentPriority } from '../../models/DocumentTypesModel';

export const addDocumentType = async (payload: { stateUId: string; documentName: string; role: string; isComplianceDocument: boolean; isTransactionDocument: boolean; isUnformattedDocument: boolean; sla: number; complianceTaskAssigneeRole?: string; transactionTaskAssigneeRole?: string; critical?: boolean; priority?: DocumentPriority }) => {
  await simulateLatency();
  return mockApi.addDocumentType(payload);
};
