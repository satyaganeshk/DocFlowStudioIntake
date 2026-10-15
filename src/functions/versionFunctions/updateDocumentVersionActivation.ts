import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const updateDocumentVersionActivation = async (uId: string, stateUId: string, isActive?: boolean, isDocumentVersionStretched?: boolean) => {
  await simulateLatency();
  return mockApi.updateDocumentVersionActivation(uId, stateUId, isActive, isDocumentVersionStretched);
};
