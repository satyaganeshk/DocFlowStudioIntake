import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const getUniversalJSONById = async (uId: string) => {
  await simulateLatency();
  return mockApi.getUniversalJSONById(uId);
};
