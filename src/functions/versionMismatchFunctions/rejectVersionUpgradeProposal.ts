import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const rejectVersionUpgradeProposal = async (pdfDocumentVersionUId: string, stateUId: string, comment?: string): Promise<boolean> => {
  await simulateLatency();
  return mockApi.rejectVersionUpgradeProposal(pdfDocumentVersionUId, stateUId, comment);
};
