import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const deleteTrxMapping = async (uId: string): Promise<boolean> => {
  await simulateLatency();
  return mockApi.deleteTrxMapping(uId);
};
