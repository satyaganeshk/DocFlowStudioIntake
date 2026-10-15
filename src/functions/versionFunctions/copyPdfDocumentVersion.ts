import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const copyPdfDocumentVersion = async (DocumentTypeUId: string, stateUId: string) => {
  await simulateLatency();
  return mockApi.copyPdfDocumentVersion(DocumentTypeUId, stateUId);
};
