import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const getallPrompts = async () => {
  await simulateLatency();
  return { data: mockApi.getAllPrompts() };
};
