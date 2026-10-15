import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const approvePdfDocumentVersion = async (documentUId: string, stateUId: string, documentUrl: string, role?: string) => {
  await simulateLatency();
  const version = mockApi.approvePdfDocumentVersion(documentUId, stateUId, documentUrl, role);
  return { data: version };
};
