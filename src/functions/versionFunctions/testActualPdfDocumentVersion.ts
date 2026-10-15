import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const testActualPdfDocumentVersion = async (pdfDocumentVersionUId: string, stateUId: string, assignedToName: string, TransactionalData: unknown, role?: string) => {
  await simulateLatency();
  return mockApi.testActualPdfDocumentVersion(pdfDocumentVersionUId, stateUId, assignedToName, TransactionalData, role);
};
