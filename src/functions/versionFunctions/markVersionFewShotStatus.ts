import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const markVersionFewShotStatus = async (documentUId: string, stateUId: string, isfewShot: boolean) => {
  await simulateLatency();
  return mockApi.markVersionFewShotStatus(documentUId, stateUId, isfewShot);
};
