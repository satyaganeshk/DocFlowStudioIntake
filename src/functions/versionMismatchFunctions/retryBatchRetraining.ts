import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const retryBatchRetraining = async (pdfDocumentVersionUId: string, stateUId: string): Promise<boolean> => {
  await simulateLatency();
  return mockApi.retryBatchRetraining(pdfDocumentVersionUId, stateUId);
};
