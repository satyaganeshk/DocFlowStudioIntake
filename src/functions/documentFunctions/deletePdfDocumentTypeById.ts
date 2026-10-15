import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const deletePdfDocumentTypeById = async (uId: string, stateUId: string) => {
  await simulateLatency();
  return mockApi.deletePdfDocumentTypeById(uId, stateUId);
};
