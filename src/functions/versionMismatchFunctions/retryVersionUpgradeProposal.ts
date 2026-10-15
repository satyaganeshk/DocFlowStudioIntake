import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const retryVersionUpgradeProposal = async (pdfDocumentVersionUId: string, stateUId: string): Promise<boolean> => {
  await simulateLatency();
  return mockApi.retryVersionUpgradeProposal(pdfDocumentVersionUId, stateUId);
};
