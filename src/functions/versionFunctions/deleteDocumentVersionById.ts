import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const deleteDocumentVersionById = async (uId: string, stateUId: string) => {
  await simulateLatency();
  return mockApi.deleteDocumentVersionById(uId, stateUId);
};
