import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const deleteUserById = async (uId: string) => {
  await simulateLatency();
  return mockApi.deleteUserById(uId);
};
