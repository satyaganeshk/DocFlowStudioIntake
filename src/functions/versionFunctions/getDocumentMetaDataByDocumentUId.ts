import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const getDocumentMetaDataByDocumentUId = async (uId: string, stateUId: string) => {
  await simulateLatency();
  return mockApi.getDocumentMetaDataByDocumentUId(uId, stateUId);
};
