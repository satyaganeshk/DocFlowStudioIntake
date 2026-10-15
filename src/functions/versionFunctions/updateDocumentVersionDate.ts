import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const updateDocumentVersionDetails = async (stateUId: string, uId: string, versionName: string, validFrom: Date | string, validTo: Date | string, assignedTo: string, role: string) => {
  await simulateLatency();
  return mockApi.updateDocumentVersionDetails(stateUId, uId, versionName, String(validFrom), String(validTo), assignedTo, role);
};
