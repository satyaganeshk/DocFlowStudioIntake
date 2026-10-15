import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const updateUniversalJSON = async (uid: string, ValidationRules: string[]) => {
  await simulateLatency();
  return mockApi.updateUniversalJSON(uid, ValidationRules);
};
