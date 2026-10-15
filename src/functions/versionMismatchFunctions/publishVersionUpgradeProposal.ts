import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const publishVersionUpgradeProposal = async (pdfDocumentVersionUId: string, stateUId: string, versionName?: string, validFrom?: string, validTo?: string, isDocumentVersionStretched?: boolean): Promise<boolean> => {
  await simulateLatency();
  return mockApi.publishVersionUpgradeProposal(pdfDocumentVersionUId, stateUId, versionName, validFrom, validTo, isDocumentVersionStretched);
};
