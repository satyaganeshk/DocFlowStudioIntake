import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const getPages = async (uId: string, stateUId: string, pageNumber?: number) => {
  await simulateLatency();
  return mockApi.getPages(uId, stateUId, pageNumber);
};
