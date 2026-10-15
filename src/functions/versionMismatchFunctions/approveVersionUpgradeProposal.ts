import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const approveVersionUpgradeProposal = async (pdfDocumentVersionUId: string, stateUId: string, versionName?: string, validFrom?: string): Promise<boolean> => {
  await simulateLatency();
  return mockApi.approveVersionUpgradeProposal(pdfDocumentVersionUId, stateUId, versionName, validFrom);
};
