import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const getAllUsers = async () => {
  await simulateLatency();
  return mockApi.getAllUsers();
};
