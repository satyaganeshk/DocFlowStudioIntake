import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const preferModelForState = async (uid: string, model: string) => {
  await simulateLatency();
  return mockApi.preferModelForState(uid, model);
};
