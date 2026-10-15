import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const getAllDocumentVersionsByTypeUId = async (uId: string, stateUId: string) => {
  await simulateLatency();
  return mockApi.getAllDocumentVersionsByTypeUId(uId, stateUId);
};
